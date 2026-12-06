#!/usr/bin/env python3
"""Private full-event rank feasibility validation. No individual result export or publication."""
import argparse, csv, hashlib, json, re, unicodedata
from collections import Counter, defaultdict
from pathlib import Path
from audit import key, core, edition, rank, getfield, missing
from crosswalk import load, link, group, person, compatible

def digest(p):
    return hashlib.sha256(p.read_bytes()).hexdigest()

def gkey(d):
    return (int(d["year"]), d["season"], d["sport"], d["event"])

# Deliberately narrow pilot: sports where a single ranked participant is
# meaningful; explicit relay/team variants are excluded.
SPORTS={"athletics","swimming","speedskating","crosscountryskiing","alpineskiing",
        "biathlon","skijumping","nordiccombined","diving","archery","shooting",
        "golf","weightlifting","gymnastics","trampolinegymnastics","artisticgymnastics"}
TEAM=re.compile(r"\b(?:relay|team|teams|pair|pairs|doubles|synchronised|synchronized|group|groups|duet|mixed|four|fours|eight|eights|pursuit team|medley relay)\b",re.I)

def tokens(s):
    s=unicodedata.normalize("NFKD",s.casefold()).replace("’","'")
    s="".join(c for c in s if not unicodedata.combining(c))
    s=re.sub(r"\(olympic\)","",s)
    s=re.sub(r"(?<=\d)[, ](?=\d{3}\b)","",s)
    s=re.sub(r"(\d+(?:\.\d+)?)\s*(?:kilomet(?:re|er)s?|km)\b",lambda m:str(int(float(m[1])*1000))+" metres",s)
    s=re.sub(r"\b(?:meters?|metres?|m)\b","metres",s)
    s=re.sub(r"\b(?:women|woman|ladies|female)(?:'s)?\b","women",s)
    s=re.sub(r"\b(?:men|man|male)(?:'s)?\b","men",s)
    return re.findall(r"[a-z0-9]+",s)

def label_equal(a,b):
    # Source event contains sport separately, target often prefixes event
    # with its sport. Only strip an actual prefix, never arbitrary words.
    x=tokens(a[3]);y=tokens(b[3]);prefix=tokens(b[2])
    if y[:len(prefix)]==prefix:y=y[len(prefix):]
    return bool(x) and sorted(x)==sorted(y) and compatible(a,b)

def registered(root):
    h=(root/"public/index.html").read_text(encoding="utf-8")
    m=re.search(r"const resultFiles\s*=\s*(\{[^\n]*\})\s*;",h)
    if not m:raise ValueError("published registry not found")
    out=set()
    for scope,url in json.loads(m.group(1)).items():
        if not re.fullmatch(r"\./results/[a-z0-9-]+\.json",url):raise ValueError("bad registry path")
        d=json.loads((root/"public"/url).read_text(encoding="utf-8"))
        for e in d["events"]:
            out.add((int(d["year"]),d["season"],d["sport"],e["event"]))
    return out

def raw_counts(path,src):
    # Crosswalk loader skips malformed people; count ALL rows with known
    # event/edition independently, so skipped people cannot hide incompleteness.
    counts=Counter()
    with path.open(encoding="utf-8-sig",newline="") as f:
        r=csv.DictReader(f)
        fs=r.fieldnames
        cols={k:getfield(fs,*v) for k,v in {"year":["year"],"season":["type","season"] if src else ["season"],"sport":["discipline","sport"] if src else ["sport"],"event":["event"]}.items()}
        if not all(cols.values()):raise ValueError("raw count schema")
        for row in r:
            x={k:str(row.get(v,"") or "").strip() for k,v in cols.items()}
            e=edition("",x["year"],x["season"])
            if e and e[0]<=2022 and x["sport"] and x["event"]:counts[(*e,x["sport"],x["event"])]+=1
    return counts

def validate_event(sg,tg,srows,brows,links,sc,bc,existing):
    n=len(srows);issues=[]
    if tg in existing:issues.append("already_published")
    if key(tg[2]) not in SPORTS or TEAM.search(sg[3]) or TEAM.search(tg[3]):issues.append("outside_individual_pilot")
    if not label_equal(sg,tg):issues.append("semantic_label_not_exact")
    if not n or sc!=n or bc!=len(brows) or n!=len(brows):issues.append("roster_count_mismatch_or_skipped")
    sp=[person(x) for x in srows];bp=[person(x) for x in brows]
    if len(set(sp))!=n or len(set(bp))!=len(brows):issues.append("duplicate_person_event")
    mapped=[links.get(p) for p in sp]
    if None in mapped or len(set(mapped))!=n or set(mapped)!=set(bp):issues.append("incomplete_bijective_roster")
    ranks=[x[7] for x in srows]
    if any(p is None for p in ranks):issues.append("missing_rank_or_unknown_status")
    elif sorted(ranks)!=list(range(1,n+1)):issues.append("ties_or_noncontiguous_ranks_need_review")
    target={person(x):x[6] for x in brows}
    if any(target.get(links.get(person(x)))!=x[6] for x in srows):issues.append("medal_or_identity_mismatch")
    med={1:"gold",2:"silver",3:"bronze"}
    if n<3 or any(x[6]!=med.get(x[7],"") for x in srows):issues.append("nonstandard_medal_rank_pattern")
    return issues

