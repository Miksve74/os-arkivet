"""Generate reviewable Swedish biographical translations. No hosted inference API.
Outputs are NOT published automatically; retain source revision and CC BY-SA.
"""
import json, os, re, sys
from pathlib import Path
from collections import Counter
import torch
from transformers import AutoTokenizer, AutoModelForSeq2SeqLM

torch.set_num_threads(min(4, os.cpu_count() or 1))
models={}
def model_for(lang):
    lang={'nn':'no','nb':'no','zh-hant':'zh','zh-Hant':'zh'}.get(lang,lang)
    name={'en':'Helsinki-NLP/opus-mt-en-sv','no':'Helsinki-NLP/opus-mt-no-sv'}.get(lang,'facebook/m2m100_418M')
    if name not in models:
        tokenizer=AutoTokenizer.from_pretrained(name, trust_remote_code=False)
        model=AutoModelForSeq2SeqLM.from_pretrained(name, trust_remote_code=False).eval()
        models[name]=(tokenizer,model)
    tok,model=models[name]
    extra={}
    if name.startswith('facebook/'):
        if lang not in tok.lang_code_to_id: raise ValueError(f'Unsupported language {lang}')
        tok.src_lang=lang
        extra['forced_bos_token_id']=tok.get_lang_id('sv')
    return name,tok,model,extra

def chunks(text,tok):
    parts=re.split(r'(?<=[.!?。！？])\s+',text)
    current=''
    for p in parts:
        candidate=(current+' '+p).strip()
        if len(tok.encode(candidate))<=400: current=candidate;continue
        if current: yield current;current=''
        if len(tok.encode(p))<=400:current=p;continue
        # Fallback at whitespace boundaries. Do not truncate silently.
        words=p.split()
        if len(words)==1: raise ValueError('Sentence exceeds translation token budget')
        for word in words:
            candidate=(current+' '+word).strip()
            if len(tok.encode(candidate))>400:
                if not current: raise ValueError('Word exceeds token budget')
                yield current;current=word
            else: current=candidate
        if len(tok.encode(current))>400: raise ValueError('Word exceeds token budget')
    if current:yield current

def translated(text,tok,model,extra):
    result=[]
    for chunk in chunks(text,tok):
        inputs=tok(chunk,return_tensors='pt',truncation=False)
        with torch.inference_mode():
            output=model.generate(**inputs, max_new_tokens=560, num_beams=3, **extra)
        if output.shape[-1]>=561:raise ValueError('Translation exceeded output budget')
        value=tok.decode(output[0],skip_special_tokens=True).strip()
        if not value:raise ValueError('Empty translation')
        result.append(value)
    return ' '.join(result)

def main():
    source=json.loads(Path(sys.argv[1]).read_text())
    out=Path(sys.argv[2]);out.mkdir(parents=True,exist_ok=True)
    report=[]
    for item in source:
        qid=item['qid'];a=item['article']
        if not re.fullmatch(r'Q\d+',qid):continue
        try:
            if a['lang']=='sv':
                (out/(qid+'.json')).write_text(json.dumps(item,ensure_ascii=False,indent=2)+'\n')
                report.append({'qid':qid,'status':'review','numericDifferences':0,'model':'Swedish original'})
                continue
            name,tok,model,extra=model_for(a['lang'])
            headings={};sections=[];warnings=0;numeric_flags=[]
            for section in a['sections']:
                path=[]
                for h in section['path']:
                    if h['title'] not in headings:headings[h['title']]=translated(h['title'],tok,model,extra)
                    path.append(dict(h,title=headings[h['title']]))
                paragraphs=[]
                for p in section['paragraphs']:
                    value=translated(p,tok,model,extra)
                    if Counter(re.findall(r'\d+',p))!=Counter(re.findall(r'\d+',value)):
                        warnings+=1
                        numeric_flags.append({'section':len(sections),'paragraph':len(paragraphs),'sourceDigits':re.findall(r'\d+',p),'translatedDigits':re.findall(r'\d+',value)})
                    paragraphs.append(value)
                sections.append({'path':path,'paragraphs':paragraphs})
            a['translation']={'version':1,'lang':'sv','sourceLang':a['lang'],'sourceRevision':a['revision'],'method':'Maskinöversättning – '+name,'sections':sections}
            (out/(qid+'.json')).write_text(json.dumps(item,ensure_ascii=False,indent=2)+'\n')
            report.append({'qid':qid,'status':'review','numericDifferences':warnings,'numericFlags':numeric_flags,'model':name})
        except Exception as e:
            report.append({'qid':qid,'status':'failed','error':str(e)})
    (out/'review-report.json').write_text(json.dumps(report,indent=2)+'\n')
    print(json.dumps(report,indent=2))
    if source and not any(r['status']=='review' for r in report):sys.exit(1)
if __name__=='__main__':main()
