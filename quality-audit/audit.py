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
    variants=[raw,raw.translate(str.maketrans({'æ':'a','Æ':'A','ø':'o','Ø':'O','å':'a','Å':'A','ö':'o','Ö':'O','ä':'a','Ä':'A'})),raw.encode('ascii','ignore').decode(),unicodedata.normalize('NFKD',raw).encode('ascii','ignore').decode()]
    forms={t for v in variants if len(t:=tokens(v))>=2}
    return forms | {tuple(sorted(x.replace('oe','o').replace('ae','a') for x in t)) for t in forms}

def edition(r):
    try:y=str(int(float(r['year'])))
    except (ValueError,TypeError):y=str(r['year'])
    return (y,str(r['season']).strip().title(),str(r['noc']).strip().upper())

def source_awards(rows):
    return {(r['year'],r['season'],sk(r['sport']),event(r['event'],r['sport']),r['medal']):r for r in rows if r['medal'] in MEDALS}

class Index:
    def __init__(self,rows):
        self.by_id=C.defaultdict(list);self.scope=C.defaultdict(list)
        self.edition=C.defaultdict(set);self.career=C.defaultdict(set)
        self.pairs=C.defaultdict(set);self.forms=C.defaultdict(set)
        self.nation_forms=C.defaultdict(set);self.nation_pairs=C.defaultdict(set)
        self.nation_exact=C.defaultdict(set);self.editions_by_id=C.defaultdict(set)
        self.token_index=C.defaultdict(set)
        for r in rows:
            i=r['id'];noc=r['noc'];sp=sk(r['sport'])
            if not i or not noc:continue
            k=edition(r)+(sp,)
            self.editions_by_id[i].add(k[:3])
            self.by_id[i].append(r);self.scope[k+(i,)].append(r)
            self.forms[k+(i,)].update(t for n in [r['name'],*r.get('aliases',[])] for t in signatures(n))
        for k,forms in self.forms.items():
            y,se,noc,sp,i=k
            for form in forms:
                self.edition[y,se,noc,sp,form].add(i)
                self.career[noc,sp,form].add(i)
                self.nation_forms[noc,i].add(form)
                self.nation_exact[noc,form].add(i)
                for token in form:
                    if len(token)>=4:self.token_index[y,se,noc,token].add(i)
                for pair in set(itertools.combinations(form,2)):
                    if all(len(x)>1 for x in pair):
                        self.pairs[y,se,noc,sp,pair].add(i)
                        self.nation_pairs[noc,pair].add(i)
    def lookup(self,r):
        scope=edition(r)+(sk(r['sport']),)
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
        if career:return career,'other_edition_name_candidate'
        # Sport and event taxonomies differ across sources. Search the whole
        # national career before calling an identity unmatched.
        noc=scope[2]
        loose=set().union(*(self.nation_exact.get((noc,s),set()) for s in sig))
        for s in sig:
            if all(len(x)>1 for x in s):
                for pair in itertools.combinations(s,2):
                    for i in self.nation_pairs.get((noc,pair),set()):
                        if any(abs(len(s)-len(t))<=3 and (C.Counter(s)<=C.Counter(t) or C.Counter(t)<=C.Counter(s)) for t in self.nation_forms[noc,i]):loose.add(i)
        if not loose:
            # One shared long token in the same edition and delegation is
            # only a lead for manual review, never a resolved identity.
            leads=set()
            for form in sig:
                for token in form:
                    if len(token)>=4:leads.update(self.token_index.get(scope[:3]+(token,),set()))
            if leads:return leads,'partial_name_review'
            return set(),'no_identity_match'
        same={i for i in loose if scope[:3] in self.editions_by_id[i]}
        return (same,'same_edition_sport_unmapped') if same else (loose,'other_edition_name_candidate')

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
            if method=='partial_name_review':issue='partial_name_review'
            elif len(hits)>1:issue='ambiguous_identity'
            elif method=='no_identity_match':issue='possible_missing_athlete'
            elif method in ('other_edition_name_candidate','same_edition_sport_unmapped'):issue='possible_missing_edition_or_sport'
            else:
                i=next(iter(hits));matched_ids.add(i)
                scope=edition(r)+(sk(r['sport']),i)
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
    # A sport taxonomy mismatch must never classify an already present person as absent.
    s,q=audit(Index([r]),[{**ref,'sport':'Cross Country Skiing, Nordic'}],'test','url')
    assert q[0]['findings'][0]['reason']=='possible_missing_edition_or_sport'
    p={**r,'id':'p','name':'Michael Fred Phelps, II','aliases':[],'noc':'USA','sport':'Swimming','year':'2004','season':'Summer','event':"Swimming Men's 400 metres Individual Medley"}
    h,m=Index([p]).lookup({**p,'name':'Michael Phelps','sport':'Aquatics','year':'2004.0','season':'summer'})
    assert h=={'p'} and m=='same_edition_sport_unmapped'
    # Known damaged raw names: compare both accent stripping and literal
    # character loss, but never approve a new identity from these forms.
    assert signatures('Johannes Høsflot Klæbo') & signatures('KLAEBO Johannes Hoesflot') or signatures('Johannes Høsflot Klæbo') & signatures('Johannes Hsflot Klbo')
    assert signatures('Věra Čáslavská') & signatures('Vera Caslavska')
    s,q=audit(Index([r]),[{**ref,'name':'Bjørn Unknown'}],'test','url')
    assert q[0]['findings'][0]['reason']=='partial_name_review' and not s.get('matched_awards')
    print('Reference-first audit: 12 regression tests passed')

