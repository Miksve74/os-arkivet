#!/usr/bin/env python3
"""Private identity matching experiment. No athlete-level output or publication."""
import argparse, json, re, unicodedata
from collections import Counter, defaultdict
from pathlib import Path
from crosswalk import load, link, group, person, evaluate
from mass_validate import digest, gkey, registered, raw_counts, validate_event

def token_signature(name):
    s=unicodedata.normalize("NFKD",re.sub(r"\([^)]*\)","",name)).casefold()
    s="".join(c for c in s if not unicodedata.combining(c))
    ts=re.findall(r"[^\W\d_]+",s,re.UNICODE)
    if len(ts)<2 or any(len(t)<2 for t in ts):return ()
    return tuple(sorted(ts))

def names(path,source):
    import csv
    from audit import edition, getfield, missing
    d=defaultdict(set)
    with path.open(encoding="utf-8-sig",newline="") as f:
        r=csv.DictReader(f);fs=r.fieldnames
        cols={k:getfield(fs,*v) for k,v in {"id":["athlete_id"] if source else ["id"],"name":["as","athlete_name"] if source else ["name"],"noc":["noc"],"year":["year"],"season":["type","season"] if source else ["season"]}.items()}
        if not all(cols.values()):raise ValueError("name input schema")
        for r0 in r:
            x={k:str(r0[v] or "").strip() for k,v in cols.items()}
            e=edition("",x["year"],x["season"])
            if not e or e[0]>2022 or any(missing(x[k]) for k in ("id","name","noc")):continue
            aid=x["id"];aid=aid.split(".")[0] if re.fullmatch(r"\d+\.0+",aid) else aid
            from audit import key
            sig=token_signature(x["name"])
            if sig:d[(e,key(x["noc"]),aid)].add(sig)
    return d

def extend(b,s,initial,maps,bn,sn):
    # Existing exact-name anchors must map IDs mutually and unambiguously
    # across all observed editions. Numeric IDs from separate sources
    # are never assumed equal.
    f=defaultdict(set);r=defaultdict(set)
    for p,q in initial.items():
        f[p[2]].add(q[2]);r[q[2]].add(p[2])
    stable={p:next(iter(qs)) for p,qs in f.items() if len(qs)==1 and len(r[next(iter(qs))])==1}
    bg=defaultdict(set);sg=defaultdict(set)
    for x in b:bg[group(x)].add(person(x))
    for x in s:sg[group(x)].add(person(x))
    occupied=set(initial.values());votes=defaultdict(set);why=defaultdict(set)
    for a,t in maps.items():
        # All proposed matches have independently matched event labels and
        # shared edition/NOC. Event maps themselves remain hypotheses.
        by_noc=defaultdict(list);by_sig=defaultdict(set)
        for q in bg[t]:
            by_noc[q[1]].append(q)
            for sig in bn.get(q,()):by_sig[(q[1],sig)].add(q)
        for p in sg[a]:
            if p in initial:continue
            cand=defaultdict(set)
            if p[2] in stable:
                for q in by_noc[p[1]]:
                    if q[2]==stable[p[2]]:
                        cand[q].add("stable_cross_edition_anchor")
            for sig in sn.get(p,()):
                for q in by_sig[(p[1],sig)]:
                    # Do not override contradictory already anchored IDs.
                    if p[2] in stable and stable[p[2]]!=q[2]:continue
                    if q[2] in r and p[2] not in r[q[2]]:continue
                    cand[q].add("exact_token_reordering")
            for q,reason in cand.items():
                votes[p].add(q);why[(p,q)].update(reason)
    reverse=defaultdict(set)
    for p,qs in votes.items():
        for q in qs:reverse[q].add(p)
    out=dict(initial);stats=Counter()
    for p,qs in votes.items():
        if len(qs)!=1:stats["ambiguous_source"]+=1;continue
        q=next(iter(qs))
        if q in occupied or len(reverse[q])!=1:stats["occupied_or_ambiguous_target"]+=1;continue
        out[p]=q;stats["new_identity_candidates"]+=1
        for reason in why[(p,q)]:stats[reason]+=1
    stats["stable_global_id_anchors"]=len(stable)
    return out,dict(stats)

