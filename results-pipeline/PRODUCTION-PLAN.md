# OS-arkivet — production plan, 2026-12-07

**Goal: broad historical coverage first; detail second.** 1,001 detailed result rows / 25 registered events at baseline. Existing athlete IDs, medal corrections and published results remain unchanged.

1. Prioritise official complete overall classifications for whole sport/edition bundles. Store rank, status, identity, NOC and source. Add time/score if readily available; do not make split times, heats, D/E scores or individual judges prerequisites.
2. Where there is no official overall rank, do not manufacture one from qualification rank or bracket elimination. Keep official stage-specific results separately and label their scope. Team competition requires a distinct team model; no inferred team medals.
3. Reuse an explicit shared, reviewed alias register across editions only when exact current raw event, NOC, raw ID and raw name agree. Conflicts remain in review; no fuzzy auto-approval. One review per identity, not per event.
4. Batch by sport/edition and use independent per-event files so one bad event cannot stop the rest. Extract complete source documents in one pass. Prefer permitted structured data and official results books; verify concrete licence and database terms. Seek licensing options for a complete historical source before investing in more bespoke parsers. No paid access or agreements without approval.
5. Upgrade a rank-only event later with times/scores only when participants, ranks, status and medals are unchanged. Phase-based upgrade requires a specific, source-backed mapping; do not overwrite classification with qualification ranks.
6. Measure published classification coverage separately from richer scores/phases; no counting drafts as results. Initial execution: resolve Tokyo's recurring names together, then move toward broad individual classifications rather than finishing every gymnastics detail before starting another sport.

Success metric: net new verified published participant-event records per day, with distinct rank-only/detail counts. Do not equate phase rows to unique participants. No throughput guarantee and no recurring agents reactivated.
