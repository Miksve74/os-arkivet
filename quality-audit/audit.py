#!/usr/bin/env python3
"""Reference-first audit. Findings are review candidates, never new awards."""
import argparse, collections as C, itertools, json, pathlib, re, sys, tempfile, unicodedata, hashlib
from datetime import datetime,timezone
sys.path.insert(0,str(pathlib.Path(__file__).resolve().parents[1]/'data-validation'))
from compare_sources import read_source,ROOT,tokens
from validate_medals import download,read,MEDALS
from build_corrections import ANALYT,TOKYO,read_analyt,read_tokyo,sk,event

def signatures(s):
    if not s:return set()
    raw=unicodedata.normalize('NFC',str(s))
    variants=[raw,raw.translate(str.maketrans({'æ':'a','Æ':'A','ø':'o','Ø':'O','å':'a','Å':'A','ö':'o','Ö':'O','ä':'a','Ä':'A'})),raw.encode('ascii','ignore').decode()]
    return {t for v in variants if len(t:=tokens(v))>=2}

def source_awards(rows):
    return {(r['year'],r['season'],sk(r['sport']),event(r['event'],r['sport']),r['medal']):r for r in rows if r['medal'] in MEDALS}

class Index:
    def __init__(self,rows):
        self.by_id=C.defaultdict(list);self.scope=C.defaultdict(list)
        self.edition=C.defaultdict(set);self.career=C.defaultdict(set)
        self.pairs=C.defaultdict(set);self.forms=C.defaultdict(set)
        for r in rows:
            i=r['id'];noc=r['noc'];sp=sk(r['sport'])
            if not i or not noc:continue
            k=(r['year'],r['season'],noc,sp)
            self.by_id[i].append(r);self.scope[k+(i,)].append(r)
            self.forms[k+(i,)].update(t for n in [r['name'],*r.get('aliases',[])] for t in signatures(n))
        for k,forms in self.forms.items():
            y,se,noc,sp,i=k
            for form in forms:
                self.edition[y,se,noc,sp,form].add(i)
                self.career[noc,sp,form].add(i)
                for pair in set(itertools.combinations(form,2)):
                    if all(len(x)>1 for x in pair):self.pairs[y,se,noc,sp,pair].add(i)
    def lookup(self,r):
        scope=(r['year'],r['season'],r['noc'],sk(r['sport']))
        sig=signatures(r['name'])
        hits=set().union(*(self.edition.get(scope+(s,),set()) for s in sig))
        if hits:return hits,'exact_or_documented_alias'
        # Full token subset only, never initials or fuzzy-only auto-approval.
        pool=set()
        for s in sig:
            if all(len(x)>1 for x in s):
                for pair in itertools.combinations(s,2):pool.update(self.pairs.get(scope+(pair,),set()))
        for i in pool:
            if any(abs(len(a)-len(b))<=3 and (C.Counter(a)<=C.Counter(b) or C.Counter(b)<=C.Counter(a)) for a in sig for b in self.forms[scope+(i,)]):
                hits.add(i)
        if hits:return hits,'short_or_full_name_candidate'
        career=set().union(*(self.career.get(scope[2:]+(s,),set()) for s in sig))
        return career,'other_edition_name_candidate' if career else 'no_identity_match'

def audit(index,refs,source,url):
    groups=C.defaultdict(list)
    for r in refs:
        if not r['name'] or not r['noc'] or r['medal'] not in MEDALS:continue
        groups[(r['noc'],r['ref_id'] or r['name'])].append(r)
    counts=C.Counter();queue=[]
    for (noc,refid),career in groups.items():
        ref_awards=list(source_awards(career).values())
        career_totals=C.Counter(r['medal'] for r in ref_awards)
        counts['reference_identities']+=1
        counts['reference_awards']+=len(ref_awards)
        if career_totals['Gold']:counts['reference_gold_identities']+=1
        matched_ids=set();findings=[]
        for r in ref_awards:
            counts['awards_examined']+=1
            hits,method=index.lookup(r)
            issue=None
            if len(hits)>1:issue='ambiguous_identity'
            elif method=='no_identity_match':issue='possible_missing_athlete'
            elif method=='other_edition_name_candidate':issue='possible_missing_edition_or_sport'
            else:
                i=next(iter(hits));matched_ids.add(i)
                scope=(r['year'],r['season'],noc,sk(r['sport']),i)
                existing=index.scope[scope]
                # For report purposes, normalized event labels can still differ.
                same=[x for x in existing if event(x['event'],x['sport'])==event(r['event'],r['sport'])]
                if len(same)==1 and same[0]['medal']==r['medal']:
                    counts['matched_awards']+=1
                    continue
                if len(same)==1:issue='possible_medal_conflict' if same[0]['medal'] else 'possible_missing_medal'
                elif len(same)>1:issue='ambiguous_event'
                else:issue='unmapped_event_or_missing_start'
            counts[issue]+=1
            findings.append({'year':r['year'],'season':r['season'],'sport':r['sport'],'event':r['event'],'medal':r['medal'],'reason':issue,'method':method,'candidate_ids':sorted(hits)})
        if findings:
            if not matched_ids and all(f['reason']=='possible_missing_athlete' for f in findings):status='no_identity_match_in_any_reference_award'
            elif len(matched_ids)>1:status='reference_identity_split_or_ambiguous'
            else:status='review_required'
            queue.append({'source':source,'source_url':url,'reference_id':refid,'name':career[0]['name'],'noc':noc,
                'reference_gold':career_totals['Gold'],'reference_silver':career_totals['Silver'],'reference_bronze':career_totals['Bronze'],
                'reference_awards':len(ref_awards),'matched_ids':sorted(matched_ids),'status':status,'findings':findings})
    counts['review_identities']=len(queue)
    counts['no_identity_match_careers']=sum(x['status']=='no_identity_match_in_any_reference_award' for x in queue)
    return dict(counts),queue

