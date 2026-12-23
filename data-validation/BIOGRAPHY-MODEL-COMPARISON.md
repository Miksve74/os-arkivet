# Stage 7 – translation engine comparison, 23 December 2026

Goal: fluent, accurate Swedish athlete biographies from verified English and
Norwegian Wikipedia source sections, without a paid inference API. This is
a bounded CPU benchmark, not a bulk publication job.

## Comparison method
- Four verified athlete identities: Michael Phelps, László Cseh, Gary Hall Jr.
  and Jens Lurås Oftebro. Six identical excerpts from the stage-6 benchmark,
  plus two new excerpts with numbers, relay terms and medals.
- Each candidate receives only original source text, never the reviewed
  reference translation. Compare digit multisets and source-present name and
  sports-term anchors; read each output for factual and linguistic fidelity.
- A numeric difference (including a number spelled out) or a name rendered
  as a pronoun is a review signal, not automatically a factual error.
- No score is sufficient on its own: a fluent translation can change a medal
  colour or a result without triggering any digit check.

## Results
- Stage 6 Helsinki OPUS: 6/6 completed; one actual digit loss (2022 -> 202);
  weak Swedish grammar and sports terminology; 15 numeric differences on
  a separate full Klæbo biography. Not suitable for automatic publication.
- Qwen3 4B Q4_K_M (local llama.cpp CPU; run 51267898065, artifact 17635696450):
  8/8 completed. On the six comparable cases, one numeric flag (2nd rendered
  as a word) and no missing source-name anchors; one terminology-flagged
  passage. Across eight cases: one numeric flag, one name flag and one
  term-flagged passage. However, the model mixed English, Swedish and
  Norwegian, used incorrect swimming language, and rendered two silvers as
  "silverguld". Not suitable for unattended publication.
- MADLAD-400 3B int8 (local CTranslate2 CPU; run 51268492374): first attempt
  failed before translation due to model download error. No linguistic
  inference can be drawn from that attempt.
- MADLAD retry (run 51268907016): 8/8 completed, three numeric flags
  (all within the six comparable cases), no missing name or terminology flags.
  Swedish is much more natural; the Oftebro excerpt is accurate, and the
  long Phelps relay passage retains the numbers. But it adds an unsupported
  claim about Cseh being the first Czech bronze medallist in the event,
  adds unsubstantiated medals and distances to the Hall Sydney excerpt,
  and changes Hagino's event-champion description to world champion.
  These meaning errors disqualify unattended publication. One of the three
  numeric flags is merely "2nd" rendered in words. The other flags include
  numbers added by the model. The successful run uses revision-pinned model
  files and verifies sizes and available LFS SHA-256 digests.

## Decision
Do not enable unattended translation/promotion with any of these engines.
MADLAD is the most promising of the tested engines for editorial drafts
in Swedish, but eight samples are too few to establish quality at scale;
it invented claims despite passing terminology and name checks. Do not
substitute it for the currently reviewed publication workflow. No
biographies, production UI, identity mapping, medal or competition results
are changed by stage 7. Both pilots have manual dispatch only on main,
and only the isolated pilot branch has path-filtered push triggers.

Next: use the prepared verified-identity review queue to create curated
Swedish biographies in small batches, compare every paragraph against its
source and the verified Olympic results when relevant, retain source
revision and attribution, and promote only exact reviewed files through
the stage-6 gate. Do not mark machine output as editorially reviewed merely
because automatic checks pass. Avoid bulk inference until costs and quality
are demonstrated. No paid inference API was used in the experiments;
GitHub Actions limits and costs remain account-specific.
