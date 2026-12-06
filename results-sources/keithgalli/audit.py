#!/usr/bin/env python3
"""Internal aggregate feasibility audit. Never emit source rows or publish results."""
import argparse,csv,hashlib,json,re,unicodedata
from collections import Counter,defaultdict
from pathlib import Path

def key(s):
    return "".join(c for c in unicodedata.normalize("NFKD",str(s or "")).casefold() if c.isalnum() and not unicodedata.combining(c))
def core(s):
    return key(re.sub(r"\([^)]*\)","",str(s or "")))
def missing(s):return str(s or "").strip().casefold() in ("","na","nan","none","null","-","—","–")
def getfield(fields,*names):
    m={key(f):f for f in fields}
    return next((m[key(n)] for n in names if key(n) in m),None)
def read(path):
    f=open(path,encoding="utf-8-sig",newline="")
    r=csv.DictReader(f);return f,r
def edition(s,year=None,season=None):
    if year and re.fullmatch(r"\d{4}(?:\.0+)?",str(year).strip()):y=int(float(year))
    else:
        m=re.search(r"\b(18\d\d|19\d\d|20\d\d)\b",str(s or ""))
        if not m:return None
        y=int(m.group(1))
    v=(str(season or "")+" "+str(s or "")).casefold()
    se="Winter" if "winter" in v else "Summer" if "summer" in v else None
    return (y,se) if se else None
def rank(s):
    m=re.fullmatch(r"\s*=?\s*(\d+)(?:\.0+)?(?:\s*=|\s*T)?\s*",str(s or ""),re.I)
    return int(m.group(1)) if m and int(m.group(1))>0 else None
def audit(raw,src):
    f,r=read(raw)
    need=["id","name","year","season","noc","sport","event","medal"]
    fields={k:getfield(r.fieldnames,k) for k in need}
    if not all(fields.values()):raise ValueError("base schema mismatch: "+str(r.fieldnames))
    index=defaultdict(set); names=defaultdict(set); base_keys=set();base_editions=Counter()
    for row in r:
        x={k:row[v] for k,v in fields.items()}
        e=edition("",x["year"],x["season"])
        if not e:continue
        k=(*e,key(x["noc"]),core(x["name"]),key(x["sport"]),key(x["event"]))
        rec=(x["id"],*e,key(x["noc"]),key(x["sport"]),key(x["event"]),key(x["medal"]))
        if e[0]<=2022:
            index[k].add(rec);names[k[:4]].add(rec);base_keys.add(rec[:6]);base_editions[e]+=1
    f.close()
    f,r=read(src);fields=r.fieldnames
    c={k:getfield(fields,*v) for k,v in {
      "name":["athlete","athlete_name","name","used_name","as"],"edition":["edition","games"],"year":["year"],"season":["season","type"],"noc":["country_noc","noc","nation_code"],"sport":["sport","discipline"],"event":["event"],"rank":["pos","position","rank","place"],"result":["result","time","score"],"medal":["medal"],"team":["isTeamSport","team_event","is_team_sport"]
    }.items()}
    report={"source_columns":fields,"resolved_columns":c,"base_unique_athlete_events_through_2022":len(base_keys)}
    required=["name","noc","sport","event"]
    if any(not c[k] for k in required) or not (c["edition"] or (c["year"] and c["season"])):
        report["schema_error"]="required fields not found; no matching attempted";f.close();return report
    counts=Counter();by=defaultdict(Counter);matched_keys=set();rank_keys=set();result_keys=set();seen=defaultdict(set)
    for x in r:
        v=lambda k:x.get(c[k],"") if c[k] else ""
        counts["source_rows"]+=1
        e=edition(v("edition"),v("year"),v("season"))
        p=rank(v("rank"));res=not missing(v("result"));md=key(v("medal"))
        if p:counts["source_numeric_rank"]+=1
        if res:counts["source_nonempty_result"]+=1
        if not e:counts["unknown_edition"]+=1;continue
        year,season=e; b=by[f"{year} {season}"];b["source_rows"]+=1
        if p:b["source_numeric_rank"]+=1
        if res:b["source_nonempty_result"]+=1
        k=(*e,key(v("noc")),core(v("name")),key(v("sport")),key(v("event")))
        hits=index.get(k,set())
        if len(hits)!=1:
            label="ambiguous_event_match" if hits else "no_exact_event_match"
            counts[label]+=1;b[label]+=1
            if len(names.get(k[:4],set()))==1:counts["single_athlete_event_candidate_without_event_match"]+=1
            elif names.get(k[:4]):counts["name_noc_edition_match_only"]+=1
            continue
        rec=next(iter(hits));pk=rec[:6]
        if c["medal"] and md in ("gold","silver","bronze") and md!=rec[6]:
            counts["medal_conflict"]+=1;b["medal_conflict"]+=1;continue
        if c["medal"] and md not in ("gold","silver","bronze") and rec[6] in ("gold","silver","bronze"):
            counts["medal_conflict"]+=1;b["medal_conflict"]+=1;continue
        counts["exact_normalized_candidate_rows"]+=1;b["exact_normalized_candidate_rows"]+=1
        matched_keys.add(pk)
        if p:rank_keys.add(pk);b["candidate_rank_rows"]+=1
        if res:result_keys.add(pk);b["candidate_result_rows"]+=1
        seen[pk].add((p,str(v("result")).strip(),md))
    f.close()
    conflicts={k for k,s in seen.items() if len(s)>1}
    report.update(counts=dict(counts),unique_candidate_matches=len(matched_keys-conflicts),unique_candidates_with_rank=len(rank_keys-conflicts),unique_candidates_with_nonempty_result=len(result_keys-conflicts),unique_candidates_with_rank_or_result=len((rank_keys|result_keys)-conflicts),conflicting_duplicate_keys=len(conflicts),by_edition=dict(sorted(by.items())),limitations=["Exact normalized name, year, season, NOC, sport and event only; event vocabulary differences cause false negatives.","Name suffixes in parentheses stripped; candidates not independently verified identity links.","Nonempty result may be a time, score, status, team result or text; not a validated numerical performance.","No subtraction of existing supplement coverage; figures are potential gross matches, not new verified rows.","Both datasets share historical source ancestry; agreement is not independent validation.","No publication or source-row retention; legal basis for any substantial reuse requires separate review."])
    return report
