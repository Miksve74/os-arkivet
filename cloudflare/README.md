# OS-kollen on Cloudflare Pages

Production: https://os-kollen.pages.dev/
Repository: Miksve74/os-arkivet, production branch main.
Build: `bash cloudflare/build-pages.sh`, output directory `public`.
Production auto deploy enabled; preview builds disabled to conserve the free build allowance.

The initial migration successfully served 55 editions, 7,021 event lists and 310,343 result rows. The build compares against the existing Cloudflare production data, rejects regressions, and validates the identity registry. The original Firebase installation is retained as a fallback.

Biographies: public read-only Worker `os-kollen-api` with D1 binding `DB` to `os-kollen-biographies`. Both source languages were verified via the Pages origin.

The first-build fallback is permitted only on the historical migration branch, never main. Firebase hosting is manual-only; the name and result agents commit verified changes to main for Cloudflare Pages to publish. Never reset the production baseline during routine builds.
