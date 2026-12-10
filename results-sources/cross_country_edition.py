#!/usr/bin/env python3
"""One-shot private cross-country edition extraction. Never publishes."""
import argparse, csv, json, re, time, urllib.parse, urllib.request, unicodedata
from collections import Counter
from pathlib import Path
from bs4 import BeautifulSoup
UA="OS-arkivet/1.0 (bounded Olympic result research; https://os-arkivet.web.app)"
LICENSE="https://creativecommons.org/licenses/by-sa/4.0/"
COUNTRIES=dict(zip(
"Australia Austria Belarus Belgium Brazil Canada China Croatia Czechia Denmark Estonia Finland France Georgia Germany Greece Hungary Iceland India Iran Ireland Italy Japan Kazakhstan Kosovo Latvia Lebanon Lithuania Mexico Mongolia Netherlands Norway Poland Portugal Romania ROC Russia Slovakia Slovenia South_Korea Spain Sweden Switzerland Thailand Turkey Ukraine United_States Great_Britain Andorra Argentina Armenia Bosnia_and_Herzegovina Bulgaria Chile Chinese_Taipei Colombia Cyprus Ecuador Haiti Israel Kyrgyzstan Liechtenstein Malta Moldova Montenegro Morocco Nigeria North_Macedonia Pakistan Peru San_Marino Saudi_Arabia Serbia Tunisia Uzbekistan Venezuela".replace("_","~").split(),
"AUS AUT BLR BEL BRA CAN CHN CRO CZE DEN EST FIN FRA GEO GER GRE HUN ISL IND IRI IRL ITA JPN KAZ KOS LAT LBN LTU MEX MGL NED NOR POL POR ROU ROC RUS SVK SLO KOR ESP SWE SUI THA TUR UKR USA GBR AND ARG ARM BIH BUL CHI TPE COL CYP ECU HAI ISR KGZ LIE MLT MDA MNE MAR NGR MKD PAK PER SMR KSA SRB TUN UZB VEN".split()))
COUNTRIES={k.replace("~"," ").casefold():v for k,v in COUNTRIES.items()}
COUNTRIES.update({"czech republic":"CZE","republic of korea":"KOR","russian olympic committee":"ROC","russian olympic athletes":"ROC","united states of america":"USA","people's republic of china":"CHN","republic of moldova":"MDA","united kingdom":"GBR","turkiye":"TUR","türkiye":"TUR","hong kong":"HKG","bolivia":"BOL","north korea":"PRK","guyana":"GUY","iceland":"ISL","cyprus":"CYP","philippines":"PHI","timor-leste":"TLS","indonesia":"INA","malaysia":"MAS","belgium":"BEL","new zealand":"NZL","south africa":"RSA","eritrea":"ERI","madagascar":"MAD","kenya":"KEN","uzbekistan":"UZB","virgin islands":"ISV","bahrain":"BRN","jamaica":"JAM","singapore":"SGP","albania":"ALB","australian":"AUS"})
def need(x,msg):
    if not x: raise ValueError(msg)
def clean(s):return " ".join(unicodedata.normalize("NFKC",s).split())
def celltext(cell):
    cell=BeautifulSoup(str(cell),"html.parser")
    for x in cell.select("sup, .sortkey"):x.decompose()
    for x in cell.select("img"):
        alt=x.get("alt","")
        m=re.search(r"\b(gold|silver|bronze)\b",alt,re.I)
        x.replace_with({"gold":"1","silver":"2","bronze":"3"}[m.group(1).lower()] if m else "")
    for x in cell.select("br"):x.replace_with(" || ")
    return " || ".join(clean(x) for x in cell.get_text(" ",strip=True).split("||"))
def grid(table):
    pending={};out=[]
    for tr in table.find_all("tr"):
        cells=tr.find_all(["td","th"],recursive=False)
        if not cells:continue
        row={i:v[0] for i,v in pending.items()}
        pending={i:(v[0],v[1]-1) for i,v in pending.items() if v[1]>1}
        j=0
        for c in cells:
            while j in row:j+=1
            r=int(c.get("rowspan",1));n=int(c.get("colspan",1))
            need(1<=r<=300 and 1<=n<=30,"bad span")
            for k in range(j,j+n):
                need(k not in row,"overlapping span")
                row[k]=celltext(c)
                if r>1:pending[k]=(row[k],r-1)
            j+=n
        out.append([row.get(i,"") for i in range(max(row)+1)])
    return out
def key(s):return re.sub(r"[^a-z0-9 ]","",s.casefold()).strip()
def parts(s):return [clean(x) for x in s.split("||") if clean(x)]
def noc(s):
    v=clean(s)
    if re.fullmatch(r"[A-Z]{3}",v):return v
    m=re.search(r"\(([A-Z]{3})\)\s*$",v)
    if m:return m.group(1)
    if v.casefold() in COUNTRIES:return COUNTRIES[v.casefold()]
    raise ValueError("unrecognized country: "+v)
def rank(s):
    m=re.fullmatch(r"=?\s*(\d+)(?:st|nd|rd|th)?\.?",s.strip())
    return int(m.group(1)) if m else None
