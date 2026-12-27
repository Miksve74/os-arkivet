"use strict";
/* This function is embedded unchanged into the generated production app. It
   consumes a reviewed registry only, never the heuristic candidate queue. */
function applyVerifiedIdentityMerges(rows,registry,profileIds=new Map()){
 const result={applied:[],held:[],mappedIds:0},byId=new Map(),claimed=new Set();
 const unique=a=>new Set(a),scope=r=>[String(r.year),r.season,r.noc,r.sport].join('|');
 const isId=s=>typeof s==='string'&&(/^(?:\d+|local-[a-z]+-\d+)$/.test(s)||s==='paris24-div-aus-anabellesmith');
 const sourceOK=u=>typeof u==='string'&&/^https:\/\/[a-z0-9.-]+\//i.test(u);
 const exactFields=["year","season","sport","event","age","height","weight","team","noc","medal"];
 const exactShape=e=>Array.isArray(e)&&e.length>0&&e.every(x=>x&&Object.keys(x).length===exactFields.length&&exactFields.every(k=>Object.hasOwn(x,k)&&typeof x[k]==='string'))&&new Set(e.map(x=>JSON.stringify(exactFields.map(k=>x[k])))).size===e.length;
 if(registry?.schema!==1||!Array.isArray(registry.merges))throw Error('Invalid verified identity registry');
 for(const r of rows){const id=String(r.id||'');if(id){if(!byId.has(id))byId.set(id,[]);byId.get(id).push(r)}}
 // Reject the whole registry if there are duplicate members or transitive chains.
 // A blank NOC is allowed only as an explicitly reviewed scope with exactly one
 // nonblank country anchor in the same member, edition and sport; never fill it.
 for(const g of registry.merges){
  if(g.status!=='verified'||!isId(g.canonicalId)||typeof g.displayName!=='string'||!g.displayName.trim()||!['M','F'].includes(g.sex)||!/^\d{4}-\d{2}-\d{2}$/.test(g.birthDate||'')||!g.externalId||typeof g.externalId.id!=='string'||!sourceOK(g.externalId.url)||!Array.isArray(g.sources)||g.sources.length<2||!g.sources.every(s=>sourceOK(s.url)&&typeof s.evidence==='string'&&s.evidence.trim().length>20)||new Set(g.sources.map(s=>s.url.match(/^https:\/\/([^/]+)/i)[1].replace(/^www\./,''))).size<2||!Array.isArray(g.members)||g.members.length<2||!g.members.some(m=>m.id===g.canonicalId))throw Error('Invalid verified identity evidence: '+g.canonicalId);
  for(const m of g.members){if(!isId(m.id)||claimed.has(m.id)||!Array.isArray(m.names)||!m.names.length||!m.names.every(n=>typeof n==='string'&&n.trim())||!Array.isArray(m.scopes)||!m.scopes.length||!m.scopes.every(s=>Array.isArray(s)&&s.length===4&&s.every((v,i)=>typeof v==='string'&&(i===2||v))&&(s[2]||m.scopes.filter(t=>Array.isArray(t)&&t[0]===s[0]&&t[1]===s[1]&&t[3]===s[3]&&t[2]).length===1)))throw Error('Duplicate or malformed verified identity member: '+m.id);if(Object.hasOwn(m,'exactRows')&&!exactShape(m.exactRows))throw Error('Malformed exact identity row guard: '+m.id);claimed.add(m.id)}
 }
 for(const g of registry.merges){
  const group=[],eventOwners=new Map();let reason='';
  for(const m of g.members){
   const entries=byId.get(m.id)||[],expected=unique(m.scopes.map(s=>s.join('|'))),actual=unique(entries.map(scope)),names=unique([...m.names,...(g.aliases||[]),g.displayName]);
   if(!entries.length||expected.size!==actual.size||[...expected].some(s=>!actual.has(s))){reason='missing or changed archive scope';break}
   if(m.exactRows&&(entries.length!==m.exactRows.length||!m.exactRows.every(x=>entries.filter(r=>exactFields.every(k=>r[k]===x[k])).length===1))){reason='exact reviewed event row changed';break}
   if(profileIds.has(m.id)&&profileIds.get(m.id)!==g.canonicalId){reason='existing identity mapping conflict';break}
   for(const r of entries){
    if(r.sex!==g.sex||(!names.has(r.name)&&!names.has(r.originalName))||(r.canonicalAthleteId&&r.canonicalAthleteId!==g.canonicalId)){reason='name, sex or existing identity conflict';break}
    const y=Number(r.year),age=Number(r.age),birth=Number(g.birthDate.slice(0,4));if(r.age!==''&&r.age!=null&&Number.isFinite(age)&&age>0&&Math.abs(y-age-birth)>2){reason='age incompatible with reviewed birth date';break}
    // Prevent any same-event collision; requires a separate explicit result audit.
    const event=[r.year,r.season,r.sport,String(r.event||'').trim().toLowerCase()].join('|');
    if(eventOwners.has(event)&&eventOwners.get(event)!==m.id){reason='same event across two IDs';break}
    eventOwners.set(event,m.id);group.push(r)
   }
   if(reason)break
  }
  if(reason){result.held.push({canonicalId:g.canonicalId,reason});continue}
  // Atomic per group. IDs, year, sport, events, results and medals remain unchanged.
  const aliases=[...unique([g.displayName,...(g.aliases||[]),...g.members.flatMap(m=>m.names)])];
  for(const r of group){r.canonicalAthleteId=g.canonicalId;r.originalName=r.originalName||r.name;r.nameAliases=[...unique([...(r.nameAliases||[]),...aliases])];r.name=g.displayName;profileIds.set(String(r.id),g.canonicalId)}
  result.applied.push({canonicalId:g.canonicalId,members:g.members.map(m=>m.id),rows:group.length});result.mappedIds+=g.members.length-1
 }
 return result
}
function injectIdentityRegistry(html,registry,repairs=[],reallocations=[]){
 const {applyVerifiedEventReallocations}=require("./reallocations.cjs");
 const {applyVerifiedIdentityRepairs}=require("./repairs.cjs");
 const before='const archiveLoadPromise=';
 if(html.split(before).length!==2)throw Error('Archive load marker changed');
 const source=applyVerifiedIdentityMerges.toString();
 const data=JSON.stringify(registry).replace(/</g,'\\u003c');
 const reallocationData=JSON.stringify(reallocations).replace(/</g,'\\u003c');
 const repairData=JSON.stringify(repairs).replace(/</g,'\\u003c');
 html=html.replace(before,'const reviewedIdentityRegistry='+data+';\nconst reviewedIdentityResultRepairs='+repairData+';\nconst reviewedEventReallocations='+reallocationData+';\n'+applyVerifiedEventReallocations.toString()+'\n'+applyVerifiedIdentityRepairs.toString()+'\n'+source+'\n'+before);
 const repairPoint='const nameAudit=correctParisGymnastNames(athletes);';
 if(html.split(repairPoint).length!==2)throw Error('Result repair integration marker changed');
 html=html.replace(repairPoint,"const eventReallocationAudit=applyVerifiedEventReallocations(athletes,reviewedEventReallocations);if(eventReallocationAudit.unresolved.length)console.warn('Held event reallocations',eventReallocationAudit.unresolved);const identityRepairAudit=applyVerifiedIdentityRepairs(athletes,reviewedIdentityResultRepairs,applyVerifiedMedals);if(identityRepairAudit.unresolved.length)console.warn('Held result repairs',identityRepairAudit.unresolved);"+repairPoint);
 const merge='const splitAudit=applyVerifiedIdentitySplits(athletes);if(splitAudit.unresolved.length)throw Error(splitAudit.unresolved.join("; "));';
 if(html.split(merge).length!==2)throw Error('Archive identity integration marker changed');
 html=html.replace(merge,merge+"const identityAudit=applyVerifiedIdentityMerges(athletes,reviewedIdentityRegistry,verifiedProfileIds);if(identityAudit.held.length)console.warn('Held verified identity mappings',identityAudit.held);");
 const lookup='function openPersonById(id){const p=personIndex.get(id);';
 if(html.split(lookup).length!==2)throw Error('Profile lookup marker changed');
 return html.replace(lookup,"function openPersonById(id){const canonical=verifiedProfileIds.get(String(id).replace(/^id:/,''));const p=personIndex.get(id)||(canonical?personIndex.get('id:'+canonical):null);");
}
module.exports={applyVerifiedIdentityMerges,injectIdentityRegistry};
