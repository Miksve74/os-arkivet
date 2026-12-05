"""Conservative cross-edition factual medal patches. No inferred team eligibility."""
import collections as C, csv, json, pathlib, re, sys, tempfile
from compare_sources import read_source,tokens,ROOT
from ledger_2026 import folded
from event_ledger_2026 import discipline
from validate_medals import read,download,MEDALS
ANALYT="https://raw.githubusercontent.com/sainsdataid/olympics-medalist-dataset/d598b149fb0d238389023f546764d06db21bc5ee/all_olympic_medalists.csv"
TOKYO="https://raw.githubusercontent.com/EDJNet/olympics2020nuts/6a3abd673737fe3ffdf30ac5580be670b68fe039/medalists_all.csv"
PIN="https://raw.githubusercontent.com/moderndive/olympicAthletes/aa4e1b61718cb8c2e698d2b81ce75737e8c6d87a/data-raw/"
def names(v):return folded(v)
def sk(v):
    k=discipline(v)
    return {"artistic gymnastics":"gymnastics","road cycling":"cycling road","cycling":"cycling","cycling road":"cycling road","cycling track":"cycling track","track cycling":"cycling track","hockey ice":"hockey ice","ice hockey":"hockey ice"}.get(k,k)
def event(v,sp):
    v=v.casefold().replace("’","'").replace("×"," x ")
    v=re.sub(r"^.*? at the (?:2020 summer|2026 winter) olympics\s*[–—-]\s*","",v)
    v=re.sub(r"\(olympic\)","",v)
    # Strip leading sport label only, never words within the actual event.
    if v.startswith(sp.casefold()+" "):v=v[len(sp)+1:]
    v=re.sub(r"\bmen's\b","men",v);v=re.sub(r"\bwomen's\b","women",v)
    v=re.sub(r"\bkilomet(?:re|er)s?\b","km",v);v=re.sub(r"\bmet(?:re|er)s?\b","m",v)
    v=re.sub(r"(?<=\d),(?=\d{3}\b)","",v)
    v=re.sub(r"(\d)(km|m)\b",r"\1 \2",v)
    v=re.sub(r"(?<=\d)x(?=\d)"," x ",v)
    v=re.sub(r"\bclassical\b","classic",v);v=re.sub(r"\bfreestyle\b","free",v)
    v=re.sub(r"\bmetres?\b","m",v)
    return tuple(tokens(v))
def gender(v):
    t=set(tokens(v))
    if "mixed" in t:return "mixed"
    if "women" in t or "female" in t:return "women"
    if "men" in t or "male" in t:return "men"
    return ""
def ski_team(v):
    t=set(tokens(v));g=gender(v)
    if g not in ("men","women"):return None
    if "relay" in t:return g,"relay"
    if "team" in t and "sprint" in t:return g,"team sprint"
    return None
def compatible(a,b):
    if sk(a["sport"])!=sk(b["sport"]):return False
    if event(a["event"],a["sport"])==event(b["event"],b["sport"]):return True
    if sk(a["sport"])=="country cross skiing":
        k=ski_team(a["event"]);return k is not None and k==ski_team(b["event"])
    return False
def read_analyt(path):
    with open(path,encoding="utf-8-sig",newline="") as f:
        for r in csv.DictReader(f):
            if r["medal"] not in MEDALS:continue
            for n in r["athletes"].split(","):
                n=n.strip()
                if len(names(n))<2:continue
                yield dict(year="2020" if r["year"]=="2021" and "tokyo" in r["games"].casefold() else r["year"],season=r["season"],noc=r["country_code"],name=n,ref_id=n,sport=r["sport"],event=r["event_gender"]+" "+r["event_name"],medal=r["medal"])
