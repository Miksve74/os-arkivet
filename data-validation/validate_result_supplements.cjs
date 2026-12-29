require('../public/delegations.js');
const {validateChamonix24,rankedChamonix24DQ}=require("../results-pipeline/chamonix24-certified.cjs");
const {validateStMoritz28,rankedStMoritz28DQ}=require("../results-pipeline/stmoritz28-certified.cjs");
const {validateLakePlacid32,rankedLakePlacid32DQ}=require("../results-pipeline/lakeplacid32-certified.cjs");
const {validateGarmisch,rankedGarmischDQ}=require("../results-pipeline/garmisch-certified.cjs");
const {validateStMoritz,rankedStMoritzDQ}=require("../results-pipeline/stmoritz-certified.cjs");
const {validateOslo,rankedOsloDQ}=require("../results-pipeline/oslo-certified.cjs");
const {validateCortina,rankedCortinaDQ}=require("../results-pipeline/cortina-certified.cjs");
const {validateSquawValley,rankedSquawValleyDQ}=require("../results-pipeline/squaw-valley-certified.cjs");
const {validateInnsbruck64,rankedInnsbruck64DQ}=require("../results-pipeline/innsbruck64-certified.cjs");
const {validateGrenoble,rankedGrenobleDQ}=require("../results-pipeline/grenoble-certified.cjs");
const {validateSapporo,rankedSapporoDQ}=require("../results-pipeline/sapporo-certified.cjs");
const {validateInnsbruck,rankedInnsbruckDQ}=require("../results-pipeline/innsbruck-certified.cjs");
const {validateLakePlacid,rankedLakePlacidDQ}=require("../results-pipeline/lake-placid-certified.cjs");
const {validateSarajevo,rankedSarajevoDQ}=require("../results-pipeline/sarajevo-certified.cjs");
const {validateCalgary,rankedCalgaryDQ}=require("../results-pipeline/calgary-certified.cjs");
const {validateAlbertville,rankedAlbertvilleDQ}=require("../results-pipeline/albertville-certified.cjs");
const {validateLillehammer,rankedLillehammerDQ}=require("../results-pipeline/lillehammer-certified.cjs");
const {validateNagano,rankedNaganoDQ}=require("../results-pipeline/nagano-certified.cjs");
const {validateSaltLake,rankedSaltLakeDQ}=require("../results-pipeline/salt-lake-certified.cjs");
const {validateTurin}=require("../results-pipeline/turin-certified.cjs");
const {validateVancouver}=require("../results-pipeline/vancouver-certified.cjs");
const {validateSochiFinal}=require("../results-pipeline/sochi-final-certified.cjs");
// Small reusable supplement check. Source/identity validation must also be performed before import.
const fs=require('node:fs'),assert=require('node:assert/strict');
const {validatePhases}=require('../results-pipeline/phase-results.cjs');
const {validateMassStart}=require('../results-pipeline/cross-country-mass-start.cjs');
const {validateTeam}=require('../results-pipeline/cross-country-team.cjs');
const {validateAthens}=require('../results-pipeline/athens-athletics.cjs');
const {validateAthensRemaining}=require('../results-pipeline/athens-remaining.cjs');
const {validateTokyo}=require('../results-pipeline/tokyo-2020.cjs');
const {validateSochiSlidingJumping,certifiedNQ}=require("../results-pipeline/sochi-sliding-jumping-certified.cjs");
const {validateSochiSkating,rankedSochiPenalty}=require('../results-pipeline/sochi-skating-team-certified.cjs');
const {validateSochiFigure}=require('../results-pipeline/sochi-figure-skating-certified.cjs');
const {validateSochiBiathlon}=require('../results-pipeline/sochi-biathlon-certified.cjs');
const {validatePyeongchang}=require('../results-pipeline/pyeongchang-certified.cjs');
const {validateBeijing}=require('../results-pipeline/beijing-certified.cjs');
const {validateMilanoCortina}=require('../results-pipeline/milano-cortina-certified.cjs');
const {validateParis2024}=require('../results-pipeline/paris-2024.cjs');
const {validateParis,historicMedalAllowed}=require('../results-pipeline/paris-1900.cjs');
const html=fs.readFileSync('public/index.html','utf8');
const files=JSON.parse(html.match(/const resultFiles\s*=\s*(\{[^\n]*\})\s*;/)[1]);
let count=0,events=0;
for(const [scope,url] of Object.entries(files)){
 const d=JSON.parse(fs.readFileSync('public/'+url,'utf8'));assert.equal([d.year,d.season,d.sport].join('|'),scope);
 const seenEvents=new Set();
 for(const e of d.events){
  assert(!seenEvents.has(e.event),'duplicate event');seenEvents.add(e.event);events++;
  validatePhases(e);
  const vancouver=validateVancouver(d,e);
  const turin=validateTurin(d,e);
  const saltLake=validateSaltLake(d,e);
  const nagano=validateNagano(d,e);
  const chamonix24=validateChamonix24(d,e);
  const stmoritz28=validateStMoritz28(d,e);
  const lakeplacid32=validateLakePlacid32(d,e);
  const garmisch=validateGarmisch(d,e);
  const stmoritz=validateStMoritz(d,e);
  const oslo=validateOslo(d,e);
  const cortina=validateCortina(d,e);
  const squawValley=validateSquawValley(d,e);
  const innsbruck64=validateInnsbruck64(d,e);
  const grenoble=validateGrenoble(d,e);
  const sapporo=validateSapporo(d,e);
  const innsbruck=validateInnsbruck(d,e);
  const lakePlacid=validateLakePlacid(d,e);
  const sarajevo=validateSarajevo(d,e);
  const calgary=validateCalgary(d,e);
  const albertville=validateAlbertville(d,e);
  const lillehammer=validateLillehammer(d,e);
  const milano=chamonix24||stmoritz28||lakeplacid32||garmisch||stmoritz||oslo||cortina||squawValley||innsbruck64||grenoble||sapporo||innsbruck||lakePlacid||sarajevo||calgary||albertville||lillehammer||nagano||saltLake||turin||vancouver||validateSochiFinal(d,e)||validateSochiSlidingJumping(d,e)||validateSochiSkating(d,e)||validateSochiFigure(d,e)||validateSochiBiathlon(d,e)||validateMilanoCortina(d,e)||validateBeijing(d,e)||validatePyeongchang(d,e);
  if(!milano&&!["tokyo-2020-mountain-bike","tokyo-2020-triathlon"].includes(e.resultProfile)&&!(e.resultProfile==="paris-2024-verified"&&["Triathlon","Cycling"].includes(d.sport)))validateMassStart(d,e);
  validateTeam(d,e);
  const athens=milano||validateParis2024(d,e)||validateTokyo(d,e)||validateParis(d,e)||validateAthensRemaining(d,e)||validateAthens(d,e);
  const ids=new Set();
  for(const r of e.rows){
   assert(r.name&&r.noc&&(['OK','DNF','DNS','DSQ','LAP'].includes(r.status)||(athens&&r.status==='AC')||certifiedNQ(d,e,r)||((vancouver||turin||saltLake||nagano||lillehammer||albertville||calgary||sarajevo||lakePlacid||innsbruck||sapporo||grenoble||innsbruck64||squawValley||cortina||oslo||stmoritz||garmisch||lakeplacid32||stmoritz28||chamonix24)&&r.status==='NQ')),'invalid row/status');
   if(r.id){assert(!ids.has(r.id),'duplicate participant ID');ids.add(r.id);}
   assert(r.rank==null||Number.isSafeInteger(r.rank)&&r.rank>0,'invalid rank');
   if(!['OK','LAP'].includes(r.status)&&!rankedSochiPenalty(d,e,r)&&!rankedSaltLakeDQ(d,e,r)&&!rankedNaganoDQ(d,e,r)&&!rankedLillehammerDQ(d,e,r)&&!rankedAlbertvilleDQ(d,e,r)&&!rankedCalgaryDQ(d,e,r)&&!rankedSarajevoDQ(d,e,r)&&!rankedLakePlacidDQ(d,e,r)&&!rankedInnsbruckDQ(d,e,r)&&!rankedSapporoDQ(d,e,r)&&!rankedGrenobleDQ(d,e,r)&&!rankedInnsbruck64DQ(d,e,r)&&!rankedSquawValleyDQ(d,e,r)&&!rankedCortinaDQ(d,e,r)&&!rankedOsloDQ(d,e,r)&&!rankedStMoritzDQ(d,e,r)&&!rankedGarmischDQ(d,e,r)&&!rankedLakePlacid32DQ(d,e,r)&&!rankedStMoritz28DQ(d,e,r)&&!rankedChamonix24DQ(d,e,r))assert(r.rank==null,'non-finisher has rank');
   if(r.medal)assert(r.medal===({1:'Gold',2:'Silver',3:'Bronze'})[r.rank]||require('../results-pipeline/stockholm-1912-rosters.cjs').stockholmMedalAllowed(d,e,r)||historicMedalAllowed(d,e,r),'medal/rank mismatch');
   count++;
  }
 }
}
console.log('RESULT SUPPLEMENT CHECK',events,'events',count,'rows');

