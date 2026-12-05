"""Audit actual JS-corrected records and top 100 by individual medal count."""
import collections as C, json, pathlib, tempfile
from validate_medals import audit,read,download,write,MEDALS
from compare_sources import read_source,ROOT,OUT
from build_corrections import identity_index,map_refs,read_tokyo,read_analyt,TOKYO,ANALYT
def awards(rs):
    return C.Counter(x[3] for x in {(r["year"],r["season"],r["sport"]+"|"+r["event"],r["medal"]) for r in rs if r["medal"] in MEDALS})
def main():
    before=read(OUT/"athlete_events_through_2026.csv")
    after=json.loads((OUT/"corrected-athletes.json").read_text())
    nations=read(OUT/"medal_table_summary.csv")
    _,b=audit(before,nations,[]);ar,a=audit(after,nations,[])
    for k,rs in ar.items():a[k]=len(rs)
    br,_=audit(before,nations,[])
    for k,rs in br.items():b[k]=len(rs)
    summary={"before":b,"after":a}
    byid=C.defaultdict(list)
    for r in after:byid[r["id"]].append(r)
    ranked=sorted(byid,key=lambda i:(-sum(awards(byid[i]).values()),-awards(byid[i])["Gold"],i))[:100]
    top=set(ranked);u,exact,short=identity_index(after)
    reports=[];comparison={}
    sources={x["id"]:x["url"] for x in json.loads((ROOT/"sources.json").read_text())}
    with tempfile.TemporaryDirectory() as d:
        path=pathlib.Path(d)/"ref.csv"
        for ident,url in [*sources.items(),("tokyo",TOKYO),("olympanalyt",ANALYT)]:
            download(url,path)
            refs=list(read_tokyo(path,nations) if ident=="tokyo" else read_analyt(path) if ident=="olympanalyt" else read_source(ident,path,nations))
            assert refs,"empty "+ident
            mapped,stats=map_refs(refs,u,exact,short)
            comparison[ident]=dict(stats)
            deficits=excess=equal=0
            for k,rs in mapped.items():
                act=awards(u[k]);exp=awards(rs)
                df=sum((exp-act).values());ex=sum((act-exp).values())
                deficits+=df;excess+=ex;equal+=int(act==exp)
                if k[2] in top:
                    reports.append(dict(id=k[2],name=u[k][0]["name"],source=ident,year=k[0],season=k[1],**{"actual_"+m.lower():act[m] for m in MEDALS},**{"reference_"+m.lower():exp[m] for m in MEDALS},deficit=df,excess=ex))
            comparison[ident].update(deficit=deficits,excess=excess,equal_athlete_editions=equal)
    lookup=C.defaultdict(list)
    for r in reports:lookup[r["id"]].append(r)
    rows=[]
    for i in ranked:
        c=awards(byid[i]);rr=lookup[i];ed={(r["year"],r["season"]) for r in byid[i] if r["medal"] in MEDALS};checked={(r["year"],r["season"]) for r in rr}
        # Discrepancies in any source remain visible, never averaged away.
        rows.append(dict(rank=len(rows)+1,id=i,name=byid[i][0]["name"],gold=c["Gold"],silver=c["Silver"],bronze=c["Bronze"],total=sum(c.values()),medal_editions=len(ed),compared_medal_editions=len(ed&checked),source_comparisons=len(rr),discrepancies=sum(bool(r["deficit"] or r["excess"]) for r in rr),status="unmatched" if not rr else "discrepancy" if any(r["deficit"] or r["excess"] for r in rr) else "partial_coverage" if not ed<=checked else "matched_counts_agree"))
    summary["post_correction_reference_comparisons"]=comparison
    summary["top100_status"]=dict(C.Counter(r["status"] for r in rows))
    summary["restored_event_rows"]=len(after)-len(before)
    summary["note"]="Reference comparisons overlap and may be incomplete; discrepancies are not confirmed missing medals."
    for file,items in [("top100",rows),("top100_reference_detail",reports),("corrected_national_gaps",ar["national_gaps"]),("corrected_duplicate_awards",ar["duplicate_awards"])]:
        write(OUT/(file+".csv"),items,list(dict.fromkeys(k for r in items for k in r)) or ["no_findings"])
    (OUT/"post_correction_summary.json").write_text(json.dumps(summary,ensure_ascii=False,indent=2))
    print("POST_CORRECTION",json.dumps(summary,ensure_ascii=False))
    print("TOP100",json.dumps(rows[:10],ensure_ascii=False))
if __name__=="__main__":main()
