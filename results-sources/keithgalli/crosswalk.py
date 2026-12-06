#!/usr/bin/env python3
"""Internal event-label crosswalk discovery. Outputs mappings, not source athlete records."""
import argparse,csv,hashlib,json,re,tempfile
from collections import Counter,defaultdict
from pathlib import Path
from audit import key,core,edition,rank,getfield,missing

def load(path,source):
    with open(path,encoding="utf-8-sig",newline="") as f:
        reader=csv.DictReader(f)
        aliases={"id":("athlete_id",) if source else ("id",),
                 "name":("as","athlete_name") if source else ("name",),
                 "year":("year",),"season":("type","season") if source else ("season",),
                 "noc":("noc",),"sport":("discipline","sport") if source else ("sport",),
                 "event":("event",),"medal":("medal",)}
        cols={k:getfield(reader.fieldnames,*v) for k,v in aliases.items()}
        if not all(cols.values()):raise ValueError("unmapped schema: "+str(cols))
        p=getfield(reader.fieldnames,"place","pos") if source else None
        rows=[];skipped=0
        for row in reader:
            x={k:str(row[v] or "").strip() for k,v in cols.items()}
            e=edition("",x["year"],x["season"])
            if not e or e[0]>2022 or any(missing(x[k]) for k in ("id","name","noc","sport","event")):
                skipped+=1;continue
            aid=x["id"]
            if re.fullmatch(r"\d+\.0+",aid):aid=aid.split(".")[0]
            m=key(x["medal"]);m=m if m in ("gold","silver","bronze") else ""
            rows.append((e,key(x["noc"]),core(x["name"]),aid,x["sport"],x["event"],m,rank(row.get(p)) if p else None))
        return rows,skipped

def identity(rows):
    out=defaultdict(set)
    for e,noc,name,aid,*_ in rows:
        if name:out[(e,noc,name)].add(aid)
    return out

def link(base,src):
    bi,si=identity(base),identity(src)
    forward=defaultdict(set);reverse=defaultdict(set)
    for k in bi.keys()&si.keys():
        if len(bi[k])==len(si[k])==1:
            e,noc,_=k;b=(e,noc,next(iter(bi[k])));s=(e,noc,next(iter(si[k])))
            forward[s].add(b);reverse[b].add(s)
    links={s:next(iter(v)) for s,v in forward.items() if len(v)==1 and len(reverse[next(iter(v))])==1}
    return links,{"unique_mutual_identity_candidates":len(links),"ambiguous_source_identities":sum(len(v)!=1 for v in forward.values()),"ambiguous_target_identities":sum(len(v)!=1 for v in reverse.values()),"shared_name_keys":len(bi.keys()&si.keys())}

def group(r):return (*r[0],r[4],r[5])
def person(r):return (r[0],r[1],r[3])
def holdout(p):
    return int(hashlib.sha256(repr(p).encode()).hexdigest()[:8],16)%5==0
def label(g):
    return {"year":g[0],"season":g[1],"sport":g[2],"event":g[3]}
def semantic(g):
    s=g[3].casefold().replace("’","'")
    sex="mixed" if re.search(r"\bmixed\b",s) else "women" if re.search(r"\b(?:women|female|ladies|woman)\b",s) else "men" if re.search(r"\b(?:men|male|man)\b",s) else ""
    # Only explicit distances/weights; avoid guessing about class numbers.
    s=re.sub(r"(?<=\d)[, ](?=\d{3}\b)","",s)
    nums=set()
    for m in re.finditer(r"(\d+(?:\.\d+)?)\s*(kilomet(?:re|er)s?|km|met(?:re|er)s?|m|kilograms?|kg)\b",s):
        v=float(m.group(1));u=m.group(2)
        nums.add(("kg" if u.startswith("kilo") and "gram" in u or u=="kg" else "m",v*1000 if u=="km" or u.startswith("kilomet") else v))
    return sex,nums
def compatible(a,b):
    sa,na=semantic(a);sb,nb=semantic(b)
    return not(sa and sb and sa!=sb) and not(na and nb and na!=nb)