def status(s):
    a=key(s)
    for k,words in {"DNS":["dns","did not start"],"DSQ":["dsq","dq","disqualified"],"DNF":["dnf","did not finish"],"LAP":["lap","lapped"]}.items():
        if a in words:return k
    return None
def timing(s):
    m=re.fullmatch(r"\d+(?::[0-5]\d){1,2}(?:[.,]\d{1,2})?",s.strip())
    return m.group(0).replace(",",".") if m else None
def medal(r):return {1:"Gold",2:"Silver",3:"Bronze"}.get(r,"")
def columns(h):
    h=[key(x) for x in h]
    def pick(f):return next((i for i,v in enumerate(h) if f(v)),None)
    return dict(rank=pick(lambda v:v in ("rank","place","pos","position")),bib=pick(lambda v:v in ("bib","no","number")),name=pick(lambda v:v in ("name","athlete","athletes","competitor","competitors","skier","skiers")),country=pick(lambda v:v in ("country","nation","noc","team")),finish=pick(lambda v:v in ("finish time","total time","time","result","finish")),heat=pick(lambda v:v in ("semifinal","semi final","heat")),qual=pick(lambda v:v in ("qualification","qualified","qual")))
def get(row,i):return row[i] if i is not None and i<len(row) else ""
def table_candidates(soup):
    for table in soup.select("table.wikitable"):
        g=grid(table)
        for i in range(min(4,len(g))):
            c=columns(g[i])
            if c["rank"] is not None and c["country"] is not None and c["finish"] is not None:
                yield c,g[i+1:];break
def read_rows(c,body,size=1):
    out=[]
    for row in body:
        rawrank=get(row,c["rank"]);country=parts(get(row,c["country"]));names=parts(get(row,c["name"]))
        if not country:continue
        if not names and len(country)>1:names,country=country[1:],country[:1]
        if len(country)>1 and not names:names=country[1:]
        n=noc(country[0])
        if size==1 and len(names)!=1:raise ValueError("individual name count: "+str(names))
        need(len(names)==size,"roster count "+n+" "+str(names))
        r=rank(rawrank);times=parts(get(row,c["finish"]))
        tm=timing(times[0]) if times else None
        st=status(rawrank) or (status(times[0]) if times else None)
        if not st and not tm:
            st=next((x for x in (status(v) for v in row) if x),None)
        if not st:st="OK"
        if st in ("DNS","DNF","DSQ"):r=None;tm=None
        if st=="LAP":tm=None
        need(st!="OK" or (r is not None and tm is not None),"missing rank/time "+str(row))
        rr={"noc":n,"names":names,"rank":r,"status":st,"time":tm,"bib":get(row,c["bib"])}
        if c["heat"] is not None:rr["heat"]=get(row,c["heat"])
        if c["qual"] is not None:rr["qualificationMark"]=get(row,c["qual"])
        if size==4 and st=="OK" and len(times)==5 and all(timing(t) for t in times[1:]):rr["legTimes"]=times[1:]
        out.append(rr)
    return out
def choose(tables,size,expected,heat=None):
    errors=[];valid=[]
    for c,body in tables:
        if heat is not None and (c["heat"] is not None)!=heat:continue
        if len(body)<expected-3 or len(body)>expected+5:continue
        try:
            rows=read_rows(c,body,size)
            need(len(rows)==expected,"row count "+str(len(rows)))
            valid.append(rows)
        except Exception as e:errors.append(str(e))
    need(len(valid)==1,"expected one matching table, got "+str(len(valid))+"; "+repr(errors[:4]))
    return valid[0]
def extract(spec,html):
    soup=BeautifulSoup(html,"html.parser");tables=list(table_candidates(soup));kind=spec["kind"];size={"relay":4,"team-sprint":2}.get(kind,1)
    n=spec["entries"]//size
    if kind=="team-sprint":
        semi=choose(tables,2,n,True);final=choose(tables,2,10,False)
        fs={r["noc"]:r for r in final};out=[]
        for r in semi:
            team=r["noc"];rr=dict(r)
            rr["teamSemifinal"]={k:r[k] for k in ("rank","time","status","heat") if k in r}
            if team in fs:
                f=fs[team];need(set(r["names"])==set(f["names"]),"roster changed "+team);rr.update(f);rr["teamStage"]="final"
            else:
                need(team in spec["nonfinalRanks"],"unknown nonfinalist "+team)
                rr.update(rank=spec["nonfinalRanks"][team],time=None,teamStage="semifinal")
            out.append(rr)
        need(len({r["noc"] for r in out})==n and len(fs)==10,"team uniqueness")
    else:
        out=choose(tables,size,n)
        if kind=="sprint":
            order=spec["overallQualificationOrder"];mapping={q:i+1 for i,q in enumerate(order)}
            need(sorted(order)==list(range(1,31)),"bad official sprint permutation")
            for r in out:
                q=r["rank"];r["qualification"]={"rank":q,"time":r["time"],"status":r["status"]};r["time"]=None
                if q is not None and q<=30:r["rank"]=mapping[q]
        elif kind=="relay":
            for r in out:r["teamStage"]="final"
    out.sort(key=lambda r:r["rank"] if r["rank"] is not None else 10000)
    rows=[]
    for r in out:
        for i,name in enumerate(r["names"]):
            x={k:v for k,v in r.items() if k not in ("names","legTimes")}
            x.update(name=name,medal=medal(r["rank"]) if r["status"]=="OK" else "")
            if size>1:x.update(teamOrder=i+1,teamSize=size)
            if r.get("legTimes"):x["legTime"]=r["legTimes"][i]
            rows.append(x)
    need(len(rows)==spec["entries"],"participant count")
    need(Counter(r["status"] for r in rows)==Counter(spec["expectedStatuses"]),"status count mismatch "+str(Counter(r["status"] for r in rows)))
    need(len({(r["noc"],r["name"]) for r in rows})==len(rows),"duplicate identity")
    top=[next((r for r in rows if r["rank"]==i),{}) for i in (1,2,3)]
    need([r.get("noc") for r in top]==spec["podium"],"podium NOC mismatch")
    if spec["podiumTimes"]:need([r.get("time") for r in top]==spec["podiumTimes"],"podium time mismatch")
    return rows
