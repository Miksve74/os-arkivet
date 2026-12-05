"""v1.1: cross-source comparison, read-only. No automatic corrections."""
import collections as C, csv, json, pathlib, re, unicodedata, hashlib
from validate_medals import download,read,write,MEDALS
ROOT=pathlib.Path(__file__).parent
OUT=pathlib.Path("audit-output")
def tokens(v):
    v=v.casefold().translate(str.maketrans({"æ":"ae","ø":"o","ł":"l","đ":"d","ð":"d","þ":"th","ı":"i","œ":"oe"}))
    v=unicodedata.normalize("NFKD",v)
    return tuple(sorted(re.findall(r"[a-z0-9]+","".join(c for c in v if not unicodedata.combining(c)))))
def namekey(v):return tokens(v)
def year(v):return str(int(float(v)))
def medal(v):return v.strip().split()[0].title() if v.strip() else ""
# Explicit delegation aliases, only for the 2026 edition and only when
# that NOC actually exists in the original medal table.
COUNTRY_ALIASES_2026={"South Korea":"KOR","United Kingdom":"GBR","Czech Republic":"CZE"}
def country_index_2026(nations):
    country=C.defaultdict(set)
    valid=set()
    for r in nations:
        if r["year"]=="2026" and r["season"]=="Winter":
            country[tokens(r["country"])].add(r["noc"]);valid.add(r["noc"])
    for label,noc in COUNTRY_ALIASES_2026.items():
        if noc in valid:country[tokens(label)].add(noc)
    return country
def read_source(kind,path,nations):
    country=country_index_2026(nations)
    with open(path,encoding="utf-8-sig",newline="") as f:
        for r in csv.DictReader(f):
            if kind=="history":
                m=medal(r["medal"])
                if m not in MEDALS:continue
                try:y=year(r["year"])
                except (ValueError,TypeError):continue
                if int(y)>2022:continue
                a=(y,r["type"],r["noc"],r["as"],r["athlete_id"],r["discipline"],r["event"],m)
            elif kind=="paris":
                m=medal(r["medal_type"])
                if m not in MEDALS or r.get("is_medallist","").lower()=="false":continue
                a=("2024","Summer",r["country_code"],r["name"],r["code_athlete"],r["discipline"],r["event"],m)
            elif kind=="winter2026":
                m=medal(r["medal"])
                if m not in MEDALS:continue
                a=("2026","Winter",r["country_code"],r["name"],r["code"],r["discipline"],r["event_name"],m)
            else:
                m=medal(r["medal"])
                if m not in MEDALS:continue
                nocs=country[tokens(r["country_medal"])]
                a=("2026","Winter",next(iter(nocs)) if len(nocs)==1 else "",r["medalist_name"],r["medalist_wikidata_id"],r["event_sport"],r["event_name"],m)
            yield dict(zip(("year","season","noc","name","ref_id","sport","event","medal"),a))
