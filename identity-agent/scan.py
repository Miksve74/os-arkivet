#!/usr/bin/env python3
"""Identify duplicate *archive* person IDs. The output is a review queue, never a merge."""
import argparse,csv,hashlib,itertools,json,re,unicodedata
from collections import defaultdict,Counter
from difflib import SequenceMatcher
from pathlib import Path
import sys
sys.path.insert(0,str(Path(__file__).resolve().parents[1]))
from cloudflare.pooled_freeze import defer_ci_stage_write

MEDALS={'Gold','Silver','Bronze'}
TRANS=str.maketrans({'ø':'o','ł':'l','ð':'d','þ':'th','æ':'ae','ß':'ss','œ':'oe','đ':'d','ı':'i'})
def words(x):
    x=unicodedata.normalize('NFKD',str(x).casefold().translate(TRANS))
    return re.findall(r'[^\W\d_]+',''.join(c for c in x if not unicodedata.combining(c)),re.UNICODE)
def norm(x):return ' '.join(words(x))
def event_key(x):
    # Distinguish distances and numbered events; name normalization drops digits.
    x=unicodedata.normalize('NFKD',str(x).casefold().translate(TRANS))
    return ' '.join(re.findall(r'[^\W_]+',''.join(c for c in x if not unicodedata.combining(c)),re.UNICODE))
def forms(x):
    # Alternate family names, initials, quotes, and missing non-ASCII letters are hypotheses only.
    a=norm(x);b=norm(re.sub(r'\([^)]*\)',' ',x));c=norm(''.join(i for i in x if ord(i)<128))
    return {i for i in (a,b,c,' '.join(sorted(a.split())), ' '.join(sorted(b.split()))) if len(i.split())>=2}
def sport(s):
    s=re.sub(r'\s*\([^)]*\)\s*$','',s);x=norm(s)
    return {'artistic gymnastics':'gymnastics','road cycling':'cycling','track cycling':'cycling','cycling road':'cycling','cycling track':'cycling','military ski patrol':'military patrol','cross country skiing':'cross country skiing','hockey':'field hockey','synchronized swimming':'artistic swimming','synchronised swimming':'artistic swimming','rowing':'rowing'}.get(x,x)
def birth_range(year,age):
    try:
        y=int(float(year));a=float(age)
        if not 8<=a<=100 or not 1896<=y<=2026:return set()
        # Age may refer to Jan 1, competition, or postponed Tokyo edition.
        # Deliberately allow an extra year on either side; this is NOT date of birth.
        return set(range(y-int(a)-2,y-int(a)+2))
    except (ValueError,TypeError):return set()
def loads_const(html,key,default):
    m=re.search(r'const '+re.escape(key)+r'\s*=\s*(\[.*?\]);',html,re.S)
    return json.loads(m.group(1)) if m else default
