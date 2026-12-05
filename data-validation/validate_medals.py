#!/usr/bin/env python3
"""Read-only Olympic medal audit. No inferred awards are published."""
import argparse, csv, json, collections, pathlib, urllib.request, unicodedata, re, hashlib
BASE="https://raw.githubusercontent.com/moderndive/olympicAthletes/aa4e1b61718cb8c2e698d2b81ce75737e8c6d87a/data-raw/"
MEDALS=("Gold","Silver","Bronze")
def norm(s):
    return " ".join(re.sub(r"[^\w]+"," ",unicodedata.normalize("NFKD",s.casefold()).encode("ascii","ignore").decode()).split())
def read(path):
    with open(path,encoding="utf-8-sig",newline="") as f:
        return [{k.lower(): (v or "").strip() if (v or "").strip() not in ("NA","NaN") else "" for k,v in r.items()} for r in csv.DictReader(f)]
def download(url,path):
    with urllib.request.urlopen(url,timeout=120) as r, open(path,"wb") as f:
        while chunk:=r.read(1024*1024): f.write(chunk)
def write(path,rows,fields):
    with open(path,"w",encoding="utf-8",newline="") as f:
        w=csv.DictWriter(f,fieldnames=fields,extrasaction="ignore");w.writeheader();w.writerows(rows)
def audit(athletes,nations,reference):
    by_id=collections.defaultdict(list); by_name=collections.defaultdict(set)
    events=collections.defaultdict(list); awards=collections.defaultdict(list); duplicates=[]; invalid=[]
    for r in athletes:
        if not r["id"] or not r["name"]:
            invalid.append({"reason":"missing identity",**r});continue
        by_id[r["id"]].append(r);by_name[norm(r["name"])].add(r["id"])
        key=tuple(r[k] for k in ("year","season","noc","sport","event"))
        events[key].append(r)
        if r["medal"] in MEDALS: awards[(r["id"],*key,r["medal"])].append(r)
        elif r["medal"]: invalid.append({"reason":"unknown medal",**r})
    for key,rs in awards.items():
        if len(rs)>1: duplicates.append(dict(zip(("id","year","season","noc","sport","event","medal"),key),count=len(rs)))
    # Event coverage is a lower bound: ties and multiple crews of the same NOC can collapse.
    coverage=collections.defaultdict(set)
    for k in awards:
        _,year,season,noc,sport,event,medal=k
        coverage[year,season,noc,medal].add((sport,event))
    gaps=[]
    for r in nations:
        for medal in MEDALS:
            expected=int(r.get(medal.lower()) or 0)
            observed=len(coverage[r["year"],r["season"],r["noc"],medal])
            if expected!=observed:
                gaps.append({"year":r["year"],"season":r["season"],"noc":r["noc"],"medal":medal,"official":expected,"distinct_award_events":observed,"difference":expected-observed,"note":"Not proof of missing athletes; ties, event naming and multiple crews can affect comparison"})
    candidates=[]
    for key,rs in events.items():
        vals={r["medal"] for r in rs if r["medal"] in MEDALS}
        if not vals or not any(not r["medal"] for r in rs):continue
        for r in rs:
            if not r["medal"]:
                candidates.append({"id":r["id"],"name":r["name"],**dict(zip(("year","season","noc","sport","event"),key)),"observed_medals":"|".join(sorted(vals)),"reason":"same nation/event has medal; eligibility NOT established"})
    matches=[]; unresolved=[]; corrections=[]
    # Reference rows must describe individual recipients, never a country-level result.
    # An approved correction requires explicit evidence URL, exact identity and event,
    # and a human-reviewed flag. No fuzzy matching or automatic award inference.
    for ref in reference:
        ids=by_name.get(norm(ref.get("name","")),set())
        target=ref.get("id","")
        if target:ids=ids & {target}
        hits=[r for i in ids for r in by_id[i] if all(r.get(k)==ref.get(k) for k in ("year","season","noc","sport","event"))]
        base={**ref,"matches":len(hits)}
        if len(hits)!=1 or ref.get("medal") not in MEDALS or not ref.get("source","").startswith("https://"):
            unresolved.append({**base,"reason":"ambiguous/missing match or evidence"});continue
        r=hits[0];base={**base,"id":r["id"],"old_medal":r["medal"]}
        if r["medal"]==ref["medal"]:matches.append({**base,"status":"already correct"})
        elif r["medal"]:unresolved.append({**base,"reason":"conflicting existing medal"})
        elif ref.get("reviewed","").lower()=="true":
            corrections.append({k:base[k] for k in ("id","name","year","season","noc","sport","event","medal","source")})
        else:unresolved.append({**base,"reason":"requires review"})
    # Never export conflicting or duplicate corrections.
    grouped=collections.defaultdict(list)
    for r in corrections:grouped[tuple(r[k] for k in ("id","year","season","noc","sport","event"))].append(r)
    approved=[]
    for rs in grouped.values():
        if len({r["medal"] for r in rs})==1:approved.append(rs[0])
        else:unresolved.extend({**r,"reason":"conflicting reference medals"} for r in rs)
    return {"national_gaps":gaps,"duplicate_awards":duplicates,"possible_missing_medals":candidates,"invalid_rows":invalid,"reference_matches":matches,"unresolved_reference":unresolved,"verified_corrections":approved}, {"athlete_rows":len(athletes),"unique_ids":len(by_id),"unique_medalists":len({k[0] for k in awards}),"reference_rows":len(reference),"ids_with_multiple_names":sum(len({r["name"] for r in rs})>1 for rs in by_id.values()),"names_with_multiple_ids":sum(len(ids)>1 for ids in by_name.values())}
def main():
    p=argparse.ArgumentParser();p.add_argument("--athletes",type=pathlib.Path);p.add_argument("--nations",type=pathlib.Path);p.add_argument("--reference",type=pathlib.Path,default=pathlib.Path("data-validation/reference.csv"));p.add_argument("--out",type=pathlib.Path,default=pathlib.Path("audit-output"));a=p.parse_args()
    a.out.mkdir(parents=True,exist_ok=True)
    for attr,file in (("athletes","athlete_events_through_2026.csv"),("nations","medal_table_summary.csv")):
        if getattr(a,attr) is None:
            dest=a.out/file;download(BASE+file,dest);setattr(a,attr,dest)
    athletes,nations=read(a.athletes),read(a.nations)
    assert athletes and nations,"empty source"
    assert {"id","name","year","season","noc","sport","event","medal"}<=athletes[0].keys(),"invalid athlete schema"
    assert {"year","season","noc","gold","silver","bronze"}<=nations[0].keys(),"invalid nation schema"
    reports,summary=audit(athletes,nations,read(a.reference) if a.reference.exists() else [])
    for name,rows in reports.items():
        fields=list(dict.fromkeys(k for r in rows for k in r)) or ["no_findings"]
        write(a.out/(name+".csv"),rows,fields);summary[name]=len(rows)
    summary["sources"]={str(p.name):hashlib.sha256(p.read_bytes()).hexdigest() for p in (a.athletes,a.nations)}
    (a.out/"summary.json").write_text(json.dumps(summary,indent=2),encoding="utf-8")
    (a.out/"verified_corrections.json").write_text(json.dumps(reports["verified_corrections"],ensure_ascii=False,indent=2),encoding="utf-8")
    print(json.dumps(summary,indent=2))
if __name__=="__main__":main()