def main():
    a=argparse.ArgumentParser();a.add_argument('--snapshot',type=pathlib.Path);a.add_argument('--nations',type=pathlib.Path);a.add_argument('--out',type=pathlib.Path);a.add_argument('--selftest',action='store_true');x=a.parse_args();selftest()
    if x.selftest:return
    data=json.loads(x.snapshot.read_text(encoding='utf-8'));index=Index(data['rows']);nations=read(x.nations)
    nation_labels=C.defaultdict(set)
    for n in nations:
        if n.get('country'):nation_labels[n['noc']].update(signatures(n['country']))
    # Additional common delegation labels in team-only references.
    for noc,label in [('USA','United States'),('GBR','Great Britain'),('URS','Soviet Union'),('ROC','Russian Olympic Committee')]:
        nation_labels[noc].update(signatures(label))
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
                original_count=len(refs)
                refs=[r for r in refs if not (signatures(r['name']) & nation_labels[r['noc']])]
                if not refs:raise ValueError('no individual reference rows')
                # Source-side sentinel: Phelps and Dæhlie must not be falsely
                # reported as completely missing if the live snapshot contains them.
                for target,noc in [('Michael Phelps','USA'),('Bjørn Dæhlie','NOR')]:
                    check=[r for r in refs if r['noc']==noc and signatures(r['name']) & signatures(target)]
                    if check and (target!='Bjørn Dæhlie' or data['meta']['restoredRows']>=15):
                        assert any(index.lookup(r)[0] for r in check),'known present athlete falsely absent: '+target
                stats,q=audit(index,refs,ident,url)
                summaries[ident]={'status':'compared','delegation_labels_excluded':original_count-len(refs),**stats,'sha256':hashlib.sha256(path.read_bytes()).hexdigest()}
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
    for target in ('latynina','shakhlin','caslavska','scherbo','comaneci','nykanen'):
        for q in [q for q in queue if target in ''.join(tokens(q['name']))][:2]:
            ids={i for f in q['findings'] for i in f['candidate_ids']}
            print('DIAGNOSTIC',json.dumps({'name':q['name'],'source':q['source'],'status':q['status'],'candidates':[{'id':i,'names':sorted({r['name'] for r in index.by_id[i]}),'sports':sorted({r['sport'] for r in index.by_id[i]})} for i in sorted(ids)[:20]]},ensure_ascii=False),flush=True)
    print('AUDIT_SUMMARY',json.dumps(summary,ensure_ascii=False),flush=True)
    if any(v['status']!='compared' for v in summaries.values()):raise SystemExit(2)
if __name__=='__main__':main()
