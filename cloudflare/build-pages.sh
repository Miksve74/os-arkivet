#!/usr/bin/env bash
# Cloudflare Pages build. Never deploy a partially generated archive.
set -euo pipefail
cd "$(git rev-parse --show-toplevel)"
export GITHUB_SHA="${CF_PAGES_COMMIT_SHA:-$(git rev-parse HEAD)}"
tmp=$(mktemp -d)
trap 'git worktree remove --force "$tmp/previous" >/dev/null 2>&1 || true; rm -rf "$tmp"' EXIT
base="${OS_KOLLEN_PRODUCTION_URL:-https://os-kollen.pages.dev}"
# Pinned last successfully deployed Firebase source revision.
anchor=2df80b0c7a98b133421532097f9a261c7032944a
csv_url=https://raw.githubusercontent.com/moderndive/olympicAthletes/aa4e1b61718cb8c2e698d2b81ce75737e8c6d87a/data-raw/athlete_events_through_2026.csv

# The locally verified private-source build can be sealed for the two remote
# builds. The package contains only the generated public app assets; it is
# bound to every source tree entry. A mismatch fails closed with no raw fetch.
if [[ -z "${OS_KOLLEN_PRIVATE_SOURCE_DIR:-}" && -f cloudflare/prepared-release/manifest.json ]]; then
  curl -fsSL --retry 2 "$base/medal-corrections.json" -o "$tmp/prior-medals.json"
  curl -fsSL --retry 2 "$base/results-coverage.json" -o "$tmp/prior-coverage.json"
  python3 cloudflare/prepared_release.py install "$tmp/prior-coverage.json" "$tmp/prior-medals.json" "$GITHUB_SHA"
  exit 0
fi

