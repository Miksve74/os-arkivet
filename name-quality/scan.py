#!/usr/bin/env python3
"""Read-only athlete-name audit. No identity merges or result edits."""
import csv, json, re, unicodedata, hashlib, argparse
from collections import defaultdict, Counter
from pathlib import Path
from datetime import datetime, timezone

def normalize(s):
    s=s.casefold().translate(str.maketrans({'æ':'ae','ø':'o','ł':'l','đ':'d','ð':'d','þ':'th','ı':'i','œ':'oe'}))
    return ' '.join(re.sub(r'[^\w]+',' ',''.join(c for c in unicodedata.normalize('NFKD',s) if not unicodedata.combining(c))).split())

def scan(path):
    people={}
    with open(path,encoding='utf-8-sig',newline='') as f:
        for r in csv.DictReader(f):
            i=r['ID']
            if not i: continue
            p=people.setdefault(i,{'names':set(),'nocs':set(),'sports':set(),'years':set(),'medalist':False})
            for k,v in [('names','Name'),('nocs','NOC'),('sports','Sport'),('years','Year')]:
                if r[v]: p[k].add(r[v])
            p['medalist'] |= r['Medal'] in ('Gold','Silver','Bronze')
    keys=defaultdict(set)
    for i,p in people.items():
        for n in p['names']: keys[normalize(n)].add(i)
    queue=[]
    for i,p in people.items():
        flags=set()
        for n in p['names']:
            if '\ufffd' in n or re.search(r'Ã.|Â.|â€',n): flags.add('encoding')
            if re.search(r'\b[bcdfghjklmnpqrstvwxz]{3,}\b',n,re.I): flags.add('possible_missing_letters')
            if len(keys[normalize(n)])>1: flags.add('ambiguous_normalized_name')
        if len(p['names'])>1: flags.add('multiple_raw_names')
        if flags:
            nordic=bool(p['nocs'] & {'SWE','NOR','DEN','FIN','ISL'})
            queue.append(dict(id=i,flags=sorted(flags),**{k:sorted(v) if isinstance(v,set) else v for k,v in p.items()},priority=0 if p['medalist'] and nordic else 1 if p['medalist'] else 2 if nordic else 3))
    queue.sort(key=lambda p:(p['priority'],p['id']))
    return people,queue,keys

def main():
    a=argparse.ArgumentParser()
    a.add_argument('csv',type=Path);a.add_argument('--out',type=Path,default=Path('name-audit-output'))
    args=a.parse_args();args.out.mkdir(parents=True,exist_ok=True)
    people,queue,keys=scan(args.csv)
    def write(n,v): (args.out/n).write_text(json.dumps(v,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
    write('queue.json',queue)
    write('metrics.json',dict(source_sha256=hashlib.sha256(args.csv.read_bytes()).hexdigest(),scanned_at=datetime.now(timezone.utc).isoformat(),unique_ids=len(people),scanned=len(people),medalists_raw=sum(p['medalist'] for p in people.values()),flagged=len(queue),ambiguous_keys=sum(len(v)>1 for v in keys.values()),flags=dict(Counter(f for p in queue for f in p['flags'])),verified=0,corrected=0,checkpoint=0))
    assert normalize('Sven Våge Johansson')=='sven vage johansson'
    assert normalize('Johannes Høsflot Klæbo')=='johannes hosflot klaebo'
if __name__=='__main__': main()
