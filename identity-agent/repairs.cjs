"use strict";
const fs=require('fs'),assert=require('node:assert/strict');
function loadVerifiedRepairs(){
 const patches=JSON.parse(fs.readFileSync('identity-agent/verified-result-repairs.json','utf8')),keys=new Set();
 for(const p of patches){
  assert(['update','add'].includes(p.action)&&['Gold','Silver','Bronze'].includes(p.medal)&&/^\d{4}-(?:winter|summer)-[a-z-]+-v[1-9]\d*\.json$/.test(p.resultFile)&&/^https:\/\//.test(p.source));
  const d=JSON.parse(fs.readFileSync('public/results/'+p.resultFile,'utf8'));
  assert.deepEqual([p.year,p.season,p.sport],[d.year,d.season,d.sport]);
  const rows=d.events.filter(e=>e.event===p.event).flatMap(e=>e.rows).filter(r=>r.id===(p.verified_synthetic_link?p.supplementId:p.id)&&r.noc===p.noc&&r.medal===p.medal&&r.name===p.name);
  assert.equal(rows.length,1,'Repair must match a previously verified supplement exactly');
  const k=[p.id,p.year,p.season,p.sport,p.event].join('|');assert(!keys.has(k));keys.add(k);
 }
 return patches;
}
/* The exact official Tokyo relay roster is permitted to recover a missing
   country anchor only on an existing, unique, previously verified medal row.
   The 2024/2026 rules in applyVerifiedMedals remain unchanged.  This helper
   is also embedded verbatim into the generated production app. */
function applyVerifiedIdentityRepairs(rows,patches,applyVerifiedMedals){
 const historical=patches.filter(c=>c.country_recovery===true&&((c.year==='2020'&&c.season==='Summer')||(['2018','2022'].includes(c.year)&&c.season==='Winter')));
 const scoped=patches.filter(c=>c.verified_missing_event===true);
 const synthetic=patches.filter(c=>c.verified_synthetic_link===true);
 const ordinary=patches.filter(c=>!historical.includes(c)&&!scoped.includes(c)&&!synthetic.includes(c));
 const result={updated:0,added:0,already:0,unresolved:[]};
 const events=new Set([
  'Swimming 4 × 100 metres Freestyle Relay, Men',
  'Swimming 4 × 200 metres Freestyle Relay, Men',
  'Swimming 4 × 100 metres Medley Relay, Men',
  'Swimming 4 × 100 metres Freestyle Relay, Women',
  'Swimming 4 × 200 metres Freestyle Relay, Women',
  'Swimming 4 × 100 metres Medley Relay, Women',
  'Swimming 4 × 100 metres Medley Relay, Mixed'
 ]);
 const trackEvents=new Set(["Cycling Track Madison, Men", "Cycling Track Madison, Women", "Cycling Track Team Pursuit (4,000 metres), Men", "Cycling Track Team Pursuit (4,000 metres), Women", "Cycling Track Team Sprint, Men", "Cycling Track Team Sprint, Women"]);
 const trackSource="https://downloads.ctfassets.net/761l7gh5x5an/367zzq3cwgHovtbjnPkMrK/3165702398682b1b78751c8c3dc1b6d1/OG2020_CTR_ResultsBook.pdf";
 const rowingEvents=new Set(["Rowing Coxless Fours, Men", "Rowing Coxless Fours, Women", "Rowing Coxless Pairs, Men", "Rowing Coxless Pairs, Women", "Rowing Double Sculls, Men", "Rowing Double Sculls, Women", "Rowing Eights, Men", "Rowing Eights, Women", "Rowing Lightweight Double Sculls, Men", "Rowing Lightweight Double Sculls, Women", "Rowing Quadruple Sculls, Men", "Rowing Quadruple Sculls, Women"]);
 const rowingSource="https://digital.la84.org/digital/api/collection/p17103coll8/id/93414/download";
 const athleticsEvents=new Set(["Athletics 4 × 100 metres Relay, Women", "Athletics 4 × 400 metres Relay, Men", "Athletics 4 × 400 metres Relay, Mixed", "Athletics 4 × 400 metres Relay, Women"]);
 const athleticsBook="https://digital.la84.org/digital/api/collection/p17103coll8/id/88278/download";
 const athleticsMensRelay="Athletics 4 × 100 metres Relay, Men";
 const athleticsMensSource="https://worldathletics.org/competition/calendar-results/results/7132391?eventId=204593&gender=M";
 const equestrianEvents=new Set(["Equestrian Dressage Team, Open", "Equestrian Eventing Team, Open", "Equestrian Jumping Team, Open"]);
 const equestrianSource="https://digital.la84.org/digital/api/collection/p17103coll8/id/89698/download";
 const fencingEvents=new Set(["Fencing Foil, Team, Men", "Fencing Foil, Team, Women", "Fencing Sabre, Team, Men", "Fencing Sabre, Team, Women", "Fencing Épée, Team, Men", "Fencing Épée, Team, Women"]);
 const fencingSource="https://digital.la84.org/digital/api/collection/p17103coll8/id/91396/download";
 const sailingEvents=new Set(["Sailing Multihull (Nacra 17), Mixed", "Sailing Skiff (49er FX), Women", "Sailing Skiff (49er), Men", "Sailing Two-Person Dinghy (470), Men", "Sailing Two-Person Dinghy (470), Women"]);
 const sailingSource="https://digital.la84.org/digital/api/collection/p17103coll8/id/95051/download";
 const artisticEvents=new Set(["Artistic Swimming Duet, Women", "Artistic Swimming Team, Women"]);
 const artisticSource="https://digital.la84.org/digital/api/collection/p17103coll8/id/87090/download";
 const divingEvents=new Set(["Diving Synchronized Platform, Women", "Diving Synchronized Springboard, Women"]);
 const divingSource="https://digital.la84.org/digital/api/collection/p17103coll8/id/89799/download";
 const badmintonEvents=new Set(["Badminton Doubles, Men", "Badminton Doubles, Mixed", "Badminton Doubles, Women"]);
 const badmintonSource="https://digital.la84.org/digital/api/collection/p17103coll8/id/88660/download";
 const tennisEvents=new Set(["Tennis Doubles, Men", "Tennis Doubles, Mixed", "Tennis Doubles, Women"]);
 const tennisSource="https://digital.la84.org/digital/api/collection/p17103coll8/id/96712/download";
 const gymnasticsScopes=[["Rhythmic Gymnastics Group, Women", "https://digital.la84.org/digital/api/collection/p17103coll8/id/86790/download"]];
 const canoeScopes=[["Canoe Sprint Kayak Fours (K4), 500 metres, Men", "https://digital.la84.org/digital/api/collection/p17103coll8/id/88973/download"], ["Canoe Sprint Kayak Fours (K4), 500 metres, Women", "https://digital.la84.org/digital/api/collection/p17103coll8/id/88973/download"]];
 const volleyballScopes=[["Beach Volleyball Beach Volleyball, Men", "https://digital.la84.org/digital/api/collection/p17103coll8/id/97767/download"], ["Beach Volleyball Beach Volleyball, Women", "https://digital.la84.org/digital/api/collection/p17103coll8/id/97767/download"]];
 const tabletennisScopes=[["Table Tennis Doubles, Mixed", "https://digital.la84.org/digital/api/collection/p17103coll8/id/95882/download"], ["Table Tennis Team, Men", "https://digital.la84.org/digital/api/collection/p17103coll8/id/95882/download"], ["Table Tennis Team, Women", "https://digital.la84.org/digital/api/collection/p17103coll8/id/95882/download"]];
 const edits=[],seen=new Set(),targetCountries=new Map();
 const edition=rows.filter(r=>(r.year==='2020'&&r.season==='Summer')||(['2018','2022'].includes(r.year)&&r.season==='Winter'));
 const editionKey=(r,v)=>JSON.stringify([r.year,r.season,v]);
 const byId=new Map(),byName=new Map();
 for(const r of edition){
  if(!byId.has(editionKey(r,r.id)))byId.set(editionKey(r,r.id),[]);byId.get(editionKey(r,r.id)).push(r);
  if(!byName.has(editionKey(r,r.name)))byName.set(editionKey(r,r.name),new Set());byName.get(editionKey(r,r.name)).add(r.id);
 }
 for(const c of historical){
  const key=JSON.stringify([c.year,c.season,c.id,c.event]);
  const person=byId.get(editionKey(c,c.id))||[],nocs=new Set(person.map(r=>r.noc).filter(Boolean));
  const matches=person.filter(r=>r.name===c.name&&r.sport===c.sport&&r.event===c.event);
  const target=matches[0];
  const reject=reason=>result.unresolved.push({correction:c,reason});
  // Every source/location/identity/event requirement must match exactly.
  const swimScope=c.sport==='Swimming'&&events.has(c.event)&&c.resultFile==='2020-summer-swimming-v1.json'&&c.source==='https://digital.la84.org/digital/collection/p17103coll8/id/87056/';
  const trackScope=c.sport==='Cycling'&&trackEvents.has(c.event)&&c.resultFile==='2020-summer-cycling-v1.json'&&c.source===trackSource;
  const rowingScope=c.sport==='Rowing'&&rowingEvents.has(c.event)&&c.resultFile==='2020-summer-rowing-v1.json'&&c.source===rowingSource;
  const athleticsScope=c.sport==='Athletics'&&c.resultFile==='2020-summer-athletics-v1.json'&&((athleticsEvents.has(c.event)&&c.source===athleticsBook)||(c.event===athleticsMensRelay&&c.source===athleticsMensSource));
  const equestrianScope=c.sport==='Equestrianism'&&equestrianEvents.has(c.event)&&c.resultFile==='2020-summer-equestrianism-v1.json'&&c.source===equestrianSource;
 const fencingScope=c.sport==='Fencing'&&fencingEvents.has(c.event)&&c.resultFile==='2020-summer-fencing-v1.json'&&c.source===fencingSource;
 const sailingScope=c.sport==='Sailing'&&sailingEvents.has(c.event)&&c.resultFile==='2020-summer-sailing-v1.json'&&c.source===sailingSource;
 const artisticScope=c.sport==='Synchronized Swimming'&&artisticEvents.has(c.event)&&c.resultFile==='2020-summer-synchronized-swimming-v1.json'&&c.source===artisticSource;
 const divingScope=c.sport==='Diving'&&divingEvents.has(c.event)&&c.resultFile==='2020-summer-diving-v1.json'&&c.source===divingSource;
 const badmintonScope=c.sport==='Badminton'&&badmintonEvents.has(c.event)&&c.resultFile==='2020-summer-badminton-v1.json'&&c.source===badmintonSource;
 const tennisScope=c.sport==='Tennis'&&tennisEvents.has(c.event)&&c.resultFile==='2020-summer-tennis-v1.json'&&c.source===tennisSource;
 const gymnasticsScope=c.sport==='Gymnastics'&&c.resultFile==='2020-summer-gymnastics-v1.json'&&gymnasticsScopes.some(([event,source])=>c.event===event&&c.source===source);
 const canoeScope=c.sport==='Canoeing'&&c.resultFile==='2020-summer-canoeing-v1.json'&&canoeScopes.some(([event,source])=>c.event===event&&c.source===source);
 const volleyballScope=c.sport==='Volleyball'&&c.resultFile==='2020-summer-volleyball-v1.json'&&volleyballScopes.some(([event,source])=>c.event===event&&c.source===source);
 const tabletennisScope=c.sport==='Table Tennis'&&c.resultFile==='2020-summer-table-tennis-v1.json'&&tabletennisScopes.some(([event,source])=>c.event===event&&c.source===source);
  const winterFigureScope=c.season==='Winter'&&c.sport==='Figure Skating'&&c.resultFile===c.year+'-winter-figure-skating-v1.json'&&[["2018", "Figure Skating Ice Dance, Mixed", "https://results.isu.org/results/season1718/owg2018/OWG2018_protocol.pdf#page=180"], ["2018", "Figure Skating Pairs, Mixed", "https://results.isu.org/results/season1718/owg2018/OWG2018_protocol.pdf#page=104"], ["2018", "Figure Skating Team, Mixed", "https://results.isu.org/results/season1718/owg2018/OWG2018_protocol.pdf#page=75"], ["2022", "Figure Skating Ice Dance, Mixed", "https://results.isu.org/results/season2122/owg2022/owg2022_protocol.pdf#page=128"], ["2022", "Figure Skating Pairs, Mixed", "https://results.isu.org/results/season2122/owg2022/owg2022_protocol.pdf#page=103"], ["2022", "Figure Skating Team, Mixed", "https://results.isu.org/results/season2122/owg2022/TEC001RS.htm"]].some(([year,event,source])=>c.year===year&&c.event===event&&c.source===source);
  const winterOtherScope=c.season==='Winter'&&[["2018", "Cross Country Skiing", "Cross Country Skiing Relay (4 × 10 kilometres), Men", "https://www.fis-ski.com/DB/general/results.html?raceid=29766&sectorcode=CC", "2018-winter-cross-country-skiing-v1.json", "NOR"], ["2018", "Cross Country Skiing", "Cross Country Skiing Relay (4 × 5 kilometres), Women", "https://www.fis-ski.com/DB/general/results.html?raceid=29765&sectorcode=CC", "2018-winter-cross-country-skiing-v1.json", "NOR"], ["2022", "Bobsleigh", "Bobsleigh Four, Men", "https://olympic.ca/2022/02/19/team-kripps-wins-four-man-bobsleigh-bronze-at-beijing-2022/", "2022-winter-bobsleigh-v1.json", "CAN"], ["2022", "Bobsleigh", "Bobsleigh Four, Men", "https://www.teamdeutschland.de/sportarten/details/bob", "2022-winter-bobsleigh-v1.json", "GER"], ["2022", "Bobsleigh", "Bobsleigh Two, Men", "https://www.teamdeutschland.de/sportarten/details/bob", "2022-winter-bobsleigh-v1.json", "GER"], ["2022", "Bobsleigh", "Bobsleigh Two, Women", "https://www.teamdeutschland.de/sportarten/details/bob", "2022-winter-bobsleigh-v1.json", "GER"], ["2022", "Bobsleigh", "Bobsleigh Two, Women", "https://www.teamusa.com/news/2022/february/19/elana-meyers-taylor-sylvia-hoffman-win-bronze-in-two-woman-bobsled-finals", "2022-winter-bobsleigh-v1.json", "USA"]].some(([year,sport,event,source,resultFile,noc])=>c.year===year&&c.sport===sport&&c.event===event&&c.source===source&&c.resultFile===resultFile&&c.noc===noc);
  const winterFurtherScope=c.season==='Winter'&&[["2018", "Bobsleigh", "Bobsleigh Four, Men", "https://www.teamdeutschland.de/news/details/gold-und-silber-fuer-die-viererbobs", "2018-winter-bobsleigh-v1.json", "GER"], ["2018", "Bobsleigh", "Bobsleigh Two, Men", "https://olympic.ca/2018/02/19/kripps-and-kopacz-win-two-man-bobsleigh-gold/", "2018-winter-bobsleigh-v1.json", "CAN"], ["2018", "Bobsleigh", "Bobsleigh Two, Men", "https://olympic.ca/2018/02/19/kripps-and-kopacz-win-two-man-bobsleigh-gold/", "2018-winter-bobsleigh-v1.json", "GER"], ["2018", "Bobsleigh", "Bobsleigh Two, Women", "https://olympic.ca/2018/02/21/humphries-and-george-win-womens-bobsleigh-bronze/", "2018-winter-bobsleigh-v1.json", "CAN"], ["2018", "Bobsleigh", "Bobsleigh Two, Women", "https://www.teamdeutschland.de/sportarten/details/bob", "2018-winter-bobsleigh-v1.json", "GER"], ["2018", "Bobsleigh", "Bobsleigh Two, Women", "https://www.teamusa.com/profiles/lauren-gibbs-843917", "2018-winter-bobsleigh-v1.json", "USA"], ["2018", "Luge", "Luge Doubles, Men", "https://www.fil-luge.org/cdn/uploads/owg2018-lug-lugodoubles-doubles-final-result.pdf", "2018-winter-luge-v1.json", "AUT"], ["2018", "Luge", "Luge Doubles, Men", "https://www.fil-luge.org/cdn/uploads/owg2018-lug-lugodoubles-doubles-final-result.pdf", "2018-winter-luge-v1.json", "GER"], ["2018", "Luge", "Luge Team Relay, Mixed", "https://www.fil-luge.org/cdn/uploads/lugxrelay4-c73c2-1-0.pdf", "2018-winter-luge-v1.json", "AUT"], ["2018", "Luge", "Luge Team Relay, Mixed", "https://www.fil-luge.org/cdn/uploads/lugxrelay4-c73c2-1-0.pdf", "2018-winter-luge-v1.json", "CAN"], ["2018", "Luge", "Luge Team Relay, Mixed", "https://www.fil-luge.org/cdn/uploads/lugxrelay4-c73c2-1-0.pdf", "2018-winter-luge-v1.json", "GER"], ["2018", "Ski Jumping", "Ski Jumping Large Hill, Team, Men", "https://assets.fis-ski.com/DB/v2/download/competition-attachment/c22ccdf0-64da-11f1-b635-1866da7ef77e.pdf", "2018-winter-ski-jumping-v1.json", "GER"], ["2022", "Luge", "Luge Doubles, Men", "https://www.fil-luge.org/cdn/uploads/lugodoubles-fnl-c73b2-1-0-1.pdf", "2022-winter-luge-v1.json", "AUT"], ["2022", "Luge", "Luge Doubles, Men", "https://www.fil-luge.org/cdn/uploads/lugodoubles-fnl-c73b2-1-0-1.pdf", "2022-winter-luge-v1.json", "GER"], ["2022", "Luge", "Luge Team Relay, Mixed", "https://www.fil-luge.org/cdn/uploads/lugxrelay4-fnl-c73c2-1-0.pdf", "2022-winter-luge-v1.json", "AUT"], ["2022", "Luge", "Luge Team Relay, Mixed", "https://www.fil-luge.org/cdn/uploads/lugxrelay4-fnl-c73c2-1-0.pdf", "2022-winter-luge-v1.json", "GER"]].some(([year,sport,event,source,resultFile,noc])=>c.year===year&&c.sport===sport&&c.event===event&&c.source===source&&c.resultFile===resultFile&&c.noc===noc);
  const winterBatch39Scope=c.season==='Winter'&&[["2022", "Nordic Combined", "Nordic Combined Team, Men", "https://assets.fis-ski.com/DB/v2/download/competition-attachment/c2b9d59e-64da-11f1-b635-1866da7ef77e.pdf", "2022-winter-nordic-combined-v1.json", "GER"], ["2022", "Short Track Speed Skating", "Short Track Speed Skating Relay (3,000 metres), Women", "https://milanocortina2026.coni.it/en/italia-team/previous-olympic-games/all-time-finalists/finalisti_all_time/703.html", "2022-winter-short-track-speed-skating-v1.json", "KOR"]].some(([year,sport,event,source,resultFile,noc])=>c.year===year&&c.sport===sport&&c.event===event&&c.source===source&&c.resultFile===resultFile&&c.noc===noc);
  const tokyoScope=c.year==='2020'&&c.season==='Summer'&&(swimScope||trackScope||rowingScope||athleticsScope||equestrianScope||fencingScope||sailingScope||artisticScope||divingScope||badmintonScope||tennisScope||gymnasticsScope||canoeScope||volleyballScope||tabletennisScope);
  if(c.action!=='update'||!(tokyoScope||winterFigureScope||winterOtherScope||winterFurtherScope||winterBatch39Scope)||
    !/^\d+$/.test(c.id)||!['Gold','Silver','Bronze'].includes(c.medal)||!c.noc||
    seen.has(key)||matches.length!==1||byName.get(editionKey(c,c.name))?.size!==1||
    (targetCountries.has(editionKey(c,c.id))&&targetCountries.get(editionKey(c,c.id))!==c.noc)){
    reject('unverified historical relay identity or scope');continue
  }
  seen.add(key);targetCountries.set(editionKey(c,c.id),c.noc);
  if(target.noc===c.noc&&target.medal===c.medal&&nocs.size===1&&nocs.has(c.noc)){result.already++;continue}
  if(nocs.size!==0||target.noc||target.medal||target.team&&target.team!==c.noc){
    reject('historical relay country or medal conflict');continue
  }
  edits.push([target,c]);
 }
 // Apply the historical country-recovery set atomically, on exact original
 // blank-NOC/blank-medal rows only. Never partly apply a conflicting roster.
 if(!result.unresolved.length){
  for(const [r,c] of edits){r.noc=c.noc;r.medal=c.medal;if(!r.team)r.team=c.noc;result.updated++}
 }
 // The base archive omits these eight doubles events entirely. Only permit the
 // exact numeric-ID medal anchors independently checked against the complete
 // official finals and existing result supplement; synthetic/blank NOC IDs remain held.
 const scopes=[["2020","Canoe Sprint Canoe Doubles (C2), 1,000 metres, Men","https://digital.la84.org/digital/api/collection/p17103coll8/id/88973/download#page=133",[["142030","Fernando Jorge","CUB","Gold"],["70581","Liu Hao","CHN","Silver"],["142031","Zheng Pengfei","CHN","Silver"],["14930","Sebastian Brendel","GER","Bronze"]]],["2020","Canoe Sprint Kayak Doubles (K2), 1,000 metres, Men","https://digital.la84.org/digital/api/collection/p17103coll8/id/88973/download#page=87",[["142011","Jean van der Westhuyzen","AUS","Gold"],["142008","Tom Green","AUS","Gold"],["142005","Jacob Schopf","GER","Silver"],["142006","Josef Dostál","CZE","Bronze"]]],["2020","Canoe Sprint Canoe Doubles (C2), 500 metres, Women","https://digital.la84.org/digital/api/collection/p17103coll8/id/88973/download#page=241",[["142102","Liudmyla Luzan","UKR","Silver"],["142116","Anastasiya Chetverikova","UKR","Silver"],["142101","Laurence Vincent-Lapointe","CAN","Bronze"],["142107","Katie Vincent","CAN","Bronze"]]],["2020","Canoe Sprint Kayak Doubles (K2), 500 metres, Women","https://digital.la84.org/digital/api/collection/p17103coll8/id/88973/download#page=193",[["18563","Lisa Carrington","NZL","Gold"],["142083","Caitlin Regal","NZL","Gold"],["142080","Danuta Kozák","HUN","Bronze"]]],["2024","Canoe Sprint Canoe Doubles (C2), 500 metres, Men","https://www.canoeicf.com/sites/default/files/og2024_csp_b99_csp-.pdf#page=104",[["70581","Liu Hao","CHN","Gold"],["147922","Ji Bowen","CHN","Gold"],["117719","Carlo Tacchini","ITA","Silver"]]],["2024","Canoe Sprint Kayak Doubles (K2), 500 metres, Men","https://www.canoeicf.com/sites/default/files/og2024_csp_b99_csp-.pdf#page=55",[["142008","Tom Green","AUS","Bronze"]]],["2024","Canoe Sprint Canoe Doubles (C2), 500 metres, Women","https://www.canoeicf.com/sites/default/files/og2024_csp_b99_csp-.pdf#page=196",[["142102","Liudmyla Luzan","UKR","Silver"],["147961","Anastasiya Rybachok","UKR","Silver"],["142107","Katie Vincent","CAN","Bronze"]]],["2024","Canoe Sprint Kayak Doubles (K2), 500 metres, Women","https://www.canoeicf.com/sites/default/files/og2024_csp_b99_csp-.pdf#page=150",[["18563","Lisa Carrington","NZL","Gold"],["24125","Tamara Csipes","HUN","Silver"],["147928","Alida Dóra Gazsó","HUN","Silver"],["147949","Paulina Paszek","GER","Bronze"],["147950","Noémi Pupp","HUN","Bronze"]]]];
 // Only explicitly reviewed synthetic-to-numeric links may attach a medal to an existing profile.
 // Exact independent Olympedia identity and official final roster were checked for each.
 const syntheticScopes=[{"id":"84241","supplementId":"tokyo-csp-pol-187","name":"Karolina Naja","year":"2020","noc":"POL","medal":"Silver","event":"Canoe Sprint Kayak Doubles (K2), 500 metres, Women","source":"https://digital.la84.org/digital/api/collection/p17103coll8/id/88973/download#page=193","olympediaId":"122362","birthDate":"1990-02-05","sex":"F","anchorYear":"2020","anchorEvent":"Canoe Sprint Kayak Fours (K4), 500 metres, Women","anchorAge":"30.0","age":"31","season":"Summer","sport":"Canoeing","action":"add","verified_synthetic_link":true,"resultFile":"2020-summer-canoeing-v1.json"},{"id":"121300","supplementId":"tokyo-csp-cub-76","name":"Serguey Torres Madrigal","year":"2020","noc":"CUB","medal":"Gold","event":"Canoe Sprint Canoe Doubles (C2), 1,000 metres, Men","source":"https://digital.la84.org/digital/api/collection/p17103coll8/id/88973/download#page=133","olympediaId":"116529","birthDate":"1987-01-20","sex":"M","anchorYear":"2016","anchorEvent":"Canoeing Men's Canadian Doubles, 1,000 metres","anchorAge":"29.0","age":"34","season":"Summer","sport":"Canoeing","action":"add","verified_synthetic_link":true,"resultFile":"2020-summer-canoeing-v1.json"},{"id":"49105","supplementId":"tokyo-csp-ger-114","name":"Max Hoff","year":"2020","noc":"GER","medal":"Silver","event":"Canoe Sprint Kayak Doubles (K2), 1,000 metres, Men","source":"https://digital.la84.org/digital/api/collection/p17103coll8/id/88973/download#page=87","olympediaId":"116560","birthDate":"1982-09-12","sex":"M","anchorYear":"2016","anchorEvent":"Canoeing Men's Kayak Fours, 1,000 metres","anchorAge":"33.0","age":"38","season":"Summer","sport":"Canoeing","action":"add","verified_synthetic_link":true,"resultFile":"2020-summer-canoeing-v1.json"},{"id":"142005","supplementId":"paris24-csp-ger-122","name":"Jacob Schopf","year":"2024","noc":"GER","medal":"Gold","event":"Canoe Sprint Kayak Doubles (K2), 500 metres, Men","source":"https://www.canoeicf.com/sites/default/files/og2024_csp_b99_csp-.pdf#page=55","olympediaId":"143394","birthDate":"1999-06-08","sex":"M","anchorYear":"2020","anchorEvent":"Canoe Sprint Kayak Singles (K1), 1,000 metres, Men","anchorAge":"21.0","age":"25","season":"Summer","sport":"Canoeing","action":"add","verified_synthetic_link":true,"resultFile":"2024-summer-canoeing-v1.json"},{"id":"141981","supplementId":"paris24-csp-hun-142","name":"Sándor Tótka","year":"2024","noc":"HUN","medal":"Silver","event":"Canoe Sprint Kayak Doubles (K2), 500 metres, Men","source":"https://www.canoeicf.com/sites/default/files/og2024_csp_b99_csp-.pdf#page=55","olympediaId":"136538","birthDate":"1994-07-27","sex":"M","anchorYear":"2020","anchorEvent":"Canoe Sprint Kayak Singles (K1), 200 metres, Men","anchorAge":"25.0","age":"30","season":"Summer","sport":"Canoeing","action":"add","verified_synthetic_link":true,"resultFile":"2024-summer-canoeing-v1.json"},{"id":"142011","supplementId":"paris24-csp-aus-15","name":"Jean van der Westhuyzen","year":"2024","noc":"AUS","medal":"Bronze","event":"Canoe Sprint Kayak Doubles (K2), 500 metres, Men","source":"https://www.canoeicf.com/sites/default/files/og2024_csp_b99_csp-.pdf#page=55","olympediaId":"140744","birthDate":"1998-12-09","sex":"M","anchorYear":"2020","anchorEvent":"Canoe Sprint Kayak Singles (K1), 1,000 metres, Men","anchorAge":"21.0","age":"25","season":"Summer","sport":"Canoeing","action":"add","verified_synthetic_link":true,"resultFile":"2024-summer-canoeing-v1.json"}];
 const syntheticEventRow=(r)=>syntheticScopes.some(c=>['id','name','year','season','sport','event','noc','medal'].every(k=>r[k]===c[k]));
 const additions=[];
 for(const c of scoped){
  const scope=scopes.find(([year,event,source])=>c.year===year&&c.event===event&&c.source===source);
  if(!scope||c.season!=='Summer'||c.sport!=='Canoeing'||c.action!=='add'||c.resultFile!==c.year+'-summer-canoeing-v1.json'||!scope[3].some(x=>JSON.stringify(x)===JSON.stringify([c.id,c.name,c.noc,c.medal]))){result.unresolved.push({correction:c,reason:'unverified missing-event scope'});continue}
  const person=rows.filter(r=>r.id===c.id&&r.year===c.year&&r.season===c.season),nocs=new Set(person.map(r=>r.noc).filter(Boolean));
  const anchor=person.find(r=>r.name===c.name&&r.sport===c.sport&&r.noc===c.noc);
  const names=new Set(rows.filter(r=>r.name===c.name&&r.year===c.year&&r.season===c.season).map(r=>r.id));
  const existing=person.filter(r=>r.event===c.event&&r.sport===c.sport);
  const eventRows=rows.filter(r=>r.year===c.year&&r.season===c.season&&r.sport===c.sport&&r.event===c.event);
  if(!anchor||nocs.size!==1||!nocs.has(c.noc)||names.size!==1||existing.length>1||eventRows.some(r=>!syntheticEventRow(r)&&!scope[3].some(x=>JSON.stringify(x)===JSON.stringify([r.id,r.name,r.noc,r.medal])))||additions.some(r=>r.id===c.id&&r.year===c.year&&r.event===c.event)){result.unresolved.push({correction:c,reason:'missing-event identity/roster conflict'});continue}
  if(existing.length===1){if(existing[0].medal===c.medal&&existing[0].noc===c.noc){result.already++;continue}result.unresolved.push({correction:c,reason:'missing-event medal conflict'});continue}
  additions.push({...anchor,event:c.event,medal:c.medal,noc:c.noc,team:c.noc,correction_source:c.source});
 }
 if(!result.unresolved.length){rows.push(...additions);result.added+=additions.length;}
 // Synthetic IDs remain in the competition supplement; the ledger explicitly links only the
 // verified medal record to the numeric profile. Never infer a cross-edition link from a name.
 const syntheticAdds=[];
 for(const c of synthetic){
  const allowed=syntheticScopes.find(x=>Object.keys(x).length===Object.keys(c).length&&Object.keys(x).every(k=>x[k]===c[k]));
  const reject=reason=>result.unresolved.push({correction:c,reason});
  if(!allowed){reject('unverified synthetic link scope');continue}
  const person=rows.filter(r=>r.id===c.id),anchor=person.filter(r=>r.year===c.anchorYear&&r.season===c.season&&r.name===c.name&&r.sport===c.sport&&r.noc===c.noc&&r.sex===c.sex&&r.event===c.anchorEvent&&r.age===c.anchorAge);
  const target=person.filter(r=>r.year===c.year&&r.season===c.season&&r.sport===c.sport&&r.event===c.event);
  const eventRows=rows.filter(r=>r.year===c.year&&r.season===c.season&&r.sport===c.sport&&r.event===c.event);
  const roster=scopes.find(([year,event,source])=>year===c.year&&event===c.event&&source===c.source);
  if(!roster||anchor.length!==1||person.some(r=>r.sport!==c.sport||r.sex!==c.sex||r.name!==c.name||r.noc&&r.noc!==c.noc)||rows.some(r=>r.name===c.name&&r.sport===c.sport&&r.id!==c.id)||target.length>1||eventRows.some(r=>!syntheticEventRow(r)&&!roster[3].some(x=>JSON.stringify(x)===JSON.stringify([r.id,r.name,r.noc,r.medal])))||syntheticAdds.some(r=>r.id===c.id&&r.year===c.year&&r.event===c.event)){reject('synthetic link identity or roster conflict');continue}
  if(target.length===1){if(target[0].medal===c.medal&&target[0].noc===c.noc){result.already++;continue}reject('synthetic link medal conflict');continue}
  syntheticAdds.push({...anchor[0],year:c.year,games:c.year+' Summer',city:c.year==='2020'?'Tokyo':'Paris',age:c.age,event:c.event,medal:c.medal,noc:c.noc,team:c.noc,correction_source:c.source});
 }
 if(!result.unresolved.length){rows.push(...syntheticAdds);result.added+=syntheticAdds.length;}
 const regular=applyVerifiedMedals(rows,ordinary);
 result.updated+=regular.updated;result.added+=regular.added;result.already+=regular.already;
 result.unresolved.push(...regular.unresolved);
 return result;
}
module.exports={loadVerifiedRepairs,applyVerifiedIdentityRepairs};
