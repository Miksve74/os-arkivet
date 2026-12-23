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

## Shared on-demand cache (stage 9)
Cloudflare Worker `os-kollen-api` and D1 `os-kollen-biographies` are manually
provisioned on the free plan. The browser requests the fixed HTTPS endpoint
only when an identity-verified biography is opened; it sends the Wikidata QID,
not athlete names or visitor identifiers. The server returns verified
Swedish and English original articles with source URL, revision and licence.
The browser validates the response, extracts narrative using the existing
parser and keeps approved static biographies and local translations intact.
If the shared endpoint fails, times out, is incomplete or has a missing
language, direct Wikimedia lookup and other-language fallback still work.
Local shared-check timestamps prevent unnecessary requests. The Worker has
a 300-fetch-attempt/day limit and a 30-day source TTL. Public requests cannot
submit article text. This is not full abuse protection; usage is bounded
by the free-plan limits. No unreviewed translation is written centrally.
The Cloudflare dashboard remains the deployment mechanism for the Worker.
