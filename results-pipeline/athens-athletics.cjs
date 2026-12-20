"use strict";
const assert=require("node:assert/strict");
const time=/^\d+(?::\d{1,2}){0,2}(?:[.,]\d+)?$/;
function validateAthens(b,e){
 const athens=e.resultProfile==="athens-1896-athletics";
 if(!athens){
  assert(e.rows.every(r=>!Object.hasOwn(r,"heat")&&!Object.hasOwn(r,"finalDns")&&r.status!=="AC"),"historical athletics fields outside profile");
  return false;
 }
 assert.equal([b.year,b.season,b.sport].join("|"),"1896|Summer|Athletics","historical athletics scope");
 assert(/^Athletics Men's (?:100 metres|400 metres|800 metres|1,500 metres|110 metres Hurdles|Marathon|High Jump|Long Jump|Triple Jump|Pole Vault|Shot Put|Discus Throw)$/.test(e.event),"historical athletics event");
 const track=/(metres(?: Hurdles)?|Marathon)$/.test(e.event);
 assert.equal(e.resultType,track?"time":"score","historical athletics mark type");
 if(!track)assert.equal(e.resultLabel,"Resultat (m)");
 for(const r of e.rows){
  assert(["OK","AC","DNF","DSQ"].includes(r.status),"historical athletics starter status");
  assert(r.time==null||(track&&r.status==="OK"&&typeof r.time==="string"&&time.test(r.time)),"historical athletics time");
  assert(r.score==null||(!track&&r.status==="OK"&&Number.isFinite(r.score)&&r.score>0),"historical athletics mark");
  if(r.heat!=null){
   assert(track&&/(100 metres|400 metres|800 metres|110 metres Hurdles)$/.test(e.event),"historical athletics heat scope");
   const h=r.heat;
   assert(Number.isInteger(h.number)&&h.number>=1&&h.number<=3,"historical athletics heat number");
   assert(h.rank===null||(Number.isInteger(h.rank)&&h.rank>=1&&h.rank<=10),"historical athletics heat rank");
   assert(h.time==null||(h.rank!==null&&typeof h.time==="string"&&time.test(h.time)),"historical athletics heat time");
  }
  if(Object.hasOwn(r,"finalDns")) assert(r.finalDns===true&&r.heat&&r.status==="AC"&&r.rank===null,"historical athletics final DNS");
 }
 return true;
}
function selftest(){
 const a={year:"1896",season:"Summer",sport:"Athletics"}, row={status:"AC",rank:null,heat:{number:1,rank:2,time:"12.2"},finalDns:true};
 const e={event:"Athletics Men's 100 metres",resultType:"time",resultProfile:"athens-1896-athletics",rows:[row,{status:"OK",rank:1,time:"12"},{status:"OK",rank:2}]};
 assert.ok(validateAthens(a,e));
 assert.throws(()=>validateAthens({...a,year:"1900"},e));
 assert.throws(()=>validateAthens(a,{...e,resultProfile:undefined}));
 assert.throws(()=>validateAthens(a,{...e,rows:[{...row,status:"DNS"}]}));
 assert.throws(()=>validateAthens(a,{...e,rows:[{...row,heat:{...row.heat,rank:null}}]}));
 assert.throws(()=>validateAthens(a,{...e,rows:[{...row,finalDns:false}]}));
 assert.throws(()=>validateAthens(a,{...e,resultType:"score"}));
 return 7;
}
// Provide the historical result renderer only when the reviewed batch is applied.
const rendererEdits=[
 [
  "const resultStatus={OK:'Fullföljde'",
  "const resultStatus={AC:'Deltog',OK:'Fullföljde'"
 ],
 [
  "function resultPlace(row){const medal=",
  "function resultPlace(row){if(row.finalDns)return 'Startade inte i finalen';const medal="
 ],
 [
  "  const all=e.rows,rows=all.filter(r=>!country||r.noc===country);",
  "  const all=e.rows,rows=all.filter(r=>!country||r.noc===country);\n  const athens=e.resultProfile==='athens-1896-athletics',withHeats=athens&&all.some(r=>r.heat);\n  function heatLabel(r){if(!r.heat)return '–';const h=r.heat;return 'Heat '+h.number+(h.rank?' · plats '+h.rank:'')+(h.time?' · '+String(h.time).replace('.',','):'');}"
 ],
 [
  "+' startande · '+finished+' fullföljde</p>'",
  "+' startande · '+finished+(athens?' med känd slutplacering':' fullföljde')+'</p>'"
 ],
 [
  "+'</th>')+'</tr></thead><tbody>'+rows.map",
  "+'</th>')+(withHeats?'<th>Försök</th>':'')+'</tr></thead><tbody>'+rows.map"
 ],
 [
  "esc(resultTime(r))+'</td>')+'</tr>').join",
  "esc(resultTime(r))+'</td>')+(withHeats?'<td class=\"fullResultTime\">'+esc(heatLabel(r))+'</td>':'')+'</tr>').join"
 ]
];
function withAthensResultsRendering(html,batch){
 if([batch.year,batch.season,batch.sport].join("|")!=="1896|Summer|Athletics")return html;
 const start=html.indexOf("const resultStatus="),end=html.indexOf("function bindResultPeople",start);
 assert(start>=0&&end>start,"historical athletics renderer bounds");
 let renderer=html.slice(start,end);
 if(renderer.includes("function heatLabel(r)")&&renderer.includes("med känd slutplacering"))return html;
 for(const [before,after] of rendererEdits){
  assert(renderer.includes(before)&&renderer.indexOf(before)===renderer.lastIndexOf(before),"historical athletics renderer anchor");
  renderer=renderer.replace(before,()=>after);
 }
 return html.slice(0,start)+renderer+html.slice(end);
}
module.exports={validateAthens,selftest,withAthensResultsRendering};