mkdir -p public/flags/modern
npm pack flag-icons@7.5.0 --pack-destination $tmp --silent
tar -xzf $tmp/flag-icons-7.5.0.tgz -C $tmp package/flags/4x3 package/LICENSE
cp $tmp/package/flags/4x3/*.svg public/flags/modern/
cp $tmp/package/LICENSE public/flags/modern/LICENSE.txt
python3 - <<'PY'
from pathlib import Path
import json, re
html = Path("public/index.html").read_text()
iso = json.loads(re.search(r"const iso=(\{.*?\});", html).group(1))
missing = [c for c in set(iso.values()) if not Path(f"public/flags/modern/{c.lower()}.svg").is_file()]
assert not missing, f"Missing flag SVGs: {missing}"
print(f"Verified {len(set(iso.values()))} modern flag mappings")
PY

python3 -c 'from pathlib import Path; import re; s=Path("public/index.html").read_text(); Path("/tmp/os-arkivet.js").write_text(re.search(r"<script>(.*?)</script>",s,re.S).group(1))'
node --check /tmp/os-arkivet.js
node --check public/sw.js
node --input-type=module --check < public/athlete-profile.js
node data-validation/test_biography_sources.mjs
node data-validation/test_biography_translation.mjs
node data-validation/test_biography_languages.mjs
node data-validation/test_biography_curated_fallback.mjs
node data-validation/test_odd_archive.cjs
node data-validation/heritage-archive-labels.test.mjs
node --check public/world-map.mjs
node data-validation/test_world_map.mjs
node data-validation/edition-films.test.mjs
node data-validation/test_profile_flag_layout.cjs
node data-validation/test_glory_medals.cjs
node data-validation/medal-headings.test.mjs
node data-validation/ask.test.mjs
node data-validation/ask-ai.test.mjs
node data-validation/ask-external.test.mjs
node data-validation/ask-structured.test.mjs
node data-validation/results-card-loop.test.mjs
node data-validation/sport-directory-order.test.mjs
node data-validation/sport-participation-periods.test.mjs
node data-validation/sport-editorial-discipline.test.mjs
node data-validation/test_sport_motion.mjs
node data-validation/medalscope-brand.test.mjs
node --check data-validation/build_world_photos.mjs
node data-validation/build_world_photos.mjs --selftest

node name-quality/match.cjs
node name-quality/release-test.cjs
python3 name-audit/test_promote.py
python3 name-audit/swedish-used-name-review.py --selftest
node results-pipeline/import.cjs --selftest
node identity-agent/test.cjs
node data-validation/identity-curling-mixed-2026.test.mjs
node data-validation/identity-curling-mixed-2018-2022.test.mjs
node data-validation/identity-skeleton-mixed-2026.test.mjs
node data-validation/identity-douglas-anger-1415.test.mjs
node identity-agent/delegation.test.cjs
node data-validation/delegations.test.cjs
node data-validation/countries.test.mjs
node data-validation/insights.test.mjs
node data-validation/country-portrait.test.mjs
node data-validation/list-portraits.test.mjs
node data-validation/exact-reviewed-portrait.test.mjs
node data-validation/home_profile_edition.test.mjs
node data-validation/browser-history.test.mjs
node data-validation/navigation.test.mjs
node data-validation/statistics-premium.test.mjs
node tests/locale-labels.test.mjs
node tests/english-history.test.mjs
node tests/english-editorial.test.mjs
node data-validation/test_profile_locale.mjs
node data-validation/test_profile_editorial_en_batch2.mjs
node data-validation/medalist-names-1415.test.mjs
node data-validation/medalist-names-1615.test.mjs
node data-validation/medalist-names-1915.test.mjs
node data-validation/medalist-names-2014.test.mjs
node data-validation/medalist-names-2114.test.mjs
node data-validation/medalist-names-2214.test.mjs
node data-validation/medalist-names-0115.test.mjs
node data-validation/medalist-names-0215.test.mjs
node data-validation/medalist-names-0315.test.mjs
node data-validation/medalist-names-0415.test.mjs
node data-validation/medalist-names-0715.test.mjs
node data-validation/medalist-names-0915.test.mjs
node data-validation/medalist-names-1015.test.mjs
node data-validation/medalist-names-1315.test.mjs
node data-validation/medalist-names-20270102-1415.test.mjs
node data-validation/medalist-names-0815.test.mjs
node data-validation/danish-medalists-1915.test.mjs
node data-validation/danish-medalists-2015.test.mjs
node data-validation/medalist-names-2115.test.mjs
node data-validation/canadian-curling-media-1430.test.mjs
node data-validation/danish-media-1500.test.mjs
node data-validation/danish-media-1530.test.mjs
node data-validation/danish-media-1600.test.mjs
node data-validation/swedish-curling-1615.test.mjs
node data-validation/curling-media-1630.test.mjs
node data-validation/flame-media-1700.test.mjs
node data-validation/maddalena193.test.mjs
node data-validation/rooney-media-2030.test.mjs
node data-validation/faulds-media-2100.test.mjs
node data-validation/tall-poppy-media-2130.test.mjs
node data-validation/rss-olympians-2200.test.mjs
node data-validation/rss-olympians-0100.test.mjs
node data-validation/media-0130.test.mjs
node data-validation/media-0200.test.mjs
node data-validation/media-0230.test.mjs
node data-validation/media-0300.test.mjs
node data-validation/media-0330.test.mjs
node data-validation/media-0400.test.mjs
node data-validation/media-0430.test.mjs
node data-validation/media-0500.test.mjs
node data-validation/media-0800.test.mjs
node data-validation/media-0830.test.mjs
node data-validation/media-0900.test.mjs
node data-validation/media-0930.test.mjs
node data-validation/media-1000.test.mjs
node data-validation/media-1030.test.mjs
node data-validation/media-1100.test.mjs
node data-validation/media-1300.test.mjs
node data-validation/media-1330.test.mjs
node data-validation/media-1400.test.mjs
node data-validation/media-1500.test.mjs
node data-validation/media-1530.test.mjs
node data-validation/media-1600.test.mjs
node data-validation/media-1700.test.mjs
node data-validation/media-1830.test.mjs
node data-validation/media-2000.test.mjs
node data-validation/identity-kim-split.test.mjs
node data-validation/media-banner-motion.test.mjs
node data-validation/media-filter-layout.test.mjs
node data-validation/nav-premium-2155.test.mjs
node data-validation/preferences.test.mjs
node data-validation/test_locale_cache.mjs
node data-validation/test_result_notes_locale.mjs
node data-validation/build_sport_event_labels.cjs --check
node data-validation/test_sport_premium.mjs
node data-validation/test_profile_media_locale.mjs
node data-validation/olympic-clips-1939.test.mjs
node data-validation/olympic-clips-1949.test.mjs
node tests/world-map-locale.test.mjs
node tests/legacy-presentation-addendum.test.mjs
node data-validation/list-portrait-seeds.test.mjs
python3 cloudflare/test_source_backup.py
python3 cloudflare/test_pooled_freeze.py

# An optional existing PRIVATE snapshot must match every independently
# trusted digest in the repo lock. Incomplete locks or corrupt files are fatal.
# Never fall back to another network route on a failed local verification.
private_source="${OS_KOLLEN_PRIVATE_SOURCE_DIR:-}"
if [[ -n "$private_source" ]]; then
  python3 cloudflare/source_backup.py copy "$private_source" "$tmp/pinned-source"
  cp "$tmp/pinned-source/athlete_events_through_2026.csv" "$tmp/athletes.csv"
  cp "$tmp/pinned-source/medal_table_summary.csv" "$tmp/medals.csv"
  cp "$tmp/pinned-source/edition_metadata.csv" "$tmp/editions.csv"
else
  curl --fail --retry 2 -L "$csv_url" -o "$tmp/athletes.csv"
fi
python3 data-validation/medalist-names-2014.raw.test.py "$tmp/athletes.csv"
python3 data-validation/medalist-names-2114.raw.test.py "$tmp/athletes.csv"
python3 data-validation/medalist-names-2214.raw.test.py "$tmp/athletes.csv"
python3 data-validation/medalist-names-0115.raw.test.py "$tmp/athletes.csv"
python3 data-validation/medalist-names-0215.raw.test.py "$tmp/athletes.csv"
python3 data-validation/medalist-names-0315.raw.test.py "$tmp/athletes.csv"
python3 data-validation/medalist-names-0415.raw.test.py "$tmp/athletes.csv"
python3 data-validation/medalist-names-0715.raw.test.py "$tmp/athletes.csv"
python3 data-validation/medalist-names-0915.raw.test.py "$tmp/athletes.csv"
python3 data-validation/medalist-names-1015.raw.test.py "$tmp/athletes.csv"
python3 data-validation/medalist-names-1315.raw.test.py "$tmp/athletes.csv"
python3 data-validation/medalist-names-20270102-1415.raw.test.py "$tmp/athletes.csv"
python3 data-validation/medalist-names-0815.raw.test.py "$tmp/athletes.csv"
python3 data-validation/build_corrections.py "$tmp/athletes.csv" public/medal-corrections.json

# In normal operation both previous production files are mandatory.
# For the first migration only, reconstruct an explicit baseline if Firebase is unavailable.
if curl -fsSL --retry 2 "$base/medal-corrections.json" -o "$tmp/prior-medals.json" &&
   curl -fsSL --retry 2 "$base/results-coverage.json" -o "$tmp/prior-coverage.json" &&
   python3 -c 'import json,sys; assert isinstance(json.load(open(sys.argv[1])),list); assert json.load(open(sys.argv[2]))["schema"]==1' "$tmp/prior-medals.json" "$tmp/prior-coverage.json"; then
  echo "Using previous Cloudflare production baseline"
elif [[ "${OS_KOLLEN_INITIAL_MIGRATION:-0}" == 1 && "${CF_PAGES_BRANCH:-}" == cloudflare-migration ]]; then
  if curl -fsSL --retry 2 https://os-arkivet.web.app/medal-corrections.json -o "$tmp/prior-medals.json" &&
     curl -fsSL --retry 2 https://os-arkivet.web.app/results-coverage.json -o "$tmp/prior-coverage.json"; then
    echo "Using previous Firebase production baseline"
  else
    echo "Firebase unavailable: reconstructing verified source baseline from $anchor (not historical publication logs)"
    git cat-file -e "$anchor^{commit}" 2>/dev/null || git fetch --depth=1 origin "$anchor"
    git worktree add --detach "$tmp/previous" "$anchor"
    (
      cd "$tmp/previous"
      python3 data-validation/build_corrections.py "$tmp/athletes.csv" "$tmp/prior-medals.json"
      export GITHUB_SHA="$anchor"
      node data-validation/build_result_coverage.cjs
      cp public/results-coverage.json "$tmp/prior-coverage.json"
    )
  fi
else
  echo "Previous Cloudflare release unavailable; refusing to reset data baseline." >&2
  exit 1
fi
PREVIOUS_PATCHES="$tmp/prior-medals.json" node data-validation/test_app_medals.cjs "$tmp/athletes.csv"
node data-validation/validate_result_supplements.cjs
node data-validation/historical-gap-results.cjs "$tmp/athletes.csv"
node data-validation/build_result_coverage.cjs "$tmp/prior-coverage.json"
OS_KOLLEN_PRODUCTION_URL="$base" node data-validation/build_world_photos.mjs
node data-validation/prepared_archive.cjs
# Use the same immutable dataset revision for all three source tables.
if [[ -z "$private_source" ]]; then
  curl --fail --retry 2 -L "${csv_url%/*}/medal_table_summary.csv" -o "$tmp/medals.csv"
  curl --fail --retry 2 -L "${csv_url%/*}/edition_metadata.csv" -o "$tmp/editions.csv"
fi
node data-validation/build_home_payload.cjs "$tmp/athletes.csv" "$tmp/medals.csv" "$tmp/editions.csv"
node data-validation/identity-curling-fallback.test.mjs
# Ask 2.0 evaluates real certified results and prepared archive; run after generation.
node data-validation/ask-v2.test.mjs
node data-validation/ask-v21.test.mjs
node data-validation/ask-v22.test.mjs
node data-validation/ask-name-guard.test.mjs
node data-validation/ask-en.test.mjs
python3 -c 'from pathlib import Path; import re; s=Path("public/index.html").read_text(); Path("/tmp/os-arkivet-fast.js").write_text(re.search(r"<script>(.*?)</script>",s,re.S).group(1))'
node --check /tmp/os-arkivet-fast.js
python3 - <<'PY'
from pathlib import Path
import json
root = Path("public")
# Translate Firebase cache rules to Pages syntax. All mutable assets must revalidate.
cfg = json.loads(Path("firebase.json").read_text())
rules = {}
for item in cfg["hosting"]["headers"]:
    source = item["source"]
    sources = ["/" + name for name in source[2:-1].split(",")] if source.startswith("/{") else [source.replace("/**","/*")]
    for route in sources:
        rules[route] = item["headers"][0]["value"]
for route in ["/index", "/udda-os-grenar", "/medal-corrections.json", "/result-index.json", "/world-photos/manifest.json"]:
    rules[route] = "no-cache, max-age=0, must-revalidate"
rules["/archive-data/*"] = "public, max-age=31536000, immutable"
(root / "_headers").write_text("".join(f"{route}\n  Cache-Control: {value}\n\n" for route,value in rules.items()))
files = [p for p in root.rglob("*") if p.is_file()]
assert len(files) <= 20000, f"Pages file limit: {len(files)}"
large = [str(p) for p in files if p.stat().st_size > 25 * 1024 * 1024]
assert not large, f"Pages file size limit: {large}"
for name in ["index.html","medal-corrections.json","results-coverage.json","result-index.json","home-profiles.json","athlete-name-patches.json","sw.js"]:
    assert (root / name).stat().st_size > 0, name
print(f"Pages build verified: {len(files)} files")
PY
