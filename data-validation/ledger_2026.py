"""2026 two-list athlete medal ledger. Internal audit only, no publication."""
import collections as C, json
from compare_sources import read_source, tokens, OUT, ROOT
from validate_medals import read, write, download, MEDALS
def folded(s):
    return tuple(sorted(t.replace("oe","o").replace("ae","a") for t in tokens(s)))
def sport(s):
    return tuple(t for t in tokens(s) if t not in ("and",))
def groups(rows):
    g=C.defaultdict(list)
    for r in rows:
        if r["noc"] and r["ref_id"] and r["name"]:g[r["noc"],r["ref_id"]].append(r)
    return g
def keyindex(g):
    idx=C.defaultdict(set)
    for k,rs in g.items():
        for r in rs:idx[k[0],folded(r["name"])].add(k)
    return idx
def tally(rs):
    # one medal per distinct event; references contain individual recipients
    return C.Counter(x[2] for x in {(sport(r["sport"]),tokens(r["event"]),r["medal"]) for r in rs if r["medal"] in MEDALS})
def lookup(rs,noc,idx):
    return set().union(*(idx[noc,folded(r["name"])] for r in rs))
def consensus(athletes,a,b):
    A=groups(a);B=groups(b);ia=keyindex(A);ib=keyindex(B)
    U=C.defaultdict(list)
    for r in athletes:
        if r["year"]=="2026" and r["season"]=="Winter" and r["id"] and r["noc"]:
            U[r["noc"],r["id"]].append(r)
    iu=keyindex(U)
    ledger=[];unresolved=[];stats=C.Counter()
    for k,rs in A.items():
        noc,refid=k
        base=dict(year="2026",season="Winter",noc=noc,name=rs[0]["name"],reference_id_a=refid)
        def flag(reason,**kw):
            stats[reason]+=1;unresolved.append({**base,"reason":reason,**kw})
        matches=lookup(rs,noc,ib)
        if len(matches)!=1:flag("reference_unmatched_or_ambiguous");continue
        bk=next(iter(matches));bs=B[bk]
        if lookup(bs,noc,ia)!={k}:flag("reference_not_reciprocal");continue
        x,y=tally(rs),tally(bs)
        if x!=y:flag("reference_totals_differ",a=dict(x),b=dict(y));continue
        stats["reference_totals_agree"]+=1
        stats["reference_awards_agree"]+=sum(x.values())
        us=lookup(rs+bs,noc,iu)
        if len(us)!=1:flag("upstream_unmatched_or_ambiguous");continue
        uk=next(iter(us));ur=U[uk]
        # Bidirectional uniqueness against both reference lists.
        if lookup(ur,noc,ia)!={k} or lookup(ur,noc,ib)!={bk}:
            flag("upstream_not_reciprocal");continue
        # Sport coverage safeguards identity: both reference sources must agree
        # on discipline-level medal totals and that discipline must be present
        # in the participant's record. No fuzzy guessing or new IDs.
        def discipline_counts(rows):
            return C.Counter((sport(r["sport"]),r["medal"]) for r in
                {(sport(r["sport"]),tokens(r["event"]),r["medal"]):r for r in rows if r["medal"] in MEDALS}.values())
        if discipline_counts(rs)!=discipline_counts(bs):
            flag("reference_discipline_disagrees");continue
        if not {sport(r["sport"]) for r in rs} <= {sport(r["sport"]) for r in ur}:
            flag("upstream_discipline_unmatched");continue
        old=tally(ur)
        if old-x:flag("upstream_medal_excess",id=uk[1],old=dict(old),new=dict(x));continue
        stats["matched_athletes"]+=1
        stats["matched_medals"]+=sum(x.values())
        missing=sum((x-old).values())
        if not missing:stats["already_equal"]+=1;continue
        stats["athletes_with_deficit"]+=1
        stats["additional_medals"]+=missing
        ledger.append({**base,"id":uk[1],"upstream_name":ur[0]["name"],"reference_id_b":bk[1],
                       **{m.lower():x[m] for m in MEDALS},**{"old_"+m.lower():old[m] for m in MEDALS},
                       "additional":missing,"source_a_events":[r["event"] for r in rs],
                       "source_b_events":[r["event"] for r in bs],"status":"two_source_totals_agree_unreviewed"})
    # Reject multiple entries for any single upstream athlete.
    freq=C.Counter(r["id"] for r in ledger)
    clean=[r for r in ledger if freq[r["id"]]==1]
    stats["duplicate_upstream_id_rejected"]=len(ledger)-len(clean)
    stats["ledger_athletes"]=len(clean);stats["ledger_additional_medals"]=sum(r["additional"] for r in clean)
    return clean,unresolved,dict(stats)
def main():
    athletes=read(OUT/"athlete_events_through_2026.csv");nations=read(OUT/"medal_table_summary.csv")
    sources={x["id"]:x for x in json.loads((ROOT/"sources.json").read_text())}
    refs={}
    for ident in ("winter2026","winter2026_wiki"):
        p=OUT/(ident+"-ledger.csv")
        try:
            download(sources[ident]["url"],p)
            refs[ident]=list(read_source(ident,p,nations))
            if not refs[ident]:raise ValueError("empty "+ident)
        finally:p.unlink(missing_ok=True)
    ledger,unresolved,stats=consensus(athletes,refs["winter2026"],refs["winter2026_wiki"])
    for r in ledger:
        r["source_a"]=sources["winter2026"]["url"];r["source_b"]=sources["winter2026_wiki"]["url"]
    for filename,rows in [("ledger_2026_candidates",ledger),("ledger_2026_unresolved",unresolved)]:
        (OUT/(filename+".json")).write_text(json.dumps(rows,ensure_ascii=False,indent=2),encoding="utf-8")
        write(OUT/(filename+".csv"),rows,list(dict.fromkeys(k for r in rows for k in r)) or ["no_findings"])
    (OUT/"ledger_2026_summary.json").write_text(json.dumps(stats,indent=2),encoding="utf-8")
    print("LEDGER_2026",json.dumps(stats,sort_keys=True))
    for r in ledger:
        if "klaebo" in r["name"].casefold():print("KLAEBO_LEDGER",json.dumps(r,ensure_ascii=False))
    for r in unresolved:
        if "klaebo" in r["name"].casefold():print("KLAEBO_UNRESOLVED",json.dumps(r,ensure_ascii=False))
if __name__=="__main__":main()
