#!/usr/bin/env python3
"""Conservative promotion of character-restoration candidates. No result or ID edits."""
import argparse,csv,json,re,hashlib,unicodedata
from collections import defaultdict,Counter
from pathlib import Path
import sys
sys.path.insert(0,str(Path(__file__).resolve().parents[1]))
from cloudflare.pooled_freeze import defer_ci_stage_write
from mass import deleted,tokens,estimated_birth
from coverage import QUALITY_VERSION,sufficient,complete_country,update_queue,metrics
RX=re.compile(r'(const verifiedResultNames=)(\[[\s\S]*?\]);(\s*function applyResultNameCorrections)')
NORDIC=['NOR','SWE','FIN','ISL','DEN']
def load(path,default):
    return json.loads(path.read_text(encoding='utf-8')) if path.exists() else default
def write(path,data):
    path.write_text(json.dumps(data,ensure_ascii=False,indent=2,sort_keys=True)+'\n',encoding='utf-8')
def select(csvpath,state,n=5):
    with csvpath.open(encoding='utf-8-sig',newline='') as f:
        counts=Counter(r['NOC'] for r in csv.DictReader(f) if re.fullmatch('[A-Z]{3}',r['NOC'] or ''))
    order=NORDIC+[k for k,_ in counts.most_common() if k not in NORDIC]
    stats=state.get('countries',{})
    remaining=[k for k in order if not complete_country(stats.get(k,{}))]
    fresh=[k for k in remaining if not stats.get(k,{}).get('attempts',0)]
    retries=[k for k in remaining if stats.get(k,{}).get('attempts',0)]
    # Rotate failed/partial countries fairly without starving new countries.
    retries.sort(key=lambda k:(stats[k].get('last_run',''),stats[k].get('attempts',0),order.index(k)))
    if not fresh:return retries[:n]
    if not retries or n<2:return fresh[:n]
    retry_slots=min(2,n-1)
    first=fresh[:n-retry_slots]
    second=retries[:n-len(first)]
    return (first+second+fresh[len(first):])[:n]
def raw_index(path):
    ids=defaultdict(list);names=defaultdict(set)
    with path.open(encoding='utf-8-sig',newline='') as f:
        for r in csv.DictReader(f):
            if not r['ID']:continue
            ids[r['ID']].append(r)
            names[(r['NOC'],tokens(r['Name']))].add(r['ID'])
    return ids,names
def raw_scope(r):
    return (r['Name'],r['NOC'],r['Year'],r['Season'],r['Sport'])
def patch_scope(p):
    return (p['original'],p['noc'],p['year'],p['season'],p['sport'])
def strict_candidate(c,ids,names):
    if not re.fullmatch(r'\d+',str(c.get('id',''))):return 'invalid_id'
    if not re.fullmatch(r'https?://www\.wikidata\.org/entity/Q[1-9]\d*',c.get('source','')):return 'invalid_source'
    if not re.fullmatch(r'\d+',str(c.get('olympediaId',''))):return 'missing_reference_id'
    original=c['original'];name=c['name']
    if not original.isascii() or original==name or name.isascii() or deleted(name)!=tokens(original):return 'not_exact_letter_restoration'
    # Require the exact full raw name, not merely a shortened or fuzzy match.
    if len(tokens(original).split())<2:return 'short_name'
    rr=ids.get(c['id'],[])
    if not rr or not any(raw_scope(r)==patch_scope(c) for r in rr):return 'scope_mismatch'
    if {r['Name'] for r in rr}!={original}:return 'multiple_raw_names'
    if names[(c['noc'],tokens(original))]!={c['id']}:return 'raw_name_collision'
    births={estimated_birth(r['Age'],r['Year']) for r in rr}-{None}
    if not births or any(abs(b-c['birthYear'])>1 for b in births):return 'age_conflict'
    # Restrict automatic changes to pure lost-letter restorations, retaining punctuation.
    fold=lambda s:' '.join(unicodedata.normalize('NFC',s).encode('ascii','ignore').decode().casefold().split())
    if fold(original)!=fold(name):return 'punctuation_or_order_change'
    return None