def priority(q):
    return (not bool(q['reference_gold']),q['status']!='no_identity_match_in_any_reference_award',-q['reference_gold'],-q['reference_awards'],q['name'],q['source'])

def selftest():
    r=dict(id='a',name='Bjørn Dæhlie',aliases=['Bjrn Dhlie'],year='1992',season='Winter',noc='NOR',sport='Cross Country Skiing',event="Cross Country Skiing Men's 50 kilometres",medal='Gold')
    ref={**r,'name':'Bjorn Daehlie','ref_id':'external'}
    i=Index([r]);assert audit(i,[ref],'test','url')[0]['matched_awards']==1
    s,q=audit(Index([]),[ref],'test','url');assert s['no_identity_match_careers']==1 and q[0]['reference_gold']==1
    s,q=audit(Index([{**r,'year':'1994'}]),[ref],'test','url');assert q[0]['findings'][0]['reason']=='possible_missing_edition_or_sport'
    s,q=audit(Index([{**r,'medal':''}]),[ref],'test','url');assert q[0]['findings'][0]['reason']=='possible_missing_medal'
    s,q=audit(Index([r,{**r,'id':'b'}]),[ref],'test','url');assert q[0]['findings'][0]['reason']=='ambiguous_identity'
    s,q=audit(Index([r]),[{**ref,'event':"Men's 30 kilometres"}],'test','url');assert q[0]['findings'][0]['reason']=='unmapped_event_or_missing_start'
    s,q=audit(Index([r]),[ref,ref],'test','url');assert s['reference_awards']==1
    print('Reference-first audit: 7 regression tests passed')

def main():
    a=argparse.ArgumentParser();a.add_argument('--snapshot',type=pathlib.Path);a.add_argument('--nations',type=pathlib.Path);a.add_argument('--out',type=pathlib.Path);a.add_argument('--selftest',action='store_true');x=a.parse_args();selftest()
    if x.selftest:return
    data=json.loads(x.snapshot.read_text(encoding='utf-8'));index=Index(data['rows']);nations=read(x.nations)
    sources={s['id']:s['url'] for s in json.loads((ROOT/'sources.json').read_text())}
    sources.update(tokyo=TOKYO,olympanalyt=ANALYT)
    summaries={};queue=[]
    x.out.mkdir(parents=True,exist_ok=True)
    with tempfile.TemporaryDirectory() as d:
        for ident,url in sources.items():
            path=pathlib.Path(d)/(ident+'.csv')
            try:
                download(url,path)
                refs=list(read_tokyo(path,nations) if ident=='tokyo' else read_analyt(path) if ident=='olympanalyt' else read_source(ident,path,nations))
                if not refs:raise ValueError('empty reference')
                stats,q=audit(index,refs,ident,url)
                summaries[ident]={'status':'compared',**stats,'sha256':hashlib.sha256(path.read_bytes()).hexdigest()}
                queue.extend(q);print('REFERENCE',ident,json.dumps(stats,sort_keys=True),flush=True)
            except Exception as e:
                summaries[ident]={'status':'failed','error':str(e)}
                print('BLOCKED',ident,repr(e),flush=True)
    queue.sort(key=priority)
    summary={'schema':1,'created':datetime.now(timezone.utc).isoformat(),'snapshot':data['meta'],'sources':summaries,
             'review_records':len(queue),'gold_priority_records':sum(bool(q['reference_gold']) for q in queue),'note':'Reference sources overlap; counts are per source and are not confirmed missing athletes. No publication or automatic medal award.'}
    for path,obj in [('summary.json',summary),('review-queue.json',queue)]:
        (x.out/path).write_text(json.dumps(obj,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
    for q in queue[:30]:print('PRIORITY',json.dumps({k:v for k,v in q.items() if k!='findings'},ensure_ascii=False),flush=True)
    print('AUDIT_SUMMARY',json.dumps(summary,ensure_ascii=False),flush=True)
    if any(v['status']!='compared' for v in summaries.values()):raise SystemExit(2)
if __name__=='__main__':main()
