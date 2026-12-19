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
function withLakePlacidIdentity(html,batch){
 if(batch.year!=="1980"||batch.season!=="Winter"||batch.sport!==athlete.sport)return html;
 const marker=/^const verifiedMissingAthletes=(\[[^\n]*\]);$/m;
 assert.equal([...html.matchAll(new RegExp(marker.source,"gm"))].length,1,"expected one missing-athlete registry");
 return html.replace(marker,(_,encoded)=>{
  const registry=JSON.parse(encoded),existing=registry.filter(x=>x.id===athlete.id);
  if(existing.length){assert.deepEqual(existing,[athlete]);return "const verifiedMissingAthletes="+encoded+";";}
  assert(!registry.some(x=>x.noc===athlete.noc&&x.name===athlete.name),"possible already registered Norwegian athlete");
  return "const verifiedMissingAthletes="+JSON.stringify([...registry,athlete])+";";
 });
}
module.exports={athlete,withLakePlacidIdentity};
