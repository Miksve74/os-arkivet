#!/usr/bin/env python3
"""Extract candidate results, never attest or publish them. Python stdlib + Poppler/Tesseract for scanned PDF."""
import argparse,csv,hashlib,io,json,re,subprocess,tempfile,unicodedata
from pathlib import Path
from html.parser import HTMLParser
from collections import defaultdict

def run(args):
    return subprocess.check_output(args,timeout=120).decode("utf-8",errors="strict")

class Tables(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.tables=[];self.depth=0;self.table=None;self.row=None;self.cell=None
    def handle_starttag(self,tag,attrs):
        if tag=="table":
            self.depth+=1
            if self.depth==1:self.table=[]
        if self.depth!=1:return
        if tag=="tr":self.row=[]
        if tag in ("td","th") and self.row is not None:
            if any(k in ("rowspan","colspan") and v not in (None,"1") for k,v in attrs):
                self.table=None
            self.cell=[]
        if tag=="br" and self.cell is not None:self.cell.append(" ")
    def handle_data(self,data):
        if self.depth==1 and self.cell is not None:self.cell.append(data)
    def handle_endtag(self,tag):
        if self.depth==1:
            if tag in ("td","th") and self.cell is not None:
                self.row.append(" ".join("".join(self.cell).split()));self.cell=None
            if tag=="tr" and self.row is not None:
                if self.table is not None and self.row:self.table.append(self.row)
                self.row=None
            if tag=="table":self.tables.append(self.table);self.table=None
        if tag=="table":self.depth-=1

def from_grid(path,profile):
    """One OCR invocation per page, then map words to configured normalized cells."""
    page=int(profile["pdfPage"])
    with tempfile.TemporaryDirectory() as td:
        prefix=str(Path(td)/"page")
        subprocess.run(["pdftoppm","-f",str(page),"-l",str(page),"-r","300","-gray","-png","-singlefile",str(path),prefix],check=True,timeout=120)
        out=run(["tesseract",prefix+".png","stdout","-l","eng","--psm","6","tsv"])
    entries=list(csv.DictReader(io.StringIO(out),delimiter="\t"))
    page_row=next(r for r in entries if r["level"]=="1")
    w,h=int(page_row["width"]),int(page_row["height"])
    words=[]
    for r in entries:
        if r["level"]!="5" or not r["text"].strip():continue
        x=(int(r["left"])+int(r["width"])/2)/w;y=(int(r["top"])+int(r["height"])/2)/h
        words.append((x,y,r["text"],float(r["conf"])))
    for i,(y0,y1) in enumerate(zip(profile["rowBounds"],profile["rowBounds"][1:]),1):
        row={};conf=[]
        for key,(x0,x1) in profile["columns"].items():
            matches=sorted((z for z in words if x0<=z[0]<x1 and y0<=z[1]<y1),key=lambda z:(z[1],z[0]))
            row[key]=" ".join(z[2] for z in matches);conf.extend(z[3] for z in matches)
        row["_confidence"]=round(min(conf),1) if conf else None
        row["_row"]=i
        yield row

def records(path,profile):
    kind=profile["format"]
    if kind=="pdf-grid":yield from from_grid(path,profile);return
    if kind=="pdf-text":
        page=int(profile["pdfPage"]);end=int(profile.get("pdfEndPage",page))
        s=run(["pdftotext","-layout","-f",str(page),"-l",str(end),str(path),"-"])
        rx=re.compile(profile["rowPattern"])
        for i,line in enumerate(s.splitlines(),1):
            m=rx.fullmatch(line.strip())
            if m:yield dict(m.groupdict(),_row=i)
        return
    if kind=="csv":
        with path.open(encoding="utf-8-sig",newline="") as f:
            for i,r in enumerate(csv.DictReader(f,delimiter=profile.get("delimiter",",")),2):
                if None in r:raise ValueError("CSV column count mismatch")
                yield dict(r,_row=i)
        return
    if kind=="html":
        p=Tables();p.feed(path.read_text(encoding="utf-8-sig"));t=p.tables[profile["tableIndex"]]
        if not t:raise ValueError("empty or spanning table; configure a dedicated adapter")
        headers=t[profile.get("headerRow",0)]
        if len(set(headers))!=len(headers):raise ValueError("duplicate HTML headers")
        for i,r in enumerate(t[profile.get("headerRow",0)+1:],profile.get("headerRow",0)+2):
            if len(r)!=len(headers):raise ValueError("HTML column count mismatch")
            yield dict(zip(headers,r),_row=i)
        return
    raise ValueError("unsupported format")

def norm(v):
    return " ".join(unicodedata.normalize("NFKC",str(v or "")).split()).casefold()

def extract(path,profile,source_hash=None):
    if not re.fullmatch(r"[a-z0-9-]+",profile["id"]):raise ValueError("invalid profile id")
    if not str(profile["sourceUrl"]).startswith("https://") or not profile["rights"].strip():raise ValueError("source rights metadata required")
    specs={x["sourceEvent"]:x for x in profile["events"]}
    if len(specs)!=len(profile["events"]):raise ValueError("duplicate source event")
    groups=defaultdict(list);issues=[];observed=0
    fields=profile["fields"]
    for raw in records(path,profile):
        observed+=1
        val=lambda key: str(raw.get(fields.get(key,key),"") or "").strip()
        event=val("event") if "event" in fields else profile.get("sourceEvent","")
        if event not in specs:
            issues.append({"row":raw.get("_row"),"reason":"unknown event","sourceEvent":event});continue
        spec=specs[event];errs=[];name=val("name");n=val("noc")
        noc=profile.get("nocMap",{}).get(n,n.upper())
        if not name:errs.append("missing name")
        if not re.fullmatch(r"[A-Z]{3}",noc):errs.append("unmapped NOC")
        ranktext=val("rank");rank=int(ranktext) if re.fullmatch(r"[1-9]\d*",ranktext) else None
        statusraw=val("status")
        status=profile.get("statusMap",{}).get(statusraw,statusraw.upper()) if statusraw else ("OK" if rank is not None else "REVIEW")
        if status not in ("OK","DNS","DNF","DSQ"):errs.append("unclassified or unknown status")
        if status=="OK" and rank is None:errs.append("missing positive rank")
        if status in ("DNS","DNF","DSQ") and rank is not None:errs.append("rank on non-finisher")
        medalraw=val("medal");medal=profile.get("medalMap",{}).get(medalraw,medalraw)
        # No medal is inferred from rank. Missing explicit medal on top-three requires review.
        if medal not in ("","Gold","Silver","Bronze"):errs.append("unknown medal")
        if rank in (1,2,3) and not medal:errs.append("medal not explicitly verified")
        if medal and {"Gold":1,"Silver":2,"Bronze":3}.get(medal)!=rank:errs.append("medal/rank mismatch")
        row={"name":name,"noc":noc,"rank":rank,"status":status,"medal":medal}
        typ=spec["resultType"]
        if typ=="score":
            v=val("score").replace(",",".")
            if re.fullmatch(r"\d+(?:\.\d+)?",v):row["score"]=float(v)
            elif status=="OK" or v:errs.append("unparsed score")
        elif typ=="time":
            v=val("time")
            if re.fullmatch(r"\d+(?::\d{1,2}){0,2}(?:[.,]\d+)?",v):row["time"]=v.replace(",",".")
            elif status=="OK" or v:errs.append("unparsed time")
        elif typ!="rank":raise ValueError("unknown result type")
        if raw.get("_confidence") is not None and raw["_confidence"]<80:errs.append("low OCR confidence")
        if profile["format"]=="pdf-grid":errs.append("scan requires visual verification")
        row["_review"]={"row":raw.get("_row"),"confidence":raw.get("_confidence"),"issues":errs,"cells":{k:val(k) for k in ("name","noc","rank","status","medal","score","time") if k in fields}}
        groups[event].append(row)
        if errs:issues.append({"row":raw.get("_row"),"event":event,"reason":errs})
    out=[]
    for k,spec in specs.items():
        rows=groups[k];count=spec["expectedRows"]
        if type(count) is not int or count<=0:raise ValueError("independent expectedRows required")
        if len(rows)!=count:issues.append({"event":k,"reason":"row count mismatch","expected":count,"actual":len(rows)})
        seen=set()
        for r in rows:
            key=(norm(r["name"]),r["noc"])
            if key in seen:issues.append({"event":k,"reason":"duplicate candidate","name":r["name"]})
            seen.add(key)
        out.append({"event":spec["event"],"title":spec["title"],"sourcePage":spec["sourcePage"],"resultType":spec["resultType"],"expectedRows":count,"complete":False,"rows":rows})
    return {"schema":1,"year":str(profile["year"]),"season":profile["season"],"sport":profile["sport"],"source":profile["source"],"sourceUrl":profile["sourceUrl"],"rights":profile["rights"],"sourceVerified":False,"events":out,"extraction":{"profile":profile["id"],"sha256":source_hash or hashlib.sha256(path.read_bytes()).hexdigest(),"format":profile["format"],"observed":observed,"issues":issues,"reviewRequired":True}}

def selftest():
    spec={"id":"test","format":"csv","year":"1924","season":"Winter","sport":"Example","source":"Synthetic test","sourceUrl":"https://example.org/data","rights":"synthetic","sourceEvent":"e","fields":{"name":"Name","noc":"Nation","rank":"Place","medal":"Medal","score":"Score","status":"Status"},"events":[{"sourceEvent":"e","event":"Example","title":"Test","sourcePage":1,"resultType":"score","expectedRows":2}]}
    with tempfile.TemporaryDirectory() as td:
        p=Path(td)/"x.csv"
        p.write_text('Name,Nation,Place,Medal,Score,Status\n"A, Test",SWE,1,Gold,9.5,OK\nB,NOR,2,Silver,8.5,OK\n',encoding="utf-8")
        d=extract(p,spec);assert d["extraction"]["observed"]==2;assert d["events"][0]["rows"][0]["score"]==9.5
        assert d["sourceVerified"] is False and d["events"][0]["complete"] is False
        assert not d["extraction"]["issues"]
        p.write_text("Name,Nation,Place,Medal,Score,Status\nA,SWE,1,,nonsense,OK\n",encoding="utf-8")
        assert len(extract(p,spec)["extraction"]["issues"])==2
        p=Path(td)/"x.html";p.write_text("<table><tr><th>Name</th><th>Nation</th><th>Place</th><th>Medal</th><th>Score</th><th>Status</th></tr><tr><td>A</td><td>SWE</td><td>1</td><td>Gold</td><td>9.5</td><td>OK</td></tr></table>",encoding="utf-8")
        assert extract(p,dict(spec,format="html",tableIndex=0))["extraction"]["observed"]==1
        p.write_text("<table><tr><td colspan='2'>ambiguous</td></tr></table>",encoding="utf-8")
        try:extract(p,dict(spec,format="html",tableIndex=0));raise AssertionError("spanning table accepted")
        except ValueError:pass
    print("EXTRACT SELFTEST PASS: 7 checks")

if __name__=="__main__":
    a=argparse.ArgumentParser();a.add_argument("--selftest",action="store_true");a.add_argument("--profile",type=Path);a.add_argument("--input",type=Path);a.add_argument("--output",type=Path);args=a.parse_args()
    if args.selftest:selftest()
    else:
        if not all((args.profile,args.input,args.output)):a.error("profile, input and output required")
        profile=json.loads(args.profile.read_text(encoding="utf-8"));result=extract(args.input,profile)
        args.output.parent.mkdir(parents=True,exist_ok=True)
        args.output.write_text(json.dumps(result,ensure_ascii=False,indent=2)+"\n",encoding="utf-8")
        print("EXTRACT SUMMARY",json.dumps({"profile":profile["id"],"observed":result["extraction"]["observed"],"issues":len(result["extraction"]["issues"]),"draft":str(args.output)}))