def selftest():
    import tempfile
    with tempfile.TemporaryDirectory() as td:
        a=Path(td)/"a.csv";b=Path(td)/"b.csv"
        a.write_text("id,name,year,season,noc,sport,event,medal\n1,Test Name (alias),2020,Summer,SWE,Swimming,100 m,Gold\n2,Test B,2020,Summer,NOR,Swimming,100 m,\n",encoding="utf-8")
        b.write_text("edition,athlete,country_noc,sport,event,pos,result,medal\n2020 Summer Olympics,Test Name,SWE,Swimming,100 m,1,55.2,Gold\n2020 Summer Olympics,Test B,NOR,Swimming,100 m,2,57.3,\n2020 Summer Olympics,Test B,NOR,Swimming,200 m,2,58,\n",encoding="utf-8")
        x=audit(a,b);assert x["unique_candidates_with_rank_or_result"]==2 and x["counts"]["no_exact_event_match"]==1,x
    assert edition("", "1924.0", "Winter")== (1924,"Winter") and rank("5.0")==5
    print("AUDIT SELFTEST PASS")
if __name__=="__main__":
    p=argparse.ArgumentParser();p.add_argument("--selftest",action="store_true");p.add_argument("--base",type=Path);p.add_argument("--source",type=Path);p.add_argument("--report",type=Path);a=p.parse_args()
    if a.selftest:selftest()
    else:
        x=audit(a.base,a.source)
        x["sha256"]={k:hashlib.sha256(v.read_bytes()).hexdigest() for k,v in (("base",a.base),("source",a.source))}
        a.report.write_text(json.dumps(x,indent=2,ensure_ascii=False)+"\n",encoding="utf-8")
        print("AUDIT SUMMARY",json.dumps({k:v for k,v in x.items() if k!="by_edition"},ensure_ascii=False))
        if "schema_error" in x or x.get("counts",{}).get("unknown_edition",0)==x.get("counts",{}).get("source_rows",0):raise SystemExit(2)
