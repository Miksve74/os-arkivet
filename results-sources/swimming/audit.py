#!/usr/bin/env python3
"""Sport-specific feasibility test. No athlete rows retained or production writes."""
import csv, json, re, sys, unicodedata, hashlib
from collections import Counter, defaultdict
from pathlib import Path

def norm(s):
    return "".join(c for c in unicodedata.normalize("NFKD",s.casefold()) if c.isalnum() and not unicodedata.combining(c))
def sig(s):
    s=re.sub(r"\([^)]*\)","",s)
    return norm(s)
def tokens(s):
    s=unicodedata.normalize("NFKD",re.sub(r"\([^)]*\)","",s)).casefold()
    return tuple(sorted(re.findall(r"[^\W\d_]+","".join(c for c in s if not unicodedata.combining(c)),re.UNICODE)))
def event_label(s):
    s=s.lower().replace("’","'")
    if re.search(r"\b(?:relay|team|mixed|open water|marathon)\b",s) or re.search(r"\d\s*x\s*\d",s):return None
    gender="Women" if re.search(r"\bwomen\b",s) else "Men" if re.search(r"\bmen\b",s) else None
    d=re.search(r"\b(\d[\d,]*)\s*(?:metres?|meters?|m)\b",s)
    stroke=next((x for x in ("Individual medley","Backstroke","Breaststroke","Butterfly","Freestyle") if x.lower() in s),None)
    return (gender,int(d[1].replace(",","")),stroke) if gender and d and stroke else None
def time(s):
    s=s.strip()
    if not re.fullmatch(r"\d+(?::\d{1,2}){0,2}(?:\.\d+)?",s):return None
    p=list(map(float,s.split(":")))
    if len(p)>1 and any(x>=60 for x in p[1:]):return None
    t=sum(x*60**i for i,x in enumerate(reversed(p)))
    return t if 10<=t<=3600 else None
def run(base,source):
    idx=defaultdict(set); idx2=defaultdict(set); groups=defaultdict(set); bcnt=Counter()
    with base.open(encoding="utf-8-sig",newline="") as f:
        for x in csv.DictReader(f):
            r={k.lower():v.strip() for k,v in x.items()}
            if r["season"]!="Summer" or r["sport"]!="Swimming":continue
            label=event_label(r["event"])
            if not label:continue
            g=(int(float(r["year"])),*label);noc=r["noc"].upper(); m=norm(r["medal"])
            m=m if m in ("gold","silver","bronze") else ""
            rec=(r["id"],m)
            idx[(g,noc,sig(r["name"]))].add(rec);idx2[(g,noc,tokens(r["name"]))].add(rec)
            groups[g].add(r["id"])
    counts=Counter(); by=defaultdict(Counter); event_rows=defaultdict(Counter); seen=defaultdict(set)
    with source.open(encoding="utf-8-sig",newline="") as f:
        for r in csv.DictReader(f):
            counts["source_rows"]+=1
            if r["Relay?"]!="0":counts["relay_rows_excluded"]+=1;continue
            counts["individual_rows"]+=1
            y=int(r["Year"]);g=(y,r["Gender"],int(re.sub(r"\D","",r["Distance (in meters)"])),r["Stroke"]);noc=r["Team"].upper()
            e=event_rows[g];e["source_rows"]+=1;by[y]["source_rows"]+=1
            t=time(r["Results"]);code=r["Rank"].strip()
            if t is None or code not in ("1","2","3","4"):counts["no_usable_time_or_status"]+=1;continue
            counts["valid_time_rows"]+=1;e["valid_time_rows"]+=1
            n=sig(r["Athlete"]);hit=idx.get((g,noc,n),set());method="exact_normalized_name"
            if not hit:
                tok=tokens(r["Athlete"])
                if len(tok)>=2 and all(len(z)>1 for z in tok):hit=idx2.get((g,noc,tok),set());method="exact_token_reorder"
            if len(hit)!=1:counts["unmatched_or_ambiguous"]+=1;continue
            aid,med=next(iter(hit));expected={"1":"gold","2":"silver","3":"bronze","4":""}[code]
            if med!=expected:counts["medal_conflict"]+=1;continue
            counts[method]+=1;seen[(g,aid)].add((t,code))
    for (g,aid),v in seen.items():
        if len(v)!=1:counts["conflicting_duplicate_keys"]+=1;continue
        counts["unique_time_candidates"]+=1;event_rows[g]["unique_time_candidates"]+=1;by[g[0]]["unique_time_candidates"]+=1
        if next(iter(v))[1] in ("1","2","3"):counts["medal_rank_candidates"]+=1
    out=[]
    for g,c in sorted(event_rows.items()):
        out.append(dict(year=g[0],gender=g[1],distance=g[2],stroke=g[3],base_participants=len(groups[g]),**c))
    return {"status":"internal_candidate_analysis","counts":dict(counts),"event_groups":len(out),"events_with_time_candidates":sum(x.get("unique_time_candidates",0)>0 for x in out),"by_year":dict(sorted(by.items())),"events":out,"limitations":["SCORE rank code 4 means non-medallist, not fourth place; no ranks inferred. Rows may cover finals rather than entire fields.","Exact name or token-reordered name + event/year/NOC/medal are hypotheses, not independent identity proof.","No individual source rows or athlete identities retained. SCORE cites Olympics.com; commercial reuse rights unconfirmed."]}
def selftest():
    assert event_label("Swimming Men's 1,500 metres Freestyle")==("Men",1500,"Freestyle")
    assert event_label("Swimming 100 metres Backstroke, Women")==("Women",100,"Backstroke")
    assert event_label("Swimming Women's 4 x 100 metres Freestyle Relay") is None
    assert time("00:10:28.600000")==628.6 and time("51.98")==51.98 and time("DQ") is None
    print("SWIMMING TEST PASS")
if __name__=="__main__":
    selftest()
    if len(sys.argv)>1:
        d=run(Path(sys.argv[1]),Path(sys.argv[2]));Path(sys.argv[3]).write_text(json.dumps(d,indent=2)+"\n")
        print("SWIMMING SUMMARY",json.dumps({k:v for k,v in d.items() if k not in ("events","by_year")}))
