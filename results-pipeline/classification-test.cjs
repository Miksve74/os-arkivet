"use strict";
const {prepare}=require("./import.cjs");
function selftest(){
 const a={schema:1,year:"2020",season:"Summer",sport:"Example",source:"Official overall classification test",sourceUrl:"https://example.org",rights:"Test",sourceVerified:true,events:[{event:"Individual",title:"Test",sourcePage:"1",complete:true,expectedRows:3,resultType:"rank",detailLevel:"classification",classificationBasis:"official-overall",rows:["Gold","Silver","Bronze"].map((medal,i)=>({name:["DOE Jane","Bob Test","Carol Test"][i],noc:["AAA","BBB","CCC"][i],rank:i+1,status:"OK",medal}))}]};
 const raw=a.events[0].rows.map((r,i)=>({year:a.year,season:a.season,sport:a.sport,event:"Individual",name:i===0?"Jane Doe":r.name,noc:r.noc,medal:r.medal,id:String(i+1)}));
 const aliases=[{sport:"Example",noc:"AAA",name:"DOE Jane",id:"1",rawName:"Jane Doe",evidence:"reviewed source"}];
 const clone=x=>JSON.parse(JSON.stringify(x));let n=0;
 const ok=(x)=>{if(!x)throw Error("classification test "+n);n++};
 const rejects=fn=>{let b=false;try{fn()}catch{b=true}ok(b)};
 ok(prepare(a,raw,{},null).issues.length>0);
 const result=prepare(a,raw,{},null,[],aliases);
 ok(result.added===3&&result.data.events[0].detailLevel==="classification");
 const earlier=clone(a);earlier.year="2016";
 ok(prepare(earlier,raw.map(r=>({...r,year:"2016"})),{},null,[],aliases).added===3);
 ok(prepare(a,raw.map(r=>r.id==="1"?{...r,id:"99"}:r),{},null,[],aliases).issues.length>0);
 rejects(()=>prepare(a,raw,{},null,[],[...aliases,{...aliases[0],id:"99"}]));
 ok(prepare(a,[...raw,{...raw[0],id:"4",name:"Extra"}],{},null,[],aliases).issues.length>0);
 const detail=clone(a);delete detail.events[0].detailLevel;delete detail.events[0].classificationBasis;detail.events[0].resultType="score";detail.events[0].rows.forEach((r,i)=>r.score=10-i);
 const upgraded=prepare(detail,raw,result.registry,result.data,[],aliases);
 ok(upgraded.added===0&&upgraded.upgradedEvents===1&&upgraded.data.events[0].rows[0].score===10&&!upgraded.data.events[0].detailLevel);
 rejects(()=>prepare(a,raw,result.registry,result.data,[],aliases));
 const missing=clone(a);missing.events[0].classificationBasis="qualification";rejects(()=>prepare(missing,raw,{},null,[],aliases));
 const bad=clone(a);bad.events[0].rows[2].rank=4;bad.events[0].rows[2].medal="";rejects(()=>prepare(bad,raw,{},null,[],aliases));
 const changed=clone(detail);changed.events[0].rows[2].rank=4;changed.events[0].rows[2].medal="";rejects(()=>prepare(changed,raw,result.registry,result.data,[],aliases));
 return n;
}
module.exports={selftest};
