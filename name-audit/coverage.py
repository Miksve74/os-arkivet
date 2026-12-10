"""Conservative country coverage and persistent review metrics. No result edits."""
from collections import defaultdict
from math import ceil

QUALITY_VERSION=2
MIN_FRACTION=0.20

def minimum_reference_people(raw_ids):
    # Heuristic safety floor, not a guarantee of reference completeness.
    return max(1,ceil(raw_ids*MIN_FRACTION))

def sufficient(raw_ids,reference_people):
    return raw_ids>0 and reference_people>=minimum_reference_people(raw_ids)

def complete_country(row):
    return (row.get('quality_version')==QUALITY_VERSION and row.get('complete') is True
            and sufficient(row.get('raw_ids',0),row.get('reference_people',0)))

def legacy_plausible(row):
    return (row.get('quality_version')!=QUALITY_VERSION and row.get('complete') is True
            and sufficient(row.get('raw_ids',0),row.get('reference_rows',0)))

def update_queue(queue,report,held,patches):
    cases=queue.setdefault('cases',{})
    known={str(p.get('id')):p for p in patches if p.get('id')}
    def add(noc,ident,reason,candidates):
        if not str(ident).isdigit():return
        key=f'{noc}:{ident}'
        item=cases.setdefault(key,{'id':str(ident),'noc':noc,'status':'open',
                                   'first_seen':report['created'],'reasons':[],'candidates':[]})
        if reason not in item['reasons']:item['reasons'].append(reason)
        for c in candidates:
            if c not in item['candidates']:item['candidates'].append(c)
        item['last_seen']=report['created']
    for c in held:
        add(c['noc'],c['id'],c['reason'],[c])
    for r in report['results']:
        for a in r.get('ambiguous',[]):
            add(r['noc'],a['id'],a.get('reason','ambiguous_reference'),a.get('candidates',[]))
    for item in cases.values():
        p=known.get(item['id'])
        item['registry_present']=bool(p)
        # Registry presence alone does not establish that an identity conflict is resolved.
        # Only an explicit reviewed decision may close an ambiguous case.
    queue['schema']=1
    queue['updated']=report['created']
    return queue

def metrics(ids,countries,patches,queue):
    checked={n for n,r in countries.items() if complete_country(r)}
    provisional={n for n,r in countries.items() if legacy_plausible(r)}
    reviewed=set();legacy=set()
    for ident,rows in ids.items():
        nocs={r['NOC'] for r in rows}
        if nocs & checked:reviewed.add(ident)
        if nocs & (checked|provisional):legacy.add(ident)
    corrected={str(p['id']) for p in patches if p.get('id') and p.get('name')!=p.get('original') and str(p['id']) in ids}
    opened={str(c['id']) for c in queue.get('cases',{}).values() if c.get('status')=='open'}
    return {'raw_unique_ids':len(ids),'unique_ids_in_coverage_gated_countries':len(reviewed),
            'unique_ids_in_gated_or_legacy_plausible_countries':len(legacy),
            'unique_ids_not_yet_in_coverage_gated_countries':len(ids)-len(reviewed),
            'unique_ids_not_yet_in_gated_or_legacy_plausible_countries':len(ids)-len(legacy),
            'registered_correction_entries':len(patches),'registered_corrected_unique_raw_ids':len(corrected),
            'open_review_unique_ids':len(opened),'open_review_cases':sum(c.get('status')=='open' for c in queue.get('cases',{}).values()),
            'coverage_gated_countries':len(checked),'legacy_provisional_countries':len(provisional),
            'legacy_reported_held_not_yet_recovered':sum(r.get('held',0) for r in countries.values() if r.get('quality_version')!=QUALITY_VERSION)}
