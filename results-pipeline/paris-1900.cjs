"use strict";
const assert=require("node:assert/strict");
const clock=/^\d+(?::\d{1,2}){0,2}(?:[.,]\d+)?$/;
const scope=new Set(["Athletics","Archery","Basque Pelota","Cricket","Croquet","Cycling","Equestrianism","Fencing","Football","Golf","Gymnastics","Polo","Rowing","Rugby","Sailing","Shooting","Swimming","Tennis","Tug-Of-War","Water Polo"]);
function validateParis(d,e){
 const stlouis=e.resultProfile==="stlouis-1904-results";
 const london=e.resultProfile==="london-1908-results";
 const stockholm=e.resultProfile==="stockholm-1912-results";
 const antwerp=e.resultProfile==="antwerp-1920-results";
 const paris24=e.resultProfile==="paris-1924-results";
 const amsterdam=e.resultProfile==="amsterdam-1928-results";
 const la=e.resultProfile==="los-angeles-1932-results";
 const berlin=e.resultProfile==="berlin-1936-results";
 const london48=e.resultProfile==="london-1948-results";
 const montreal=e.resultProfile==="montreal-1976-results";
 const moscow=e.resultProfile==="moscow-1980-results";
 const losangeles84=e.resultProfile==="los-angeles-1984-results";
 const seoul=e.resultProfile==="seoul-1988-results";
 const barcelona=e.resultProfile==="barcelona-1992-results";
 const rio2016=e.resultProfile==="rio-2016-results";
 const london2012=e.resultProfile==="london-2012-results";
 const beijing2008=e.resultProfile==="beijing-2008-results";
 const athens2004=e.resultProfile==="athens-2004-results";
 const sydney=e.resultProfile==="sydney-2000-results";
 const atlanta=e.resultProfile==="atlanta-1996-results";
 const munich=e.resultProfile==="munich-1972-results";
 const mexico=e.resultProfile==="mexico-1968-results";
 const tokyo=e.resultProfile==="tokyo-1964-results";
 const rome=e.resultProfile==="rome-1960-results";
 const melbourne=e.resultProfile==="melbourne-1956-results";
 const helsinki=e.resultProfile==="helsinki-1952-results";
 if(e.resultProfile!=="paris-1900-results"&&!stlouis&&!london&&!stockholm&&!antwerp&&!paris24&&!amsterdam&&!la&&!berlin&&!london48&&!helsinki&&!melbourne&&!rome&&!tokyo&&!mexico&&!munich&&!montreal&&!moscow&&!losangeles84&&!seoul&&!barcelona&&!atlanta&&!sydney&&!athens2004&&!beijing2008&&!london2012&&!rio2016)return false;
 const slScope=new Set(["Archery","Athletics","Boxing","Cycling","Diving","Fencing","Football","Golf","Gymnastics","Lacrosse","Roque","Rowing","Swimming","Tennis","Tug-Of-War","Water Polo","Weightlifting","Wrestling"]);
 const londonScope=new Set(["Archery","Athletics","Boxing","Cycling","Diving","Fencing","Figure Skating","Football","Gymnastics","Hockey","Jeu De Paume","Lacrosse","Motorboating","Polo","Racquets","Rowing","Rugby","Sailing","Shooting","Swimming","Tennis","Tug-Of-War","Water Polo","Wrestling"]);
 const stockholmScope=new Set(["Art Competitions","Athletics","Cycling","Diving","Equestrianism","Fencing","Football","Gymnastics","Modern Pentathlon","Rowing","Sailing","Shooting","Swimming","Tennis","Tug-Of-War","Water Polo","Wrestling"]);
 const antwerpScope=new Set(["Archery","Athletics","Boxing","Cycling","Diving","Equestrianism","Fencing","Figure Skating","Football","Gymnastics","Hockey","Ice Hockey","Modern Pentathlon","Polo","Rowing","Rugby","Sailing","Shooting","Swimming","Tennis","Tug-Of-War","Water Polo","Weightlifting","Wrestling"]);
 const paris24Scope=new Set(["Athletics","Boxing","Cycling","Diving","Equestrianism","Fencing","Football","Gymnastics","Modern Pentathlon","Polo","Rowing","Rugby","Sailing","Shooting","Swimming","Tennis","Water Polo","Weightlifting","Wrestling"]);
 const amsterdamScope=new Set(["Athletics","Boxing","Cycling","Diving","Equestrianism","Fencing","Football","Gymnastics","Hockey","Modern Pentathlon","Rowing","Sailing","Swimming","Water Polo","Weightlifting","Wrestling"]);
 const laScope=new Set(["Athletics","Boxing","Cycling","Diving","Equestrianism","Fencing","Gymnastics","Hockey","Modern Pentathlon","Rowing","Sailing","Shooting","Swimming","Water Polo","Weightlifting","Wrestling"]);
 const berlinScope=new Set(["Athletics","Basketball","Boxing","Canoeing","Cycling","Diving","Equestrianism","Fencing","Football","Gymnastics","Handball","Hockey","Modern Pentathlon","Polo","Rowing","Sailing","Shooting","Swimming","Water Polo","Weightlifting","Wrestling"]);
 const london48Scope=new Set(["Athletics","Basketball","Boxing","Canoeing","Cycling","Diving","Equestrianism","Fencing","Football","Gymnastics","Hockey","Modern Pentathlon","Rowing","Sailing","Shooting","Swimming","Water Polo","Weightlifting","Wrestling"]);
 const helsinkiScope=new Set(["Athletics","Basketball","Boxing","Canoeing","Cycling","Diving","Equestrianism","Fencing","Football","Gymnastics","Hockey","Modern Pentathlon","Rowing","Sailing","Shooting","Swimming","Water Polo","Weightlifting","Wrestling"]);
 const melbourneScope=new Set(["Athletics","Basketball","Boxing","Canoeing","Cycling","Diving","Equestrianism","Fencing","Football","Gymnastics","Hockey","Modern Pentathlon","Rowing","Sailing","Shooting","Swimming","Water Polo","Weightlifting","Wrestling"]);
 const romeScope=new Set(["Athletics","Basketball","Boxing","Canoeing","Cycling","Diving","Equestrianism","Fencing","Football","Gymnastics","Hockey","Modern Pentathlon","Rowing","Sailing","Shooting","Swimming","Water Polo","Weightlifting","Wrestling"]);
 const tokyoScope=new Set(["Athletics","Basketball","Boxing","Canoeing","Cycling","Diving","Equestrianism","Fencing","Football","Gymnastics","Hockey","Judo","Modern Pentathlon","Rowing","Sailing","Shooting","Swimming","Volleyball","Water Polo","Weightlifting","Wrestling"]);
 const mexicoScope=new Set(["Athletics","Basketball","Boxing","Canoeing","Cycling","Diving","Equestrianism","Fencing","Football","Gymnastics","Hockey","Modern Pentathlon","Rowing","Sailing","Shooting","Swimming","Volleyball","Water Polo","Weightlifting","Wrestling"]);
 const munichScope=new Set(["Athletics","Archery","Basketball","Boxing","Canoeing","Cycling","Diving","Equestrianism","Fencing","Football","Gymnastics","Handball","Hockey","Judo","Modern Pentathlon","Rowing","Sailing","Shooting","Swimming","Volleyball","Water Polo","Weightlifting","Wrestling"]);
 const montrealScope=new Set(["Athletics","Archery","Basketball","Boxing","Canoeing","Cycling","Diving","Equestrianism","Fencing","Football","Gymnastics","Handball","Hockey","Judo","Modern Pentathlon","Rowing","Sailing","Shooting","Swimming","Volleyball","Water Polo","Weightlifting","Wrestling"]);
 const losangeles84Scope=new Set([...montrealScope,"Synchronized Swimming"]);
 const seoulScope=new Set([...losangeles84Scope,"Tennis","Table Tennis"]);
 const barcelonaScope=new Set([...seoulScope,"Baseball","Badminton"]);
 const atlantaScope=new Set([...barcelonaScope,"Softball"]);
 const sydneyScope=new Set([...atlantaScope,"Taekwondo","Triathlon"]);
 const athens2004Scope=sydneyScope;
 const beijing2008Scope=athens2004Scope;
 const london2012Scope=beijing2008Scope;
 const rio2016Scope=new Set([...london2012Scope,"Golf","Rugby Sevens"]);
 assert(d.year===(rio2016?"2016":london2012?"2012":beijing2008?"2008":athens2004?"2004":sydney?"2000":atlanta?"1996":barcelona?"1992":seoul?"1988":losangeles84?"1984":moscow?"1980":montreal?"1976":munich?"1972":mexico?"1968":tokyo?"1964":rome?"1960":melbourne?"1956":helsinki?"1952":london48?"1948":berlin?"1936":la?"1932":amsterdam?"1928":paris24?"1924":antwerp?"1920":stockholm?"1912":london?"1908":stlouis?"1904":"1900")&&d.season==="Summer"&&(rio2016?rio2016Scope:london2012?london2012Scope:beijing2008?beijing2008Scope:athens2004?athens2004Scope:sydney?sydneyScope:atlanta?atlantaScope:barcelona?barcelonaScope:seoul?seoulScope:losangeles84?losangeles84Scope:(moscow||montreal)?montrealScope:munich?munichScope:mexico?mexicoScope:tokyo?tokyoScope:rome?romeScope:melbourne?melbourneScope:helsinki?helsinkiScope:london48?london48Scope:berlin?berlinScope:la?laScope:amsterdam?amsterdamScope:paris24?paris24Scope:antwerp?antwerpScope:stockholm?stockholmScope:london?londonScope:stlouis?slScope:scope).has(d.sport)&&(e.event.startsWith(d.sport+" ")||((losangeles84||seoul||barcelona||atlanta||sydney||athens2004||beijing2008||london2012||rio2016)&&d.sport==="Gymnastics"&&e.event==="Rhythmic Gymnastics Women's Individual")||((atlanta||sydney||athens2004||beijing2008||london2012||rio2016)&&d.sport==="Gymnastics"&&e.event==="Rhythmic Gymnastics Women's Group")||((atlanta||sydney||athens2004||beijing2008||london2012||rio2016)&&d.sport==="Volleyball"&&/^Beach Volleyball (?:Men|Women)'s Beach Volleyball$/.test(e.event))||((sydney||athens2004||beijing2008||london2012||rio2016)&&d.sport==="Gymnastics"&&/^Trampolining (?:Men|Women)'s Individual$/.test(e.event))),"historical summer scope");
 assert((rio2016?/^2016-08-(?:0[3-9]|1[0-9]|2[01])$/:london2012?/^2012-(?:07-(?:2[5-9]|3[01])|08-(?:0[1-9]|1[0-2]))$/:beijing2008?/^2008-08-(?:0[6-9]|1[0-9]|2[0-4])$/:athens2004?/^2004-08-(?:1[1-9]|2[0-9])$/:sydney?/^2000-(?:09-(?:1[3-9]|2[0-9]|30)|10-01)$/:atlanta?/^1996-(?:07-(?:19|2[0-9]|3[01])|08-0[1-4])$/:barcelona?/^1992-(?:07-(?:2[4-9]|3[01])|08-0[1-9])$/:seoul?/^1988-(?:09-(?:1[7-9]|2[0-9]|30)|10-0[1-2])$/:losangeles84?/^1984-(?:07-(?:2[89]|3[01])|08-(?:0[1-9]|1[0-2]))$/:moscow?/^1980-(?:07-(?:19|2[0-9]|3[01])|08-0[1-3])$/:montreal?/^1976-(?:07-(?:1[6-9]|2[0-9]|3[01])|08-01)$/:munich?/^1972-(?:08-(?:2[5-9]|3[01])|09-(?:0[1-9]|1[01]))$/:mexico?/^1968-10-(?:1[1-9]|2[0-7])$/:tokyo?/^1964-10-(?:1[0-9]|2[0-4])$/:rome?/^1960-(?:08-(?:2[5-9]|3[01])|09-(?:0[1-9]|1[01]))$/:melbourne?(d.sport==="Equestrianism"?/^1956-06-1[1-7]$/:/^1956-(?:11-(?:2[2-9]|30)|12-0[1-8])$/):helsinki?/^1952-0[7-8]-[0-3]\d$/:london48?/^1948-0[7-8]-[0-3]\d$/:berlin?/^1936-08-[0-3]\d$/:la?/^1932-0[7-8]-[0-3]\d$/:amsterdam?/^1928-0[5-8]-[0-3]\d$/:paris24?/^1924-0[4-8]-[0-3]\d$/:antwerp?/^1920-(0[4-9]|10)-[0-3]\d$/:stockholm?/^1912-(0[5-9]|10)-[0-3]\d$/:london?/^1908-(0[4-9]|10)-[0-3]\d$/:stlouis?/^1904-(0[7-9]|1[01])-[0-3]\d$/:/^1900-(0[5-9]|10)-[0-3]\d$/).test(e.date),"historical summer date");
 const officialHelsinkiRunningTarget=helsinki&&d.sport==="Shooting"&&e.event==="Shooting Men's Running Target, Single And Double Shot"&&e.sourcePage==="https://stillmed.olympic.org/Documents/Reports/Official%20Past%20Games%20Reports/Summer/1952/ENG/1952-RO-S-Helsinki_IV.pdf#page=45";
 const verifiedMelbourneDiscus=melbourne&&d.sport==="Athletics"&&e.event==="Athletics Men's Discus Throw"&&e.sourcePage==="https://www.olympedia.org/results/59439?id=63539";
 const officialMexicoMenHighJump=mexico&&d.sport==="Athletics"&&e.event==="Athletics Men's High Jump"&&e.sourcePage==="https://digital.la84.org/digital/collection/p17103coll8/id/23544/";
 const verifiedAtlantaAthletics=atlanta&&d.sport==="Athletics"&&({
   "Athletics Women's Triple Jump":"https://worldathletics.org/competition/calendar-results/results/6961749?eventId=10229529",
   "Athletics Men's Triple Jump":"https://worldathletics.org/competition/calendar-results/results/6961749?eventId=10229618",
   "Athletics Men's 20 kilometres Walk":"https://digital.la84.org/digital/collection/p17103coll8/id/36226/"
 })[e.event]===e.sourcePage;
 const officialSydneySport=sydney&&({
   Shooting:52267,Tennis:52538,Volleyball:49883,Softball:52369,Taekwondo:52937,Triathlon:53226
 })[d.sport]!=null&&e.sourcePage===`https://digital.la84.org/digital/api/collection/p17103coll8/id/${({Shooting:52267,Tennis:52538,Volleyball:49883,Softball:52369,Taekwondo:52937,Triathlon:53226})[d.sport]}/download`&&(d.sport!=="Volleyball"||e.event.startsWith("Beach Volleyball "));
 const athens2004OfficialBooks={Shooting:78402,Tennis:60071,Volleyball:57989,Softball:59757,Taekwondo:57866,Triathlon:58009};
 const officialAthens2004=athens2004&&athens2004OfficialBooks[d.sport]!=null&&e.sourcePage===`https://digital.la84.org/digital/api/collection/p17103coll8/id/${athens2004OfficialBooks[d.sport]}/download`&&(d.sport!=="Volleyball"||e.event.startsWith("Beach Volleyball "));
 const beijing2008OfficialBooks={Shooting:66171,Tennis:69075,Volleyball:63899,Softball:66074,Taekwondo:68173,Triathlon:67960};
 const officialBeijing2008=beijing2008&&beijing2008OfficialBooks[d.sport]!=null&&e.sourcePage===`https://digital.la84.org/digital/api/collection/p17103coll8/id/${beijing2008OfficialBooks[d.sport]}/download`&&(d.sport!=="Volleyball"||e.event.startsWith("Beach Volleyball "));
 const london2012OfficialBooks={Shooting:[84148],Tennis:[84597],Volleyball:[80912],Taekwondo:[84102],Triathlon:[84221],Fencing:[83100],Canoeing:[81198,80578],Basketball:[80120],Judo:[81406],Archery:[80525],"Modern Pentathlon":[82661],Gymnastics:[83290],Cycling:[80786,81037,80751,80726],Hockey:[82625],"Table Tennis":[83917],Badminton:[79976]};
 const officialLondon2012=london2012&&(london2012OfficialBooks[d.sport]??[]).some(id=>e.sourcePage===`https://digital.la84.org/digital/api/collection/p17103coll8/id/${id}/download`||e.sourcePage===`https://digital.la84.org/digital/api/collection/p17103coll8/id/${id}/page/0/inline/p17103coll8_${id}_0`)&&(d.sport!=="Volleyball"||e.event.startsWith("Beach Volleyball "));
 const rio2016OfficialBooks={Shooting:[107560],Tennis:[106098],Volleyball:[100561],Taekwondo:[106906],Triathlon:[105268],Fencing:[102649],"Modern Pentathlon":[103255],Canoeing:[100736,100932],Basketball:[100249],Judo:[103212],Archery:[99420],Cycling:[100282,100425,100871,100019],Hockey:[104707],"Table Tennis":[106475],Badminton:[101194]};
 const officialRio2016=rio2016&&((rio2016OfficialBooks[d.sport]??[]).some(id=>e.sourcePage===`https://digital.la84.org/digital/api/collection/p17103coll8/id/${id}/download`||e.sourcePage===`https://digital.la84.org/digital/api/collection/p17103coll8/id/${id}/page/0/inline/p17103coll8_${id}_0`)&&(d.sport!=="Volleyball"||e.event.startsWith("Beach Volleyball "))||d.sport==="Golf"&&/^https:\/\/www\.igfgolf\.org\/olympic-games\/2016\/(mens|womens)-scoring$/.test(e.sourcePage)||d.sport==="Gymnastics"&&e.event.startsWith("Gymnastics ")&&e.event!=="Gymnastics Women's Horse Vault"&&e.sourcePage==="https://static.usagym.org/PDFs/Results/Olympics_2016_CompleteResults.pdf");
 const verifiedSydneyAthletics=sydney&&d.sport==="Athletics"&&({
   "Athletics Men's 100 metres":"https://worldathletics.org/results/olympic-games/2000/27th-olympic-games-6951910/men/100-metres/heats/result",
   "Athletics Men's Long Jump":"https://worldathletics.org/results/olympic-games/2000/27th-olympic-games-6951910/men/long-jump/qualification/summary",
   "Athletics Men's Pole Vault":"https://worldathletics.org/results/olympic-games/2000/27th-olympic-games-6951910/men/pole-vault/qualification/result"
 })[e.event]===e.sourcePage;
 assert(/^https:\/\/www\.olympedia\.org\/results\/\d+$/.test(e.sourcePage)||officialHelsinkiRunningTarget||verifiedMelbourneDiscus||officialMexicoMenHighJump||(montreal&&d.sport==="Athletics"&&e.event==="Athletics Women's 4 x 100 metres Relay"&&e.sourcePage==="https://digital.la84.org/digital/api/collection/p17103coll8/id/29569/download#page=1")||verifiedAtlantaAthletics||officialSydneySport||verifiedSydneyAthletics||officialAthens2004||officialBeijing2008||officialLondon2012||officialRio2016,"Paris exact sourced event");
 const teams=new Map(),isTeam=e.rows.some(r=>r.historicalTeam);
 for(const r of e.rows){
  assert(["OK","AC","DNF","DNS","DSQ"].includes(r.status),"Paris historical status");
  assert(r.time==null||(e.resultType==="time"&&r.status==="OK"&&typeof r.time==="string"&&clock.test(r.time)),"Paris historical time");
  assert(r.score==null||(e.resultType==="score"&&r.status==="OK"&&Number.isFinite(r.score)&&r.score>=0),"Paris historical score");
  if(r.historicalDetail!=null)assert(typeof r.historicalDetail==="string"&&r.historicalDetail.trim().length>0&&r.historicalDetail.length<=200,"Paris historical detail");
  assert(isTeam===Boolean(r.historicalTeam),"Paris team scope");
  if(isTeam){
   const t=r.historicalTeam;
   assert(/^[a-z0-9-]+$/.test(t.key)&&/^[A-Z]{3}$/.test(t.noc)&&typeof t.name==="string"&&t.name.trim()&&t.name.length<=100,"Paris team metadata");
   let groupMedal=r.medal;
   // At Los Angeles, the road team award was for the three counting riders.
   // The fourth riders are in the team roster but keep their empty personal medal.
   if(la&&d.sport==="Cycling"&&e.event==="Cycling Men's Road Race, Team"&&e.sourcePage==="https://www.olympedia.org/results/153460"&&!r.medal){
    const nonScorer={"19204":["ITA",1,"Gold"],"3726":["DEN",2,"Silver"],"86385":["SWE",3,"Bronze"]}[r.id];
    if(nonScorer&&t.noc===nonScorer[0]&&r.noc===t.noc&&r.rank===nonScorer[1]&&r.status==="OK"&&r.historicalDetail?.includes("räknades inte"))groupMedal=nonScorer[2];
   }
   if(rome&&d.sport==="Sailing"&&e.event==="Sailing Mixed Two Person Heavyweight Dinghy"&&e.sourcePage==="https://www.olympedia.org/results/9694"&&r.id==="56564"&&r.noc==="GER"&&t.noc==="GER"&&t.name==="Macky VI"&&r.rank===3&&r.status==="OK"&&r.medal===""&&r.historicalDetail==="Ersatte Ingo von Bredow i den fjärde delseglingen; tilldelades ingen medalj.")groupMedal="Bronze";
   if((munich||montreal||moscow)&&d.sport==="Swimming"&&r.status==="OK"&&r.medal===""&&r.historicalDetail==="Simmade endast i kvalet och tilldelades ingen individuell medalj enligt dåvarande regler."){
    const review=(moscow?require("./moscow-1980-rosters.json"):munich?require("./munich-1972-rosters.json"):require("./montreal-1976-rosters.json"))[e.event];
    const expected={1:"Gold",2:"Silver",3:"Bronze"}[r.rank];
    if(expected&&review?.source===e.sourcePage&&review.remove.some(x=>x[0]===r.id&&x[2]===r.noc&&x[3]===expected)&&review.add.some(x=>x.row[0]===r.id&&x.row[2]===r.noc&&x.row[3]===""&&x.anchor?.event===e.event))groupMedal=expected;
   }
   let result=[t.noc,t.name,r.rank,r.status,groupMedal,r.time,r.score];
   // CAS retained the US team awards; the IOC disqualified Jones individually.
   const sydneyRelay=sydney&&d.sport==="Athletics"&&({
     "Athletics Women's 4 x 100 metres Relay":["https://www.olympedia.org/results/65800",3,"Bronze"],
     "Athletics Women's 4 x 400 metres Relay":["https://www.olympedia.org/results/65810",1,"Gold"]
   })[e.event];
   if(athens2004&&d.sport==="Athletics"&&e.event==="Athletics Women's 4 x 400 metres Relay"&&e.sourcePage==="https://www.olympedia.org/results/66518"&&r.id==="23580"&&r.noc==="USA"&&t.noc==="USA"&&t.key==="usa"){
    const primary=teams.get(t.key);
    assert(r.status==="DSQ"&&r.rank===null&&!r.medal&&r.time==null&&r.score==null&&primary&&primary[2]===1&&primary[3]==="OK"&&primary[4]==="Gold","Athens individual relay disqualification");
    result=primary;
   }
   if(athens2004&&d.sport==="Equestrianism"&&e.event==="Equestrianism Mixed Jumping, Team"&&e.sourcePage==="https://www.olympedia.org/results/185553"){
    const review={"9349":["GER","germany",3,"Bronze",21],"87864":["IRL","ireland",10,"",84]}[r.id];
    if(review&&t.noc===review[0]&&r.noc===t.noc&&t.key===review[1]){
     const primary=teams.get(t.key);
     assert(r.status==="DSQ"&&r.rank===null&&!r.medal&&r.time==null&&r.score==null&&primary&&primary[2]===review[2]&&primary[3]==="OK"&&primary[4]===review[3]&&primary[6]===review[4],"Athens individual team jumping disqualification");
     result=primary;
    }
   }
   if(beijing2008&&d.sport==="Equestrianism"&&e.event==="Equestrianism Mixed Jumping, Team"&&e.sourcePage==="https://www.olympedia.org/results/259115"&&r.id==="45810"&&r.noc==="NOR"&&t.noc==="NOR"&&t.key==="norway"){
    const primary=teams.get(t.key);
    assert(r.status==="DSQ"&&r.rank===null&&!r.medal&&r.time==null&&r.score==null&&primary&&primary[2]===8&&primary[3]==="OK"&&primary[4]===""&&primary[6]===49,"Beijing individual team jumping disqualification");
    result=primary;
   }
   if(london2012&&d.sport==="Equestrianism"&&e.event==="Equestrianism Mixed Jumping, Team"&&e.sourcePage==="https://www.olympedia.org/results/310021"&&r.id==="36446"&&r.noc==="CAN"&&t.noc==="CAN"&&t.key==="canada"){
    const primary=teams.get(t.key);
    assert(r.status==="DSQ"&&r.rank===null&&!r.medal&&r.time==null&&r.score==null&&primary&&primary[2]===5&&primary[3]==="OK"&&primary[4]===""&&primary[6]===26,"London 2012 individual team jumping disqualification");
    result=primary;
   }
   if(rio2016&&d.sport==="Equestrianism"&&e.event==="Equestrianism Mixed Jumping, Team"&&e.sourcePage==="https://www.olympedia.org/results/358444"){
    const review={"7792":["BRA","brazil",5,13],"101166":["UKR","ukraine",13,undefined]}[r.id];
    if(review&&t.noc===review[0]&&r.noc===t.noc&&t.key===review[1]){
     const primary=teams.get(t.key);
     assert(r.status==="DSQ"&&r.rank===null&&!r.medal&&r.time==null&&r.score==null&&primary&&primary[2]===review[2]&&primary[3]==="OK"&&primary[4]===""&&primary[6]===review[3],"Rio individual team jumping disqualification");
     result=primary;
    }
   }
   if(sydneyRelay&&e.sourcePage===sydneyRelay[0]&&r.id==="55703"&&r.noc==="USA"&&t.noc==="USA"&&t.key==="usa"){
    const primary=teams.get(t.key);
    assert(r.status==="DSQ"&&r.rank===null&&!r.medal&&r.time==null&&r.score==null&&primary&&primary[2]===sydneyRelay[1]&&primary[3]==="OK"&&primary[4]===sydneyRelay[2],"Sydney individual relay disqualification");
    result=primary;
   }
   if(teams.has(t.key))assert.deepEqual(teams.get(t.key),result,"Paris consistent team result");
   else teams.set(t.key,result);
  }
 }
 return true;
}
function withParisRendering(html,d){
 if(d.season!=="Summer")return html;
 if(d.year==="2016"&&d.events.some(e=>e.resultProfile==="rio-2016-results")){
  const before="e.resultProfile==='london-2012-results';";
  const after="e.resultProfile==='london-2012-results'||e.resultProfile==='rio-2016-results';";
  assert(html.includes(after)||html.includes(before),"Rio 2016 historical renderer anchor");
  if(!html.includes(after))html=html.replace(before,after);
  const oldMedals="resultPlace(r,e.resultProfile==='sydney-2000-results'||e.resultProfile==='athens-2004-results'||e.resultProfile==='beijing-2008-results'||e.resultProfile==='london-2012-results')";
  const newMedals="resultPlace(r,e.resultProfile==='sydney-2000-results'||e.resultProfile==='athens-2004-results'||e.resultProfile==='beijing-2008-results'||e.resultProfile==='london-2012-results'||e.resultProfile==='rio-2016-results')";
  const oldPerson="resultPlace(r,r.year==='2000'||r.year==='2004'||r.year==='2008'||r.year==='2012')";
  const newPerson="resultPlace(r,r.year==='2000'||r.year==='2004'||r.year==='2008'||r.year==='2012'||r.year==='2016')";
  assert((html.includes(oldMedals)||html.includes(newMedals))&&(html.includes(oldPerson)||html.includes(newPerson)),"Rio 2016 result medal flags");
  return html.replaceAll(oldMedals,newMedals).replace(oldPerson,newPerson);
 }
 if(d.year==="2012"&&d.events.some(e=>e.resultProfile==="london-2012-results")){
  const before="e.resultProfile==='beijing-2008-results';";
  const after="e.resultProfile==='beijing-2008-results'||e.resultProfile==='london-2012-results';";
  if(html.includes("e.resultProfile==='london-2012-results'||e.resultProfile==='rio-2016-results'"))return html;
  assert(html.includes(after)||html.includes(before),"London 2012 historical renderer anchor");
  if(!html.includes(after))html=html.replace(before,after);
  const oldMedals="resultPlace(r,e.resultProfile==='sydney-2000-results'||e.resultProfile==='athens-2004-results'||e.resultProfile==='beijing-2008-results')";
  const newMedals="resultPlace(r,e.resultProfile==='sydney-2000-results'||e.resultProfile==='athens-2004-results'||e.resultProfile==='beijing-2008-results'||e.resultProfile==='london-2012-results')";
  const oldPerson="resultPlace(r,r.year==='2000'||r.year==='2004'||r.year==='2008')";
  const newPerson="resultPlace(r,r.year==='2000'||r.year==='2004'||r.year==='2008'||r.year==='2012')";
  assert((html.includes(oldMedals)||html.includes(newMedals))&&(html.includes(oldPerson)||html.includes(newPerson)),"London 2012 result medal flags");
  return html.replaceAll(oldMedals,newMedals).replace(oldPerson,newPerson);
 }
 if(d.year==="2008"&&d.events.some(e=>e.resultProfile==="beijing-2008-results")){
  const before="e.resultProfile==='athens-2004-results';";
  const after="e.resultProfile==='athens-2004-results'||e.resultProfile==='beijing-2008-results';";
  if(html.includes("e.resultProfile==='beijing-2008-results'||e.resultProfile==='london-2012-results'"))return html;
  assert(html.includes(after)||html.includes(before),"Beijing 2008 historical renderer anchor");
  if(!html.includes(after))html=html.replace(before,after);
  const oldMedals="resultPlace(r,e.resultProfile==='sydney-2000-results'||e.resultProfile==='athens-2004-results')";
  const newMedals="resultPlace(r,e.resultProfile==='sydney-2000-results'||e.resultProfile==='athens-2004-results'||e.resultProfile==='beijing-2008-results')";
  const oldPerson="resultPlace(r,r.year==='2000'||r.year==='2004')";
  const newPerson="resultPlace(r,r.year==='2000'||r.year==='2004'||r.year==='2008')";
  assert((html.includes(oldMedals)||html.includes(newMedals))&&(html.includes(oldPerson)||html.includes(newPerson)),"Beijing 2008 result medal flags");
  return html.replaceAll(oldMedals,newMedals).replace(oldPerson,newPerson);
 }
 if(d.year==="2004"&&d.events.some(e=>e.resultProfile==="athens-2004-results")){
  const before="e.resultProfile==='sydney-2000-results';";
  const after="e.resultProfile==='sydney-2000-results'||e.resultProfile==='athens-2004-results';";
  if(html.includes("e.resultProfile==='athens-2004-results'||e.resultProfile==='beijing-2008-results'"))return html;
  assert(html.includes(after)||html.includes(before),"Athens 2004 historical renderer anchor");
  if(!html.includes(after))html=html.replace(before,after);
  const oldMedals="resultPlace(r,e.resultProfile==='sydney-2000-results')";
  const newMedals="resultPlace(r,e.resultProfile==='sydney-2000-results'||e.resultProfile==='athens-2004-results')";
  const oldPerson="resultPlace(r,r.year==='2000')";
  const newPerson="resultPlace(r,r.year==='2000'||r.year==='2004')";
  assert((html.includes(oldMedals)||html.includes(newMedals))&&(html.includes(oldPerson)||html.includes(newPerson)),"Athens 2004 result medal flags");
  return html.replaceAll(oldMedals,newMedals).replace(oldPerson,newPerson);
 }
 if(d.year==="2000"&&d.events.some(e=>e.resultProfile==="sydney-2000-results")){
  const before="e.resultProfile==='atlanta-1996-results';";
  const after="e.resultProfile==='atlanta-1996-results'||e.resultProfile==='sydney-2000-results';";
  if(html.includes("e.resultProfile==='sydney-2000-results'||e.resultProfile==='athens-2004-results'"))return html;
  assert(html.includes(after)||html.includes(before),"Sydney 2000 historical renderer anchor");
  if(!html.includes(after))html=html.replace(before,after);
  if(html.includes("function resultPlace(row,sydneyMedals=false)"))return html;
  const oldPlace="function resultPlace(row){";
  const oldAward="const medal=row.stage?";
  const mark="function historicAthensTeams(e,country){";
  const end="function bindResultPeople(";
  const from=html.indexOf(mark),to=html.indexOf(end,from);
  assert(html.includes(oldPlace)&&html.includes(oldAward)&&from!==-1&&to>from,"Sydney 2000 medal display anchors");
  let scope=html.slice(from,to);
  assert.equal(scope.split("resultPlace(r)").length,3,"Sydney result table medal display");
  scope=scope.replaceAll("resultPlace(r)","resultPlace(r,e.resultProfile==='sydney-2000-results')");
  html=html.slice(0,from)+scope+html.slice(to);
  const oldProfile="esc(r.title)+'</td><td>'+esc(resultPlace(r))";
  assert(html.includes(oldProfile),"Sydney athlete result medal display");
  return html.replace(oldPlace,"function resultPlace(row,sydneyMedals=false){")
   .replace(oldAward,"const medal=sydneyMedals?({Gold:'🥇',Silver:'🥈',Bronze:'🥉'}[row.medal]&&(({1:'Gold',2:'Silver',3:'Bronze'}[row.rank]===row.medal?'':row.rank+' · ')+({Gold:'🥇',Silver:'🥈',Bronze:'🥉'}[row.medal]))):row.stage?")
   .replace(oldProfile,"esc(r.title)+'</td><td>'+esc(resultPlace(r,r.year==='2000'))");

 }
 if(d.year==="1996"&&d.events.some(e=>e.resultProfile==="atlanta-1996-results")){
  const before="e.resultProfile==='barcelona-1992-results';";
  const after="e.resultProfile==='barcelona-1992-results'||e.resultProfile==='atlanta-1996-results';";
  if(html.includes("e.resultProfile==='atlanta-1996-results'||e.resultProfile==='sydney-2000-results'"))return html;
  assert(html.includes(after)||html.includes(before),"Atlanta 1996 historical renderer anchor");
  return html.includes(after)?html:html.replace(before,after);
 }
 if(d.year==="1992"&&d.events.some(e=>e.resultProfile==="barcelona-1992-results")){
  if(html.includes("e.resultProfile==='barcelona-1992-results'||e.resultProfile==='atlanta-1996-results'"))return html;
  const before="e.resultProfile==='seoul-1988-results';";
  const after="e.resultProfile==='seoul-1988-results'||e.resultProfile==='barcelona-1992-results';";
  assert(html.includes(after)||html.includes(before),"Barcelona 1992 historical renderer anchor");
  return html.includes(after)?html:html.replace(before,after);
 }
 if(d.year==="1988"&&d.events.some(e=>e.resultProfile==="seoul-1988-results")){
  if(html.includes("e.resultProfile==='seoul-1988-results'||e.resultProfile==='barcelona-1992-results'"))return html;
  const before="e.resultProfile==='los-angeles-1984-results';";
  const after="e.resultProfile==='los-angeles-1984-results'||e.resultProfile==='seoul-1988-results';";
  assert(html.includes(after)||html.includes(before),"Seoul 1988 historical renderer anchor");
  return html.includes(after)?html:html.replace(before,after);
 }
 if(d.year==="1984"&&d.events.some(e=>e.resultProfile==="los-angeles-1984-results")){
  if(html.includes("e.resultProfile==='los-angeles-1984-results'||e.resultProfile==='seoul-1988-results'"))return html;
  const before="e.resultProfile==='moscow-1980-results';";
  const after="e.resultProfile==='moscow-1980-results'||e.resultProfile==='los-angeles-1984-results';";
  assert(html.includes(after)||html.includes(before),"Los Angeles 1984 historical renderer anchor");
  return html.includes(after)?html:html.replace(before,after);
 }
 if(d.year==="1980"&&d.events.some(e=>e.resultProfile==="moscow-1980-results")){
  if(html.includes("e.resultProfile==='moscow-1980-results'||e.resultProfile==='los-angeles-1984-results'"))return html;
  const before="e.resultProfile==='montreal-1976-results';";
  const after="e.resultProfile==='montreal-1976-results'||e.resultProfile==='moscow-1980-results';";
  assert(html.includes(after)||html.includes(before),"Moscow 1980 historical renderer anchor");
  return html.includes(after)?html:html.replace(before,after);
 }
 if(d.year==="1976"&&d.events.some(e=>e.resultProfile==="montreal-1976-results")){
  if(html.includes("e.resultProfile==='montreal-1976-results'||e.resultProfile==='moscow-1980-results'"))return html;
  const before="e.resultProfile==='munich-1972-results';";
  const after="e.resultProfile==='munich-1972-results'||e.resultProfile==='montreal-1976-results';";
  assert(html.includes(after)||html.includes(before),"Montreal 1976 historical renderer anchor");
  return html.includes(after)?html:html.replace(before,after);
 }
 if(d.year==="1972"&&d.events.some(e=>e.resultProfile==="munich-1972-results")){
  const before="e.resultProfile==='mexico-1968-results';";
  const after="e.resultProfile==='mexico-1968-results'||e.resultProfile==='munich-1972-results';";
  if(html.includes("e.resultProfile==='munich-1972-results'||e.resultProfile==='montreal-1976-results'"))return html;
  assert(html.includes(after)||html.includes(before),"Munich 1972 historical renderer anchor");
  return html.includes(after)?html:html.replace(before,after);
 }
 if(d.year==="1968"&&d.events.some(e=>e.resultProfile==="mexico-1968-results")){
  const before="e.resultProfile==='tokyo-1964-results';";
  const after="e.resultProfile==='tokyo-1964-results'||e.resultProfile==='mexico-1968-results';";
  if(html.includes("e.resultProfile==='mexico-1968-results'||e.resultProfile==='munich-1972-results'"))return html;
  assert(html.includes(after)||html.includes(before),"Mexico City historical renderer anchor");
  return html.includes(after)?html:html.replace(before,after);
 }
 if(d.year==="1964"&&d.events.some(e=>e.resultProfile==="tokyo-1964-results")){
  const before="e.resultProfile==='rome-1960-results';";
  const after="e.resultProfile==='rome-1960-results'||e.resultProfile==='tokyo-1964-results';";
  if(html.includes("e.resultProfile==='tokyo-1964-results'||e.resultProfile==='mexico-1968-results'"))return html;
  assert(html.includes(after)||html.includes(before),"Tokyo 1964 historical renderer anchor");
  return html.includes(after)?html:html.replace(before,after);
 }
 if(d.year==="1960"&&d.events.some(e=>e.resultProfile==="rome-1960-results")){
  const before="e.resultProfile==='melbourne-1956-results';";
  const after="e.resultProfile==='melbourne-1956-results'||e.resultProfile==='rome-1960-results';";
  if(html.includes("e.resultProfile==='rome-1960-results'||e.resultProfile==='tokyo-1964-results'"))return html;
  assert(html.includes(after)||html.includes(before),"Rome historical renderer anchor");
  return html.includes(after)?html:html.replace(before,after);
 }
 if(d.year==="1956"&&d.events.some(e=>e.resultProfile==="melbourne-1956-results")){
  const before="e.resultProfile==='helsinki-1952-results';";
  const after="e.resultProfile==='helsinki-1952-results'||e.resultProfile==='melbourne-1956-results';";
  if(html.includes("e.resultProfile==='melbourne-1956-results'||e.resultProfile==='rome-1960-results'"))return html;
  assert(html.includes(after)||html.includes(before),"Melbourne historical renderer anchor");
  return html.includes(after)?html:html.replace(before,after);
 }
 if(d.year==="1952"&&d.events.some(e=>e.resultProfile==="helsinki-1952-results")){
  const before="e.resultProfile==='london-1948-results';";
  const after="e.resultProfile==='london-1948-results'||e.resultProfile==='helsinki-1952-results';";
  if(html.includes("e.resultProfile==='helsinki-1952-results'||e.resultProfile==='melbourne-1956-results'"))return html;
  assert(html.includes(after)||html.includes(before),"Helsinki historical renderer anchor");
  return html.includes(after)?html:html.replace(before,after);
 }
 if(d.year==="1948"&&d.events.some(e=>e.resultProfile==="london-1948-results")){
  const before="e.resultProfile==='berlin-1936-results';";
  const after="e.resultProfile==='berlin-1936-results'||e.resultProfile==='london-1948-results';";
  if(html.includes("e.resultProfile==='london-1948-results'||e.resultProfile==='helsinki-1952-results'"))return html;
  assert(html.includes(after)||html.includes(before),"London 1948 historical renderer anchor");
  return html.includes(after)?html:html.replace(before,after);
 }
 if(d.year==="1936"&&d.events.some(e=>e.resultProfile==="berlin-1936-results")){
  const before="e.resultProfile==='los-angeles-1932-results';";
  const after="e.resultProfile==='los-angeles-1932-results'||e.resultProfile==='berlin-1936-results';";
  if(html.includes("e.resultProfile==='berlin-1936-results'||e.resultProfile==='london-1948-results'"))return html;
  assert(html.includes(after)||html.includes(before),"Berlin historical renderer anchor");
  return html.includes(after)?html:html.replace(before,after);
 }
 if(d.year==="1932"&&d.events.some(e=>e.resultProfile==="los-angeles-1932-results")){
  const before="e.resultProfile==='amsterdam-1928-results';";
  const after="e.resultProfile==='amsterdam-1928-results'||e.resultProfile==='los-angeles-1932-results';";
  if(html.includes("e.resultProfile==='los-angeles-1932-results'||e.resultProfile==='berlin-1936-results'"))return html;
  assert(html.includes(after)||html.includes(before),"Los Angeles historical renderer anchor");
  return html.includes(after)?html:html.replace(before,after);
 }
 if(d.year==="1928"&&d.events.some(e=>e.resultProfile==="amsterdam-1928-results")){
  const before="e.resultProfile==='paris-1924-results';";
  const after="e.resultProfile==='paris-1924-results'||e.resultProfile==='amsterdam-1928-results';";
  if(html.includes("e.resultProfile==='amsterdam-1928-results'||e.resultProfile==='los-angeles-1932-results'"))return html;
  assert(html.includes(after)||html.includes(before),"Amsterdam historical renderer anchor");
  return html.includes(after)?html:html.replace(before,after);
 }
 if(d.year==="1924"&&d.events.some(e=>e.resultProfile==="paris-1924-results")){
  const before="e.resultProfile==='antwerp-1920-results';";
  const after="e.resultProfile==='antwerp-1920-results'||e.resultProfile==='paris-1924-results';";
  if(html.includes("e.resultProfile==='paris-1924-results'||e.resultProfile==='amsterdam-1928-results'"))return html;
  assert(html.includes(after)||html.includes(before),"Paris 1924 historical renderer anchor");
  return html.includes(after)?html:html.replace(before,after);
 }
 if(d.year==="1920"&&d.events.some(e=>e.resultProfile==="antwerp-1920-results")){
  const before="e.resultProfile==='stockholm-1912-results';";
  const after="e.resultProfile==='stockholm-1912-results'||e.resultProfile==='antwerp-1920-results';";
  if(html.includes("e.resultProfile==='antwerp-1920-results'||e.resultProfile==='paris-1924-results'"))return html;
  assert(html.includes(after)||html.includes(before),"Antwerp historical renderer anchor");
  return html.includes(after)?html:html.replace(before,after);
 }
 if(d.year==="1912"&&d.events.some(e=>e.resultProfile==="stockholm-1912-results")){
  const before="const parisHistorical=e.resultProfile==='paris-1900-results'||e.resultProfile==='stlouis-1904-results'||e.resultProfile==='london-1908-results';";
  const after="const parisHistorical=e.resultProfile==='paris-1900-results'||e.resultProfile==='stlouis-1904-results'||e.resultProfile==='london-1908-results'||e.resultProfile==='stockholm-1912-results';";
  if(html.includes("e.resultProfile==='stockholm-1912-results'||e.resultProfile==='antwerp-1920-results'"))return html;
  assert(html.includes(after)||html.includes(before),"Stockholm historical renderer anchor");
  return html.includes(after)?html:html.replace(before,after);
 }
 if(d.year==="1908"&&d.events.some(e=>e.resultProfile==="london-1908-results")){
  const before="const parisHistorical=e.resultProfile==='paris-1900-results'||e.resultProfile==='stlouis-1904-results';";
  const after="const parisHistorical=e.resultProfile==='paris-1900-results'||e.resultProfile==='stlouis-1904-results'||e.resultProfile==='london-1908-results';";
  if(html.includes("e.resultProfile==='london-1908-results'||e.resultProfile==='stockholm-1912-results'"))return html;
  assert(html.includes(after)||html.includes(before),"London historical renderer anchor");
  return html.includes(after)?html:html.replace(before,after);
 }
 if(d.year==="1904"&&d.events.some(e=>e.resultProfile==="stlouis-1904-results")){
  const before="const parisHistorical=e.resultProfile==='paris-1900-results';";
  const after="const parisHistorical=e.resultProfile==='paris-1900-results'||e.resultProfile==='stlouis-1904-results';";
  if(html.includes(after)||html.includes("e.resultProfile==='stlouis-1904-results'||e.resultProfile==='london-1908-results'"))return html;
  assert.equal(html.split(before).length,2,"St Louis renderer must extend the verified historical view");
  return html.replace(before,after);
 }
 if(d.year!=="1900"||!d.events.some(e=>e.resultProfile==="paris-1900-results"))return html;
 const start=html.indexOf("const resultStatus="),end=html.indexOf("function bindResultPeople",start);
 assert(start>=0&&end>start,"Paris historical renderer anchors");
 let view=html.slice(start,end);
 if(view.includes("const parisHistorical="))return html;
 const patch=[
  ["  if(e.resultProfile==='athens-1896-results'&&e.rows[0]?.historicalTeam)return historicAthensTeams(e,country);","  const parisHistorical=e.resultProfile==='paris-1900-results';\n  if((e.resultProfile==='athens-1896-results'||parisHistorical)&&e.rows[0]?.historicalTeam)return historicAthensTeams(e,country);"],
  ["  const athens=e.resultProfile==='athens-1896-athletics'||e.resultProfile==='athens-1896-results',withHeats=athens&&all.some(r=>r.heat),withDetails=e.resultProfile==='athens-1896-results'&&all.some(r=>r.historicalDetail);","  const athens=parisHistorical||e.resultProfile==='athens-1896-athletics'||e.resultProfile==='athens-1896-results',withHeats=athens&&all.some(r=>r.heat),withDetails=(parisHistorical||e.resultProfile==='athens-1896-results')&&all.some(r=>r.historicalDetail);"],
  ["const selected=[...groups.values()].filter(g=>!country||g.noc===country||g.rows.some(r=>r.noc===country));","const selected=[...groups.values()].filter(g=>!country||g.noc===country||g.rows.some(r=>r.noc===country));const marked=e.resultType!=='rank';"],
  ["<th>Deltagare</th></tr></thead><tbody>'+selected.map(g=>{","<th>Deltagare</th>'+(marked?'<th>'+esc(e.resultLabel||(e.resultType==='score'?'Poäng':'Tid'))+'</th>':'')+'</tr></thead><tbody>'+selected.map(g=>{"],
  ["resultPerson(a)+' ('+esc(a.noc)+')').join(' · ')+'</td></tr>';","resultPerson(a)+' ('+esc(a.noc)+')'+(a.historicalDetail?' · '+esc(a.historicalDetail):'')).join(' · ')+'</td>'+(marked?'<td class=\"fullResultTime\">'+esc(resultTime(r))+'</td>':'')+'</tr>';"],
 ];
 for(const [a,b] of patch){assert(view.includes(a)&&view.indexOf(a)===view.lastIndexOf(a),"Paris historical renderer anchor "+a);view=view.replace(a,()=>b)}
 return html.slice(0,start)+view+html.slice(end);
}
function sydneyMedalAllowed(b,e,r){
 // No gold was awarded after the winner's disqualification. Finish order and medal differ.
 return b.year==="2000"&&b.season==="Summer"&&b.sport==="Athletics"&&e.resultProfile==="sydney-2000-results"&&e.event==="Athletics Women's 100 metres"&&e.sourcePage==="https://www.olympedia.org/results/65683"&&r.id==="119503"&&r.noc==="GRE"&&r.rank===1&&r.status==="OK"&&r.medal==="Silver";
}
function historicMedalAllowed(b,e,r){
 if(sydneyMedalAllowed(b,e,r))return true;
 if(b.year==="2016"&&b.season==="Summer"&&b.sport==="Weightlifting"&&e.resultProfile==="rio-2016-results"&&e.event==="Weightlifting Men's Middleweight"&&e.sourcePage==="https://www.olympedia.org/results/354317"&&r.status==="OK"){
  if(r.id==="71921"&&r.noc==="CHN"&&r.rank===1&&r.medal==="Silver")return true;
  if(r.id==="51727"&&r.noc==="EGY"&&r.rank===2&&r.medal==="Bronze")return true;
 }
 // The IOC kept both bronze medals and did not award silver in this event.
 if(b.year==="2012"&&b.season==="Summer"&&b.sport==="Weightlifting"&&e.resultProfile==="london-2012-results"&&e.event==="Weightlifting Women's Light-Heavyweight"&&e.sourcePage==="https://www.olympedia.org/results/331063"&&r.id==="87396"&&r.noc==="KAZ"&&r.rank===2&&r.status==="OK"&&r.medal==="Bronze")return true;
 // Eşref Apak moved to second in the result after disqualification but retained bronze.
 return b.year==="2004"&&b.season==="Summer"&&b.sport==="Athletics"&&e.resultProfile==="athens-2004-results"&&e.event==="Athletics Men's Hammer Throw"&&e.sourcePage==="https://www.olympedia.org/results/66256"&&r.id==="4674"&&r.noc==="TUR"&&r.rank===2&&r.status==="OK"&&r.medal==="Bronze";
}
module.exports={validateParis,withParisRendering,sydneyMedalAllowed,historicMedalAllowed};
