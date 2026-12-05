# OS Data Validator v1.0

Read-only audit of all years in the upstream CC BY 4.0 olympicAthletes CSVs.
Run locally: python data-validation/validate_medals.py
Run tests: python -m unittest discover -s data-validation -p 'test_*.py'

The GitHub workflow runs on changes to this directory or manual dispatch, not daily.
Download the olympic-medal-audit artifact from Actions. National event discrepancies are flags, not proof: ties, multiple crews and historical naming can affect counts. A participant in a medal-winning country's event is NOT automatically a medalist.

reference.csv accepts individual medal recipients from independently checked result lists, with exact upstream name, ID if available, edition, NOC, sport, event, medal, source URL and reviewed=true only after verification. Ambiguous identities, conflicts and unreviewed rows are rejected. The exported JSON is a proposal for a separately reviewed application update; this workflow never changes the live app or awards medals itself. The initial reference file is empty: no independent licensed complete reference has yet been integrated.

Upstream: https://github.com/moderndive/olympicAthletes (CC BY 4.0). Source hashes are in summary.json.