def clean(s):return str(s or '').strip()
def read_profiles(base,root,prepared=None):
    people={}
    def add(id,name,sex,noc,sp,year,season,event,medal,age='',birth=''):
        if not id or not name or not year:return
        p=people.setdefault(id,dict(id=id,names=set(),sex=set(),nocs=set(),sports=set(),editions=set(),scopes=set(),ages=[],births=set(),medals=set(),events=set()))
        p['names'].add(name);p['sex'].update([sex] if sex else []);p['nocs'].update([noc] if noc else []);p['sports'].add(sport(sp));p['editions'].add((year,season));p['scopes'].add((year,season,noc,sport(sp)))
        p['events'].add((year,season,noc,sport(sp),event_key(event)))
        if medal in MEDALS:p['medals'].add((year,season,sport(sp),event_key(event),medal))
        b=birth_range(year,age)
        if b:p['ages'].append(b)
        if birth:p['births'].add(birth)
    if prepared:
        for x in json.loads(prepared.read_text()):
            add(*[clean(x.get(k)) for k in ['id','name','sex','noc','sport','year','season','event','medal','age']])
            if clean(x.get('id')) in people:people[clean(x['id'])]['names'].update(clean(n) for n in [x.get('originalName'),*(x.get('nameAliases') or [])] if n)
    else:
        with base.open(encoding='utf-8-sig',newline='') as f:
            for x in csv.DictReader(f):
                add(*[clean(x.get(k)) for k in ['ID','Name','Sex','NOC','Sport','Year','Season','Event','Medal','Age']])
        html=(root/'public/index.html').read_text(encoding='utf-8')
        for p in loads_const(html,'verifiedResultNames',[]):
            id=clean(p.get('id'))
            if id in people:people[id]['names'].update(clean(n) for n in [p.get('original'),p.get('name'),*(p.get('aliases') or [])] if n)
        for p in loads_const(html,'verifiedMissingAthletes',[]):
            for e in p.get('editions',[]):
                for ev in e.get('events',p.get('events',[])):
                    if not isinstance(ev,dict):continue
                    add(clean(p.get('id')),clean(p.get('name')),clean(p.get('sex')),clean(e.get('noc',p.get('noc'))),clean(e.get('sport',p.get('sport'))),clean(e.get('year')),clean(e.get('season','Winter')),clean(ev.get('event')),clean(ev.get('medal')),birth=clean(p.get('birth')))
            if p.get('id') in people:people[p['id']]['names'].update(p.get('aliases',[]))
    for p in people.values():
        p['forms']=set().union(*(forms(n) for n in p['names']))
        p['birth_window']=set.intersection(*p['ages']) if p['ages'] else set()
        if p['births']:
            by={int(d[:4]) for d in p['births'] if re.fullmatch(r'\d{4}-\d{2}-\d{2}',d)}
            if by:p['birth_window']=by
        p.pop('ages')
    return people

def external_anchors(people,source):
    if not source:return {},0
    # Names are anchored in the same edition, NOC and discipline, not by comparing numeric IDs.
    # Require unique matching archive *and* source IDs within a single scope; across editions
    # the same external ID is allowed to be a candidate link to different archive IDs.
    src=defaultdict(set)
    with source.open(encoding='utf-8-sig',newline='') as f:
        for x in csv.DictReader(f):
            try:y=str(int(float(x['year'])))
            except (ValueError,KeyError):continue
            si=clean(x.get('athlete_id'));n=clean(x.get('as'));noc=clean(x.get('noc'));se=clean(x.get('type'));sp=sport(clean(x.get('discipline')))
            if not (si and n and noc and sp):continue
            for name in forms(n):src[(y,se,noc,sp,name)].add(si)
    anchor=defaultdict(set);scope_link=defaultdict(set);body=defaultdict(set)
    for id,p in people.items():
        for scope in p['scopes']:
            for n in p['forms']:
                si=src.get((*scope,n),set())
                if len(si)==1:
                    eid=next(iter(si));scope_link[(id,scope)].add(eid);body[(*scope,eid)].add(id)
    for (id,scope),ids in scope_link.items():
        if len(ids)==1:
            eid=next(iter(ids))
            if len(body[(*scope,eid)])==1:anchor[id].add(eid)
    return {i:next(iter(ids)) for i,ids in anchor.items() if len(ids)==1},sum(len(ids)>1 for ids in anchor.values())

