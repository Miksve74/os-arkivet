"""v1.3: match whole medal events by recipient rosters, then propose exact row changes."""
import collections as C, json, re
from compare_sources import read_source, tokens, OUT, ROOT
from ledger_2026 import groups,keyindex,lookup,folded
from validate_medals import read,write,download,MEDALS
def discipline(v):
    t=" ".join(tokens(v))
    aliases={"skiing cross country":"country cross skiing","cross country skiing":"country cross skiing","skating speed":"skating speed","short speed skating track":"short speed skating track","short skating speed track":"short speed skating track","bobsled":"bobsleigh","nordic combined":"combined nordic"}
    return aliases.get(t,t)
def eventkey(v,sp):
    v=v.casefold().replace("’","'").replace("×"," x ")
    v=re.sub(r"^.*? at the 2026 winter olympics\s*[–—-]\s*","",v)
    v=re.sub(r"\(olympic\)","",v)
    v=re.sub(r"\bmen's\b","men",v);v=re.sub(r"\bwomen's\b","women",v)
    v=re.sub(r"\bkilomet(?:re|er)s?\b","km",v)
    v=re.sub(r"\bmet(?:re|er)s?\b","m",v)
    v=re.sub(r"(\d)(km|m)\b",r"\1 \2",v)
    v=re.sub(r"\bclassical\b","classic",v);v=re.sub(r"\bfreestyle\b","free",v)
    v=re.sub(r"\b(\d)\s*x\s*(\d)",r"\1 x \2",v)
    a=list(tokens(v))
    # Keep gender, distances, relay/team qualifiers. Never equate sprint and team sprint.
    for t in tokens(sp):
        if t in a:a.remove(t)
    return tuple(a)
def skiing_key(event):
    a=set(tokens(event))
    if "women" in a or "female" in a:g="women"
    elif "men" in a or "male" in a:g="men"
    else:return None
    if "mixed" in a:return None
    if "relay" in a:return g,"relay"
    if "sprint" in a:return g,"team sprint" if "team" in a else "sprint"
    return None
def compatible(ref,up):
    if discipline(ref["sport"])!=discipline(up["sport"]):return False
    if eventkey(ref["event"],ref["sport"])==eventkey(up["event"],up["sport"]):return True
    if discipline(ref["sport"])=="country cross skiing":
        k=skiing_key(ref["event"]);return k is not None and k==skiing_key(up["event"])
    return False
def audit(athletes,a,b):
    A=groups(a);B=groups(b);ia=keyindex(A);ib=keyindex(B)
    U=C.defaultdict(list)
    for r in athletes:
        if r["year"]=="2026" and r["season"]=="Winter" and r["id"]:U[r["id"]].append(r)
    # Anchor identity using known country in at least one row. Missing country
    # on a different row is acceptable only after this identity is established.
    Uc={(noc,id):rs for id,rs in U.items() for noc in {r["noc"] for r in rs if r["noc"]} if all(not r["noc"] or r["noc"]==noc for r in rs)}
    iu=keyindex(Uc)
    pair={};up={}
    for k,rs in A.items():
        noc=k[0];bs=lookup(rs,noc,ib)
        if len(bs)!=1:continue
        bk=next(iter(bs))
        if lookup(B[bk],noc,ia)!={k}:continue
        pair[k]=bk
        us=lookup(rs+B[bk],noc,iu)
        if len(us)==1:
            uk=next(iter(us))
            if lookup(Uc[uk],noc,ia)=={k} and lookup(Uc[uk],noc,ib)=={bk}:up[k]=uk
    reverse={v:k for k,v in pair.items()}
    def events(g,rev=None):
        out=C.defaultdict(dict)
        for k,rs in g.items():
            ident=rev.get(k) if rev is not None else k
            for r in rs:
                e=(r["sport"],r["event"])
                if ident is not None and (rev is not None or k in pair):
                    out[e][ident,r["medal"]]=r
                else:out.setdefault(e,{})
        return out
    ea,eb=events(A),events(B,reverse)
    # Exact equality of cross-source matched medal rosters, reciprocal uniqueness.
    # No mapping if two events happen to have identical recipients.
    sigA=C.defaultdict(list);sigB=C.defaultdict(list)
    for e,rs in ea.items():
        if len(rs)>=3:sigA[frozenset(rs)].append(e)
    for e,rs in eb.items():
        if len(rs)>=3:sigB[frozenset(rs)].append(e)
    eventmap={e[0]:sigB[k][0] for k,e in sigA.items() if len(e)==1 and len(sigB[k])==1 and discipline(e[0][0])==discipline(sigB[k][0][0])}
    # Map to upstream event with unique compatible label and participant anchors.
    proposals=[];unresolved=[];stats=C.Counter()
    for e,be in eventmap.items():
        rs=ea[e];stats["reference_events_agree"]+=1
        for (k,m),ref in rs.items():
            if k not in up:
                stats["unmatched_athlete_event"]+=1;continue
            uk=up[k];ur=Uc[uk]
            hits=[r for r in ur if compatible(ref,r)]
            if len(hits)!=1:
                unresolved.append({"id":uk[1],"name":ur[0]["name"],"reference_event":e[1],"other_reference_event":be[1],"medal":m,"reason":"no unique compatible upstream event","matches":len(hits)})
                stats["event_unresolved"]+=1;continue
            r=hits[0]
            if r["medal"]==m:stats["already_correct"]+=1;continue
            if r["medal"]:
                stats["existing_medal_conflict"]+=1;continue
            proposals.append({"id":uk[1],"name":r["name"],"year":"2026","season":"Winter","noc":uk[0],"sport":r["sport"],"event":r["event"],"medal":m,"source_a_event":e[1],"source_b_event":be[1],"reviewed":"false"})
    freq=C.Counter((r["id"],r["sport"],r["event"]) for r in proposals)
    clean=[r for r in proposals if freq[r["id"],r["sport"],r["event"]]==1]
    stats["duplicate_candidates_rejected"]=len(proposals)-len(clean);stats["event_candidates"]=len(clean);stats["candidate_athletes"]=len({r["id"] for r in clean})
    return clean,unresolved,dict(stats)
def main():
    athletes=read(OUT/"athlete_events_through_2026.csv");nations=read(OUT/"medal_table_summary.csv")
    sources={x["id"]:x for x in json.loads((ROOT/"sources.json").read_text())}
    refs={}
    for ident in ("winter2026","winter2026_wiki"):
        p=OUT/(ident+"-events.csv")
        try:
            download(sources[ident]["url"],p)
            refs[ident]=list(read_source(ident,p,nations))
        finally:p.unlink(missing_ok=True)
    candidates,unresolved,stats=audit(athletes,refs["winter2026"],refs["winter2026_wiki"])
    for r in candidates:
        r["source_a"]=sources["winter2026"]["url"];r["source_b"]=sources["winter2026_wiki"]["url"]
    for filename,rows in [("events_2026_candidates",candidates),("events_2026_unresolved",unresolved)]:
        (OUT/(filename+".json")).write_text(json.dumps(rows,ensure_ascii=False,indent=2),encoding="utf-8")
        write(OUT/(filename+".csv"),rows,list(dict.fromkeys(k for r in rows for k in r)) or ["no_findings"])
    (OUT/"events_2026_summary.json").write_text(json.dumps(stats,indent=2),encoding="utf-8")
    print("EVENT_LEDGER_2026",json.dumps(stats,sort_keys=True))
    for r in candidates:
        if r["id"]=="136452":print("KLAEBO_EVENT",json.dumps(r,ensure_ascii=False))
if __name__=="__main__":main()
