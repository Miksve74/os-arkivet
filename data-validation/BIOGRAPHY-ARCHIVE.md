# Shared athlete biography archive

Each published file is keyed by a verified Wikidata QID and contains its licensed
source revision, original prose and (where necessary) Swedish translation.
The index contains source language, revision and extractor version. On each
profile opening the app checks the shared archive even if it already has a
local biography. The network-first service worker keeps previously visited
published biographies in a separate cache across UI releases. Device-local
source text and native translations are cached separately for 30 days;
browser storage can be evicted and is not the central archive.

## Prepare and review
- The queue starts with the manually verified pilot identities, followed by
  identity-checked top profiles. Broader identity-verified coverage is future work.
- Run the manual GitHub workflow with a limit of 1–10 and optional offset.
  Published QIDs are skipped normally; use refresh for revision checks.
  Changed revisions are candidates, not automatic replacements.
- Download the review artifact. Review identity, source licence, completeness,
  translation, numbers and names, correcting the file if needed.
- Prepare an approvals JSON array of objects with qid, sha256 (of the exact
  approved JSON bytes), and reviewer. The reviewer field records an actual
  review, not a model score.
- Run `node data-validation/promote_biographies.mjs CANDIDATE_DIR APPROVALS.json`
  to validate without writing. Add `--apply` after verification.
- Commit the approved files and index together. The normal Firebase workflow
  deploys them. The translation workflow cannot write to the repository.
- No hosted inference API is used; GitHub Actions runner quotas still apply.
  Do not enable unattended mass runs without a quota/budget review.