/* Audit the actual app renderer against every registered team result, on every deployment. */
const begin=html.indexOf('const resultStatus='),end=html.indexOf('function bindResultPeople(',begin);
assert(begin>=0&&end>begin,'team renderer functions missing');
const escapeText=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
const localeHelpers=html.slice(html.indexOf('function osLocaleEnglish()'),html.indexOf('function osDisplaySport('));assert(localeHelpers.includes('function osUi')&&localeHelpers.includes('function osDisplayCountry'));
for(const locale of ['sv','en']){
 const window={osLocaleUi:{getLocale:()=>locale,t:(sv,en)=>locale==='en'?en:sv,country:c=>c,eventLabel:(event,title)=>locale==='en'?event:title}};
 const render=new Function('esc','flagHTML','countryName','verifiedProfileIds','personIndex','window',localeHelpers+';'+html.slice(begin,end)+';return {fullResultsHTML,teamResultsHTML,historicAthensTeams,resultSections,resultBadgeHTML};')(escapeText,()=>'',c=>c,new Map(),new Map(),window);
let teamEvents=0,teamRows=0,teamMembers=0,partialEvents=0,individualEvents=0,individualRows=0;
for(const url of Object.values(files)){
 const d=JSON.parse(fs.readFileSync('public/'+url,'utf8'));
 for(const e of d.events){
  const relay=e.resultProfile==='cross-country-team';
  const historical=e.rows.some(r=>r.historicalTeam?.key);
  if(!relay&&!historical){
   const sections=render.resultSections(e);
   const participants=sections.flatMap(section=>section.rows);
   const output=render.fullResultsHTML({...d,events:[e]});
   const label=[url,e.title].join(' · ');
   assert(output.includes('individual-result-table'),'not rendered as individual: '+label);
   assert.equal((output.match(/class="fullResultPlace"/g)||[]).length,participants.length,'individual result count mismatch: '+label);
   assert(!output.includes('team-medal-label'),'redundant medal text: '+label);
   for(const r of participants){
    const badge=render.resultBadgeHTML(r);
    const color=({Gold:'gold',Silver:'silver',Bronze:'bronze'})[r.medal];
    if(!r.finalDns&&color)assert(badge.includes('team-rank '+color),'wrong medal color: '+label);
    if(!color)assert(!/team-rank (gold|silver|bronze)/.test(badge),'false medal in: '+label);
    if(r.rank!=null&&!r.finalDns)assert(badge.includes('>'+r.rank+(r.inferredRank?'*':'')+'</span>'),'wrong displayed rank: '+label);
   }
   individualEvents++;individualRows+=participants.length;
   continue;
  }
  const label=[url,e.title].join(' · ');
  const keyed=e.rows.filter(r=>r.historicalTeam?.key).length;
  if(historical&&keyed!==e.rows.length){partialEvents++;console.warn('PARTIAL TEAM METADATA:',label,keyed,'/',e.rows.length);}
  const groupCount=new Set(e.rows.map((r,i)=>relay?r.noc:(r.historicalTeam?.key??'unassigned-'+i))).size;
  const output=e.phaseFormat?(relay?render.teamResultsHTML(e):render.historicAthensTeams(e)):render.fullResultsHTML({...d,events:[e]});
  assert(output.includes('team-result-table'),'not rendered as team: '+label);
  assert(!output.includes('team-medal-label'),'redundant medal text: '+label);
  assert.equal((output.match(/<tr>/g)||[]).length-1,groupCount,'team count mismatch: '+label);
  assert.equal((output.match(/class="team-member"/g)||[]).length,e.rows.length,'lost participants: '+label);
  const ranks=[...output.matchAll(/class="team-rank ([^"]*)"[^>]*>([^<]*)/g)].map(m=>[({gold:0,silver:1,bronze:2})[m[1]]??3,parseInt(m[2],10)||Infinity]);
  for(let i=1;i<ranks.length;i++){const [a,b]=ranks[i-1],[c,f]=ranks[i];assert(c>a||c===a&&f>=b,'team ranks out of order: '+label);}
  teamEvents++;teamRows+=groupCount;teamMembers+=e.rows.length;
 }
}
console.log('TEAM DISPLAY AUDIT',locale,Object.keys(files).length,'files;',teamEvents,'events;',teamRows,'teams;',teamMembers,'participants;',partialEvents,'partial metadata events');

console.log('INDIVIDUAL DISPLAY AUDIT',locale,individualEvents,'events;',individualRows,'result rows');
}