def infer(base,src,links):
    bg=defaultdict(set);sg=defaultdict(set);tot_b=defaultdict(set);tot_s=defaultdict(set)
    known=set(links.values())
    for r in base:
        p=person(r);g=group(r);tot_b[g].add(p)
        if p in known:bg[g].add(p)
    for r in src:
        p=person(r);g=group(r);tot_s[g].add(p)
        if p in links:sg[g].add(links[p])
    inv=defaultdict(set)
    for g,ps in bg.items():
        for p in ps:
            if not holdout(p):inv[p].add(g)
    options={};rev=defaultdict(list)
    for g in tot_s:
        train={p for p in sg[g] if not holdout(p)}
        votes=Counter(t for p in train for t in inv[p] if t[:2]==g[:2])
        cand=[]
        for t,n in votes.items():
            nt=sum(not holdout(p) for p in bg[t])
            precision=n/len(train);recall=n/nt;score=2*n/(len(train)+nt)
            entry=(score,n,t,precision,recall)
            cand.append(entry);rev[t].append((score,n,g))
        options[g]=sorted(cand,reverse=True)
    for t in rev:rev[t].sort(reverse=True)
    high={};items=[];status=Counter()
    for g in sorted(tot_s):
        candidates=options[g]
        item={"source":label(g),"source_participants":len(tot_s[g]),"linked_identity_count":len(sg[g]),"status":"review","reasons":[]}
        if not candidates:
            item["reasons"]=["no_training_overlap"];status["no_training_overlap"]+=1;items.append(item);continue
        score,n,t,precision,recall=candidates[0]
        margin=score-(candidates[1][0] if len(candidates)>1 else 0)
        backward=rev[t];reverse_margin=score-(backward[1][0] if len(backward)>1 else 0)
        sv={p for p in sg[g] if holdout(p)};tv={p for p in bg[t] if holdout(p)};hv=len(sv&tv)
        hscore=2*hv/(len(sv)+len(tv)) if sv or tv else 0
        item.update(target=label(t),target_participants=len(tot_b[t]),train_overlap=n,train_precision=round(precision,4),train_recall=round(recall,4),train_f1=round(score,4),margin=round(margin,4),reverse_margin=round(reverse_margin,4),holdout_source=len(sv),holdout_target=len(tv),holdout_overlap=hv,holdout_f1=round(hscore,4))
        item["alternatives"]=[{"target":label(x[2]),"train_f1":round(x[0],4),"train_overlap":x[1]} for x in candidates[1:4]]
        reasons=item["reasons"]
        if n<3:reasons.append("too_few_training_anchors")
        if min(precision,recall)<.85:reasons.append("weak_participant_overlap")
        if margin<.12 or backward[0][2]!=g or reverse_margin<.12:reasons.append("ambiguous_or_nonmutual_event")
        if hv<1 or hscore<.8:reasons.append("insufficient_holdout_agreement")
        if not compatible(g,t):reasons.append("explicit_label_conflict")
        if not reasons:
            high[g]=t;item["status"]="strong_candidate"
        status[item["status"]]+=1;items.append(item)
    return high,items,dict(status)

def evaluate(base,src,links,maps):
    b=defaultdict(set)
    for r in base:b[(group(r),person(r))].add(r[6])
    matches=defaultdict(set);counts=Counter();by=defaultdict(Counter)
    for r in src:
        g=group(r);p=person(r);place=r[7];edition_name=f"{g[0]} {g[1]}"
        counts["eligible_source_rows"]+=1;by[edition_name]["source_rows"]+=1
        if not place:continue
        counts["source_rank_rows"]+=1
        if g not in maps:counts["event_not_strong_candidate"]+=1;continue
        if p not in links:counts["identity_not_linked"]+=1;continue
        k=(maps[g],links[p]);medals=b.get(k,set())
        if len(medals)!=1:counts["target_event_missing_or_conflicting"]+=1;continue
        if r[6] not in medals:counts["medal_conflict"]+=1;continue
        matches[k].add(place);counts["candidate_rank_rows"]+=1
    conflicts=sum(len(v)!=1 for v in matches.values())
    for (g,p),v in matches.items():
        if len(v)==1:by[f"{g[0]} {g[1]}"]["unique_rank_candidates"]+=1
    counts["unique_rank_candidates"]=len(matches)-conflicts;counts["conflicting_rank_keys"]=conflicts
    return dict(counts),{k:dict(v) for k,v in sorted(by.items())}