def pair_key(a,b):return tuple(sorted([a,b]))
def generate(people,anchors,known):
    blocks=defaultdict(set);large=0
    for id,p in people.items():
        for n in p['forms']:
            blocks[('exact',n)].add(id)
            ts=n.split()
            # Shared last name, compatible given-name prefix, same discipline and NOC.
            # Name permutations are covered by exact sorted tokens; block on all token pairs
            # to catch additional middle names without expanding to a quadratic full scan.
            if len(ts)>=2:
                for a,b in itertools.combinations(sorted(set(ts)),2):
                    if len(a)<2 or len(b)<2:continue
                    for sp in p['sports']:
                        for noc in p['nocs']:blocks[('words',noc,sp,a,b)].add(id)
                if len(ts[0])>1 and len(ts[-1])>=3:
                    for sp in p['sports']:
                        for noc in p['nocs']:blocks[('initial',noc,sp,ts[0][0],ts[-1])].add(id)
        if id in anchors:blocks[('external',anchors[id])].add(id)
    pairs=defaultdict(set)
    skipped=0
    for k,ids in blocks.items():
        if len(ids)<2:continue
        if len(ids)>65:large+=1;skipped+=len(ids);continue
        for a,b in itertools.combinations(sorted(ids),2):
            key=pair_key(a,b)
            if key not in known:pairs[key].add(k[0])
    out=[]
    for (a,b),signals in pairs.items():
        p,q=people[a],people[b];same=p['forms']&q['forms'];same_sp=p['sports']&q['sports'];same_noc=p['nocs']&q['nocs']
        if p['sex'] and q['sex'] and not p['sex']&q['sex']:continue
        bw1,bw2=p['birth_window'],q['birth_window'];birth=bool(bw1&bw2);conflict=bool(bw1 and bw2 and not birth)
        if conflict and 'external' not in signals:continue
        if not same_sp and not same and 'external' not in signals:continue
        if not same_noc and not birth and 'external' not in signals:continue
        if 'external' not in signals and not same and 'words' not in signals:
            # Fuzzy names require compatible birth estimates (not just similar initials).
            if not birth:continue
            ratio=max((SequenceMatcher(None,x,y).ratio() for x in p['forms'] for y in q['forms']),default=0)
            if ratio<.78:continue
        overlap=p['editions']&q['editions'];same_event=p['events']&q['events']
        external_same=anchors.get(a) is not None and anchors.get(a)==anchors.get(b)
        external_conflict=a in anchors and b in anchors and anchors[a]!=anchors[b]
        reason=[]
        if same:reason.append('exact_or_reordered_name')
        if 'words' in signals:reason.append('shared_name_tokens')
        if 'initial' in signals:reason.append('surname_initial')
        if same_sp:reason.append('shared_sport')
        if same_noc:reason.append('shared_noc')
        if birth:reason.append('compatible_estimated_birth_year')
        if external_same:reason.append('same_external_candidate_id')
        if external_conflict:reason.append('different_external_candidate_ids')
        if conflict:reason.append('conflicting_estimated_birth_year')
        if overlap:reason.append('overlapping_edition')
        if same_event:reason.append('same_event_collision')
        score=35*bool(same)+15*bool(same_sp)+12*bool(same_noc)+20*birth+40*external_same+8*('words' in signals)-35*external_conflict-20*conflict-18*bool(same_event)
        if score<37 and not external_same:continue
        tier='conflict' if external_conflict or conflict or same_event else 'strong_review' if score>=75 else 'review'
        def summary(x):
            return {'id':x['id'],'names':sorted(x['names']),'nocs':sorted(x['nocs']),'sports':sorted(x['sports']),'editions':[list(i) for i in sorted(x['editions'])],'estimated_birth_years':sorted(x['birth_window']),'medals':len(x['medals']),'external_candidate_id':anchors.get(x['id'])}
        out.append({'ids':[a,b],'score':score,'tier':tier,'medalist_priority':bool(p['medals'] or q['medals']),'medal_count':len(p['medals'])+len(q['medals']),'signals':reason,'profiles':[summary(p),summary(q)],'status':'unverified_candidate'})
    out.sort(key=lambda c:(not c['medalist_priority'],c['tier']=='conflict',-c['score'],-c['medal_count'],c['ids']))
    return out,large,skipped

