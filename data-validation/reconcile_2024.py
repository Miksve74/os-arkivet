"""Explicit Paris event mappings, restricted to existing original event rows."""
import collections as C,json
from pathlib import Path
from compare_sources import ROOT
from build_corrections import identity_index,names
from reconcile_2026 import norm,recover_blank_country
from validate_medals import MEDALS
def reconcile_paris(athletes,A,B):
    u,exact,_=identity_index([r for r in athletes if r["year"]=="2024" and r["season"]=="Summer"])
    catalog={(r["sport"],r["event"]) for rs in u.values() for r in rs}
    rows=json.loads((ROOT/"events_2024_crosswalk.json").read_text())
    # Never invent a missing event or silently map a source to multiple events.
    rows=[r for r in rows if (r["sport"],r["upstream_event"]) in catalog]
    a={(norm(r["a_sport"]),norm(r["a_event"])):r for r in rows}
    b={(norm(r["b_sport"]),norm(r["b_event"])):r for r in rows}
    assert len(a)==len(b)==len(rows)
    all_names=C.defaultdict(set)
    for k,rs in u.items():
        for r in rs:all_names[k[0],k[1],names(r["name"])].add(k)
    stats=C.Counter()
    def mapped(refs,table,side):
        out=C.defaultdict(list)
        for ref in refs:
            if ref["year"]!="2024" or ref["season"]!="Summer" or ref["medal"] not in MEDALS:continue
            ev=table.get((norm(ref["sport"]),norm(ref["event"])))
            if ev is None:continue
            stats[side+"_event_mapped"]+=1
            ts=names(ref["name"])
            if len(ts)<2 or not ref["noc"]:continue
            ids=exact["2024","Summer",ref["noc"],ts]
            if not ids:
                k=recover_blank_country(ref,ev,u,all_names)
                if k:ids={k}
            if len(ids)!=1:continue
            k=next(iter(ids))
            out[k,ev["sport"],ev["upstream_event"]].append(ref)
        return {k:v[0] for k,v in out.items() if len({r["ref_id"] or r["name"] for r in v})==1 and len({(r["noc"],r["medal"]) for r in v})==1}
    aa,bb=mapped(A,a,"a"),mapped(B,b,"b")
    countries=C.defaultdict(set)
    for m in (aa,bb):
        for (k,sp,ev),r in m.items():countries[k].add(r["noc"])
    result=[]
    for key in aa.keys()&bb.keys():
        x,y=aa[key],bb[key]
        if (x["noc"],x["medal"])!=(y["noc"],y["medal"]):continue
        k,sp,ev=key;rs=u[k];noc=x["noc"]
        hits=[r for r in rs if r["sport"]==sp and r["event"]==ev]
        if len(hits)!=1:continue
        r=hits[0]
        if r["noc"] and r["noc"]!=noc:continue
        if r["medal"] and r["medal"]!=x["medal"]:continue
        recovery=not any(z["noc"] for z in rs)
        if recovery and (countries[k]!={noc} or names(x["name"])!=names(r["name"]) or names(y["name"])!=names(r["name"])):continue
        if r["medal"]==x["medal"] and r["noc"]:continue
        patch=dict(id=k[2],name=r["name"],year="2024",season="Summer",noc=noc,sport=sp,event=ev,medal=x["medal"],source="Paris two-source explicit event crosswalk",action="update")
        if recovery:patch["country_recovery"]=True;stats["country_recovery"]+=1
        result.append(patch)
    stats.update(events=len(rows),a_mapped_awards=len(aa),b_mapped_awards=len(bb),patches=len(result))
    print("CROSSWALK_2024",json.dumps(dict(stats),sort_keys=True),flush=True)
    return result
