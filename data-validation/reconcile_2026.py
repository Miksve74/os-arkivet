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
def alternate_name(v):
    # Secondary transliteration only, never used to override an exact match.
    # Preserve complete name tokens; no edit distance or initials.
    return tuple(sorted(t.replace("ue","u").replace("aa","a") for t in names(v)))
def alternate_index(u):
    idx=C.defaultdict(set)
    for k,rs in u.items():
        nocs={r["noc"] for r in rs if r["noc"]}
        if len(nocs)!=1:continue
        noc=next(iter(nocs))
        for r in rs:
            ts=alternate_name(r["name"])
            if len(ts)>=2 and all(len(t)>1 for t in ts):
                idx[k[0],k[1],noc,ts].add(k)
    return idx
def alternate_match(ref,ev,u,idx):
    ts=alternate_name(ref["name"])
    if len(ts)<2 or any(len(t)<2 for t in ts):return set()
    ids=idx[ref["year"],ref["season"],ref["noc"],ts]
    # Require unique identity before event filtering; do not resolve a
    # name collision by guessing from medal eligibility.
    if len(ids)!=1:return set()
    k=next(iter(ids))
    hits=[r for r in u[k] if r["sport"]==ev["sport"] and r["event"]==ev["upstream_event"]]
    return {k} if len(hits)==1 else set()
def compact_korean(v):
    from itertools import permutations
    ts=names(v)
    if not 2<=len(ts)<=4 or any(len(t)<2 for t in ts):return set()
    return {"".join(p) for p in permutations(ts)}
def korean_index(u):
    idx=C.defaultdict(set)
    for k,rs in u.items():
        nocs={r["noc"] for r in rs if r["noc"]}
        if nocs!={"KOR"}:continue
        for r in rs:
            for sig in compact_korean(r["name"]):idx[k[0],k[1],sig].add(k)
    return idx
def korean_match(ref,ev,u,idx):
    if ref["noc"]!="KOR":return set()
    ids=set().union(*(idx[ref["year"],ref["season"],s] for s in compact_korean(ref["name"])))
    if len(ids)!=1:return set()
    k=next(iter(ids))
    return {k} if sum(r["sport"]==ev["sport"] and r["event"]==ev["upstream_event"] for r in u[k])==1 else set()
def recover_blank_country(ref,ev,u,all_names):
    # Only a complete exact normalized name, unique across the entire edition.
    # No alias matching for country recovery, no new people or participation rows.
    ts=names(ref["name"])
    ids=all_names[ref["year"],ref["season"],ts]
    if len(ts)<2 or len(ids)!=1:return None
    k=next(iter(ids));rs=u[k]
    if any(r["noc"] for r in rs):return None
    hits=[r for r in rs if r["sport"]==ev["sport"] and r["event"]==ev["upstream_event"]]
    return k if len(hits)==1 else None
def reconcile(athletes,A,B):
    from itertools import combinations
    a,b,event_index=crosswalk()
    u,exact,short=identity_index([r for r in athletes if r["year"]=="2026" and r["season"]=="Winter"])
    catalog={(norm(r["sport"]),norm(r["event"])) for rs in u.values() for r in rs}
    absent=set(event_index)-catalog
    assert not absent,("crosswalk upstream event missing",sorted(absent))
    alt=alternate_index(u)
    kor=korean_index(u)
    all_names=C.defaultdict(set)
    for k,rs in u.items():
        for r in rs:all_names[k[0],k[1],names(r['name'])].add(k)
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
            if not ids:
                ids=alternate_match(ref,ev,u,alt)
                if ids:stats[side+"_alternate_transliteration"]+=1
            if not ids:
                ids=korean_match(ref,ev,u,kor)
                if ids:stats[side+"_korean_name_match"]+=1
            if not ids:
                recovered=recover_blank_country(ref,ev,u,all_names)
                if recovered is not None:ids={recovered};stats[side+"_blank_country_matched"]+=1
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
    reference_countries=C.defaultdict(set)
    for mapped in (aa,bb):
        for (k,sp,ev),r in mapped.items():reference_countries[k].add(r['noc'])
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
        recovery=not any(r["noc"] for r in ur)
        if recovery and (reference_countries[k]!={noc} or len(hits)!=1 or names(x["name"])!=names(hits[0]["name"]) or names(y["name"])!=names(hits[0]["name"])):
            stats["blank_country_conflict_or_missing_anchor"]+=1;continue
        if len(hits)>1:
            stats["ambiguous_original_rows"]+=1;continue
        if hits:
            r=hits[0]
            if r["noc"] and r["noc"]!=noc:
                stats["original_country_conflict"]+=1;continue
            if r["medal"]==x["medal"] and not recovery:
                stats["already_correct"]+=1;continue
            if r["medal"] and r["medal"]!=x["medal"]:
                stats["original_medal_conflict"]+=1;rejected.append(dict(side="both",reason="existing_medal_conflict",id=k[2],**x));continue
            action="update"
        else:
            anchors=[r for r in ur if r["sport"]==sp and r["noc"]==noc]
            if not anchors:
                stats["no_same_sport_anchor"]+=1;continue
            r=anchors[0];action="add"
        result.append(dict(id=k[2],name=r["name"],year=k[0],season=k[1],noc=noc,sport=sp,event=ev,medal=x["medal"],source="2026 two-source explicit event crosswalk",action=action))
        if recovery:
            result[-1]["country_recovery"]=True
            stats["country_recovery"]+=1
        stats[action]+=1
    print("CROSSWALK_2026",json.dumps(dict(stats),sort_keys=True),flush=True)
    # Private audit report, no publication of reference data.
    out=Path("audit-output")
    if out.exists():
        (out/"crosswalk_2026_unresolved.json").write_text(json.dumps(rejected,ensure_ascii=False,indent=2),encoding="utf-8")
        (out/"crosswalk_2026_summary.json").write_text(json.dumps(dict(stats),indent=2),encoding="utf-8")
    return result
