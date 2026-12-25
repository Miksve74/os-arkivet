# Mass name audit
The first pilot checks Norway, Sweden, Denmark, Finland and Iceland against Wikidata CC0 structured facts. This catches the legacy source's loss of non-ASCII letters; it is not a full identity census. Candidates require an exact dropped-letter signature, compatible birth year from recorded ages, citizenship/IOC code, and sport, with ambiguity rejected in both directions. IDs from external sources are never equated to raw IDs. No result rows, medals, identity IDs or source files are altered. The workflow uploads a candidate-only report, and logs up to 15 candidates per country. Review candidate names against a reliable source and the actual raw scope before appending verified patches. Use the existing verifiedResultNames register, retain old raw names, and never replace a verified display name without resolving conflicts. The importer consumes verified name patches. Keep reviewed counts separate from machine-scanned and published counts. Expand country coverage only after checking pilot results. No paid AI API.

## Production workflow
The workflow runs every 15 minutes (GitHub schedule is best effort), selects five countries from a persistent queue, and commits only strict full-name missing-letter restorations with consistent raw ages, exact raw ID/scope, and no known collisions. It does not merge identities, change medals, infer arbitrary spellings, or overwrite existing corrections. Other candidates and ambiguous matches are saved in the run artifact for review. Countries without reference data are retried up to three times after unattempted countries. A successful scan is not full verification of all names. The GitHub token's push does not trigger other workflows, so the audit explicitly invokes the reusable Firebase deployment when the live name registry differs. Normal deploys and scheduled audit deployments read latest main and use the same concurrency group. Progress is kept in name-audit/progress.json. No paid AI APIs.

## Coverage v2 and persistent review
A country is coverage-gated only after a completed query and at least 20% as many distinct reference people as raw IDs (a conservative minimum, not proof of full verification). Reference rows can be duplicated by sport, label and alias. Old checkpoints are provisional and re-enter fair rotation; Denmark is explicitly pending. Low-coverage countries use a separately cached five-year country-for-sport/citizenship fallback; insufficient data stays pending, and its candidates are held for review, not auto-promoted. No raw-data or identity edits. `review-queue.json` accumulates ambiguous/held cases by NOC and raw ID across runs. Only explicit reviewed decisions close them; registry presence is informational. Earlier artifact-only held cases must be recovered by re-audit or artifact review. `progress.json` metrics deduplicate raw IDs across NOCs and separate provisional coverage, gated coverage, registered corrections and persistent open cases; they do not measure independent person-by-person verification. The existing deploy check logs live versus repo registry counts and requires exact equality. No extra schedules or paid APIs.

### Medalist deletion-signature review queue

`medalist-deletion-review-queue.json` is a read-only candidate snapshot from the
exact archive result supplement identity scope (ID, year, season, sport, event,
NOC and medal). A candidate is included only when deleting non-ASCII characters
from the supplement's name yields the previous displayed name exactly. Entries
are ranked by distinct archived medal count. This is diagnostic evidence, not
identity verification or a promotion instruction. For each unresolved entry,
review the exact athlete scope, independently establish the used name and date
of birth with Olympic/NOC/federation records, retain appropriate aliases,
and apply the existing scoped promotion guards. Do not infer identity equivalence
or replace legitimate short names from the queue. Already-curated ID/name patches
are excluded from automatic promotion by the usual registry check.

The automated Wikidata promotion now checks the pinned medalist review queue:
an unresolved queued ID is retained in the ordinary review queue with
`medalist_deletion_queue_requires_independent_review` and is not promoted.
A status label alone never bypasses the guard. Already-curated verified name
patches and independently verified identity registry resolutions stay intact.
Unrelated IDs still follow the existing strict matcher and country rotation.
The scheduled name agent publishes read-only total/reviewed/unresolved counts
and the top ten remaining candidates in `progress.json` and its review report;
separate manual independent-source batches resolve those candidates in medal
priority order. No broad automated source matching is inferred from this queue.
