#!/usr/bin/env python3
"""Find damaged Unicode names using Wikidata CC0 facts. Candidate-only audit."""
import argparse, csv, json, re, unicodedata, urllib.request, urllib.parse
from collections import defaultdict, Counter
from pathlib import Path
from datetime import datetime, timezone

def tokens(s):
    return ' '.join(re.findall(r'[a-z0-9]+',s.casefold()))
def deleted(s):
    # Reproduce the observed legacy damage: non-ASCII letters were dropped.
    return tokens(unicodedata.normalize('NFC',s).encode('ascii','ignore').decode())
def sport(s):
    k=tokens(s)
    return {'cross country skiing':'cross country skiing','artistic gymnastics':'gymnastics',
            'speed skating':'speed skating','track and field':'athletics',
            'road cycling':'cycling','cycle sport':'cycling'}.get(k,k)
def estimated_birth(age,year):
    try:
        a=float(age)
        y=int(year)
        if a.is_integer() and 8<=a<=100 and 1896<=y<=2100:return y-int(a)
    except (TypeError,ValueError,OverflowError):
        pass
    return None

def read_raw(path,noc):
    people={}
    with path.open(encoding='utf-8-sig',newline='') as f:
        for r in csv.DictReader(f):
            if r['NOC']!=noc or not r['ID'] or not r['Name']:continue
            p=people.setdefault(r['ID'],{'id':r['ID'],'names':set(),'scopes':set(),'births':set(),'medalist':False})
            p['names'].add(r['Name'])
            p['scopes'].add((r['Name'],r['Year'],r['Season'],r['Sport']))
            birth=estimated_birth(r['Age'],r['Year'])
            if birth is not None:p['births'].add(birth)
            p['medalist'] |= r['Medal'] in ('Gold','Silver','Bronze')
    return people

def reference(noc):
    if not re.fullmatch('[A-Z]{3}',noc):raise ValueError(noc)
    nordic={'NOR':('Q20','"en","nb","nn","no"'),'SWE':('Q34','"en","sv"'),'DEN':('Q35','"en","da"'),'FIN':('Q33','"en","fi","sv"'),'ISL':('Q189','"en","is"')}
    entity,langs=nordic.get(noc,(None,'"en"'))
    country=f'VALUES ?country {{ wd:{entity} }}' if entity else f'?country wdt:P984 "{noc}" .'
    country_qid={'NOR':'Q20','SWE':'Q34','DEN':'Q35','FIN':'Q33','ISL':'Q189'}.get(noc)
    country_clause=f"VALUES ?country {{ wd:{country_qid} }}" if country_qid else f'?country wdt:P984 "{noc}" .'
    query=f"""SELECT DISTINCT ?person ?name ?native ?birth ?sportLabel ?olympedia WHERE {{
      {country}
      ?person wdt:P27 ?country; wdt:P8286 ?olympedia; wdt:P569 ?birth; wdt:P641 ?sport.
      ?person rdfs:label ?name. FILTER(LANG(?name) IN ({langs}))
      ?sport rdfs:label ?sportLabel. FILTER(LANG(?sportLabel)="en")
      OPTIONAL {{ {{ ?person wdt:P1559 ?native. }} UNION {{ ?person skos:altLabel ?native. FILTER(LANG(?native)="en") }} UNION {{ ?person rdfs:label ?native. FILTER(LANG(?native) IN ("sv","nb","nn","da","fi","is")) }} }}
    }}"""
    url='https://query.wikidata.org/sparql?'+urllib.parse.urlencode({'query':query,'format':'json'})
    req=urllib.request.Request(url,headers={'Accept':'application/sparql-results+json','User-Agent':'OS-arkivet name-quality audit/1.0 (https://github.com/Miksve74/os-arkivet)'})
    with urllib.request.urlopen(req,timeout=85) as r:
        return [{k:v['value'] for k,v in x.items()} for x in json.load(r)['results']['bindings']]

