const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
require('../public/delegations.js');
const d=globalThis.osDelegations,p=path.join(__dirname,'../public'),s=fs.readFileSync(path.join(p,'index.html'),'utf8'),iso=JSON.parse(s.match(/const iso=(\{.*?\});/)[1]);
for(const [a,b] of [['LIB','LBN'],['ROT','EOR'],['ZZX','MIX']]){assert.equal(d.canonical(a),b);assert.equal(d.label(a),d.label(b));assert(d.matches({noc:a},b));assert(d.matches({noc:b},a))}
for(const [a,b] of [['OAR','ROC'],['RUS','ROC'],['EUN','URS'],['YAR','YEM'],['SCG','YUG'],['AHO','NED']])assert(!d.same(a,b))
const club=Object.freeze({noc:'GBR',medal:'Gold',mixedTeamMembership:'club',mixedTeamAward:false}),mixed=Object.freeze({noc:'USA',medal:'Gold',mixedTeamMembership:'mixed',mixedTeamAward:true}),other={noc:'USA',medal:'Gold'};
assert(d.matches(club,'MIX'));assert(!d.matches(club,'MIX',true));assert(d.matches(mixed,'MIX',true));assert(!d.matches(other,'MIX'));assert.deepEqual(d.summaryRows([club,mixed],'MIX').map(x=>[x.noc,x.medal]),[['GBR',''],['USA','Gold']]);assert.equal(club.medal,'Gold');assert.equal(d.summaryRows([club],'GBR')[0].medal,'Gold');
const historical=['AHO','AIN','ANZ','BOH','COR','CRT','EOR','EUN','GDR','IOA','IOP','LIB','MAL','MIX','NBO','NFL','OAR','RHO','ROC','ROT','SAA','SCG','TPE','UAR','UNK','URS','VNM','WIF','YAR','YMD','YUG'];
for(const c of historical){assert(d.label(c),c);const asset=d.flag(c,iso);if(!asset.includes('/modern/'))assert(fs.existsSync(path.join(p,asset)),asset);assert.notEqual(asset,'flags/neutral.svg',c)}
assert.equal(d.flag('TPE',iso,1972),'flags/modern/tw.svg');assert.equal(d.flag('TPE',iso,1984),'flags/tpe.svg');assert.equal(d.flag('AHO',iso,1952),'flags/neutral.svg');assert.equal(d.flag('AHO',iso,1984),'flags/ahostart.svg');assert.equal(d.flag('AHO',iso,1988),'flags/aho.svg');assert.equal(d.flag('ROC',iso,2018),'flags/olympic.svg');assert.equal(d.flag('ROC',iso,2022),'flags/roc.svg');
assert.equal(d.flag('LIB',iso),d.flag('LBN',iso));assert.equal(d.flag('ROT',iso),d.flag('EOR',iso));assert.equal(d.flag('UNK',iso),'flags/unknown.svg');assert.equal(d.flag('MIX',iso),'flags/mixed.svg');
console.log('DELEGATION PRESENTATION: provenance, all special mappings, year flags, exact aliases, mixed medal scope PASS');
