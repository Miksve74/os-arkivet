# OS-arkivet — production plan, 2026-12-07

**Goal: broad historical coverage first; detail second.** 1,001 detailed result rows / 25 registered events at baseline. Existing athlete IDs, medal corrections and published results remain unchanged.

1. Prioritise official complete overall classifications for whole sport/edition bundles. Store rank, status, identity, NOC and source. Add time/score if readily available; do not make split times, heats, D/E scores or individual judges prerequisites.
2. Where there is no official overall rank, do not manufacture one from qualification rank or bracket elimination. Keep official stage-specific results separately and label their scope. Team competition requires a distinct team model; no inferred team medals.
3. Reuse an explicit shared, reviewed alias register across editions only when exact current raw event, NOC, raw ID and raw name agree. Conflicts remain in review; no fuzzy auto-approval. One review per identity, not per event.
4. Batch by sport/edition and use independent per-event files so one bad event cannot stop the rest. Extract complete source documents in one pass. Prefer permitted structured data and official results books; verify concrete licence and database terms. Seek licensing options for a complete historical source before investing in more bespoke parsers. No paid access or agreements without approval.
5. Upgrade a rank-only event later with times/scores only when participants, ranks, status and medals are unchanged. Phase-based upgrade requires a specific, source-backed mapping; do not overwrite classification with qualification ranks.
6. Measure published classification coverage separately from richer scores/phases; no counting drafts as results. Initial execution: resolve Tokyo's recurring names together, then move toward broad individual classifications rather than finishing every gymnastics detail before starting another sport.

Success metric: net new verified published participant-event records per day, with distinct rank-only/detail counts. Do not equate phase rows to unique participants. No throughput guarantee and no recurring agents reactivated.


## Machine-readable production handoff (2026-12-08)

- First inspect `results-queue/state.json` and `results-inbox/`. Review entries give exact batch, event, athlete and conflict; route identity/NOC conflicts to name agent and source/completeness/medal conflicts to quality agent. Never change NOC solely to force a match.
- Production agent: work on a concrete new modern sport/edition bundle, use independent event files, and commit only verified source-backed batches. If a source is blocked, record the blocker in a draft and immediately choose another available event. Existing drafts are not published results.
- New batches and changed identity inputs trigger existing importer. Unchanged review failures are skipped; unexpected failures remain retryable; manual workflow dispatch can explicitly retry review failures. No new scheduled workflow or paid runner. No changes to raw data, IDs or medal guards.
- Measure net added participant-event rows on the live app, not names, drafts or GitHub commits. Target 100 new rows/hour and 2,400/day is aspirational, not a guarantee or reason to weaken validation.
- Initial queue focus: resolve the three 2018 women's skating batches (OAR and shared alias conflicts) in parallel with new modern overall classifications. Next choose a source with full accessible official classifications and documented reuse rights, rather than returning repeatedly to the 1928 PDF.


## Persistent cross-agent handoff — 2026-12-09

At each scheduled run, discover the actual GitHub tools and read current main. Read results-queue/state.json (or run `node results-pipeline/queue.cjs handoff` where a checkout is available). The handoff groups exact reported name/NOC/reason keys, retains every event and batch occurrence, and ranks by number of affected batches. Grouping is a work-priority aid, not proof of identity.

- **Name agent:** take identity blockers first (unmatched/ambiguous ID, shared alias conflict, provided ID conflict). Inspect the exact raw ID, raw name, NOC, year, sport and event plus independent source evidence before adding a reviewed alias. Preserve original names and country representation; do not silently merge IDs or force an alias. Investigate repeated identities across all affected batches. Record progress, source, status, attempted approach and next concrete action per case in `name-audit/blocker-review.json` (schema 1, cases keyed by the exact handoff owner/name/NOC/reason tuple; each case retains occurrences and evidence). A case is resolved only after a validated import confirms the fix; distinguish verified alias from imported result. Continue to other identity cases if one cannot be solved. Resume country audits once actionable blockers are handled.
- **Quality agent:** take the remaining source/completeness/medal/validation review issues. Coordinate with name agent if an apparently missing medalist is actually a name issue. Preserve all validation guards. Record exact findings and pass any identity blockers to the name agent through the existing queue.
- **Result agent:** do not spend a run repeating unchanged blocked imports. Produce independent, source-backed event batches for other sports/editions; switch sources if access or completeness fails. Use existing inbox/processed/blocked queue, keep unaffected work moving, record next work item. Measure committed inbox, validated imports and actually published participant-event rows separately. A status report is not output.
- **Retry policy:** the import queue now fingerprints the actual importer inputs (name corrections, missing-athlete supplement code, reviewed aliases, matching and validation code, result registry and its files), plus batch bytes. Unrelated UI changes do not cause blocked batches to be reprocessed. A genuine input change can trigger a new attempt; the existing forced retry option remains available. All safeguards and no-cost constraints remain in place. The fingerprint version change may trigger a one-time retry of existing blocked batches.

All three scheduled agents retain their existing hourly schedule and silent operation. No new paid service, runner or workflow is required. Verify actual import and deployment before claiming success.

## PyeongChang 2018 skating handoff

The women's 1,000 m, 3,000 m and 5,000 m batches have been cross-checked against the ISU's official result records. The importer keeps name-audit aliases within their exact edition and resolves explicitly reviewed 2018 OAR rows to the pinned file's ROC-labelled IDs only for matching, without changing the displayed delegation. Do not retry the old failures or alter raw athletes. Check hosting and the public coverage index before counting the 67 rows as delivered.

The ISU lists the rest of the same official edition at https://api.isuresults.eu/events/2018_KOR_0001/competitions/ . Candidate next batches: women's 500 m and 1,500 m (independent events, competition numbers 9 and 3). Check the complete classification, validated athlete IDs and reuse terms before creating inbox files. Preserve the historical OAR designation; ISU skater profiles can use RUS and later surnames. Do not copy lap splits, profile metadata or photos. If reuse or matching is blocked, continue with another verified event rather than re-running unchanged batches.
