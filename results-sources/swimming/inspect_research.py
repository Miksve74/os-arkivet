"""Inspect XLSX package schema only; no source rows exported."""
import zipfile, xml.etree.ElementTree as ET, sys, json, hashlib, re
from pathlib import Path
p=Path(sys.argv[1])
if hashlib.md5(p.read_bytes()).hexdigest()!="10a55c3a9f54588c09af95e80db7a743":raise ValueError("Figshare checksum mismatch")
ns={"m":"http://schemas.openxmlformats.org/spreadsheetml/2006/main"}
result=[]
with zipfile.ZipFile(p) as z:
    shared=[]
    if "xl/sharedStrings.xml" in z.namelist():
        root=ET.fromstring(z.read("xl/sharedStrings.xml"))
        shared=["".join(t.text or "" for t in s.findall(".//m:t",ns)) for s in root.findall("m:si",ns)]
    for name in sorted(z.namelist()):
        if not re.fullmatch(r"xl/worksheets/sheet\d+\.xml",name):continue
        root=ET.fromstring(z.read(name))
        rows=root.findall(".//m:sheetData/m:row",ns)
        headers=[]
        if rows:
            for c in rows[0].findall("m:c",ns):
                v=c.find("m:v",ns);value=v.text if v is not None else ""
                if c.attrib.get("t")=="s":value=shared[int(value)]
                elif c.attrib.get("t")=="inlineStr":value="".join(t.text or "" for t in c.findall(".//m:t",ns))
                headers.append(value)
        # Only header-like labels, never arbitrary cell content.
        fields=["name","athlete","swimmer","participant","id","year","olympic","gender","sex","stroke","distance","event","time","rank","place","position","country","nation","noc","reaction","speed","final","medal"]
        keywords=sorted({k for h in headers if isinstance(h,str) for k in fields if re.search(r"\b"+k+r"\b",h.lower().replace("_"," "))})
        result.append({"sheet":name,"physical_rows":len(rows),"header_cells":len(headers),"recognized_header_keywords":keywords})
out={"status":"schema_only","sheets":result}
Path(sys.argv[2]).write_text(json.dumps(out,indent=2))
print("RESEARCH SCHEMA",json.dumps(out))