def build(base,src):
    b,bs=load(base,False);s,ss=load(src,True);links,ids=link(b,s);maps,items,status=infer(b,s,links);counts,by=evaluate(b,s,links,maps)
    report={"schema":1,"status":"internal_candidate_crosswalk_not_approved","inputs":{"base_sha256":hashlib.sha256(base.read_bytes()).hexdigest(),"source_sha256":hashlib.sha256(src.read_bytes()).hexdigest()},"summary":{"base_rows_eligible":len(b),"source_rows_eligible":len(s),"base_rows_skipped":bs,"source_rows_skipped":ss,**ids,"event_groups":len(items),"strong_event_candidates":len(maps),"event_status":status,**counts},"by_edition":by,"event_crosswalk":items,"limitations":["Candidate matches use mutually unique accent/punctuation-normalized names and edition/NOC, not independently verified person IDs.","Event mapping uses training participant overlap, mutual best matches, explicit label conflicts and deterministic held-out participants; similar events may still be confused.","No automatic promotion, public import, or athlete-level source records retained.","Counts are gross prospective rank matches, not independently verified new public results. Underlying database reuse rights require separate assessment."]}
    return report
def selftest():
    e=(2000,"Summer")
    def r(i,sport,event,medal="",place=None):
        return (e,"swe","name"+str(i),str(i),sport,event,medal,place)
    ids=list(range(1,81))
    b=[r(i,"Athletics","Men's 100 metres") for i in ids[:40]]+[r(i,"Athletics","Men's 200 metres") for i in ids[40:]]
    s=[r(i,"Track","100 m, Men",place=i) for i in ids[:40]]+[r(i,"Track","200 m, Men",place=i) for i in ids[40:]]
    l,_=link(b,s);m,items,_=infer(b,s,l)
    assert len(m)==2 and evaluate(b,s,l,m)[0]["unique_rank_candidates"]==80
    # identical fields for a different event are ambiguous
    b2=b+[r(i,"Athletics","Men's 400 metres") for i in ids[:40]]
    m2,_,_=infer(b2,s,l);assert len(m2)==1
    s2=[r(i,"Track","400 m, Men",place=i) for i in ids[:40]]
    m3,_,_=infer(b,s2,l);assert not m3
    assert not compatible((2000,"Summer","Track","100 m, Women"),(2000,"Summer","Athletics","Men's 100 metres"))
    assert not compatible((2000,"Summer","Track","200 m, Men"),(2000,"Summer","Athletics","Men's 100 metres"))
    # ambiguity of a name within an edition/NOC blocks identity linkage
    br=b+[ (e,"swe","name1","999","Athletics","Men's 100 metres","",None)]
    l2,_=link(br,s);assert (e,"swe","1") not in l2
    print("CROSSWALK SELFTEST PASS")
if __name__=="__main__":
    a=argparse.ArgumentParser();a.add_argument("--selftest",action="store_true");a.add_argument("--base",type=Path);a.add_argument("--source",type=Path);a.add_argument("--out",type=Path);x=a.parse_args()
    if x.selftest:selftest()
    else:
        d=build(x.base,x.source);x.out.parent.mkdir(parents=True,exist_ok=True);x.out.write_text(json.dumps(d,ensure_ascii=False,indent=2)+"\n",encoding="utf-8")
        print("CROSSWALK SUMMARY",json.dumps(d["summary"],ensure_ascii=False))
        if not d["summary"]["strong_event_candidates"]:raise SystemExit(2)
