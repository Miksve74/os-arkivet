"""Small, reproducible translation quality pilot; never publishes results."""
import json,re,sys,time,unicodedata
from pathlib import Path
from collections import Counter
from translate_biographies import model_for,translated
ROOT=Path(__file__).resolve().parents[1]
OUT=Path(sys.argv[1])
OUT.mkdir(parents=True,exist_ok=True)
CASES=[
    ("Q39562", 5,0,["Phelps"],["guld","medley"]),
    ("Q39562", 7,0,["Phelps","Mark Spitz","Brendan Hansen","Aaron Peirsol","Jason Lezak"],["guld","medley"]),
    ("Q254946",5,0,["Cseh","Phelps","Lochte"],["brons","medley"]),
    ("Q254946",6,1,["Cseh","Phelps","Chad le Clos","Joseph Schooling"],["fjärilsim","silver","olympiskt rekord"]),
    ("Q353966",4,0,["Hall","Anthony Ervin"],["frisim","guld","silver","brons"]),
    ("Q47478268",1,2,[],["guld","silver","stor backe"]),
]
NUM=re.compile(r"\d+")
def fold(text):
    return "".join(c for c in unicodedata.normalize("NFKD", text.casefold()) if not unicodedata.combining(c))
def numbers(text):
    return Counter(NUM.findall(text))
def main():
    report=[]
    for qid,section,paragraph,names,terms in CASES:
        item=json.loads((ROOT/"public/biographies"/(qid+".json")).read_text())
        a=item["article"]
        source=a["sections"][section]["paragraphs"][paragraph]
        reference=a["translation"]["sections"][section]["paragraphs"][paragraph]
        start=time.monotonic()
        result={"qid":qid,"section":section,"paragraph":paragraph,"language":a["lang"],"sourceRevision":a["revision"],"source":source,"reviewedReference":reference}
        try:
            name,tok,model,extra=model_for(a["lang"])
            value=translated(source,tok,model,extra)
            result.update(model=name,translation=value,missingNames=[n for n in names if fold(n) not in fold(value)],missingTerms=[t for t in terms if fold(t) not in fold(value)],numericDifference=numbers(source)!=numbers(value),status="review",seconds=round(time.monotonic()-start,2))
        except Exception as e:
            result.update(status="failed",error=str(e),seconds=round(time.monotonic()-start,2))
        report.append(result)
        print(json.dumps(result,ensure_ascii=False),flush=True)
        (OUT/"benchmark.json").write_text(json.dumps(report,ensure_ascii=False,indent=2)+"\n")
    summary={"cases":len(report),"translated":sum(x["status"]=="review" for x in report),"numericWarnings":sum(x.get("numericDifference",False) for x in report),"nameWarnings":sum(bool(x.get("missingNames")) for x in report),"termWarnings":sum(bool(x.get("missingTerms")) for x in report)}
    print(json.dumps(summary),flush=True)
    (OUT/"benchmark-summary.json").write_text(json.dumps(summary,indent=2)+"\n")
    return 0 if summary["translated"]==summary["cases"] else 1
if __name__=="__main__":
    sys.exit(main())
