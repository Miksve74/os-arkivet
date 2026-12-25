#!/usr/bin/env python3
"""Read-only local medalist review prioritisation; no external query or promotion."""
import argparse,csv,json,re,unicodedata
from collections import Counter,defaultdict
from pathlib import Path
MEDALS={'Gold','Silver','Bronze'}
def load(path):return json.loads(Path(path).read_text(encoding='utf-8'))
def read_registry(path,marker):
    return json.loads(re.search(marker,Path(path).read_text(encoding='utf-8'))[1])
def forms(value):
    return ' '.join(re.findall(r'[^\W_]+',unicodedata.normalize('NFKD',value).encode('ascii','ignore').decode().casefold()))
def deleted(value):
    return ' '.join(re.findall(r'[^\W_]+',unicodedata.normalize('NFC',value).encode('ascii','ignore').decode().casefold()))
def plausible(original,candidate):
    """Review candidates only, with an exact result scope supplied by caller."""
    a,b=forms(original),forms(candidate)
    if not a or not b or a==b:return False
    if deleted(candidate)==a:return True
    aa,bb=a.split(),b.split()
    # Full/used name, added middle name or previous/current name. Never infer identity.
    if len(aa)>=2 and len(bb)>=2:
        def subseq(small,big):
            it=iter(big)
            return all(any(t==wanted for t in it) for wanted in small)
        # Exact two-name subsequence or deleted-letter full-name signature.
        if len(aa)!=len(bb) and (subseq(aa,bb) or subseq(bb,aa)):return True
        if aa[0]==bb[0] and aa[-1]==bb[-1] and len(aa)>=3 and len(bb)>=3:return True
        # Same order and several exact tokens, at most one different token.
        if len(aa)==len(bb) and len(aa)>=3 and sum(x!=y for x,y in zip(aa,bb))==1:return True
    return False
def gaps(profile):
    p=profile or {}
    return {'verifiedQid':bool((p.get('verifiedName') is True or p.get('frontPage') is True) and re.fullmatch(r'Q\d+',p.get('qid',''))),
            'curatedPortrait':bool(p.get('photo') and p['photo'].get('src') and p['photo'].get('source')),
            'curatedBiographyEvidence':bool((p.get('curated') or {}).get('text') or (p.get('curated') or {}).get('story') or p.get('wiki'))}
def priority_key(case,profiles,observed=()):
    g=gaps(profiles.get(str(case.get('canonicalId',case['id']))))
    return (0 if str(case['id']) in observed else 1,-int(case.get('medalCount',0)),sum(g.values()),int(case['id']))
