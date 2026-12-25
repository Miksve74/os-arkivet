"use strict";
const assert=require('node:assert/strict');

// Keep source spellings and earlier corrections as lookup forms. The archive's
// original athlete ID and the exact source record are the identity anchor.
function frontProfilePatches(records,patches,profiles,resolve){
 const reviewed=new Map(Object.entries(profiles).filter(([id,p])=>(p.frontPage===true||p.verifiedName===true)&&/^\d+$/.test(id)));
 const current=new Map(resolve(records,patches).patches.map(p=>[p.id,p]));
 const anchors=new Map();
 for(const r of records){
  const profile=reviewed.get(r.id);
  if(!profile||r.sport!==profile.sport||!profile.nocs.includes(r.noc)||!r.name)continue;
  if(!anchors.has(r.id))anchors.set(r.id,{first:r,aliases:new Set()});
  anchors.get(r.id).aliases.add(r.name);
 }
 const updates=[];
 for(const [id,p] of reviewed){
  const candidate=anchors.get(id),previous=current.get(id);
  assert(candidate,'No matching archive row for reviewed profile '+id);
  const a=candidate.first,name=p.curated.title;
  const aliases=[...new Set([...candidate.aliases,previous?.name,previous?.original,...(previous?.aliases||[]),...(p.aliases||[])].filter(n=>n&&n!==name))];
  if(a.name===name&&!aliases.length&&!previous)continue;
  if(previous?.validation==='manual_independently_verified_used_name'&&previous.name===name){updates.push({...previous,aliases});continue;}
  updates.push({id,original:a.name,name,noc:a.noc,year:a.year,season:a.season,sport:a.sport,aliases});
 }
 const byId=new Map(updates.map(p=>[p.id,p]));
 const replaced=new Set(patches.filter(p=>p.id?byId.has(p.id):[...byId.keys()].some(id=>{
  const old=current.get(id);
  return old&&['original','name','noc','year','season','sport'].every(k=>old[k]===p[k]);
 })));
 return [...patches.filter(p=>!replaced.has(p)),...updates];
}
module.exports={frontProfilePatches};
