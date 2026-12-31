import assert from 'node:assert/strict';
import fs from 'node:fs';
import {createHash} from 'node:crypto';
import {topProfiles,verifiedTopProfile} from '../public/top-profiles.mjs';
import {englishEditorialById} from '../public/profile-editorial-en-batch2.mjs';
const pins={"2008-summer-cycling":"6aee155081a4b05ddfecd405ebaec7292be689b4","2012-summer-cycling":"5a5b4bbffca0cc8298633fcb8d5bf4ea72dc688e","2016-summer-cycling":"3956e07e25643730e09c8ed40d74477d3b42f4aa","2020-summer-cycling":"8eeec793cbf7ee267fae133a71af12c56b349174","2024-summer-cycling":"30a4a8b7ccc737e752c4fea18c28b93abb90153c","2008-summer-handball":"75b56f2819a88364a6edc3bf60a455a608c9e711","2012-summer-handball":"fe2e469af3752ee0d1f25b80a5109f3f25c419a3","2024-summer-handball":"96c96820eb9cd307021fb622dd8d59c3b9b21334","2008-summer-canoeing":"9f8aeeb844b5977b02c200ddf275d5ec8f6c6313","2012-summer-canoeing":"f8debbc105a65b8a0aa399fce90a6673ea4317cf","2016-summer-canoeing":"163aa3e097c2d017fdc83a97c55e070bcd4f2645","2024-summer-canoeing":"62666e6701e7be5230333fb3585606e4ef894233","2012-summer-athletics":"2e22b27bb3755db8e89bf7b9127f05ecbfa8f9fc","2016-summer-athletics":"447c12aba4a3d129bc1631e13a3bb2b864c0389e","2020-summer-athletics":"e1b10ee1d56222add9be726ef2eaf52ea46f3d49"};
const gitHash=b=>createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex');
const certs=new Map();
for(const [file,sha] of Object.entries(pins)){const b=fs.readFileSync('public/results/'+file+'-v1.json');assert.equal(gitHash(b),sha,file);certs.set(file,JSON.parse(b))}
// Keep the original 571 groups bit-pinned in their canonical serialized form;
// subsequent verified groups may be appended, never rewrite the earlier ledger.
const raw=fs.readFileSync('identity-agent/verified-merges.json');const oldRegistry=JSON.parse(raw);assert(oldRegistry.merges.length>=571);assert.equal(gitHash(Buffer.from(JSON.stringify({schema:oldRegistry.schema,merges:oldRegistry.merges.slice(0,571)},null,2)+'\n')),'8cf7f73cb50b8100b13bd4236d74754c9211a030');
const registry=new Map(JSON.parse(raw).merges.map(p=>[p.canonicalId,p]));
// Exact physical certificate rows are compared to independently reviewed career scopes.
// No results, merge registry or raw source changed.
const rows=[
 ['148529','Q447816','1985-04-30','Cycling','82764',[['2008-summer-cycling',"Cycling Men's Madison",'Michael Mørkøv',6,'OK',''],['2008-summer-cycling',"Cycling Men's Team Pursuit, 4,000 metres",'Michael Mørkøv',2,'OK','Silver'],['2012-summer-cycling',"Cycling Men's Team Pursuit, 4,000 metres",'Michael Mrkv (-Christiansen)',5,'OK','']]],
 ['148529','Q447816','1985-04-30','Cycling','148529',[['2020-summer-cycling','Cycling Track Madison, Men','Michael Mørkøv',1,'OK','Gold'],['2024-summer-cycling','Cycling Road Road Race, Men','Michael Mørkøv',59,'OK',''],['2024-summer-cycling','Cycling Track Madison, Men','Michael Mørkøv',3,'OK','Bronze']]],
 ['154422','Q707444','1981-08-01','Handball','70066',[['2008-summer-handball',"Handball Men's Handball",'Hans Lindberg',7,'OK',''],['2012-summer-handball',"Handball Men's Handball",'Hans Ottar Lindberg',6,'OK','']]],
 ['154422','Q707444','1981-08-01','Handball','154422',[['2024-summer-handball','Handball Handball, Men','Hans Lindberg',1,'OK','Gold']]],
 ['142898','Q507962','1985-03-22','Cycling','37463',[['2008-summer-cycling',"Cycling Men's Mountainbike, Cross-Country",'Jakob Fuglsang',25,'OK',''],['2012-summer-cycling',"Cycling Men's Individual Time Trial",'Jakob Fuglsang',15,'OK',''],['2012-summer-cycling',"Cycling Men's Road Race, Individual",'Jakob Fuglsang',12,'OK',''],['2016-summer-cycling',"Cycling Men's Road Race, Individual",'Jakob Fuglsang',2,'OK','Silver']]],
 ['142898','Q507962','1985-03-22','Cycling','142898',[['2020-summer-cycling','Cycling Road Road Race, Men','Jakob Fuglsang',12,'OK','']]],
 ['147907','Q2718117','1988-11-28','Canoeing','96559',[['2008-summer-canoeing',"Canoeing Men's Kayak Doubles, 500 metres",'René Holten Poulsen',5,'OK',''],['2008-summer-canoeing',"Canoeing Men's Kayak Doubles, 1,000 metres",'René Poulsen',2,'OK','Silver'],['2012-summer-canoeing',"Canoeing Men's Kayak Singles, 1,000 metres",'Ren Holten Poulsen',4,'OK',''],['2012-summer-canoeing',"Canoeing Men's Kayak Fours, 1,000 metres",'Ren Holten Poulsen',5,'OK',''],['2016-summer-canoeing',"Canoeing Men's Kayak Singles, 1,000 metres",'Ren Holten Poulsen',6,'OK','']]],
 ['147907','Q2718117','1988-11-28','Canoeing','147907',[['2024-summer-canoeing','Canoe Sprint Kayak Singles (K1), 1,000 metres, Men','René Poulsen',16,'OK','']]],
 ['111995','Q7421741','1987-04-09','Athletics','111995',[['2012-summer-athletics',"Athletics Women's 400 metres Hurdles",'Sara Slott Petersen',null,'AC',''],['2016-summer-athletics',"Athletics Women's 400 metres Hurdles",'Sara Slott Petersen',2,'OK','Silver']]],
 ['111995','Q7421741','1987-04-09','Athletics','139205',[['2020-summer-athletics','Athletics 400 metres Hurdles, Women','Sara Slott Petersen',null,'DSQ','']]],
 ['156837','Q23008098','1998-01-22','Cycling','73250',[['2016-summer-cycling',"Cycling Men's Team Pursuit, 4,000 metres",'Frederik Rodenberg Madsen',3,'OK','Bronze']]],
 ['156837','Q23008098','1998-01-22','Cycling','156837',[['2020-summer-cycling','Cycling Track Team Pursuit (4,000 metres), Men','Frederik Madsen',2,'OK','Silver']]],
];
let n=0;
for(const [id,qid,dob,sport,memberId,expected] of rows){
 const m=registry.get(id);const p=topProfiles[id];assert.equal(m.status,'verified');assert.equal(m.birthDate,dob);assert.equal(p.name,m.displayName);assert.equal(p.qid,qid);assert.equal(p.birth.iso,dob);assert.equal(p.curated.source,m.externalId.url);
 assert.deepEqual(p.nocs,['DEN']);assert(p.curated.story.verified);assert.deepEqual(englishEditorialById[id].sv,p.curated.story.paragraphs);
 const member=m.members.find(x=>x.id===memberId);assert(member,memberId);
 const expectedScopes=[...new Set(expected.map(([file])=>file.split('-')[0]))].sort();
 assert.deepEqual([...new Set(member.scopes.map(s=>s[0]))].sort(),expectedScopes,memberId);
 for(const s of member.scopes)assert.deepEqual(s.slice(1),['Summer','DEN',sport]);
 if(member.exactRows){
  const nrm=x=>JSON.stringify(x);const provided=member.exactRows.map(r=>[r.year,r.sport,r.event,r.medal]).map(nrm).sort();
  const want=expected.map(([f,e,,rank,status,medal])=>[f.split('-')[0],sport,e,medal]).map(nrm).sort();
  assert.deepEqual(provided,want,memberId);
 }
 let actual=[];
 for(const [file,cert] of certs)for(const e of cert.events)for(const r of e.rows)if(r.id===memberId){assert.equal(r.noc,'DEN',memberId);actual.push([file,e.event,r.name,r.rank,r.status,r.medal]);}
 const sorted=x=>x.map(r=>JSON.stringify(r)).sort();assert.deepEqual(sorted(actual),sorted(expected),memberId);n+=actual.length;
 const bound=verifiedTopProfile([{id:memberId,canonicalAthleteId:id,sport,noc:'DEN'}]);assert.equal(bound.qid,qid);
 assert.equal(verifiedTopProfile([{id:memberId,canonicalAthleteId:id,sport,noc:'NOR'}]),null);
}
assert.equal(n,25);assert.equal(topProfiles['142054'],undefined,'Emma Jørgensen unresolved date/blank NOC scope must stay held');
console.log('PASS six Danish medalist profiles, 25 unchanged exact certified rows, existing raw merge scope and 15 immutable certificate hashes');
