"use strict";
const assert=require("node:assert/strict");
// Reviewed profile links, not new sporting-result evidence. Original certificate keys/digests
// remain unchanged; only these exact nine official rows may compare using their historical IDs.
const rules=[
  {
    "year": "2020",
    "season": "Summer",
    "sport": "Rowing",
    "event": "Rowing Quadruple Sculls, Women",
    "oldId": "134513",
    "newId": "134514",
    "name": "Zhang Ling",
    "sex": "F",
    "age": "23.0",
    "height": "182.0",
    "weight": "75.0",
    "rawTeam": "",
    "rawNoc": "",
    "rawMedal": "",
    "noc": "CHN",
    "medal": "Gold",
    "rank": 1,
    "status": "OK"
  },
  {
    "year": "2024",
    "season": "Summer",
    "sport": "Rowing",
    "event": "Rowing Quadruple Sculls, Women",
    "oldId": "134513",
    "newId": "134514",
    "name": "Zhang Ling",
    "sex": "F",
    "age": "27.0",
    "height": "182.0",
    "weight": "75.0",
    "rawTeam": "",
    "rawNoc": "",
    "rawMedal": "",
    "noc": "CHN",
    "medal": "",
    "rank": 6,
    "status": "OK"
  },
  {
    "year": "2018",
    "season": "Winter",
    "sport": "Alpine Skiing",
    "event": "Alpine Skiing Giant Slalom, Women",
    "oldId": "60247",
    "newId": "60249",
    "name": "Kim So-Hui",
    "sex": "F",
    "age": "21.0",
    "height": "165.0",
    "weight": "65.0",
    "rawTeam": "KOR",
    "rawNoc": "KOR",
    "rawMedal": "",
    "noc": "KOR",
    "medal": "",
    "rank": 45,
    "status": "OK"
  },
  {
    "year": "2018",
    "season": "Winter",
    "sport": "Alpine Skiing",
    "event": "Alpine Skiing Slalom, Women",
    "oldId": "60247",
    "newId": "60249",
    "name": "Kim So-Hui",
    "sex": "F",
    "age": "21.0",
    "height": "165.0",
    "weight": "65.0",
    "rawTeam": "KOR",
    "rawNoc": "KOR",
    "rawMedal": "",
    "noc": "KOR",
    "medal": "",
    "rank": null,
    "status": "DNF"
  },
  {
    "year": "2022",
    "season": "Winter",
    "sport": "Alpine Skiing",
    "event": "Alpine Skiing Giant Slalom, Women",
    "oldId": "60247",
    "newId": "60249",
    "name": "Kim So-Hui",
    "sex": "F",
    "age": "25.0",
    "height": "165.0",
    "weight": "65.0",
    "rawTeam": "KOR",
    "rawNoc": "KOR",
    "rawMedal": "",
    "noc": "KOR",
    "medal": "",
    "rank": 33,
    "status": "OK"
  },
  {
    "year": "2022",
    "season": "Winter",
    "sport": "Alpine Skiing",
    "event": "Alpine Skiing Slalom, Women",
    "oldId": "60247",
    "newId": "60249",
    "name": "Kim So-Hui",
    "sex": "F",
    "age": "25.0",
    "height": "165.0",
    "weight": "65.0",
    "rawTeam": "KOR",
    "rawNoc": "KOR",
    "rawMedal": "",
    "noc": "KOR",
    "medal": "",
    "rank": 39,
    "status": "OK"
  },
  {
    "year": "2026",
    "season": "Winter",
    "sport": "Alpine Skiing",
    "event": "Alpine Skiing Giant Slalom, Women",
    "oldId": "60247",
    "newId": "60249",
    "name": "Kim So-Hui",
    "sex": "F",
    "age": "29.0",
    "height": "165.0",
    "weight": "65.0",
    "rawTeam": "KOR",
    "rawNoc": "KOR",
    "rawMedal": "",
    "noc": "KOR",
    "medal": "",
    "rank": 42,
    "status": "OK"
  },
  {
    "year": "2026",
    "season": "Winter",
    "sport": "Alpine Skiing",
    "event": "Alpine Skiing Slalom, Women",
    "oldId": "60247",
    "newId": "60249",
    "name": "Kim So-Hui",
    "sex": "F",
    "age": "29.0",
    "height": "165.0",
    "weight": "65.0",
    "rawTeam": "KOR",
    "rawNoc": "KOR",
    "rawMedal": "",
    "noc": "KOR",
    "medal": "",
    "rank": null,
    "status": "DNF"
  },
  {
    "year": "2018",
    "season": "Winter",
    "sport": "Alpine Skiing",
    "event": "Alpine Skiing Team, Mixed",
    "oldId": "60247",
    "newId": "60249",
    "name": "Kim So-Hui",
    "sex": "F",
    "age": "21.0",
    "height": "165.0",
    "weight": "65.0",
    "rawTeam": "",
    "rawNoc": "",
    "rawMedal": "",
    "noc": "KOR",
    "medal": "",
    "rank": 9,
    "status": "OK"
  }
];
const ruleFor=(d,e)=>rules.find(r=>r.year===d.year&&r.season===d.season&&r.sport===d.sport&&r.event===e.event);
const official=(row,r)=>row.id===r.newId&&row.name===r.name&&row.noc===r.noc&&row.rank===r.rank&&row.status===r.status&&row.medal===r.medal;
function restoreCertifiedIds(d,e,rows=e.rows){
 const r=ruleFor(d,e);if(!r)return rows;
 const hits=rows.filter(x=>official(x,r));
 assert(hits.length===1&&!rows.some(x=>x.id===r.oldId)&&rows.filter(x=>x.id===r.newId).length===1,"Exact reviewed profile relink: "+d.year+" "+e.event);
 return rows.map(x=>x===hits[0]?{...x,id:r.oldId}:x);
}
function relinkRawForImport(raw,d,e){
 const r=ruleFor(d,e);if(!r)return raw;
 restoreCertifiedIds(d,e);
 const scope=x=>x.year===r.year&&x.season===r.season&&x.sport===r.sport&&x.event===r.event;
 const hit=raw.filter(x=>scope(x)&&x.id===r.oldId&&x.name===r.name&&x.sex===r.sex&&x.age===r.age&&x.height===r.height&&x.weight===r.weight&&x.team===r.rawTeam&&x.noc===r.rawNoc&&x.medal===r.rawMedal);
 assert(hit.length===1&&raw.filter(x=>scope(x)&&(x.id===r.oldId||x.id===r.newId)).length===1,"Exact pinned raw profile relink: "+r.year+" "+r.event);
 return raw.map(x=>x===hit[0]?{...x,id:r.newId}:x);
}
module.exports={rules,restoreCertifiedIds,relinkRawForImport};
