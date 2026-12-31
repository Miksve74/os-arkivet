#!/usr/bin/env python3
"""Seal only validated PUBLIC build outputs, never original input CSVs.

A normal local full build from the private, locked source is mandatory before
sealing. GitHub/Cloudflare may then reproduce the exact output without
requiring access to the private source or retrying the upstream download.
A change anywhere in the source Git tree invalidates the package.
"""
from __future__ import annotations
import argparse, gzip, hashlib, json, os, re, subprocess, sys, tempfile, zipfile
from pathlib import Path, PurePosixPath

ROOT=Path(__file__).resolve().parents[1]
PACKAGE=ROOT/"cloudflare"/"prepared-release"
PREFIX="cloudflare/prepared-release/"
REQUIRED={"public/index.html","public/premium.js","public/_headers",
          "public/medal-corrections.json","public/results-coverage.json",
          "public/result-index.json","public/home-profiles.json","public/athlete-name-patches.json"}
ALLOWED_PREFIXES=("public/archive-data/","public/flags/modern/","public/world-photos/")
MAX=25*1024*1024
PART=3*1024*1024
def sha(x): return hashlib.sha256(x).hexdigest()
def fail(msg): raise ValueError(msg)
def git(*args):return subprocess.check_output(["git",*args],cwd=ROOT)
def source_hash(commit):
    entries=git("ls-tree","-r","-z","--full-tree",commit).split(b"\0")
    return sha(b"\0".join(x for x in entries if x and not x.split(b"\t",1)[1].startswith(PREFIX.encode())))
def allowed(n):
    p=PurePosixPath(n)
    return (not p.is_absolute() and ".." not in p.parts and n==p.as_posix()
            and (n in REQUIRED or n.startswith(ALLOWED_PREFIXES))
            and not n.lower().endswith((".csv",".csv.gz",".py",".pem",".key",".env")))
def require(cond,msg):
    if not cond: fail(msg)
def get_json(p):return json.loads(Path(p).read_bytes())
def validate_public():
    public=ROOT/"public"
    coverage=get_json(public/"results-coverage.json")
    require(coverage.get("schema")==1 and len(coverage["events"])==7041
            and sum(x[4] for x in coverage["events"])==311132,"Unexpected certified coverage")
    require(len(get_json(public/"medal-corrections.json"))==1063,"Unexpected correction count")
    manifest=re.search(r"const preparedArchive=(\{.*?\});", (public/"index.html").read_text())
    require(manifest is not None,"Missing prepared archive manifest")
    m=json.loads(manifest.group(1))
    # Every manifest archive-data URL must name its exact content hash.
    files={}
    def walk(v):
        if isinstance(v,str) and v.startswith("./archive-data/"):
            p=public/v[2:]; name=p.name
            runtime=re.fullmatch(r"identity-runtime-([a-f0-9]{64})\.mjs",name)
            digest=re.fullmatch(r"([a-f0-9]{64})\.json(?:\.gz)?",name)
            require((runtime or digest) is not None and v=="./archive-data/"+name,"Unsafe archive path")
            b=p.read_bytes();require(sha(b)==(runtime or digest).group(1),"Prepared archive content hash mismatch")
            if digest:files[v]=json.loads(gzip.decompress(b) if name.endswith(".gz") else b)
        elif isinstance(v,dict):
            for x in v.values():walk(x)
        elif isinstance(v,list):
            for x in v:walk(x)
    walk(m)
    require(sum(len(d["rows"]) for d in files.values() if isinstance(d,dict) and "keys" in d and "rows" in d)==315313,"Unexpected lossless archive row count")
    require(sum(p.is_file() for p in public.rglob("*"))<=20000,"Unexpected file count")
    require(all(p.stat().st_size<=MAX for p in public.rglob("*") if p.is_file()),"Pages file too large")
def seal(source,baseline_dir,logs):
    require(not PACKAGE.exists(),"Refuse to overwrite an existing sealed package")
    for p in logs:
        require(p.is_file(),"Missing validation log")
    # Local build outputs are generated before sealing; full tests, build and
    # responsive QA are externally recorded and required by the release owner.
    logtext="\n".join(p.read_text() for p in logs)
    for marker in ("Full database regression: PASS","PRESERVED_PREVIOUS_PATCHES 1063",
                   "Result coverage: 7041 events; 311132 rows","PREPARED_ARCHIVE",
                   "Pages build verified:","RESPONSIVE RELEASE QA PASS"):
        require(marker in logtext,"Missing validated marker: "+marker)
    validate_public()
    prior=get_json(baseline_dir/"prior-coverage.json")
    now=get_json(ROOT/"public/results-coverage.json")
    require(prior["events"]==now["events"],"Coverage is not the verified live baseline")
    require(get_json(baseline_dir/"prior-medals.json")==get_json(ROOT/"public/medal-corrections.json"),"Medal corrections differ from verified live baseline")
    # Output allowlist, not a broad copy from the checkout.
    files=set(REQUIRED)
    for pref in ALLOWED_PREFIXES:
        files.update(str(p.relative_to(ROOT)) for p in (ROOT/pref).rglob("*") if p.is_file())
    require(all(allowed(n) for n in files),"Non-public build output")
    info={}
    PACKAGE.mkdir(parents=True)
    with tempfile.TemporaryDirectory() as td:
        zpath=Path(td)/"assets.zip"
        with zipfile.ZipFile(zpath,"w",compression=zipfile.ZIP_DEFLATED,compresslevel=6) as z:
            for n in sorted(files):
                p=ROOT/n;require(p.is_file() and not p.is_symlink(),"Missing output "+n)
                b=p.read_bytes();require(len(b)<=MAX,"File too large "+n);info[n]={"sha256":sha(b),"size":len(b)}
                entry=zipfile.ZipInfo(n,date_time=(1980,1,1,0,0,0));entry.compress_type=zipfile.ZIP_DEFLATED;entry.external_attr=0o100644<<16
                z.writestr(entry,b,compress_type=zipfile.ZIP_DEFLATED,compresslevel=6)
        parts=[]
        with zpath.open("rb") as f:
            i=0
            while b:=f.read(PART):
                n=f"part-{i:03}.bin";(PACKAGE/n).write_bytes(b);parts.append({"name":n,"size":len(b),"sha256":sha(b)});i+=1
    manifest={"schema":1,"source_commit":source,"source_tree_sha256":source_hash(source),
        "source_lock_sha256":sha((ROOT/"cloudflare/source-lock.json").read_bytes()),
        "files":info,"parts":parts,
        "baseline":{"coverage_sha256":sha((baseline_dir/"prior-coverage.json").read_bytes()),
                    "medals_sha256":sha((baseline_dir/"prior-medals.json").read_bytes()),"commit":prior["commit"]},
        "validation_log_sha256":[sha(p.read_bytes()) for p in logs]}
    (PACKAGE/"manifest.json").write_text(json.dumps(manifest,sort_keys=True,separators=(",",":"))+"\n")
    print("SEALED",len(files),"public output files",len(parts),"chunks; source hash",manifest["source_tree_sha256"])