def compare(athletes,refs,source):
    index=C.defaultdict(set); byid=C.defaultdict(list)
    for r in athletes:
        if not r["id"]:continue
        byid[r["id"],r["year"],r["season"]].append(r)
        index[r["year"],r["season"],r["noc"],namekey(r["name"])].add(r["id"])
    groups=C.defaultdict(list)
    for r in refs:
        groups[r["year"],r["season"],r["noc"],r["ref_id"] or r["name"]].append(r)
    counts=C.Counter(); byyear=C.defaultdict(C.Counter); unmatched=[]; differences=[]; candidates=[]
    for key,rs in groups.items():
        y,season,noc,refid=key
        unique={(r["sport"],r["event"],r["medal"]):r for r in rs}
        rs=list(unique.values()); counts["reference_awards"]+=len(rs);byyear[y,season]["reference_awards"]+=len(rs)
        ids=set().union(*(index[y,season,noc,namekey(r["name"])] for r in rs)) if noc else set()
        base={"source":source,"year":y,"season":season,"noc":noc,"name":rs[0]["name"],"ref_id":refid}
        if len(ids)!=1:
            status="ambiguous_identity" if ids else "unmatched_identity"
            counts[status]+=1;byyear[y,season][status]+=1
            unmatched.append({**base,"reason":status,"reference_awards":len(rs),"candidate_ids":"|".join(sorted(ids))});continue
        aid=next(iter(ids)); ar=[r for r in byid[aid,y,season] if r["noc"]==noc]
        expected=C.Counter(r["medal"] for r in rs)
        actual=C.Counter(k[2] for k in {(r["sport"],r["event"],r["medal"]) for r in ar if r["medal"] in MEDALS})
        counts["matched_athlete_editions"]+=1;byyear[y,season]["matched_athlete_editions"]+=1
        counts["matched_reference_awards"]+=len(rs)
        if expected==actual:
            counts["equal_medal_counts"]+=1;byyear[y,season]["equal_medal_counts"]+=1
        else:
            counts["different_medal_counts"]+=1;byyear[y,season]["different_medal_counts"]+=1
            deficit=sum((expected-actual).values());excess=sum((actual-expected).values())
            counts["medal_count_deficit"]+=deficit;counts["medal_count_excess"]+=excess
            byyear[y,season]["medal_count_deficit"]+=deficit;byyear[y,season]["medal_count_excess"]+=excess
            differences.append({**base,"id":aid,"upstream_name":ar[0]["name"],**{f"reference_{m.lower()}":expected[m] for m in MEDALS},**{f"upstream_{m.lower()}":actual[m] for m in MEDALS},"deficit":deficit,"excess":excess})
            for ref in rs:
                # Exact event token equivalence only, sport prefixes removed when present.
                def eventkey(event,sport):
                    e=event.casefold();s=sport.casefold()
                    if e.startswith(s+" "):e=e[len(s)+1:]
                    e=re.sub(r"\(olympic\)","",e)
                    return tokens(e)
                hits=[r for r in ar if tokens(r["sport"])==tokens(ref["sport"]) and eventkey(r["event"],r["sport"])==eventkey(ref["event"],ref["sport"])]
                if len(hits)==1 and not hits[0]["medal"]:
                    candidates.append({**base,"id":aid,"upstream_name":hits[0]["name"],"sport":hits[0]["sport"],"event":hits[0]["event"],"medal":ref["medal"],"reference_event":ref["event"],"reviewed":"false"})
    return dict(counts),[{"source":source,"year":y,"season":s,**c} for (y,s),c in sorted(byyear.items())],differences,unmatched,candidates
def main():
    athletes=read(OUT/"athlete_events_through_2026.csv");nations=read(OUT/"medal_table_summary.csv")
    summaries={}; years=[];diff=[];unmatched=[];candidates=[]
    for src in json.loads((ROOT/"sources.json").read_text()):
        ident=src["id"];path=OUT/(ident+"-source.csv")
        try:
            download(src["url"],path)
            refs=list(read_source(ident,path,nations))
            if not refs:raise ValueError("empty reference")
            stats,yr,di,un,ca=compare(athletes,refs,ident)
            summaries[ident]={**src,**stats,"sha256":hashlib.sha256(path.read_bytes()).hexdigest(),"status":"compared"}
            years+=yr;diff+=di;unmatched+=un;candidates+=ca
            print(ident,json.dumps(stats,sort_keys=True),flush=True)
        except Exception as e:
            summaries[ident]={**src,"status":"failed","error":str(e)}
            print(ident,"FAILED",repr(e),flush=True)
        finally:
            path.unlink(missing_ok=True)
    for name,rows in [("comparison_by_edition",years),("comparison_differences",diff),("comparison_unmatched",unmatched),("comparison_event_candidates",candidates)]:
        fields=list(dict.fromkeys(k for r in rows for k in r)) or ["no_findings"]
        write(OUT/(name+".csv"),rows,fields)
    (OUT/"comparison_summary.json").write_text(json.dumps(summaries,indent=2,ensure_ascii=False),encoding="utf-8")
    print("Exact event candidates (unreviewed):",len(candidates))
    if any(s["status"]!="compared" for s in summaries.values()):raise SystemExit("One or more sources failed; partial reports retained.")
if __name__=="__main__":main()
