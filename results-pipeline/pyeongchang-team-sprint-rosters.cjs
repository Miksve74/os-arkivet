"use strict";
const assert = require("node:assert/strict");
const roster = require("./pyeongchang-team-sprint-rosters.json");
const prefix = "Cross Country Skiing Team Sprint (Freestyle), ";
const inScope = r => r.year === "2018" && r.season === "Winter" && r.sport === "Cross Country Skiing";
const key = (event,id) => JSON.stringify([event,id]);

// Both sport archive sprint-team events have blank NOC and medal cells in the pinned
// feed. Restore only the exact blank rows backed by the official Olympic roster.
function applyRosters(raw) {
  const identities = new Map(), otherNocs = new Map(), patches = new Map();
  for (const r of raw) {
    if (!inScope(r)) continue;
    if (r.event === prefix+"Women" || r.event === prefix+"Men") {
      const k = key(r.event,r.id);
      assert(!identities.has(k), "Duplicate raw sprint athlete");
      identities.set(k,r);
    } else if (r.noc) {
      if (!otherNocs.has(r.id)) otherNocs.set(r.id,new Set());
      otherNocs.get(r.id).add(r.noc === "ROC" ? "OAR" : r.noc);
    }
  }
  assert.equal(identities.size,98,"Incomplete pinned sprint rosters");
  for (const p of roster) {
    const k=key(p.event,p.id), r=identities.get(k), nocs=otherNocs.get(p.id);
    assert(r && !patches.has(k) && r.name===p.rawName && !r.noc && !r.medal,
      "Official roster does not match exact blank raw row: "+p.id);
    assert(p.independentNOC ? nocs?.size===1 && nocs.has(p.noc)
      : !nocs && p.id==="67100" && p.noc==="FIN" && p.sourceName==="LAUKKANEN Mari",
      "Conflicting edition NOC: "+p.id);
    assert(/^https:\/\/assets\.fis-ski\.com\/DB\/v2\/download\/competition-attachment\//.test(p.source)
      && /^[A-Z]{3}$/.test(p.noc) && ["","Gold","Silver","Bronze"].includes(p.medal),"Invalid roster evidence");
    patches.set(k,p);
  }
  assert.equal(patches.size,identities.size,"Incomplete official sprint rosters");
  return raw.map(r => {
    const p = inScope(r) ? patches.get(key(r.event,r.id)) : null;
    return p ? {...r,noc:p.noc,medal:p.medal} : r;
  });
}
module.exports={applyRosters};