def match(people,refs,noc):
    index=defaultdict(list)
    for r in refs:
        m=re.match(r'^(\d{4})-',r.get('birth',''))
        if not m:continue
        for n in {r.get('name',''),r.get('native','')}:
            n=unicodedata.normalize('NFC',n)
            k=deleted(n)
            if len(k.split())<2 or not any(c.isalpha() and ord(c)>127 for c in n):continue
            index[k].append((r,n,int(m.group(1))))
    candidates=[];ambiguous=[];stats=Counter()
    for p in people.values():
        hits=defaultdict(list)
        for original in p['names']:
            if not original.isascii():continue
            for r,n,birth in index.get(tokens(original),[]):
                stats['signature_hits']+=1
                if not p['births'] or not any(abs(y-birth)<=1 for y in p['births']):continue
                # Outlying age records are retained for review, never auto-published.
                stats['compatible_birth_hits']+=1
                scopes=sorted(s for s in p['scopes'] if s[0]==original and sport(s[3])==sport(r['sportLabel']))
                if not scopes:continue
                stats['compatible_sport_hits']+=1
                _,year,season,sp=scopes[0]
                hits[r['person']].append({'id':p['id'],'original':original,'name':n,'noc':noc,
                    'year':year,'season':season,'sport':sp,'birthYear':birth,
                    'medalist':p['medalist'],'source':r['person'],'olympediaId':r['olympedia'],
                    'evidence':'exact dropped-non-ASCII signature, compatible age, NOC and sport'})
        if not hits:continue
        # Do not choose between different full names, source IDs or raw names.
        unique={(x['original'],x['name'],x['source']) for v in hits.values() for x in v}
        if len(hits)!=1 or len(unique)!=1:
            ambiguous.append({'id':p['id'],'candidates':[x for v in hits.values() for x in v][:10]});continue
        candidates.append(next(iter(hits.values()))[0])
    reverse=Counter(x['source'] for x in candidates)
    safe=[]
    for x in candidates:
        if reverse[x['source']]!=1:ambiguous.append({'id':x['id'],'candidates':[x],'reason':'same reference matched multiple raw IDs'})
        else:safe.append(x)
    safe.sort(key=lambda x:(not x['medalist'],x['name']))
    return {'noc':noc,'raw_ids':len(people),'reference_rows':len(refs),'diagnostics':{'reference_signatures':len(index),**stats},'candidates':safe,'ambiguous':ambiguous}

def selftest():
    p={'id':'1','names':{'Marit Bjrgen'},'births':{1980,1981},'scopes':{('Marit Bjrgen','2010','Winter','Cross Country Skiing')},'medalist':True}
    r={'person':'https://www.wikidata.org/entity/Q1','name':'Marit Bjørgen','birth':'1980-03-21T00:00:00Z','sportLabel':'cross-country skiing','olympedia':'1'}
    a=match({'1':p},[r],'NOR')
    assert len(a['candidates'])==1 and a['candidates'][0]['name']=='Marit Bjørgen'
    assert not match({'1':p},[{**r,'birth':'1990-01-01T00:00:00Z'}],'NOR')['candidates']
    assert not match({'1':p},[{**r,'sportLabel':'swimming'}],'NOR')['candidates']
    assert not match({'1':p},[r,{**r,'person':'https://www.wikidata.org/entity/Q2'}],'NOR')['candidates']
    assert not match({'1':p,'2':{**p,'id':'2'}},[r],'NOR')['candidates']
    assert estimated_birth('24.0','1896')==1872
    assert estimated_birth('24','1896')==1872
    assert estimated_birth('','1896') is None
    assert estimated_birth('NA','1896') is None
    assert estimated_birth('24.5','1896') is None
    assert estimated_birth('nan','1896') is None
    assert estimated_birth('101.0','1896') is None
    import tempfile
    with tempfile.TemporaryDirectory() as d:
        path=Path(d)/'athletes.csv'
        path.write_text('ID,Name,NOC,Age,Year,Season,Sport,Medal\n1,Marit Bjrgen,NOR,30.0,2010,Winter,Cross Country Skiing,Gold\n',encoding='utf-8')
        people=read_raw(path,'NOR')
        assert people['1']['births']=={1980}
        assert len(match(people,[r],'NOR')['candidates'])==1
    print('Mass name audit: 14 tests passed (including raw decimal CSV age)')
def main():
    a=argparse.ArgumentParser()
    a.add_argument('--csv',type=Path);a.add_argument('--nocs',default='NOR,SWE,DEN,FIN,ISL')
    a.add_argument('--out',type=Path,default=Path('name-audit-report.json'));a.add_argument('--selftest',action='store_true')
    args=a.parse_args();selftest()
    if args.selftest:return
    if not args.csv:a.error('--csv required')
    results=[];errors=[]
    for noc in args.nocs.split(','):
        try:
            p=read_raw(args.csv,noc)
            x=match(p,reference(noc),noc);results.append(x)
            print(json.dumps({k:v if k not in ('candidates','ambiguous') else len(v) for k,v in x.items()},ensure_ascii=False),flush=True)
            for c in x['candidates'][:15]:print('CANDIDATE '+json.dumps(c,ensure_ascii=False),flush=True)
        except Exception as e:
            errors.append({'noc':noc,'error':str(e)});print('BLOCKED',noc,str(e),flush=True)
    report={'schema':1,'status':'candidate_only_not_verified_or_published','created':datetime.now(timezone.utc).isoformat(),'results':results,'errors':errors}
    args.out.write_text(json.dumps(report,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
    print('TOTAL',sum(len(x['candidates']) for x in results),'candidates;',len(errors),'blocked NOCs')
    if not results:raise SystemExit(2)
if __name__=='__main__':main()