def run(base,source,crosswalk,root):
    cw=json.loads(crosswalk.read_text(encoding="utf-8"))
    if cw["inputs"]!={"base_sha256":digest(base),"source_sha256":digest(source)}:raise ValueError("input hashes differ")
    b,_=load(base,False);s,_=load(source,True);initial,_=link(b,s)
    maps={gkey(x["source"]):gkey(x["target"]) for x in cw["event_crosswalk"] if x["status"]=="strong_candidate"}
    out,stats=extend(b,s,initial,maps,names(base,False),names(source,True))
    before,_=evaluate(b,s,initial,maps);after,by=evaluate(b,s,out,maps)
    bg=defaultdict(list);sg=defaultdict(list)
    for x in b:bg[group(x)].append(x)
    for x in s:sg[group(x)].append(x)
    sc=raw_counts(source,True);bc=raw_counts(base,False);existing=registered(root)
    good=[];reasons=Counter()
    for a,t in maps.items():
        issues=validate_event(a,t,sg[a],bg[t],out,sc[a],bc[t],existing)
        if issues:reasons.update(issues)
        else:
            good.append({"year":t[0],"season":t[1],"sport":t[2],"event":t[3],"rows":len(sg[a])})
    report={"schema":1,"status":"candidate_identity_experiment_only","publication_authorized":False,"inputs":cw["inputs"],"summary":{**stats,"prior_identities":len(initial),"extended_identities":len(out),"prior_rank_candidates":before["unique_rank_candidates"],"extended_rank_candidates":after["unique_rank_candidates"],"additional_rank_candidates":after["unique_rank_candidates"]-before["unique_rank_candidates"],"structural_pass_events_excluding_registered":len(good),"structural_pass_rows_excluding_registered":sum(x["rows"] for x in good),"held_reasons":dict(reasons)},"by_edition":by,"structural_event_queue":sorted(good,key=lambda x:(-x["year"],x["sport"],x["event"])),"limitations":["New identity links are hypotheses. Token reordering can conflate different people. Cross-edition stable IDs are inferred from prior exact matches, not independently verified.","Event hypotheses and shared-source agreement do not establish historic accuracy. No individual names, IDs, ranks or row-level data saved. No production import. No bulk reuse authorization."]}
    return report

def selftest():
    e=(2000,"Summer");e2=(2004,"Summer");a=(*e2,"Track","100m");t=(*e2,"Athletics","100m")
    def row(p,g):return (p[0],p[1],"name",p[2],g[2],g[3],"",1)
    p=(e2,"swe","s1");q=(e2,"swe","b1");p2=(e2,"swe","s2");q2=(e2,"swe","b2")
    old={(e,"swe","s1"):(e,"swe","b1")}
    sig=token_signature("Áda Khan")
    assert sig==token_signature("Khan Ada")
    assert not token_signature("A Khan")
    x,stats=extend([row(q,t),row(q2,t)],[row(p,a),row(p2,a)],old,{a:t},{q2:{sig}},{p2:{sig}})
    assert x[p]==q and x[p2]==q2 and stats["new_identity_candidates"]==2
    x,_=extend([row(q,t),row(q2,t)],[row(p2,a)],old,{a:t},{q:{sig},q2:{sig}},{p2:{sig}})
    assert x[p2]==q2 # q is already globally anchored to a different source
    x,_=extend([row(q,t),row(q2,t)],[row(p2,a)],{}, {a:t},{q:{sig},q2:{sig}},{p2:{sig}})
    assert p2 not in x
    print("IDENTITY EXTENSION SELFTEST PASS")
if __name__=="__main__":
    p=argparse.ArgumentParser();p.add_argument("--selftest",action="store_true");p.add_argument("--base",type=Path);p.add_argument("--source",type=Path);p.add_argument("--crosswalk",type=Path);p.add_argument("--out",type=Path);p.add_argument("--root",type=Path,default=Path("."));a=p.parse_args()
    if a.selftest:selftest()
    else:
        d=run(a.base,a.source,a.crosswalk,a.root);a.out.parent.mkdir(parents=True,exist_ok=True);a.out.write_text(json.dumps(d,ensure_ascii=False,indent=2)+"\n",encoding="utf-8");print("IDENTITY EXTENSION SUMMARY",json.dumps(d["summary"],ensure_ascii=False))
