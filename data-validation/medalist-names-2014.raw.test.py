#!/usr/bin/env python3
# Verify complete exact athlete scopes against the locked source, not a row sample.
import csv, hashlib, json, sys
from pathlib import Path

fixture = json.loads(Path(__file__).with_name('medalist-names-2014.json').read_text())
raw = Path(sys.argv[1])
assert hashlib.sha256(raw.read_bytes()).hexdigest() == fixture['rawSha256']
expected = {case['id']: case['rawRows'] for case in fixture['cases']}
other = fixture['distinctWaterPoloCase']
expected[other['ID']] = [other]
actual = {ident: [] for ident in expected}
with raw.open(newline='', encoding='utf-8') as stream:
    for row in csv.DictReader(stream):
        if row['ID'] in actual:
            actual[row['ID']].append(row)
assert actual == expected
assert other['ID'] != '19403' and other['Name'] == expected['19403'][0]['Name']
assert other['Sport'] != expected['19403'][0]['Sport']
print('PASS locked raw SHA256 and complete three medalist ID scopes plus distinct same-name water-polo ID.')