def read_tokyo(path,nations):
    idx=C.defaultdict(set)
    for r in nations:
        if r["year"]=="2020":idx[names(r["country"])].add(r["noc"])
    aliases={"united states of america":"USA","great britain":"GBR","united kingdom":"GBR","russian olympic committee":"ROC","republic of korea":"KOR","south korea":"KOR","chinese taipei":"TPE","hong kong":"HKG","turkey":"TUR","türkiye":"TUR","people's republic of china":"CHN"}
    with open(path,encoding="utf-8-sig",newline="") as f:
        for r in csv.DictReader(f):
            m=r["medal"].title()
            if m not in MEDALS:continue
            c=r["country_medal"];nocs=idx[names(c)]
            noc=next(iter(nocs)) if len(nocs)==1 else aliases.get(c.casefold(),"")
            if not noc:continue
            sp=r["event_part_of"]
            if not sp or "olympics" in sp.casefold():sp=re.sub(r"\s+at the 2020 summer olympics.*$","",r["event_sport"],flags=re.I)
            ev=r["event_name"]
            # Sports with a single team tournament can omit the event suffix.
            yield dict(year="2020",season="Summer",noc=noc,name=r["medalist_name"],ref_id=r["medalist_wikidata_id"],sport=sp,event=ev,medal=m)
def identity_index(athletes):
    u=C.defaultdict(list);exact=C.defaultdict(set);short=C.defaultdict(set)
    for r in athletes:
        if r["id"]:u[r["year"],r["season"],r["id"]].append(r)
    for k,rs in u.items():
        nocs={r["noc"] for r in rs if r["noc"]}
        if len(nocs)!=1:continue
        noc=next(iter(nocs));base=(k[0],k[1],noc)
        for r in rs:
            ts=names(r["name"])
            if len(ts)<2:continue
            exact[(*base,ts)].add(k)
            # Index every pair, but never accept initials, edit distance or
            # arbitrary overlapping names. Candidate must be a full subset.
            from itertools import combinations
            for pair in set(combinations(ts,2)):
                if all(len(x)>1 for x in pair):short[(*base,pair)].add(k)
    return u,exact,short
def identity(ref,u,exact,short,allow_alias=True):
    ts=names(ref["name"]);base=(ref["year"],ref["season"],ref["noc"])
    if len(ts)<2 or not ref["noc"]:return None,"unmatched"
    ids=exact[(*base,ts)]
    if len(ids)==1:return next(iter(ids)),"exact"
    if ids:return None,"ambiguous"
    if not allow_alias or any(len(t)<2 for t in ts):return None,"unmatched"
    from itertools import combinations
    pool=set().union(*(short[(*base,pair)] for pair in set(combinations(ts,2))))
    hits=set()
    for k in pool:
        for r in u[k]:
            other=names(r["name"])
            if len(other)<2 or abs(len(ts)-len(other))>3:continue
            a,b=C.Counter(ts),C.Counter(other)
            if not (a<=b or b<=a):continue
            if compatible(ref,r):hits.add(k)
    if len(hits)==1:return next(iter(hits)),"alias"
    return None,"ambiguous" if hits else "unmatched"
def map_refs(refs,u,exact,short,allow_alias=True):
    out=C.defaultdict(list);counts=C.Counter();groups=C.defaultdict(list)
    for r in refs:
        key=(r["year"],r["season"],r["noc"],r["ref_id"] or r["name"])
        groups[key].append(r)
    # A reference identity can map to just one participant per edition.
    # Multiple source identities mapping to the same target are also rejected
    # for alias matches; exact mappings retain existing baseline behavior.
    pending=[]
    for group,rs in groups.items():
        found=[(r,*identity(r,u,exact,short,allow_alias)) for r in rs]
        ids={k for _,k,_ in found if k is not None}
        if len(ids)!=1:
            counts["unmatched_or_ambiguous"]+=len(rs);continue
        k=next(iter(ids))
        for r,target,method in found:
            if target==k:pending.append((group,k,r,method))
            else:counts["unmatched_or_ambiguous"]+=1
    owners=C.defaultdict(set)
    for group,k,r,method in pending:owners[k].add(group)
    for group,k,r,method in pending:
        if method=="alias" and len(owners[k])!=1:
            counts["unmatched_or_ambiguous"]+=1;continue
        out[k].append(r);counts["matched"]+=1;counts[method]+=1
    return out,counts
