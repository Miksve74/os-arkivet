"""Stage 7: local instruction-model translation pilot (no publication)."""
import json,re,sys,time,unicodedata,urllib.request
from pathlib import Path
from collections import Counter
ROOT=Path(__file__).resolve().parents[1]
OUT=Path(sys.argv[1]); OUT.mkdir(parents=True,exist_ok=True)
CASES=[
    ("Q39562",5,0,["Phelps"],["guld","medley"]),
    ("Q39562",7,0,["Phelps","Mark Spitz","Brendan Hansen","Aaron Peirsol","Jason Lezak"],["guld","medley"]),
    ("Q254946",5,0,["Cseh","Phelps","Lochte"],["brons","medley"]),
    ("Q254946",6,1,["Cseh","Phelps","Chad le Clos","Joseph Schooling"],["fjärilsim","silver","olympiskt rekord"]),
    ("Q353966",4,0,["Hall","Anthony Ervin"],["frisim","guld","silver","brons"]),
    ("Q47478268",1,2,[],["guld","silver","stor backe"]),
    ("Q39562",11,2,["Phelps","Kosuke Hagino"],["guld","medley"]),
    ("Q353966",3,1,["Hall"],["världsrekord","frisim","medley"]),
]
# Use exact source text only; reference translation is never sent to the model.
SYSTEM="""Du är en svensk sportredaktör och professionell översättare.
Översätt källtexten till naturlig, idiomatisk svenska för ett historiskt OS-arkiv.
Översätt varje sakuppgift troget. Lägg inte till nya fakta, ta inte bort detaljer,
ändra aldrig årtal, placeringar, medaljvalörer, namn, antal eller tävlingstider.
Använd svenska idrottstermer: event=gren eller lopp, butterfly=fjärilsim,
freestyle=frisim, individual medley=individuellt medley, relay=lagkapp i simning,
world record=världsrekord, Olympic record=olympiskt rekord.
Nordic combined=nordisk kombination, lagkonkurransen=lagtävlingen,
stor bakke=stor backe, Vinter-OL=vinter-OS. Bevara namnen.
Svara bara med översättningen, utan förklaringar, rubriker eller citattecken."""
def fold(text):
    return "".join(c for c in unicodedata.normalize("NFKD",text.casefold()) if not unicodedata.combining(c))
def numbers(text):return Counter(re.findall(r"\d+",text))
def translate(source,lang):
    req={"model":"qwen3-4b","messages":[{"role":"system","content":SYSTEM},{"role":"user","content":f"Källspråk: {lang}. Översätt följande källtext ordagrant i sak men idiomatiskt i stil.\n\n{source}\n\n/no_think"}],"temperature":0.2,"top_p":0.8,"seed":42,"max_tokens":500,"chat_template_kwargs":{"enable_thinking":False}}
    with urllib.request.urlopen(urllib.request.Request("http://127.0.0.1:8080/v1/chat/completions",data=json.dumps(req).encode(),headers={"Content-Type":"application/json"}),timeout=100) as response:
        choice=json.load(response)["choices"][0]
    value=choice["message"].get("content","").strip()
    if not value or choice.get("finish_reason")!="stop" or "<think>" in value or "</think>" in value:raise ValueError("Empty, incomplete or reasoning-contaminated response")
    return value
def main():
    report=[]
    for i,(qid,section,paragraph,names,terms) in enumerate(CASES):
        a=json.loads((ROOT/"public/biographies"/(qid+".json")).read_text())["article"]
        source=a["sections"][section]["paragraphs"][paragraph]
        ref=a["translation"]["sections"][section]["paragraphs"][paragraph]
        # Check only names present in the source; never require model to invent a name.
        names=[n for n in names if fold(n) in fold(source)]
        start=time.monotonic()
        result={"qid":qid,"section":section,"paragraph":paragraph,"sameAsStage6":i<6,"language":a["lang"],"sourceRevision":a["revision"],"source":source,"reviewedReference":ref}
        try:
            value=translate(source,a["lang"])
            result.update(model="Qwen/Qwen3-4B-GGUF Q4_K_M",translation=value,missingNames=[n for n in names if fold(n) not in fold(value)],missingTerms=[t for t in terms if fold(t) not in fold(value)],numericDifference=numbers(source)!=numbers(value),status="review",seconds=round(time.monotonic()-start,2))
        except Exception as e:
            result.update(status="failed",error=str(e),seconds=round(time.monotonic()-start,2))
        report.append(result)
        print(json.dumps(result,ensure_ascii=False),flush=True)
        (OUT/"benchmark.json").write_text(json.dumps(report,ensure_ascii=False,indent=2)+"\n")
    for label,rows in [("comparable",report[:6]),("all",report)]:
        summary={"group":label,"cases":len(rows),"translated":sum(x["status"]=="review" for x in rows),"numericWarnings":sum(x.get("numericDifference",False) for x in rows),"nameWarnings":sum(bool(x.get("missingNames")) for x in rows),"termWarnings":sum(bool(x.get("missingTerms")) for x in rows)}
        print(json.dumps(summary),flush=True)
        (OUT/(label+"-summary.json")).write_text(json.dumps(summary,indent=2)+"\n")
    return 0 if all(x["status"]=="review" for x in report) else 1
if __name__=="__main__":sys.exit(main())
