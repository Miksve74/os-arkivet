# Compare actual public bytes, not just deployment status. No secrets or writes.
import hashlib
import json
import os
import re
import time
import urllib.request
from pathlib import Path

root = Path("public")
registry = json.loads(re.search(r"const resultFiles\s*=\s*(\{[^\n]*\})\s*;", (root / "index.html").read_text()).group(1))
paths = ["index.html", "sw.js", "results-coverage.json", *[p.removeprefix("./") for p in registry.values()]]
# Verify the map module and every bundled photograph, not just the HTML.
paths.extend(["result-page.mjs","result-index.json","world-map.mjs","premium.js","olympic.css","top-profiles.mjs","dossiers.mjs","athlete-profile.js","olympic-atlas.svg","ski.webp"])
for name in ("home-profiles.json", "athlete-name-patches.json"):
    if (root / name).is_file():
        paths.append(name)
photo_manifest = root / "world-photos/manifest.json"
if photo_manifest.exists():
    manifest = json.loads(photo_manifest.read_text())
    assert manifest["expected"] == manifest["available"] + len(manifest["missing"])
    assert manifest["available"] == len(manifest["photos"])
    paths.append("world-photos/manifest.json")
    paths.extend(sorted({entry["path"] for entry in manifest["photos"].values()}))
    print(f"Host city photo coverage: {manifest['available']}/{manifest['expected']}; missing: {manifest['missing']}")
release = os.environ.get("GITHUB_SHA", "local")
base = os.environ.get("OS_KOLLEN_PRODUCTION_URL", "https://os-arkivet.web.app").rstrip("/")
for name in paths:
    expected = hashlib.sha256((root / name).read_bytes()).hexdigest()
    for attempt in range(5):
        try:
            url = f"{base}/{name}?release={release}"
            request = urllib.request.Request(url, headers={"Cache-Control": "no-cache", "User-Agent": "OS-arkivet-release-check"})
            with urllib.request.urlopen(request, timeout=20) as response:
                actual = hashlib.sha256(response.read()).hexdigest()
            if actual != expected:
                raise ValueError(f"Hash mismatch: {name}")
            print(f"LIVE VERIFIED {name}")
            break
        except Exception as error:
            if attempt == 4:
                raise
            print(f"Retry {name}: {error}")
            time.sleep(3)
print(f"Verified {len(paths)} production files.")
