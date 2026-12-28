#!/usr/bin/env python3
"""Deterministic, local candidate-only Nordic official-used-name audit. Never promotes."""
import argparse,csv,hashlib,json,re,unicodedata
from collections import Counter,defaultdict
from pathlib import Path
MEDALS={'Gold','Silver','Bronze'}

def load(p): return json.loads(p.read_text(encoding='utf-8'))
def tokens(s): return re.findall(r'[a-z0-9]+',s.casefold())
def norm(s): return tokens(unicodedata.normalize('NFKD',s.translate(str.maketrans({'ø':'o','Ø':'O','æ':'ae','Æ':'Ae'}))).encode('ascii','ignore').decode())
def deleted(s): return tokens(unicodedata.normalize('NFC',s).encode('ascii','ignore').decode())
def subseq(a,b):
    it=iter(b)
    return len(a)>=2 and all(any(t==wanted for t in it) for wanted in a)
def classify(raw,cert):
    if raw==cert:return 'identical'
    a,b=norm(raw),norm(cert); d,rd=deleted(cert),deleted(raw)
    # Compare both normal accent-folded and literal deletion signatures, including used names.
    if any(ord(c)>127 and c.isalpha() for c in cert) and (d==rd or subseq(d,rd)) and not subseq(b,a):return 'deleted-letter'
    if a==b:return 'accent-or-transliteration'
    if subseq(b,a) or subseq(d,rd):return 'short-used-name'
    return 'other-difference'
def rawkey(r):return (str(r['ID']),r['Year'],r['Season'],r['Sport'],r['Event'],r['NOC'],r['Medal'])
def certkey(d,e,s):return (str(s.get('id')),str(d['year']),d['season'],d['sport'],e['event'],s.get('noc'),s.get('medal') or '')
def exact_rows(raw,k):return raw.get(k,[]) if len(raw.get(k,[]))==1 else []
def registry_match(known,cert):return cert in known

def scan(csvpath,root,baseline,noc):
    raw=defaultdict(list); people=defaultdict(list);med=Counter()
    with csvpath.open(encoding='utf-8-sig',newline='') as f:
        for r in csv.DictReader(f):
            if r['NOC']!=noc or not r['ID'].isdigit():continue
            raw[rawkey(r)].append(r);people[r['ID']].append(r);med[r['ID']]+=r['Medal'] in MEDALS
    patches=defaultdict(list)
    patchfile=root/'public/athlete-name-patches.json'
    if patchfile.exists():patch_data=load(patchfile)
    else:patch_data=json.loads(re.search(r'const verifiedResultNames=(\[[\s\S]*?\]);',(root/'public/index.html').read_text(encoding='utf-8'))[1])
    for p in patch_data:
        if p.get('noc')==noc and p.get('id'):patches[str(p['id'])].append(p)
    profiles=json.loads(re.search(r'export const topProfiles=(\{[\s\S]*?\});',(root/'public/top-profiles.mjs').read_text(encoding='utf-8'))[1])
    merge_by_id={str(m['id']):g for g in load(root/'identity-agent/verified-merges.json')['merges'] if g.get('status')=='verified' for m in g['members']}
    holds=load(root/'name-audit/review-queue.json').get('cases',{})
    observed={str(c['id']):c.get('status') for c in load(root/'name-audit/observed-name-cases.json')['cases']}
    strict={str(c['id']):c.get('status') for c in load(root/'name-audit/medalist-deletion-review-queue.json')['candidates']}
    matched=set(); difference_ids=set(); ambiguous=set(); collected=defaultdict(dict)
    for path in sorted((root/'public/results').glob('*.json')):
        d=load(path)
        if not isinstance(d,dict) or not all(k in d for k in ('year','season','sport','events')):continue
        for e in d['events']:
            if not isinstance(e.get('rows'),list) or not e.get('event'):continue
            for s in e['rows']:
                if s.get('noc')!=noc or not s.get('name') or not str(s.get('id','')).isdigit():continue
                k=certkey(d,e,s);rr=exact_rows(raw,k)
                if not rr:
                    if raw.get(k):ambiguous.add(k)
                    continue
                matched.add(k);r=rr[0];i=k[0];name=s['name'];orig=r['Name'];category=classify(orig,name)
                if category=='identical':continue
                difference_ids.add(i)
                merge=merge_by_id.get(i,{});ci=str(merge.get('canonicalId',i));prof=profiles.get(ci,{})
                # Record scoped patch evidence only, not a global ID trust assertion.
                same_scope=[p for p in patches[i] if p.get('original')==orig and str(p.get('year'))==k[1] and p.get('season')==k[2] and p.get('sport')==k[3]]
                names={p['name'] for p in same_scope}; verified_profile=bool(prof.get('verifiedName') and re.fullmatch(r'Q\d+',prof.get('qid') or ''))
                if verified_profile:names.add(prof.get('name',''))
                if merge:names.add(merge.get('displayName',''))
                # Distinct candidate source scopes retained, identical file versions deduplicated.
                sk=(*k,orig,name,s.get('rank'),s.get('status'))
                case=collected[i].setdefault(sk,{'year':k[1],'season':k[2],'sport':k[3],'event':k[4],'noc':k[5],'medal':k[6],'age':r['Age'],'sex':r['Sex'],'team':r['Team'],'height':r['Height'],'weight':r['Weight'],'city':r['City'],'original':orig,'candidate':name,'category':category,'rank':s.get('rank'),'resultStatus':s.get('status'),'registryAgreement':registry_match(names,name),'sources':[]})
                case['sources'].append(str(path.relative_to(root)))
    groups=[]
    for i,rs in collected.items():
        rows=sorted(rs.values(),key=lambda x:(x['year'],x['season'],x['sport'],x['event'],x['candidate'],str(x['rank']),str(x['resultStatus'])))
        unresolved=[x for x in rows if not x['registryAgreement'] and x['category']!='other-difference'];other=[x for x in rows if not x['registryAgreement'] and x['category']=='other-difference']
        candidate_names={x['candidate'] for x in unresolved}; held=holds.get(noc+':'+i)
        # Never choose between competing names or prior explicit holds.
        status='candidate_review_required' if unresolved else 'other_difference_hold' if other else 'registry_agrees_not_reverified'
        if len(candidate_names)>1:status='conflicting_names_hold'
        if held and unresolved:status='prior_hold_review_required'
        groups.append({'id':i,'canonicalId':str(merge_by_id.get(i,{}).get('canonicalId',i)),'rawMedalRows':med[i],'status':status,'candidateTypes':sorted({x['category'] for x in unresolved}),'priorStrictStatus':strict.get(i),'priorObservedStatus':observed.get(i),'priorHold':bool(held),'existingMerge':i in merge_by_id,'scopeMatches':rows})
    groups.sort(key=lambda g:(g['status']!='candidate_review_required','deleted-letter' not in g['candidateTypes'],-g['rawMedalRows'],min(x['year'] for x in g['scopeMatches']),int(g['id'])))
    eligible=[g for g in groups if g['status']=='candidate_review_required']; pending=[g for g in groups if g['status'] in {'candidate_review_required','conflicting_names_hold','prior_hold_review_required'}]
    sha=hashlib.sha256(csvpath.read_bytes()).hexdigest()
    return {'schema':1,'qualityVersion':3,'noc':noc,'baseline':baseline,'rawCsvSha256':sha,'method':'Exact raw/cert ID+edition+season+sport+event+NOC+medal intersection; candidate-only, no publication. Registry agreement is not a new verification. Check NOC/federation used name + Olympedia identity/DOB/affiliation/scope before promotion; preserve old aliases, IDs, raw and cert bytes. Never auto-merge. All scope matches retained; re-run after each verified batch.', 'coverage':{'rawRows':sum(map(len,raw.values())),'distinctRawKeys':len(raw),'rawIds':len(people),'exactUniqueCertKeys':len(matched),'exactCertIds':len({k[0] for k in matched}),'ambiguousRawKeys':len(ambiguous),'nameDifferenceIds':len(difference_ids),'byStatus':dict(sorted(Counter(g['status'] for g in groups).items())),'pendingPlausibleIds':len(pending),'pendingByType':dict(sorted(Counter(t for g in pending for t in g['candidateTypes']).items())),'pendingMedalistIds':sum(g['rawMedalRows']>0 for g in pending),'eligibleByType':dict(sorted(Counter(t for g in eligible for t in g['candidateTypes']).items()))},'groups':groups}