def rawkey(r):return (str(r['ID']),r['Year'],r['Season'],r['Sport'],r['Event'],r['NOC'],r['Medal'])
def scan(csvpath,root=Path('.')):
    q=load(root/'name-audit/medalist-deletion-review-queue.json')
    observed=load(root/'name-audit/observed-name-cases.json')['cases']
    profiles=read_registry(root/'public/top-profiles.mjs',r'export const topProfiles=(\{[\s\S]*?\});')
    patches=read_registry(root/'public/index.html',r'const verifiedResultNames=(\[[\s\S]*?\]);')
    merges=load(root/'identity-agent/verified-merges.json')['merges']
    known={str(p['id']):p for p in patches if p.get('id')}
    canonical={memb['id']:m['canonicalId'] for m in merges if m.get('status')=='verified' for memb in m['members']}
    rows=defaultdict(list); rawmed=defaultdict(list)
    with Path(csvpath).open(encoding='utf-8-sig',newline='') as f:
        for r in csv.DictReader(f):
            if r['Medal'] not in MEDALS or not r['ID'].isdigit():continue
            rawmed[r['ID']].append(r);rows[rawkey(r)].append(r)
    covered=set(); matches=defaultdict(dict); all_nonexact=set(); ambiguities=set()
    strict={str(c['id']) for c in q['candidates']}
    observed_ids={str(c['id']) for c in observed if c.get('status')!='verified_name_patch'}
    # Scan only known exact result links. Supplement name is candidate evidence, not identity proof.
    for path in sorted((root/'public/results').glob('*.json')):
        d=load(path)
        if not isinstance(d,dict) or not isinstance(d.get('events'),list) or not all(k in d for k in ('year','season','sport')):continue
        for e in d['events']:
            if not isinstance(e.get('rows'),list) or not e.get('event'):continue
            for sr in e['rows']:
                if not str(sr.get('id','')).isdigit() or sr.get('medal') not in MEDALS or not sr.get('name'):continue
                k=(str(sr['id']),str(d['year']),d['season'],d['sport'],e['event'],sr.get('noc'),sr['medal'])
                rr=rows.get(k,[])
                if len(rr)!=1:
                    if rr:ambiguities.add(k)
                    continue
                covered.add(k);r=rr[0];id=k[0];name=sr['name'];orig=r['Name']
                if name==orig:continue
                all_nonexact.add(id)
                if id in strict or id in known or id in canonical or id in {str(o['id']) for o in observed}:continue
                profile=profiles.get(id) or {}
                if gaps(profile)['verifiedQid'] and forms(name) in {forms(v) for v in [profile.get('name',''),(profile.get('curated') or {}).get('title',''),*(profile.get('aliases') or [])] if v}:continue
                if not plausible(orig,name):continue
                # Same candidate may occur in multiple exact medal rows. Keep all source references.
                matches[id][k]={'original':orig,'candidate':name,'year':k[1],'season':k[2],'sport':k[3],'event':k[4],'noc':k[5],'medal':k[6],'age':r['Age'],'sourcePage':e.get('sourcePage'),'supplement':str(path.relative_to(root))}
    def medals(id):return len({rawkey(r)[1:] for r in rawmed[id]})
    extra=[{'id':i,'medalCount':medals(i),'status':'unverified_review_required','matches':list(v.values()),'reason':'exact_result_scope_name_difference_outside_strict_queue'} for i,v in matches.items()]
    for c in extra:c['curatedEvidence']=gaps(profiles.get(c['id']))
    extra.sort(key=lambda c:priority_key(c,profiles,observed_ids))
    strict_open=[c for c in q['candidates'] if c.get('status')=='unverified_review_required']
    strict_open.sort(key=lambda c:priority_key(c,profiles,observed_ids))
    # Distinct known canonical medalist IDs, not unique-person census; unresolved duplicate IDs may persist.
    groups=defaultdict(set);names=defaultdict(set);sport=defaultdict(set);nocs=defaultdict(set)
    for i,rs in rawmed.items():
        ci=canonical.get(i,i)
        for r in rs:
            groups[ci].add(rawkey(r)[1:]);names[ci].add((known.get(i) or {}).get('name') or r['Name']);sport[ci].add(r['Sport']);nocs[ci].add(r['NOC'])
    uncovered=[]
    for i,ms in groups.items():
        g=gaps(profiles.get(i))
        if all(g.values()):continue
        uncovered.append({'id':i,'medalCount':len(ms),'names':sorted(names[i]),'sports':sorted(sport[i]),'nocs':sorted(nocs[i]),'curatedEvidence':g,'status':'curated_evidence_incomplete_not_verified_live_gap'})
    uncovered.sort(key=lambda c:priority_key(c,profiles,observed_ids))
    return {'schema':1,'method':'Local exact raw athlete ID+edition+season+sport+event+NOC+medal record intersection, age retained as review evidence. No candidate is an error or merge. Curated registry absence is not evidence that the live profile lacks a biography or photo. Raw medal counts include historical entries and unresolved duplicate IDs. No external API requests. Candidate lists are bounded top-200 snapshots; rerun as reviewed IDs resolve to advance through ranked candidates.',
      'coverage':{'rawMedalRows':sum(map(len,rawmed.values())),'distinctRawMedalistIds':len(rawmed),'canonicalMedalistIds':len(groups),'exactSuppMedalRowsMatched':len(covered),'exactSuppMedalistIdsMatched':len({k[0] for k in covered}),'ambiguousExactRawScopeRows':len(ambiguities),'nonidenticalNameIds':len(all_nonexact),'strictQueueTotal':len(q['candidates']),'strictQueueUnresolved':len(strict_open),'additionalReviewCandidates':len(extra),'incompleteCuratedEvidenceIds':len(uncovered),'withoutCuratedQid':sum(not c['curatedEvidence']['verifiedQid'] for c in uncovered),'withoutCuratedPortrait':sum(not c['curatedEvidence']['curatedPortrait'] for c in uncovered),'withoutCuratedBiographyEvidence':sum(not c['curatedEvidence']['curatedBiographyEvidence'] for c in uncovered)},
      'observedCases':observed,'strictNextPriority':[{'id':c['id'],'medalCount':c['medalCount'],'curatedEvidence':gaps(profiles.get(str(c['id']))),'matches':c['matches'][:1]} for c in strict_open[:100]],
      'additionalReviewCandidatesTop200':extra[:200],
      'incompleteCuratedEvidenceTop200':uncovered[:200]}
if __name__=='__main__':
    ap=argparse.ArgumentParser(description=__doc__);ap.add_argument('--csv',required=True);ap.add_argument('--out',required=True);a=ap.parse_args()
    report=scan(a.csv);Path(a.out).write_text(json.dumps(report,ensure_ascii=False,indent=2)+'\n',encoding='utf-8');print(json.dumps(report['coverage']))
