"use strict";
const assert=require('node:assert/strict'),fs=require('fs');
const {applyVerifiedIdentityMerges}=require('./merge-core.cjs');
const row=(id,year,age)=>({id,name:'A Name',year,season:'Winter',sport:'Skiing',noc:'SWE',event:'Race',medal:'Gold',sex:'F',age});
const pair=[row('10','2010','20'),row('20','2014','24')];
const group={status:'verified',canonicalId:'10',displayName:'A Name',birthDate:'1990-01-01',sex:'F',externalId:{id:'x',url:'https://example.org/athletes/x'},sources:[{url:'https://example.org/athletes/x',evidence:'Verified exact dates and years for both profiles.'},{url:'https://example.net/competitor/x',evidence:'Independent confirmation of all Olympic editions.'}],aliases:['A. Name'],members:pair.map(r=>({id:r.id,names:[r.name],scopes:[[r.year,r.season,r.noc,r.sport]]}))};
const clone=x=>JSON.parse(JSON.stringify(x));
const reg={schema:1,merges:[group]};
let rows=clone(pair),map=new Map();let audit=applyVerifiedIdentityMerges(rows,reg,map);
assert.equal(audit.mappedIds,1);assert.equal(rows[1].canonicalAthleteId,'10');assert.equal(map.get('20'),'10');assert(rows.every(r=>r.nameAliases.includes('A. Name')));
assert.deepEqual(rows.map(r=>[r.id,r.medal,r.event,r.noc]),pair.map(r=>[r.id,r.medal,r.event,r.noc]));
assert.equal(applyVerifiedIdentityMerges(rows,reg,map).held.length,0);
for(const corrupt of [r=>r[1].age='40',r=>r[1].name='Other Name',r=>r[1].sex='M',r=>r[1].noc='NOR',r=>r[1].canonicalAthleteId='50']){
 rows=clone(pair);corrupt(rows);assert.equal(applyVerifiedIdentityMerges(rows,reg).held.length,1);assert.equal(rows[0].canonicalAthleteId,undefined);
}
const coll=clone(pair);coll[1].year='2010';coll[1].age='20';const collReg=clone(reg);collReg.merges[0].members[1].scopes[0][0]='2010';assert.equal(applyVerifiedIdentityMerges(coll,collReg).held[0].reason,'same event across two IDs');
assert.throws(()=>applyVerifiedIdentityMerges(clone(pair),{schema:1,merges:[group,group]}));
const bad=clone(reg);bad.merges[0].sources.pop();assert.throws(()=>applyVerifiedIdentityMerges(clone(pair),bad));
// A known blank country row is safe only when the reviewed same-edition/sport
// country scope is anchored. Its original NOC remains blank after linkage.
const anchored=clone(pair);anchored.push({...anchored[1],event:'Team',noc:''});
const anchoredReg=clone(reg);anchoredReg.merges[0].members[1].scopes.push(['2014','Winter','','Skiing']);
assert.equal(applyVerifiedIdentityMerges(anchored,anchoredReg).held.length,0);
assert.equal(anchored[2].noc,'');
const noAnchor=clone(anchoredReg);noAnchor.merges[0].members[1].scopes.shift();
assert.throws(()=>applyVerifiedIdentityMerges(clone(pair),noAnchor));
if(process.argv[2]){
 const {prepare,api}=require('./prepare.cjs'),rows=prepare(process.argv[2],process.argv[3]),reg=JSON.parse(fs.readFileSync('identity-agent/verified-merges.json','utf8'));
 const baseline=rows.map(r=>[r.id,r.year,r.event,r.medal,r.noc]);
 const audit=applyVerifiedIdentityMerges(rows,reg,api.verifiedProfileIds);assert.deepEqual(audit.held,[]);assert.equal(audit.applied.length,reg.merges.length);
 assert.deepEqual(rows.map(r=>[r.id,r.year,r.event,r.medal,r.noc]),baseline);
 for(const [id,total] of [['11943',15],['135978',8],['137056',7],['136118',5],['140250',6],['139506',3],['150889',2],['34551',11],['139632',5],['152502',4],['152506',4],['152510',4],['152511',4],['137332',3],['135951',5],['140522',4],['136907',4],['139538',3],['135741',3],['135976',3],['136705',3],['136732',3],['137755',3],['139661',3],['142712',3],['142796',3],['150086',3],['151558',3],['151742',3],['152501',3],['152504',3],['152508',3],['152509',3],['152512',3],['143020',4],['152556',3],['151927',2],['149269',3],['136050',3],['142784',2],['152553',2],['143164',2],['152244',2],['150099',2],['140890',2],['136643',2],['141936',2],['137047',2],['136106',2],['136804',2],['137190',2],['137270',2],['137447',2],['152406',2]]){
  const rr=rows.filter(r=>r.canonicalAthleteId===id);const s=api.summarizePerson({id:'id:'+id,records:rr},rr);assert.equal(s.total,total,id);
 }
 console.log('Verified groups applied safely:',audit.applied.length);
}
console.log('IDENTITY MERGE TESTS PASS');