def medalist_queue_gate(queue,patches,identity_registry,profiles=None,observed=None):
    # This file is a diagnostic: neither a spelling match nor a status label is
    # authority to publish. Queue IDs require an already committed, independent
    # verified name patch or verified identity registry resolution.
    if queue.get('schema')!=1 or not isinstance(queue.get('candidates'),list):
        raise ValueError('invalid medalist review queue')
    cases=queue['candidates']
    if queue.get('candidateCount')!=len(cases):
        raise ValueError('incomplete medalist review queue')
    by_id={str(c['id']):c for c in cases}
    if len(by_id)!=len(cases) or not all(re.fullmatch(r'\d+',i) for i in by_id):
        raise ValueError('invalid or duplicate medalist review IDs')
    patch_by_id={str(p.get('id')):p for p in patches if p.get('id')}
    merge_by_id={}
    for m in identity_registry.get('merges',[]):
        if m.get('status')!='verified':continue
        for member in m.get('members',[]):
            merge_by_id[str(member['id'])]=m
    unresolved=set();resolved_merge_ids=set();verified=set()
    for ident,c in by_id.items():
        review=c.get('review',{});p=patch_by_id.get(ident,{})
        names={str(x.get('candidate','')) for x in c.get('matches',[])}
        m=merge_by_id.get(ident,{})
        if c.get('status')=='verified_existing_identity_merge' and (
            m.get('displayName')==review.get('preferredName') in names and
            str(m.get('canonicalId'))==str(review.get('canonicalId')) and
            len(m.get('sources',[]))>=2):
            resolved_merge_ids.add(ident);verified.add(ident)
        elif c.get('status') in ('verified_name_patch','already_corrected_this_batch') and (
            p.get('validation')=='manual_independently_verified_used_name' and
            p.get('name') in names and
            (c.get('status')=='already_corrected_this_batch' or
             p.get('name')==review.get('preferredName'))):
            verified.add(ident)
        else:
            unresolved.add(ident)
    # Priority is informational and does not starve the existing country scan.
    from importlib.util import spec_from_file_location,module_from_spec
    spec=spec_from_file_location('profile_priority',Path(__file__).with_name('profile-priority.py'))
    priority_module=module_from_spec(spec);spec.loader.exec_module(priority_module)
    profiles=profiles or {}
    observed_ids={str(c['id']) for c in (observed or []) if c.get('status')!='verified_name_patch'}
    priority=[{'id':i,'medalCount':by_id[i].get('medalCount',0),'matches':by_id[i].get('matches',[])[:1],
               'curatedEvidence':priority_module.gaps(profiles.get(i))}
        for i in sorted(unresolved,key=lambda x:priority_module.priority_key(by_id[x],profiles,observed_ids))[:10]]
    summary={'total':len(cases),'independently_reviewed':len(verified),
             'unresolved':len(unresolved),'next_priority':priority}
    return unresolved,resolved_merge_ids,summary
def promote(report,patches,ids,names,unresolved_queue_ids=None,resolved_merge_ids=None):
    unresolved_queue_ids=unresolved_queue_ids or set()
    resolved_merge_ids=resolved_merge_ids or set()
    existing_ids={str(p['id']) for p in patches if p.get('id')}
    existing_names={(p['original'],p['noc']) for p in patches}
    existing_sources={p.get('source','').replace('http:','https:'):str(p.get('id','')) for p in patches if 'wikidata.org/entity/' in p.get('source','')}
    all_candidates=[c for r in report['results'] for c in r['candidates']]
    by_id=defaultdict(set);by_ref=defaultdict(set)
    for c in all_candidates:
        by_id[c['id']].add((c['name'],c['source']))
        by_ref[c['source']].add(c['id'])
    held=[];added=[];seen=set()
    for c in all_candidates:
        ident=c['id'];ref=c['source'].replace('http:','https:')
        if ident in existing_ids or (c['original'],c['noc']) in existing_names or ident in seen or ident in resolved_merge_ids:continue
        if ident in unresolved_queue_ids:
            held.append({**c,'reason':'medalist_deletion_queue_requires_independent_review'});continue
        reason=None
        if len(by_id[ident])!=1 or len(by_ref[c['source']])!=1 or (ref in existing_sources and existing_sources[ref]!=ident):reason='cross_country_identity_collision'
        else:reason=strict_candidate(c,ids,names)
        if reason:held.append({**c,'reason':reason});continue
        p={k:c[k] for k in ('id','original','name','noc','year','season','sport','source','birthYear','olympediaId','evidence')}
        p['source']=ref;p['aliases']=[p['original']];p['validation']='unique_full_name_letter_restoration_and_consistent_raw_identity'
        added.append(p);seen.add(ident)
    return added,held
