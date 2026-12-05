"""Fail closed: only presentation changes may reuse the published patch file."""
import re, subprocess, sys
def git(*args):
    return subprocess.check_output(["git",*args],text=True)
def protected(html):
    # Include the source URL/CSV parser, athlete identity, summary, correction
    # engine, role exclusions, ranking logic, and the actual loading pipeline.
    spans=[
        ("const $=id=>","const modes="),
        ("function csv(","const iso="),
        ("function athleteKey(","function buildPersonIndex("),
        ("function buildPersonIndex(","function personRows("),
        ("function rankOlympians(","function renderRankings("),
        ("Promise.allSettled(","</script>"),
    ]
    result=[]
    for start,end in spans:
        a=html.index(start);b=html.index(end,a+len(start))
        result.append(html[a:b])
    return result
def eligible(previous,current):
    if not re.fullmatch(r"[a-f0-9]{40}",previous):return False
    if not re.fullmatch(r"[a-f0-9]{40}",current):return False
    subprocess.run(["git","merge-base","--is-ancestor",previous,current],check=True)
    paths=git("diff","--name-only",previous,current).splitlines()
    # Restrict fast deploy to known presentation assets; any other change
    # (including the workflow, validator, data or hosting config) rebuilds.
    allowed={"public/index.html","public/sw.js","public/icon.svg","public/manifest.json"}
    if not set(paths)<=allowed:return False
    if "public/index.html" in paths:
        if protected(git("show",previous+":public/index.html"))!=protected(git("show",current+":public/index.html")):return False
    return True
if __name__=="__main__":
    try: ok=eligible(sys.argv[1],sys.argv[2])
    except (ValueError,IndexError,subprocess.CalledProcessError):ok=False
    print("FAST_UI_DEPLOY" if ok else "FULL_DATA_DEPLOY")
    sys.exit(0 if ok else 1)
