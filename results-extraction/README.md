# OS Result Extraction v1

The extraction stage is separate from results-pipeline and public/. It reads a source with an explicit profile and writes a private draft (never a verified inbox file). One profile may map multiple events in CSV, HTML or text PDF. Scanned PDFs use one OCR pass per configured page, with normalized grid regions. No universal PDF-table parser or implicit rank/medal inference. Source metadata, independently established row counts, event labels, result types and NOC mappings are mandatory. HTML row/colspans need a dedicated adapter. Source-specific profiles are maintained in profiles/. For a source with multiple scanned pages, use one profile per page. Do not copy restricted database tables. Source rights and accuracy must be checked before promotion.

Local: python3 results-extraction/extract.py --selftest
Then: python3 results-extraction/extract.py --profile PROFILE.json --input SOURCE --output results-drafts/ID.extracted.json

GitHub Actions runs on changed extraction code/profiles or explicit workflow_dispatch only; no schedule and no deployment. It skips existing drafts, downloads configured HTTPS sources, commits new candidate drafts to main with a head check and non-forced push. No automatic extraction-to-publication. If a source is blocked, change profile or use a permitted alternative; do not loop. Existing drafts are never overwritten by the workflow.

Review flow: inspect original page/table, compare every candidate, resolve extraction issues (including omitted DNS, tied/unclassified positions and medals), verify rights, exact event keys and IDs/aliases. Create a separate complete reviewed JSON in results-inbox/ following results-pipeline/README.md. Remove row _review and extraction fields from the reviewed batch; keep the draft as provenance. Only then set sourceVerified and complete true. The import workflow independently validates IDs, result fields and medal conflicts. No modifications to medal corrections.

Pilot: men's figure skating 1924, printed page 684/PDF page 43. The 11 starter rows are in a scan; two DNS appear outside the table. The profile intentionally expects 13 total; OCR cannot silently certify the missing two or infer ranks. Inspect candidate values against the source. Automated tests are synthetic; pilot draft is not independent proof of correctness.
