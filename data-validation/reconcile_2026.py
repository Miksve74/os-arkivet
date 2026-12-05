"""2026 explicit 116-event crosswalk. Both references must name a medal recipient."""
import collections as C,json,re
from pathlib import Path
from compare_sources import ROOT
from build_corrections import identity_index,names
from validate_medals import MEDALS
def norm(v):
    return " ".join(re.sub(r"(?<=\d),(?=\d{3}\b)","",v.casefold().replace("’","'").replace("×","x")).split())
def crosswalk():
    rows=json.loads((ROOT/"events_2026_crosswalk.json").read_text())
    assert len(rows)==116
    a={(norm(x["a_sport"]),norm(x["a_event"])):x for x in rows}
    b={norm(x["b_event"]):x for x in rows}
    u={(norm(x["sport"]),norm(x["upstream_event"])):x for x in rows}
    assert len(a)==len(b)==len(u)==116
    return a,b,u
def reconcile(athletes,A,B):
    from itertools import combinations
    a,b,event_index=crosswalk()
    u,exact,short=identity_index([r for r in athletes if r["year"]=="2026" and r["season"]=="Winter"])
    catalog={(norm(r["sport"]),norm(r["event"])) for rs in u.values() for r in rs}
    absent=set(event_index)-catalog
    assert not absent,("crosswalk upstream event missing",sorted(absent))
    stats=C.Counter();rejected=[]
    def maplist(refs,side):
        mapped=C.defaultdict(list);owners=C.defaultdict(set)
        for ref in refs:
            if ref["year"]!="2026" or ref["season"]!="Winter":continue
            if ref["medal"] not in MEDALS:continue
            ev=a.get((norm(ref["sport"]),norm(ref["event"]))) if side=="a" else b.get(norm(ref["event"]))
            if ev is None:
                stats[side+"_event_unmapped"]+=1
                rejected.append(dict(side=side,reason="unmapped_reference_event",**ref));continue
            ts=names(ref["name"]);base=(ref["year"],ref["season"],ref["noc"])
            if not ref["noc"] or len(ts)<2:
                stats[side+"_identity_missing"]+=1;rejected.append(dict(side=side,reason="missing_identity",**ref));continue
            ids=exact[(*base,ts)]
            if not ids and all(len(t)>1 for t in ts):
                pool=set().union(*(short[(*base,pair)] for pair in set(combinations(ts,2))))
                ids={k for k in pool if any(r["sport"]==ev["sport"] and r["event"]==ev["upstream_event"] and abs(len(ts)-len(names(r["name"])))<=3 and (C.Counter(ts)<=C.Counter(names(r["name"])) or C.Counter(names(r["name"]))<=C.Counter(ts)) for r in u[k])}
            if len(ids)!=1:
                stats[side+"_identity_unmatched"]+=1;rejected.append(dict(side=side,reason="unmatched_or_ambiguous_identity",**ref));continue
            k=next(iter(ids));key=(k,ev["sport"],ev["upstream_event"])
            owners[key].add(ref["ref_id"] or ref["name"])
            mapped[key].append(ref)
        valid={}
        for k,rs in mapped.items():
            if len(owners[k])==1 and len({(r["noc"],r["medal"]) for r in rs})==1:
                valid[k]=rs[0]
            else:stats[side+"_conflicting_reference"]+=1
        stats[side+"_mapped_awards"]=len(valid)
        return valid
    aa,bb=maplist(A,"a"),maplist(B,"b")
    result=[]
    for key in aa.keys()|bb.keys():
        x,y=aa.get(key),bb.get(key)
        k,sp,ev=key
        if x is None or y is None:
            stats["one_source_only"]+=1
            r=x or y
            rejected.append(dict(side="both",reason="one_source_only",id=k[2],**r));continue
        if (x["noc"],x["medal"])!=(y["noc"],y["medal"]):
            stats["reference_conflict"]+=1
            rejected.append(dict(side="both",reason="reference_conflict",id=k[2],**x));continue
        stats["two_source_agreement"]+=1
        ur=u[k];hits=[r for r in ur if r["sport"]==sp and r["event"]==ev]
        noc=x["noc"]
        if len(hits)>1:
            stats["ambiguous_original_rows"]+=1;continue
        if hits:
            r=hits[0]
            if r["noc"] and r["noc"]!=noc:
                stats["original_country_conflict"]+=1;continue
            if r["medal"]==x["medal"]:
                stats["already_correct"]+=1;continue
            if r["medal"]:
                stats["original_medal_conflict"]+=1;rejected.append(dict(side="both",reason="existing_medal_conflict",id=k[2],**x));continue
            action="update"
        else:
            anchors=[r for r in ur if r["sport"]==sp and r["noc"]==noc]
            if not anchors:
                stats["no_same_sport_anchor"]+=1;continue
            r=anchors[0];action="add"
        result.append(dict(id=k[2],name=r["name"],year=k[0],season=k[1],noc=noc,sport=sp,event=ev,medal=x["medal"],source="2026 two-source explicit event crosswalk",action=action))
        stats[action]+=1
    print("CROSSWALK_2026",json.dumps(dict(stats),sort_keys=True),flush=True)
    # Private audit report, no publication of reference data.
    out=Path("audit-output")
    if out.exists():
        (out/"crosswalk_2026_unresolved.json").write_text(json.dumps(rejected,ensure_ascii=False,indent=2),encoding="utf-8")
        (out/"crosswalk_2026_summary.json").write_text(json.dumps(dict(stats),indent=2),encoding="utf-8")
    return result