def match(athletes,A,B,label,allow_alias=True):
    u,exact,short=identity_index(athletes)
    if allow_alias:
        a,ac=map_refs(A,u,exact,short);b,bc=map_refs(B,u,exact,short)
    else:
        def baseline(refs):
            out=C.defaultdict(list);counts=C.Counter()
            for r in refs:
                k,m=identity(r,u,exact,short,False)
                if k is None:counts["unmatched_or_ambiguous"]+=1;continue
                out[k].append(r);counts["matched"]+=1
            return out,counts
        a,ac=baseline(A);b,bc=baseline(B)
    # Only match a reference event to a participant row when both lists
    # independently identify the same person, event and medal.
    result=[];stats=C.Counter()
    for k,ar in a.items():
        br=b.get(k,[])
        if not br:continue
        for r in u[k]:
            if r["medal"]:continue
            aa=[x for x in ar if compatible(x,r)]
            bb=[x for x in br if compatible(x,r)]
            if len(aa)!=1 or len(bb)!=1:continue
            x,y=aa[0],bb[0]
            if x["medal"]!=y["medal"] or x["noc"]!=y["noc"] or (r["noc"] and r["noc"]!=x["noc"]):continue
            if not compatible(x,y):continue
            same=[z for z in u[k] if z["sport"]==r["sport"] and z["event"]==r["event"]]
            if len(same)!=1:continue
            result.append(dict(id=r["id"],name=r["name"],year=r["year"],season=r["season"],noc=x["noc"],sport=r["sport"],event=r["event"],medal=x["medal"],source=label))
            stats[r["year"]+" "+r["season"]]+=1
    print("MATCH",label,json.dumps({"a":dict(ac),"b":dict(bc),"patches":len(result),"editions":dict(stats)},sort_keys=True),flush=True)
    return result
def missing_event_rows(athletes,A,B,label):
    """Restore only explicitly listed individual medalists in existing events.
    No new athlete IDs, no inferred country-level medal, no fuzzy event mapping."""
    u,exact,short=identity_index(athletes)
    a,ac=map_refs(A,u,exact,short);b,bc=map_refs(B,u,exact,short)
    catalog=C.defaultdict(set)
    for r in athletes:
        if r["event"] and r["sport"]:
            catalog[r["year"],r["season"],sk(r["sport"])].add((r["sport"],r["event"]))
    result=[];stats=C.Counter()
    for k,ar in a.items():
        br=b.get(k,[])
        if not br:continue
        ur=u[k]
        # Only a sport and country already represented by this person in this edition.
        nocs={r["noc"] for r in ur if r["noc"]}
        if len(nocs)!=1:continue
        noc=next(iter(nocs))
        for x in ar:
            if x["noc"]!=noc or x["medal"] not in MEDALS:continue
            # Deliberately use exact normalized event keys for new rows, not
            # special-case skiing aliases or inferred roster membership.
            def strict(p,q):
                return sk(p["sport"])==sk(q["sport"]) and event(p["event"],p["sport"])==event(q["event"],q["sport"])
            ys=[y for y in br if y["noc"]==noc and y["medal"]==x["medal"] and strict(x,y)]
            if len(ys)!=1:continue
            y=ys[0]
            if sum(strict(z,y) for z in ar)!=1:continue
            if any(compatible(x,r) or compatible(y,r) for r in ur):continue
            choices=[(sp,ev) for sp,ev in catalog[k[0],k[1],sk(x["sport"])] if strict(x,{"sport":sp,"event":ev}) and strict(y,{"sport":sp,"event":ev})]
            if len(choices)!=1:continue
            sp,ev=choices[0]
            same=[r for r in ur if r["sport"]==sp and r["noc"]==noc]
            if not same:continue
            # Existing aliases of this event on the athlete must not be duplicated.
            if any(r["sport"]==sp and (r["event"]==ev or compatible({"sport":sp,"event":ev},r)) for r in ur):continue
            if not gender(ev) or gender(ev)!=gender(x["event"]) or gender(ev)!=gender(y["event"]):continue
            sx={r.get("sex","") for r in same if r.get("sex","")}
            if gender(ev)=="men" and sx and sx!={"M"}:continue
            if gender(ev)=="women" and sx and sx!={"F"}:continue
            result.append(dict(id=k[2],name=same[0]["name"],year=k[0],season=k[1],noc=noc,sport=sp,event=ev,medal=x["medal"],source=label+" exact missing event",action="add"))
            stats[k[0]+" "+k[1]]+=1
    print("MISSING_ROWS",label,json.dumps({"rows":len(result),"editions":dict(stats)},sort_keys=True),flush=True)
    return result
