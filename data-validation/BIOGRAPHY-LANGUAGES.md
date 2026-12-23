# Stage 8 – Swedish, English and original biographies
The app loads the biography only when a verified athlete's facts are opened.
It preserves the reviewed primary and fetches independently verified English and
Swedish Wikipedia editions when available, retaining the best source's original
language as an additional choice. Text, revision and licence are rendered from
the selected article; an English article is not mislabelled as the source of a
Swedish translation from Norwegian. If no Swedish translation is available,
use the Swedish Wikipedia article where available, otherwise original text.
Browser-native translation is labelled unreviewed and rejected if paragraph
digit multisets differ. This is only a conservative check, not fact validation.
The stage-6 reviewed publication gate remains unchanged.

## Storage
The existing Firebase Hosting release serves the centrally reviewed QID archive.
Newly viewed QIDs and their alternate language sections are stored in the
separate device-local Cache Storage by Wikidata QID; a 30-day source check
refreshes unreviewed local revisions and alternate language editions, keeping
the old source during transient failures. No per-click network request on
language change. Browser storage may be evicted. No database or paid API
is enabled by this change.

## Shared on-demand cache (not yet enabled)
Firebase Hosting is static; no Functions or Firestore configuration exists in
the current project. A safe shared cache must use a server-side endpoint,
not a public client-write rule. Suggested interface:
- GET /api/biographies/Q123: returns vetted public source articles and approved
  translations only; server verifies QID, revision, licence and source language.
- Server authenticates/rate-limits requests, deduplicates in-flight work,
  enforces payload limits and a daily fetch quota; private admin writes only.
- Store by QID + language + revision; cache dates and provenance; keep previous
  approved Swedish revision until new version reviewed. No write-back of raw
  browser translation to the public archive. Never record visitor identity
  or browsing history in the public document.
- Shared cache miss falls back to existing local fetch until explicit server
  rollout, account/configuration and budget review. Central verified archive
  can continue to be published via stage 6. No Firebase billing-plan change
  or unauthenticated write permissions are made in stage 8.