def run(base,source,crosswalk,root,limit):
    cw=json.loads(crosswalk.read_text(encoding="utf-8"))
    if cw["inputs"]!={"base_sha256":digest(base),"source_sha256":digest(source)}:raise ValueError("crosswalk input hashes differ")
    b,bs=load(base,False);s,ss=load(source,True);links,_=link(b,s)
    bg=defaultdict(list);sg=defaultdict(list)
    for r in b:bg[group(r)].append(r)
    for r in s:sg[group(r)].append(r)
    sc=raw_counts(source,True);bc=raw_counts(base,False);existing=registered(root)
    good=[];bad=[];reason=Counter();seen=set()
    for x in cw["event_crosswalk"]:
        if x["status"]!="strong_candidate":continue
        a=gkey(x["source"]);t=gkey(x["target"])
        issues=validate_event(a,t,sg[a],bg[t],links,sc[a],bc[t],existing)
        if t in seen:issues.append("duplicate_target_mapping")
        seen.add(t)
        info={"source":x["source"],"target":x["target"],"rows":len(sg[a]),"base_rows":len(bg[t])}
        if issues:
            reason.update(issues);bad.append(dict(info,reasons=issues))
        else:good.append(info)
    # Choose whole events, modern first, until the cap; no partial fields.
    good.sort(key=lambda x:(-x["target"]["year"],x["target"]["season"],x["target"]["sport"],x["target"]["event"]))
    pilot=[];total=0
    for x in good:
        if total+x["rows"]<=limit:pilot.append(x);total+=x["rows"]
    report={"schema":1,"status":"structurally_consistent_candidates_only","inputs":cw["inputs"],"crosswalk_sha256":digest(crosswalk),"publication_authorized":False,
        "summary":{"strong_events_checked":len(good)+len(bad),"structural_pass_events":len(good),"structural_pass_rows":sum(x["rows"] for x in good),"held_events":len(bad),"reason_counts_nonexclusive":dict(reason),"pilot_max_rows":limit,"pilot_events":len(pilot),"pilot_rows":total,"already_registered_events":len(existing)},
        "pilot":pilot,"other_structural_candidates":[x for x in good if x not in pilot],"review":bad,
        "limitations":["Completeness is relative to both CSV rosters, not an independently verified official start list. Both datasets share source ancestry.","Mutual normalized identity and exact semantic labels are candidates, not verified historical identities. No external official result validation.","Pilot excludes ties, missing placements, unconventional medals and non-whitelisted/team events. These are review cases, not incorrect results.","No athlete-level names, IDs, positions or source rows exported. No inbox/public files created. Separate lawful bulk reuse basis and independent source verification required before publication."]}
    return report

def selftest():
    e=(2000,"Summer");a=(*e,"Athletics","100 metres, Men (Olympic)");t=(*e,"Athletics","Athletics Men's 100 metres")
    def r(i,g,m,p):return (e,"swe",str(i),str(i),g[2],g[3],m,p)
    sr=[r(i,a,m,i) for i,m in enumerate(["gold","silver","bronze",""],1)]
    br=[r(i,t,m,None) for i,m in enumerate(["gold","silver","bronze",""],1)]
    links={person(x):person(y) for x,y in zip(sr,br)}
    def chk(s=sr,b=br,l=links,sc=4,bc=4,old=set(),target=t):
        return validate_event(a,target,s,b,l,sc,bc,old)
    assert not chk()
    assert "roster_count_mismatch_or_skipped" in chk(sc=5)
    assert "incomplete_bijective_roster" in chk(l={})
    assert "already_published" in chk(old={t})
    assert "semantic_label_not_exact" in chk(target=(*e,"Athletics","Athletics Men's 200 metres"))
    assert "duplicate_person_event" in chk(s=sr[:3]+[sr[2]])
    assert "missing_rank_or_unknown_status" in chk(s=sr[:3]+[r(4,a,"",None)])
    assert "ties_or_noncontiguous_ranks_need_review" in chk(s=sr[:3]+[r(4,a,"",3)])
    assert "medal_or_identity_mismatch" in chk(s=sr[:3]+[r(4,a,"gold",4)])
    assert label_equal((*e,"Cross Country Skiing","50 kilometres, Men (Olympic)"),(*e,"Cross Country Skiing","Cross Country Skiing Men's 50 km"))
    print("MASS VALIDATOR SELFTEST PASS: 10 cases")

if __name__=="__main__":
    p=argparse.ArgumentParser();p.add_argument("--selftest",action="store_true");p.add_argument("--base",type=Path);p.add_argument("--source",type=Path);p.add_argument("--crosswalk",type=Path);p.add_argument("--root",type=Path,default=Path("."));p.add_argument("--out",type=Path);p.add_argument("--limit",type=int,default=5000);a=p.parse_args()
    if a.selftest:selftest()
    else:
        if not 1000<=a.limit<=5000:raise ValueError("pilot limit must be 1000–5000")
        d=run(a.base,a.source,a.crosswalk,a.root,a.limit)
        a.out.parent.mkdir(parents=True,exist_ok=True)
        a.out.write_text(json.dumps(d,ensure_ascii=False,indent=2)+"\n",encoding="utf-8")
        print("MASS VALIDATION SUMMARY",json.dumps(d["summary"],ensure_ascii=False))
        if not d["summary"]["structural_pass_events"]:raise SystemExit(2)