def run(base,source,root,prepared=None):
    people=read_profiles(base,root,prepared)
    registry=json.loads((root/'identity-agent/verified-merges.json').read_text())
    known=set()
    for x in registry['merges']:
        for a,b in itertools.combinations([m['id'] for m in x['members']],2):known.add(pair_key(a,b))
    # Existing verified special cases (maintained in application).
    known.update([pair_key('56898','136632'),pair_key('58684','140234')])
    reviewed=json.loads((root/'identity-agent/reviewed-pairs.json').read_text())
    for item in reviewed['rejected']:known.add(pair_key(*item['ids']))
    anchors,ambiguous=external_anchors(people,source)
    candidates,large,skipped=generate(people,anchors,known)
    medalists={p['id'] for p in people.values() if p['medals']}
    s={'archive_ids':len(people),'medalist_ids':len(medalists),'candidate_pairs':len(candidates),'medalist_candidate_pairs':sum(c['medalist_priority'] for c in candidates),'strong_medalist_pairs':sum(c['medalist_priority'] and c['tier']=='strong_review' for c in candidates),'conflict_pairs':sum(c['tier']=='conflict' for c in candidates),'candidate_ids':len({i for c in candidates for i in c['ids']}),'external_anchor_ids':len(anchors),'ambiguous_external_anchor_ids':ambiguous,'oversize_blocks_skipped':large,'oversize_memberships_skipped':skipped,'registry_verified_groups':len(registry['merges']),'previously_reviewed_rejections':len(reviewed['rejected'])}
    return {'schema':1,'summary':s,'source_sha256':hashlib.sha256(base.read_bytes()).hexdigest(),'limitations':['Heuristic candidate count, not number of actual duplicate people. No name or age match authorizes a merge.','Birth years inferred from ages are estimates, not birth dates. External IDs are cross-source hypotheses, not direct identity evidence.','Large ambiguous blocks are reported but not exhaustively paired. No source athlete row or ranking changed.'],'next_medalist_pairs':[{'ids':c['ids'],'score':c['score'],'signals':c['signals']} for c in candidates if c['medalist_priority'] and c['tier']=='strong_review'][:100],'candidates':candidates}

def selftest():
    def p(i,n,noc='SWE',sp='swimming',y='2016',birth=1996,medal=False,sex='M'):
        return dict(id=i,names={n},forms=forms(n),sex={sex},nocs={noc},sports={sp},editions={(y,'Summer')},scopes={(y,'Summer',noc,sp)},events={(y,'Summer',noc,sp,'200m')},birth_window={birth},medals={('2016','Summer',sp,'200m','Bronze')} if medal else set())
    people={'a':p('a','Tamás Kenderesi',medal=True),'b':p('b','Tams Kenderesi',y='2020'),'c':p('c','Tamás Kenderesi',birth=1981),'d':p('d','Tamás Kenderesi',sex='F'),'e':p('e','Tamás Kenderesi',y='2016')}
    rows,_,_=generate(people,{'a':'ext1','b':'ext1','e':'ext2'},set())
    assert rows[0]['ids']==['a','b'] and rows[0]['medalist_priority']
    assert not any('c' in r['ids'] or 'd' in r['ids'] for r in rows)
    assert any(r['tier']=='conflict' and r['ids']==['a','e'] for r in rows)
    assert all(r['status']=='unverified_candidate' for r in rows)
    assert not any(r['ids']==['a','b'] for r in generate(people,{'a':'ext1','b':'ext1'},{('a','b')})[0])
    assert birth_range('2020','24') & birth_range('2016','20')
    print('IDENTITY CANDIDATE TESTS PASS')

if __name__=='__main__':
    p=argparse.ArgumentParser();p.add_argument('--base',type=Path);p.add_argument('--source',type=Path);p.add_argument('--prepared',type=Path);p.add_argument('--root',type=Path,default=Path('.'));p.add_argument('--out',type=Path);p.add_argument('--summary',type=Path);p.add_argument('--selftest',action='store_true');a=p.parse_args()
    if a.selftest:selftest()
    else:
        d=run(a.base,a.source,a.root,a.prepared)
        # Full candidate artifact is still produced; defer only the tracked
        # summary write while the release needs an immutable source tree.
        if a.summary and defer_ci_stage_write():
            print('Deferred tracked identity summary during pooled release freeze; candidate artifact retained')
            a.summary=None
        for path,val in [(a.out,d),(a.summary,{k:v for k,v in d.items() if k!='candidates'})]:
            if path:path.parent.mkdir(parents=True,exist_ok=True);path.write_text(json.dumps(val,indent=2,ensure_ascii=False)+'\n')
        print('IDENTITY SCAN',json.dumps(d['summary'],ensure_ascii=False))