def install(previous_coverage,previous_medals,commit):
    m=get_json(PACKAGE/"manifest.json")
    require(m.get("schema")==1 and re.fullmatch(r"[a-f0-9]{40}",commit),"Bad prepared release metadata")
    require(source_hash(commit)==m["source_tree_sha256"],"Source tree changed; rebuild from the private pinned source")
    require(sha((ROOT/"cloudflare/source-lock.json").read_bytes())==m["source_lock_sha256"],"Source lock changed")
    files=m["files"];require(REQUIRED<=set(files) and all(allowed(x) for x in files),"Unexpected public output")
    require(set(p.name for p in PACKAGE.iterdir())=={"manifest.json",*(x["name"] for x in m["parts"])},"Extra or missing package parts")
    with tempfile.TemporaryDirectory(dir=ROOT) as td:
        zpath=Path(td)/"assets.zip"
        with zpath.open("wb") as w:
            for i,x in enumerate(m["parts"]):
                n=f"part-{i:03}.bin";require(x["name"]==n,"Nonsequential part")
                b=(PACKAGE/n).read_bytes();require(len(b)==x["size"]<=PART and sha(b)==x["sha256"],"Invalid package part "+n);w.write(b)
        with zipfile.ZipFile(zpath) as z:
            require(sorted(z.namelist())==sorted(files),"Unexpected zip file")
            for n in sorted(files):
                e=z.getinfo(n);x=files[n];require(e.file_size==x["size"]<=MAX,"Unexpected size "+n)
                b=z.read(n);require(sha(b)==x["sha256"],"Output checksum mismatch "+n)
                dest=Path(td)/n;dest.parent.mkdir(parents=True,exist_ok=True);dest.write_bytes(b)
        # Recheck the still-live production archive. A later deployment cannot
        # be overwritten using an earlier stale seal. Rebuilding this exact
        # same immutable release is safe if its public results are identical.
        pc=get_json(previous_coverage);nc=get_json(Path(td)/"public/results-coverage.json")
        pm=get_json(previous_medals);nm=get_json(Path(td)/"public/medal-corrections.json")
        require(pc.get("schema")==1 and pc["events"]==nc["events"] and pm==nm,"Live baseline changed; rebuild and re-review")
        require(sha(Path(previous_coverage).read_bytes())==m["baseline"]["coverage_sha256"] or pc.get("commit")==commit,"Production changed since sealing")
        require(sha(Path(previous_medals).read_bytes())==m["baseline"]["medals_sha256"] or pc.get("commit")==commit,"Production medal baseline changed")
        for n in files:
            dest=ROOT/n;dest.parent.mkdir(parents=True,exist_ok=True);os.replace(Path(td)/n,dest)
    validate_public()
    # The current release commit includes the sealed output itself. Only the
    # coverage provenance field is rewritten; all data and assets are exact.
    p=ROOT/"public/results-coverage.json";c=get_json(p);c["commit"]=commit
    p.write_text(json.dumps(c,separators=(",",":"),ensure_ascii=False))
    print("Prepared release verified against exact source tree and previous production; no raw source download")
def main():
    parser=argparse.ArgumentParser(description=__doc__);sub=parser.add_subparsers(dest="action",required=True)
    s=sub.add_parser("seal");s.add_argument("source");s.add_argument("baseline",type=Path);s.add_argument("log",type=Path,nargs="+")
    i=sub.add_parser("install");i.add_argument("coverage",type=Path);i.add_argument("medals",type=Path);i.add_argument("commit")
    a=parser.parse_args()
    if a.action=="seal":seal(a.source,a.baseline,a.log)
    else:install(a.coverage,a.medals,a.commit)
if __name__=="__main__":
    try:main()
    except (ValueError,OSError,KeyError,zipfile.BadZipFile,subprocess.CalledProcessError) as e:
        print("Prepared release refused:", e,file=sys.stderr);sys.exit(1)
