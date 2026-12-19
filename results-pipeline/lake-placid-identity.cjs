"use strict";
const assert=require("node:assert/strict");
// The pinned feed omitted the Norwegian athlete, and incorrectly uses his name
// for an unrelated duplicate US record in 1992/94 (raw id 6). Never reuse that ID.
const athlete={
 id:"local-olympedia-99332",name:"Per Knut Aaland",aliases:["Per Aaland","Per Knut Åland","Per Åland"],
 noc:"NOR",sport:"Cross Country Skiing",sex:"M",birth:"1954-09-05",
 source:"https://digital.la84.org/digital/collection/p17103coll8/id/31310/",
 identitySource:"https://www.teamnor.no/mesterskap/lake-placid-1980/",
 editions:[{year:"1980",city:"Lake Placid",age:"25",ranks:[16,2]}],
 events:["30 kilometres","4 x 10 kilometres Relay"]
};
const innsbruckEdition={year:"1976",city:"Innsbruck",age:"21",ranks:[6],events:["50 kilometres"],
 source:"https://www.discover-innsbruck.at/wp-content/uploads/2025/04/orw1976.pdf#page=64",
 identitySource:"https://www.teamnor.no/mesterskap/innsbruck-1976/"};
function withLakePlacidIdentity(html,batch){
 if(!["1976","1980"].includes(batch.year)||batch.season!=="Winter"||batch.sport!==athlete.sport)return html;
 const marker=/^const verifiedMissingAthletes=(\[[^\n]*\]);$/m;
 assert.equal([...html.matchAll(new RegExp(marker.source,"gm"))].length,1,"expected one missing-athlete registry");
 const updated=html.replace(marker,(_,encoded)=>{
  const registry=JSON.parse(encoded),existing=registry.filter(x=>x.id===athlete.id);
  if(existing.length){
   assert.equal(existing.length,1,"duplicate verified Aaland identity");
   const row=existing[0],prior=row.editions.filter(e=>e.year!=="1976");
   assert.deepEqual({...row,editions:prior},athlete);
   if(row.editions.length!==prior.length){
    assert.deepEqual(row.editions.filter(e=>e.year==="1976"),[innsbruckEdition]);
    return "const verifiedMissingAthletes="+encoded+";";
   }
   if(batch.year==="1976")row.editions.unshift(innsbruckEdition);
   return "const verifiedMissingAthletes="+JSON.stringify(registry)+";";
  }
  assert(!registry.some(x=>x.noc===athlete.noc&&x.name===athlete.name),"possible already registered Norwegian athlete");
  const row=batch.year==="1976"?{...athlete,editions:[innsbruckEdition,...athlete.editions]}:athlete;
  return "const verifiedMissingAthletes="+JSON.stringify([...registry,row])+";";
 });
 if(batch.year!=="1976")return updated;
 return updated.replace(
  'a.editions.flatMap(e=>a.events.map',
  'a.editions.flatMap(e=>(e.events??a.events).map'
 ).replace('correction_source:a.source,identity_source:a.identitySource',
  'correction_source:e.source??a.source,identity_source:e.identitySource??a.identitySource');
}
module.exports={athlete,innsbruckEdition,withLakePlacidIdentity};
