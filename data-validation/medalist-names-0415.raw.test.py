#!/usr/bin/env python3
"""Verify complete locked raw records for the two newly corrected and two stale queue cases."""
import csv, hashlib, json, sys
from pathlib import Path
fixture=json.loads(Path(__file__).with_name('medalist-names-0415.json').read_text())
raw=Path(sys.argv[1])
assert hashlib.sha256(raw.read_bytes()).hexdigest()==fixture['rawSha256']
expected={}
for case in fixture['cases']+fixture['staleCases']:
 for row in case['rawRows']:
  expected.setdefault(row['ID'],[]).append(row)
actual={ident:[] for ident in expected}
with raw.open(newline='',encoding='utf-8') as stream:
 for row in csv.DictReader(stream):
  if row['ID'] in actual:
   actual[row['ID']].append(row)
assert actual==expected
assert sum(len(rows) for rows in actual.values())==6
print('PASS exact locked source and all six complete raw rows (three new name records; three existing corrections).')
