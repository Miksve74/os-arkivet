# Stage 6 – CPU translation quality pilot

Workflow run 51266560572, 23 December 2026, completed successfully.
Six excerpts from four reviewed biographies were processed using Helsinki-NLP
OPUS models (English and Norwegian to Swedish), followed by an unpublished
13,273-character Norwegian source for Johannes Høsflot Klæbo (Q19376368).
No hosted inference API was used.

## Findings
- 6/6 samples produced text. One had a numeric warning: 2022 became 202.
- One recorded name warning was a test-fixture error: Oftebro did not occur in
  the source excerpt. The benchmark now checks only anchors actually present.
- The initial terminology checks were too permissive. Several translations
  were ungrammatical, one Olympic record became an "olympisk skiva", and
  English swimming terms remained untranslated. The checks now include more
  specific sports terms.
- The full Klæbo candidate returned 15 paragraph-level numeric differences.
  Differences may include digits rendered in words; they are not all
  established factual errors.
- Not suitable for unattended publication. Keep the four already reviewed
  biographies unchanged. Candidate and benchmark artifact: 17633783530
  (seven-day retention). Do not publish the raw Klæbo file.

## Release gate
A reviewer must edit/approve source-aligned text, mark the translation method
as editorially reviewed, use the exact approved SHA-256, explicitly certify
editorial review for machine-derived text, and explain any remaining number
differences (e.g. digits legitimately spelled out). Raw engine output is
rejected by promotion. This is not a substitute for checking meaning, names,
nationality, year, ranks and medal facts. Test a more fluent model or a
controlled editorial rewrite before increasing batch volume.
