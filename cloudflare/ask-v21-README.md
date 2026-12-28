# Ask 2.1: compound archive questions
Deterministic extension to Ask 2.0; the existing exact intent/answer/external paths are retained. The module is loaded only when the user submits a question. No automatic AI or paid calls.

Examples:
* Hur många medaljer tog Sverige i friidrott 2024? Och Norge?
* Hur många medaljer tog USA i simning 2008? (one medal per awarded team, not each relay swimmer)
* Visa de fem idrottarna med flest OS-medaljer från Sverige i längdskidor.
* Vilken idrottare har flest silver från Sverige i längdskidor?
* Hur många medaljer tog Michael Phelps i simning 2008?
* Jämför Sverige och Norge i vinter-OS 2022.
* Hur många svenska idrottare deltog i simning 2024?
* Jämför antalet idrottare från Sverige i simning 2020 och 2024.
* Jämför vinnartiderna på herrarnas 100 meter 2020 och 2024.

Sport/nation medal questions use certified single-edition sport result files. Stable historical team keys and their awarded NOC remain intact, even if athlete NOCs differ; distinctly identified teams sharing one medal rank are counted independently. Uncertain collective awards and contradictory team metadata fail closed. Explicit team size is accepted only for an exact matching team roster; no inferred medal counts. Individual medals count per verified athlete and event. Rankings include equal cut-off positions. Participation counts refer to registered unique athletes in archived competition records, not an IOC-confirmed start count. Country comparisons use the existing pinned medal summary. Race comparisons are restricted to recognized equal-distance, equal-sex fixed athletic/swimming events and exact certified gold times, not world/OS record or performance equivalence across conditions.

Reviewed typo dictionary corrects a limited vocabulary (not person IDs, dates, country history or fuzzy names); explicit contextual follow-ups update only recognized filters. Unsupported syntax/time ranges, uncertain team awards, incomplete source data, ambiguous city/identity or year return clarification/missing. No all-time sport country medal total from uncertified team aggregation.

Structured source UI accepts exact, verified QID/field evidence (P569/P570/P2048) only from the independently tested module; recognized NOC/federation links and Olympedia identity references are labelled *not fetched*. Conflicting external birth claims are refused. Existing Wikipedia excerpts remain separately attributed. Verified profile aliases may be used, but only on the explicit source subject path.

After full build run `node data-validation/ask-v2.test.mjs`, `node data-validation/ask-v21.test.mjs`, `node data-validation/ask-external.test.mjs`, `node data-validation/ask-structured.test.mjs`. The compound test reads actual prepared archive bytes + result JSON with independently specified expected results. Development can use exact pinned rows via OS_PREPARED_ROWS; final acceptance must use built release output and metadata. No network or AI calls in tests.
