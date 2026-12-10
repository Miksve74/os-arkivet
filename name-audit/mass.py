#!/usr/bin/env python3
"""Find damaged Unicode names using Wikidata CC0 facts. Candidate-only audit."""
import argparse, csv, json, re, unicodedata, urllib.request, urllib.parse
from collections import defaultdict, Counter
from pathlib import Path
from datetime import datetime, timezone
from coverage import sufficient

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

# Cache only successful complete query responses. Never promote a partial country.
CACHE=Path('/tmp/os-name-reference-v2')
class IncompleteReference(RuntimeError):pass

def reference_query(noc,lo,hi,timeout=22,alternate=False):
    if not re.fullmatch('[A-Z]{3}',noc):raise ValueError(noc)
    countries={'NOR':('Q20','"en","nb","nn","no"'),'SWE':('Q34','"en","sv"'),'DEN':('Q35','"en","da"'),'FIN':('Q33','"en","fi","sv"'),'ISL':('Q189','"en","is"'),'CAN':('Q16','"en","fr"'),'USA':('Q30','"en"'),'GBR':('Q145','"en"'),'FRA':('Q142','"en","fr"'),'ITA':('Q38','"en","it"'),'CZE':('Q213','"en","cs"'),'TCH':('Q33946','"en","cs","sk"'),'GER':('Q183','"en","de"'),'NED':('Q55','"en","nl"')}
    entity,langs=countries.get(noc,(None,'"en"'))
    country=f'VALUES ?country {{ wd:{entity} }}' if entity else f'?country wdt:P984 "{noc}" .'
    citizenship='wdt:P27|wdt:P1532' if alternate else 'wdt:P27'
    query=f"""PREFIX xsd: <http://www.w3.org/2001/XMLSchema#>
    SELECT DISTINCT ?person ?name ?native ?birth ?sportLabel ?olympedia WHERE {{
      {country}
      ?person {citizenship} ?country; wdt:P8286 ?olympedia; wdt:P569 ?birth; wdt:P641 ?sport.
      FILTER(?birth >= "{lo:04d}-01-01T00:00:00Z"^^xsd:dateTime && ?birth < "{hi:04d}-01-01T00:00:00Z"^^xsd:dateTime)
      ?person rdfs:label ?name. FILTER(LANG(?name) IN ({langs}))
      ?sport rdfs:label ?sportLabel. FILTER(LANG(?sportLabel)="en")
      OPTIONAL {{ {{ ?person wdt:P1559 ?native. }} UNION {{ ?person skos:altLabel ?native. FILTER(LANG(?native)="en") }} UNION {{ ?person rdfs:label ?native. FILTER(LANG(?native) IN ({langs})) }} }}
    }}"""
    url='https://query.wikidata.org/sparql?'+urllib.parse.urlencode({'query':query,'format':'json'})
    req=urllib.request.Request(url,headers={'Accept':'application/sparql-results+json','User-Agent':'OS-arkivet name-quality audit/2.0 (https://github.com/Miksve74/os-arkivet)'})
    with urllib.request.urlopen(req,timeout=timeout) as r:
        payload=json.load(r)
        return [{k:v['value'] for k,v in x.items()} for x in payload['results']['bindings']]

