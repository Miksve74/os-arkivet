#!/usr/bin/env python3
"""Read-only, bounded Wikimedia result-table adapter. No automatic publication."""
import argparse, csv, hashlib, json, re, time, urllib.parse, urllib.request, urllib.error, unicodedata
from collections import Counter
from html.parser import HTMLParser
from pathlib import Path

UA="OS-arkivet/1.0 (historical research pilot; https://os-arkivet.web.app)"
LICENSE="https://creativecommons.org/licenses/by-sa/4.0/"
def clean(x):
    return " ".join(unicodedata.normalize("NFKC",x).split())
class Grid(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.depth=0; self.tables=[]; self.rows=None; self.row=None; self.cell=None; self.sup=0
    def handle_starttag(self,tag,attrs):
        a=dict(attrs)
        if tag=="table":
            self.depth+=1
            if self.depth==1:self.rows=[]
        if self.depth!=1:return
        if tag=="tr":self.row=[]
        if tag in ("td","th") and self.row is not None:
            self.cell=[int(a.get("rowspan","1")),int(a.get("colspan","1")),[]]
        if tag=="sup":self.sup+=1
        if tag=="br" and self.cell is not None:self.cell[2].append(" ")
    def handle_data(self,data):
        if self.depth==1 and self.cell is not None and not self.sup:self.cell[2].append(data)
    def handle_endtag(self,tag):
        if self.depth==1:
            if tag=="sup":self.sup=max(0,self.sup-1)
            if tag in ("td","th") and self.cell is not None:
                a,b,c=self.cell;self.row.append((a,b,clean("".join(c))));self.cell=None
            if tag=="tr" and self.row is not None:
                if self.row:self.rows.append(self.row)
                self.row=None
            if tag=="table":self.tables.append(self.rows);self.rows=None
        if tag=="table":self.depth=max(0,self.depth-1)
def expand(rows):
    pending={};out=[]
    for cells in rows:
        current={k:v[0] for k,v in pending.items()}
        pending={k:(v[0],v[1]-1) for k,v in pending.items() if v[1]>1}
        col=0
        for rowspan,colspan,value in cells:
            if not (1<=rowspan<=300 and 1<=colspan<=20):raise ValueError("unreasonable cell span")
            while col in current:col+=1
            for k in range(col,col+colspan):
                if k in current:raise ValueError("overlapping HTML spans")
                current[k]=value
                if rowspan>1:pending[k]=(value,rowspan-1)
            col+=colspan
        out.append([current.get(i,"") for i in range(max(current,default=-1)+1)])
    return out
def get_results(html):
    p=Grid();p.feed(html);matches=[]
    for table in p.tables:
        if not table:continue
        # Expand only plausible result tables, not infoboxes or navboxes.
        first=[v.casefold() for a,b,v in table[0]]
        if not {"place","competitor","time"}.issubset(first):continue
        g=expand(table);h=[x.casefold() for x in g[0]]
        if len(h)!=3 or len(set(h))!=3:raise ValueError("unsupported header")
        matches.append((g[1:],h))
    if len(matches)!=1:raise ValueError("expected exactly one Place/Competitor/Time table, got "+str(len(matches)))
    rows,h=matches[0];out=[]
    for i,raw in enumerate(rows,1):
        if len(raw)!=3:raise ValueError("unexpected result cell count at "+str(i))
        r=dict(zip(h,raw))
        m=re.fullmatch(r"(.+?)\s*\(([A-Z]{3})\)",r["competitor"])
        if not m:raise ValueError("unparsed competitor at "+str(i))
        name,noc=m.groups();value=r["time"].replace("′",":").replace("'",":").replace("’",":").replace("″","").strip()
        place=r["place"]
        if re.fullmatch(r"[1-9]\d*",place) and re.fullmatch(r"\d+:[0-5]\d:[0-5]\d(?:[.,]\d+)?",value):
            rank=int(place);status="OK";tm=value.replace(",",".")
        elif place in ("–","—","-","") and value.upper() in ("DNF","DNS","DSQ"):
            rank=None;status=value.upper();tm=None
        else:raise ValueError("unparsed rank/time/status at "+str(i))
        out.append({"name":name.strip(),"noc":noc,"rank":rank,"time":tm,"status":status,"medal":None})
    return out
def check(rows,spec):
    issues=[];counts=dict(Counter(r["status"] for r in rows))
    for k,n in spec["expectedStatuses"].items():
        if counts.get(k,0)!=n:issues.append({"kind":"official-count-mismatch","status":k,"expected":n,"observed":counts.get(k,0)})
    for k in counts:
        if k not in spec["expectedStatuses"]:issues.append({"kind":"unexpected-status","status":k,"observed":counts[k]})
    names=[(r["name"].casefold(),r["noc"]) for r in rows]
    if len(set(names))!=len(names):issues.append({"kind":"duplicate-competitor"})
    for anchor in spec.get("officialAnchors",[]):
        candidates=[r for r in rows if r["rank"]==anchor["rank"] and r["noc"]==anchor["noc"]]
        if not any(r["time"]==anchor["time"] for r in candidates):
            issues.append({"kind":"official-time-mismatch","official":anchor,"candidates":[{"time":r["time"]} for r in candidates]})
    return counts,issues
def load_page(spec):
    title=spec["title"];rev=spec["revision"]
    if not isinstance(rev,int) or rev<=0:raise ValueError("pinned revision required")
    url="https://en.wikipedia.org/w/index.php?"+urllib.parse.urlencode({"title":title,"oldid":rev})
    req=urllib.request.Request(url,headers={"User-Agent":UA,"Accept":"text/html"})
    with urllib.request.urlopen(req,timeout=45) as r:
        if urllib.parse.urlparse(r.geturl()).hostname!="en.wikipedia.org":raise ValueError("unexpected redirect host")
        data=r.read(8_000_001)
    if len(data)>8_000_000:raise ValueError("page exceeds size limit")
    return url,data
def selftest():
    html="""<table><tr><th>Place</th><th>Competitor</th><th>Time</th></tr>
<tr><td rowspan="2">7</td><td>A (NOR)</td><td>1'41:59</td></tr>
<tr><td>B (SWE)</td><td>1'41:59</td></tr>
<tr><td rowspan="2">–</td><td>C (FIN)</td><td rowspan="2">DNF</td></tr>
<tr><td>D (CAN)</td></tr></table>"""
    rows=get_results(html);assert len(rows)==4 and rows[1]["rank"]==7 and rows[3]["status"]=="DNF"
    assert all(r["medal"] is None for r in rows)
    counts,issues=check(rows,{"expectedStatuses":{"OK":2,"DNF":2}});assert not issues
    counts,issues=check(rows,{"expectedStatuses":{"OK":3,"DNF":1}});assert len(issues)==2
    counts,issues=check(rows,{"expectedStatuses":{"OK":2,"DNF":2},"officialAnchors":[{"rank":7,"noc":"SWE","time":"1:42:00"}]});assert len(issues)==1
    try:get_results(html.replace("D (CAN)","D"));raise AssertionError("invalid row accepted")
    except ValueError:pass
    print("WIKI ADAPTER SELFTEST PASS")
def main():
    a=argparse.ArgumentParser();a.add_argument("--selftest",action="store_true");a.add_argument("--registry",type=Path);a.add_argument("--out",type=Path);args=a.parse_args()
    if args.selftest:selftest();return
    if not args.registry or not args.out:a.error("registry and out required")
    registry=json.loads(args.registry.read_text(encoding="utf-8"))
    if not 1<=len(registry["sources"])<=10:raise ValueError("bounded pilot: maximum 10 sources per run")
    args.out.mkdir(parents=True,exist_ok=True);summary=[]
    for s in registry["sources"]:
        ident=s["id"]
        if not re.fullmatch(r"[a-z0-9-]+",ident):raise ValueError("unsafe source id")
        dest=args.out/(ident+".json")
        if dest.exists():
            print("EXISTS",ident);continue
        try:
            url,data=load_page(s);rows=get_results(data.decode("utf-8"))
            counts,issues=check(rows,s)
            # Source cites a third-party historical database. Open Wikipedia license
            # alone cannot clear those rights. These are private factual candidates.
            result={"schema":1,"id":ident,"year":str(s["year"]),"season":s["season"],"sport":s["sport"],"event":s["event"],"sourceUrl":url,"sourceRevision":s["revision"],"sha256":hashlib.sha256(data).hexdigest(),"attribution":"Wikipedia contributors, "+s["title"],"license":LICENSE,"rightsStatus":s["rightsStatus"],"rightsNote":s["rightsNote"],"officialSource":s["officialSource"],"sourceVerified":False,"complete":False,"expectedStatuses":s["expectedStatuses"],"counts":counts,"issues":issues,"rows":rows}
            dest.write_text(json.dumps(result,ensure_ascii=False,indent=2)+"\n",encoding="utf-8")
            summary.append({"id":ident,"rows":len(rows),"counts":counts,"issues":issues,"publication":"blocked pending verification and rights review"})
            print("WIKI DRAFT",ident,len(rows),counts,"issues",len(issues))
        except (ValueError,OSError,urllib.error.URLError,UnicodeError) as err:
            summary.append({"id":ident,"error":str(err),"publication":"blocked"})
            print("SOURCE FAILED",ident,str(err))
        time.sleep(2)
    print("WIKI SUMMARY",json.dumps(summary,ensure_ascii=False))
    if summary and all("error" in s for s in summary):raise SystemExit(2)
if __name__=="__main__":main()