def selftest():
    assert classify('Jan Niklas Patrik Sjberg','Patrik Sjöberg')=='deleted-letter'
    assert classify('Nils Svrd','Nils Svärd')=='deleted-letter'
    assert classify('Nils Svard','Nils Svärd')=='accent-or-transliteration'
    assert classify('Åke Gsta Pettersson','Gösta Pettersson')=='deleted-letter'
    assert classify('John Halvar Teofron Lindgren','John Lindgren')=='short-used-name'
    assert classify('Karl Lindberg','Ingvar Lindberg')=='other-difference'
    r={'ID':'1','Year':'1932','Season':'Winter','Sport':'Speed Skating','Event':'500 m','NOC':'SWE','Medal':''}; k=rawkey(r); raw={k:[r]}
    d={'year':1932,'season':'Winter','sport':'Speed Skating'};e={'event':'500 m'};s={'id':'1','noc':'SWE','medal':''}
    assert exact_rows(raw,certkey(d,e,s))==[r]
    assert not exact_rows(raw,certkey(d,{'event':'1500 m'},s))
    assert not exact_rows(raw,certkey(d,e,{**s,'noc':'NOR'}))
    assert not exact_rows({k:[r,r]},k)
    assert registry_match({'Ingvar Lindberg'},'Ingvar Lindberg')
    assert not registry_match({'Karl Lindberg'},'Ingvar Lindberg')
    assert classify('Bjrn Skjrpe','Bjørn Skjærpe')=='deleted-letter'
    assert classify('Bjorn Skjaerpe','Bjørn Skjærpe')=='accent-or-transliteration'
    print('14 strict candidate and guard tests passed')
if __name__=='__main__':
    a=argparse.ArgumentParser(description=__doc__);a.add_argument('--csv',type=Path);a.add_argument('--root',type=Path,default=Path('.'));a.add_argument('--baseline');a.add_argument('--noc',choices=['SWE','NOR'],default='SWE');a.add_argument('--out',type=Path);a.add_argument('--selftest',action='store_true');args=a.parse_args();selftest()
    if args.selftest:raise SystemExit(0)
    if not all([args.csv,args.baseline,args.out]):a.error('--csv --baseline --out required')
    report=scan(args.csv,args.root,args.baseline,args.noc);args.out.write_text(json.dumps(report,ensure_ascii=False,separators=(',',':'),sort_keys=True)+'\n',encoding='utf-8');print(json.dumps(report['coverage'],ensure_ascii=False))