def reference(noc,people,cache=CACHE,fetch=reference_query,budget=100,shard_years=10):
    import time
    from urllib.error import URLError, HTTPError
    if not re.fullmatch('[A-Z]{3}',noc):raise ValueError(noc)
    # Include every birth year that could satisfy the existing +/-1-year gate.
    # No birth evidence => no match possible under the existing strict matcher.
    years={y+d for p in people.values() for y in p['births'] for d in (-1,0,1)}
    if not years:return []
    cache.mkdir(parents=True,exist_ok=True)
    deadline=time.monotonic()+budget
    def store(path,obj):
        tmp=path.with_suffix('.tmp')
        tmp.write_text(json.dumps(obj,ensure_ascii=False),encoding='utf-8')
        tmp.replace(path)
    def shard(lo,hi):
        path=cache/f'{noc}-{lo}-{hi}.json'
        if path.exists():
            obj=json.loads(path.read_text(encoding='utf-8'))
            if obj.get('split'):
                mid=(lo+hi)//2
                return shard(lo,mid)+shard(mid,hi)
            return obj['rows']
        remaining=deadline-time.monotonic()
        if remaining<3:raise IncompleteReference(f'{noc}: time budget; resume {lo}-{hi}')
        try:
            rows=fetch(noc,lo,hi,timeout=min(22,max(1,int(remaining))))
        except (URLError,TimeoutError,ConnectionError) as e:
            if isinstance(e,HTTPError) and e.code not in (408,429,500,502,503,504):raise
            # Respect rate limiting; leave the shard pending for a later run.
            if isinstance(e,HTTPError) and e.code==429:
                raise IncompleteReference(f'{noc}: rate limited; resume {lo}-{hi}') from e
            if hi-lo>2:
                store(path,{'split':True})
                mid=(lo+hi)//2
                return shard(lo,mid)+shard(mid,hi)
            raise IncompleteReference(f'{noc}: retry shard {lo}-{hi}: {e}') from e
        if not isinstance(rows,list):raise ValueError('invalid reference response')
        store(path,{'rows':rows})
        return rows
    refs=[]
    # Stable 10-year shards, including all relevant raw birth years.
    for lo in sorted({(y//shard_years)*shard_years for y in years}):
        refs.extend(shard(lo,lo+shard_years))
    return refs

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
    return {'noc':noc,'raw_ids':len(people),'reference_rows':len(refs),'reference_people':len({r['person'] for r in refs if r.get('person')}),'diagnostics':{'reference_signatures':len(index),**stats},'candidates':safe,'ambiguous':ambiguous}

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

    # A timeout splits the query, and successful shards are reused on retry.
    from urllib.error import HTTPError
    with tempfile.TemporaryDirectory() as d:
        cache=Path(d);calls=[]
        def fake(noc,lo,hi,timeout):
            calls.append((lo,hi))
            if hi-lo>5:raise HTTPError('https://query.wikidata.org/sparql',504,'timeout',{},None)
            return [r] if lo<=1980<hi else []
        people={'1':{**p,'births':{1980}}}
        assert reference('NOR',people,cache,fake)==[r]
        assert any(hi-lo==10 for lo,hi in calls)
        calls.clear()
        assert reference('NOR',people,cache,fake)==[r] and not calls
    with tempfile.TemporaryDirectory() as d:
        cache=Path(d);calls=[]
        def partial(noc,lo,hi,timeout):
            calls.append((lo,hi))
            if lo>=1980:raise HTTPError('https://query.wikidata.org/sparql',429,'rate limited',{},None)
            return []
        try:reference('NOR',people,cache,partial)
        except IncompleteReference:pass
        else:raise AssertionError('partial country must not be returned')
        calls.clear()
        assert reference('NOR',people,cache,lambda *a,**k: [r])==[r]
        assert (cache/'NOR-1970-1980.json').exists()
    print('Reference shard/cache/partial-response tests passed')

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
            refs=reference(noc,p)
            ref_people=len({r['person'] for r in refs if r.get('person')})
            fallback_error=None
            if not sufficient(len(p),ref_people):
                # Independently cached, narrower country-for-sport/citizenship query.
                # Preserve primary evidence; partial alternate queries never count as complete.
                from functools import partial
                try:
                    extra=reference(noc,p,cache=CACHE/'country-for-sport-v1',
                        fetch=partial(reference_query,alternate=True),budget=65,shard_years=5)
                    refs=list({json.dumps(r,sort_keys=True,ensure_ascii=False):r for r in refs+extra}.values())
                except IncompleteReference as e:
                    fallback_error=str(e)
            x=match(p,refs,noc)
            x['coverage_sufficient']=sufficient(len(p),x['reference_people'])
            x['alternate_error']=fallback_error
            results.append(x)
            print(json.dumps({k:v if k not in ('candidates','ambiguous') else len(v) for k,v in x.items()},ensure_ascii=False),flush=True)
            for c in x['candidates'][:15]:print('CANDIDATE '+json.dumps(c,ensure_ascii=False),flush=True)
        except Exception as e:
            errors.append({'noc':noc,'error':str(e)});print('BLOCKED',noc,str(e),flush=True)
    report={'schema':1,'status':'candidate_only_not_verified_or_published','created':datetime.now(timezone.utc).isoformat(),'results':results,'errors':errors}
    args.out.write_text(json.dumps(report,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
    print('TOTAL',sum(len(x['candidates']) for x in results),'candidates;',len(errors),'blocked NOCs')
    if not results:raise SystemExit(2)
if __name__=='__main__':main()