def main():
    a=argparse.ArgumentParser()
    a.add_argument('--csv',type=Path,required=True);a.add_argument('--state',type=Path,default=Path('name-audit/progress.json'))
    a.add_argument('--report',type=Path);a.add_argument('--html',type=Path,default=Path('public/index.html'))
    a.add_argument('--select',action='store_true');a.add_argument('--review',type=Path,default=Path('/tmp/name-review.json'))
    a.add_argument('--queue',type=Path,default=Path('name-audit/review-queue.json'))
    a.add_argument('--medalist-queue',type=Path,default=Path('name-audit/medalist-deletion-review-queue.json'))
    a.add_argument('--identity-registry',type=Path,default=Path('identity-agent/verified-merges.json'))
    x=a.parse_args();state=load(x.state,{'schema':1,'countries':{}})
    if x.select:print(','.join(select(x.csv,state)));return
    report=load(x.report,None)
    if not report:raise ValueError('Missing report')
    # The existing workflow resets to current staging before calling this.
    # Keep the original /tmp report artifact; do not mutate a sealed source tree.
    if defer_ci_stage_write():
        print('Deferred name promotion during pooled release freeze; report retained')
        return
    html=x.html.read_text(encoding='utf-8');m=RX.search(html)
    if not m:raise ValueError('Missing verified registry')
    patches=json.loads(m[2]);ids,names=raw_index(x.csv)
    # Fail closed on insufficient reference-person coverage; retain candidates for review.
    eligible=[r for r in report['results'] if sufficient(r.get('raw_ids',0),r.get('reference_people',0))]
    medalist_queue=load(x.medalist_queue,None)
    identity_registry=load(x.identity_registry,None)
    if medalist_queue is None or identity_registry is None:raise ValueError('missing medalist review or verified identity registry')
    profile_path=x.html.with_name('top-profiles.mjs')
    profile_registry={}
    if profile_path.exists():
        profile_match=re.search(r'export const topProfiles=(\{[\s\S]*?\});',profile_path.read_text(encoding='utf-8'))
        if not profile_match:raise ValueError('invalid curated profile registry')
        profile_registry=json.loads(profile_match.group(1))
    observed=load(x.medalist_queue.with_name('observed-name-cases.json'),{'cases':[]})['cases']
    unresolved_queue_ids,resolved_merge_ids,review_summary=medalist_queue_gate(medalist_queue,patches,identity_registry,profile_registry,observed)
    # User-observed defects outside the original strict snapshot are separately held
    # until an independently verified patch is present; never trust a status alone.
    observed_verified={str(p.get('id')) for p in patches if p.get('validation')=='manual_independently_verified_used_name'}
    observed_unresolved={str(c['id']) for c in observed if str(c['id']).isdigit() and not (c.get('status')=='verified_name_patch' and str(c['id']) in observed_verified)}
    review_summary['observed_outside_strict_unresolved']=len(observed_unresolved-unresolved_queue_ids)
    added,held=promote({**report,'results':eligible},patches,ids,names,unresolved_queue_ids|observed_unresolved,resolved_merge_ids)
    for r in report['results']:
        if r not in eligible:
            held.extend({**c,'reason':'insufficient_reference_coverage'} for c in r['candidates'])
    if added:
        updated=html[:m.start(2)]+json.dumps(patches+added,ensure_ascii=False,separators=(',',':'))+html[m.end(2):]
        updated=updated.replace('Version 0.8.5','Version 0.8.6')
        x.html.write_text(updated,encoding='utf-8')
    results={r['noc']:r for r in report['results']}
    for noc in set(results)|{e['noc'] for e in report['errors']}:
        r=results.get(noc,{});prior=state['countries'].get(noc,{})
        if not r:
            # Do not destroy prior evidence, counts or ambiguity records on timeout.
            state['countries'][noc]={**prior,'attempts':prior.get('attempts',0)+1,
                'complete':False,'quality_version':QUALITY_VERSION,'last_run':report['created'],
                'last_error':next((e['error'] for e in report['errors'] if e['noc']==noc),'missing report')}
            continue
        ok=sufficient(r.get('raw_ids',0),r.get('reference_people',0))
        state['countries'][noc]={'attempts':prior.get('attempts',0)+1,'complete':ok,
            'quality_version':QUALITY_VERSION,'raw_ids':r.get('raw_ids',0),
            'reference_rows':r.get('reference_rows',0),'reference_people':r.get('reference_people',0),
            'candidates':len(r.get('candidates',[])),
            'added':prior.get('added',0)+sum(p['noc']==noc for p in added),
            'held':sum(p['noc']==noc for p in held)+len(r.get('ambiguous',[])),
            'last_run':report['created'],'last_error':None if ok else (r.get('alternate_error') or 'insufficient unique reference persons')}
    state['last_batch']={'created':report['created'],'candidates':sum(len(r['candidates']) for r in report['results']),'added':len(added),'held':len(held),'errors':report['errors']}
    queue=update_queue(load(x.queue,{'schema':1,'cases':{}}),report,held,patches+added)
    write(x.queue,queue)
    state['metrics']=metrics(ids,state['countries'],patches+added,queue)
    state['medalist_deletion_review']=review_summary
    write(x.state,state)
    write(x.review,{'added':added,'held':held,'ambiguous':[a for r in report['results'] for a in r['ambiguous']], 'medalist_deletion_review':review_summary})
    print('PROMOTION',json.dumps(state['last_batch'],ensure_ascii=False))
    print('TOTAL REGISTRY',len(patches)+len(added))
if __name__=='__main__':main()