def tournament_key(r):
    """Only unambiguous single-tournament events; preserve gender and variants."""
    sp=r["sport"].casefold()
    ev=r["event"].casefold().replace("’","'")
    ev=re.sub(r"^.*? at the (?:2020 summer|2026 winter) olympics\s*[–—-]\s*","",ev)
    ev=re.sub(r"\(olympic\)","",ev)
    st=set(tokens(sp));et=set(tokens(ev));g=gender(ev)
    if g not in ("men","women"):return None
    if "men" in et and "women" in et:return None
    # Variant markers must be explicit; never equate 3x3/5x5 or beach/indoor.
    has3=bool(re.search(r"\b3\s*[x×]\s*3\b",sp+" "+ev))
    if "basketball" in st:
        sport="basketball 3x3" if has3 else "basketball"
        allowed={"basketball","3","x","3x3"} if has3 else {"basketball"}
    elif "volleyball" in st:
        beach="beach" in st or "beach" in et
        sport="beach volleyball" if beach else "volleyball"
        allowed={"volleyball","beach"} if beach else {"volleyball"}
    elif "hockey" in st:
        ice="ice" in st
        sport="ice hockey" if ice else "field hockey"
        allowed={"hockey","ice"} if ice else {"hockey","field"}
    elif st=={"water","polo"}:sport="water polo";allowed={"water","polo"}
    elif st=={"football"}:sport="football";allowed={"football","soccer"}
    elif st=={"handball"}:sport="handball";allowed={"handball"}
    elif st in ({"rugby","sevens"},{"rugby","7s"},{"rugby","7"}):sport="rugby sevens";allowed={"rugby","sevens","7s","7"}
    elif st=={"curling"}:sport="curling";allowed={"curling"}
    else:return None
    if et-(allowed|{"men","women","male","female","s","team","teams","tournament","competition","event","olympic"}):return None
    return sport,g
def tournament_patches(athletes,A,B,label):
    u,exact,short=identity_index(athletes)
    def map_tournament(refs):
        out=C.defaultdict(list);owners=C.defaultdict(set)
        for ref in refs:
            tk=tournament_key(ref);ts=names(ref["name"])
            if not tk or len(ts)<2 or not ref["noc"]:continue
            base=(ref["year"],ref["season"],ref["noc"])
            ids=exact[(*base,ts)]
            if not ids and all(len(t)>1 for t in ts):
                from itertools import combinations
                pool=set().union(*(short[(*base,pair)] for pair in set(combinations(ts,2))))
                ids={k for k in pool if any(
                    tournament_key(r)==tk and abs(len(ts)-len(names(r["name"])))<=3
                    and (C.Counter(ts)<=C.Counter(names(r["name"])) or C.Counter(names(r["name"]))<=C.Counter(ts))
                    for r in u[k])}
            if len(ids)!=1:continue
            k=next(iter(ids))
            if sum(tournament_key(r)==tk for r in u[k])!=1:continue
            key=k,tk
            owners[key].add(ref["ref_id"] or ref["name"])
            out[key].append(ref)
        return {k:v for k,v in out.items() if len(owners[k])==1 and len(v)==1}
    a,b=map_tournament(A),map_tournament(B)
    result=[]
    for key,rs in a.items():
        if key not in b:continue
        x,y=rs[0],b[key][0]
        if x["noc"]!=y["noc"] or x["medal"]!=y["medal"] or x["medal"] not in MEDALS:continue
        k,tk=key
        hits=[r for r in u[k] if tournament_key(r)==tk]
        if len(hits)!=1:continue
        r=hits[0]
        if r["medal"] or (r["noc"] and r["noc"]!=x["noc"]):continue
        result.append(dict(id=r["id"],name=r["name"],year=r["year"],season=r["season"],noc=x["noc"],sport=r["sport"],event=r["event"],medal=x["medal"],source=label+" tournament"))
    print("TOURNAMENT_PATCHES",label,json.dumps({"rows":len(result),"editions":dict(C.Counter(r["year"]+" "+r["season"] for r in result))}),flush=True)
    return result
def combined(athletes,a,b,label):
    old=match(athletes,a,b,label+" baseline",False)
    new=match(athletes,a,b,label+" alias",True)
    # Preserve previously released patches; conflicting candidates are rejected.
    return old+new+missing_event_rows(athletes,a,b,label)+tournament_patches(athletes,a,b,label)