def fetch(spec):
    url="https://en.wikipedia.org/w/api.php?"+urllib.parse.urlencode({"action":"parse","oldid":spec["revision"],"prop":"text","format":"json","formatversion":2})
    with urllib.request.urlopen(urllib.request.Request(url,headers={"User-Agent":UA,"Accept":"application/json"}),timeout=45) as r:
        need(urllib.parse.urlparse(r.geturl()).hostname=="en.wikipedia.org","redirect");raw=r.read(8_000_001)
    need(len(raw)<=8_000_000,"response too large")
    obj=json.loads(raw);need(obj["parse"]["revid"]==spec["revision"],"revision mismatch")
    return obj["parse"]["title"],obj["parse"]["text"]
def selftest():
    s=BeautifulSoup('<table class="wikitable"><tr><th>Rank</th><th>Bib</th><th>Name</th><th>Country</th><th>Time</th></tr><tr><td>1</td><td>3</td><td>A</td><td>Norway</td><td>1:00.0</td></tr><tr><td rowspan="2">2</td><td>4</td><td>B</td><td>Sweden</td><td>1:01.0</td></tr><tr><td>5</td><td>C</td><td>Finland</td><td>1:01.0</td></tr></table>',"html.parser")
    r=choose(list(table_candidates(s)),1,3)
    assert [x["rank"] for x in r]==[1,2,2] and r[0]["noc"]=="NOR"
    s=BeautifulSoup('<table class="wikitable"><tr><th>Rank</th><th>Bib</th><th>Country</th><th>Time</th></tr><tr><td>1</td><td>2</td><td>Sweden<br>A<br>B<br>C<br>D</td><td>1:00.0<br>0:15.0<br>0:15.0<br>0:15.0<br>0:15.0</td></tr></table>',"html.parser")
    r=choose(list(table_candidates(s)),4,1);assert r[0]["names"]==["A","B","C","D"] and len(r[0]["legTimes"])==4
    assert status("Disqualified")=="DSQ" and rank("=23")==23
    print("Synthetic parser fixtures passed")
def main():
    p=argparse.ArgumentParser();p.add_argument("--manifest",type=Path);p.add_argument("--out",type=Path);p.add_argument("--selftest",action="store_true");a=p.parse_args()
    selftest()
    if a.selftest:return
    m=json.loads(a.manifest.read_text());need(len(m["events"])==12,"edition completeness")
    a.out.mkdir(parents=True,exist_ok=True);summary=[]
    for e in m["events"]:
        try:
            title,html=fetch(e);rows=extract(e,html)
            draft={"schema":1,"year":m["year"],"season":m["season"],"sport":m["sport"],"source":title+" — Wikipedia contributors; pinned revision "+str(e["revision"]),"sourceUrl":e["sourceUrl"],"officialReport":e["officialReport"],"officialOverall":e.get("officialOverall"),"sourceVerified":False,"rights":"Private comparison draft; CC BY-SA 4.0 for Wikipedia contributions; review underlying source rights and independently verify each result before promotion.","license":LICENSE,"events":[{"event":e["event"],"date":e["date"],"title":e["event"],"complete":False,"expectedRows":e["entries"],"resultType":"rank" if e["kind"]=="sprint" else "time","note":e.get("note"),"rows":rows}]}
            (a.out/(e["id"]+".json")).write_text(json.dumps(draft,ensure_ascii=False,indent=2)+"\n")
            summary.append({"id":e["id"],"rows":len(rows),"status":"candidate only"})
        except Exception as err:summary.append({"id":e["id"],"status":"blocked","error":str(err)})
        print(json.dumps(summary[-1],ensure_ascii=False),flush=True);time.sleep(2)
    (a.out/"summary.json").write_text(json.dumps(summary,ensure_ascii=False,indent=2)+"\n")
    print("Candidate rows:",sum(x.get("rows",0) for x in summary),"/",sum(e["entries"] for e in m["events"]))
if __name__=="__main__":main()