def main():
    athlete_file=pathlib.Path(sys.argv[1]);out=pathlib.Path(sys.argv[2])
    athletes=read(athlete_file)
    src={r["id"]:r["url"] for r in json.loads((ROOT/"sources.json").read_text())}
    with tempfile.TemporaryDirectory() as d:
        d=pathlib.Path(d)
        download(PIN+"medal_table_summary.csv",d/"nations.csv");nations=read(d/"nations.csv")
        download(ANALYT,d/"analyt.csv");analyt=list(read_analyt(d/"analyt.csv"))
        patches=[]
        for ident,other in (("history",None),("paris",None),("winter2026","winter2026_wiki")):
            download(src[ident],d/"a.csv");a=list(read_source(ident,d/"a.csv",nations))
            if other:
                download(src[other],d/"b.csv");b=list(read_source(other,d/"b.csv",nations))
            else:b=analyt
            if ident=="history":
                download(TOKYO,d/"tokyo.csv");tokyo=list(read_tokyo(d/"tokyo.csv",nations))
                if not tokyo:raise ValueError("empty Tokyo reference")
                patches.extend(combined(athletes,[r for r in a if r["year"]=="2020"],tokyo,"history+EDJNet Tokyo"))
                a=[r for r in a if r["year"]!="2020"]
            if not a or not b:raise ValueError("empty source")
            patches.extend(combined(athletes,a,b,ident+"+"+(other or "olympanalyt")))
            if ident in ("paris","winter2026"):
                if ident=="paris":
                    from reconcile_2024 import reconcile_paris
                    additional=reconcile_paris(athletes,a,b)
                else:
                    from reconcile_2026 import reconcile
                    additional=reconcile(athletes,a,b)
                prior={tuple(r[k] for k in ("id","year","season","sport","event")):r for r in patches}
                for r in additional:
                    key=tuple(r[k] for k in ("id","year","season","sport","event"))
                    if key in prior:
                        if prior[key]["medal"]!=r["medal"]:raise ValueError("crosswalk conflicts with prior patch: "+str(key))
                    else:patches.append(r);prior[key]=r
        # Manually checked official FIS podium rosters; exact upstream identity and existing event required.
        official=json.loads((ROOT/"official_relay_2026.json").read_text())
        prior={tuple(r[k] for k in ("id","year","season","sport","event")):r for r in patches}
        for c in official:
            same=[r for r in athletes if all(r[k]==c[k] for k in ("id","name","year","season","sport"))]
            hits=[r for r in same if r["event"]==c["event"]]
            assert len(hits)==1 and {r["noc"] for r in same if r["noc"]}=={c["noc"]}, ("official roster identity mismatch",c)
            assert hits[0]["medal"] in ("",c["medal"]) and hits[0]["noc"] in ("",c["noc"]), ("official roster conflict",c)
            key=tuple(c[k] for k in ("id","year","season","sport","event"))
            if key in prior:
                assert prior[key]["medal"]==c["medal"] and prior[key]["noc"]==c["noc"], ("official roster patch conflict",c)
            elif not hits[0]["medal"] or not hits[0]["noc"]:
                patches.append(c);prior[key]=c
        # Include prior roster-consensus 2026 method, but require that the
        # exact upstream row independently matches both source event labels.
        # The stricter method above is intentionally used for public patches.
        groups=C.defaultdict(list)
        for r in patches:groups[tuple(r[k] for k in ("id","year","season","sport","event"))].append(r)
        patches=[v[0] for v in groups.values() if len({r["medal"] for r in v})==1]
        patches.sort(key=lambda r:(int(r["year"]),r["season"],r["id"],r["sport"],r["event"]))
        assert patches,"no safe cross-source corrections; refuse empty release"
        out.write_text(json.dumps(patches,ensure_ascii=False,separators=(",",":")),encoding="utf-8")
        print("PATCH_SUMMARY",json.dumps({"corrections":len(patches),"athletes":len({r["id"] for r in patches}),"restored_rows":sum(r.get("action")=="add" for r in patches),"editions":dict(C.Counter(r["year"]+" "+r["season"] for r in patches))}),flush=True)
if __name__=="__main__":main()
