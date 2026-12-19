"use strict";
const assert=require("node:assert/strict");
const {createHash}=require("node:crypto");
const revision=s=>createHash("sha256").update(s).digest("hex").slice(0,16);
function replaceOnce(input,needle,value){
 assert.equal(input.split(needle).length,2,"Missing or duplicate versioned asset reference: "+needle);
 return input.replace(needle,value);
}
function versionResultAssets(html,premium,result){
 const resultRef="./result-page.mjs?v="+revision(result);
 const newPremium=replaceOnce(premium,"import('./result-page.mjs')","import('"+resultRef+"')");
 const premiumRef="./premium.js?v="+revision(newPremium);
 const withPreload=replaceOnce(html,'href="./premium.js"','href="'+premiumRef+'"');
 const newHtml=replaceOnce(withPreload,"import('./premium.js')","import('"+premiumRef+"')");
 return {html:newHtml,premium:newPremium,premiumRef,resultRef};
}
if(require.main===module){
 const h='<link rel="modulepreload" href="./premium.js"><script>import(\'./premium.js\')</script>';
 const p="const module=await import('./result-page.mjs')";
 const first=versionResultAssets(h,p,'result-v1'),next=versionResultAssets(h,p,'result-v2');
 assert.notEqual(first.resultRef,next.resultRef);
 assert.notEqual(first.premiumRef,next.premiumRef);
 assert(first.html.includes('href="'+first.premiumRef+'"'));
 assert(first.html.includes("import('"+first.premiumRef+"')"));
 assert(first.premium.includes("import('"+first.resultRef+"')"));
 assert.deepEqual(first,versionResultAssets(h,p,'result-v1'));
 assert.throws(()=>versionResultAssets(h,p+'\n'+p,'result-v1'));
 console.log("RESULT ASSET VERSIONING PASS");
}
module.exports={versionResultAssets};
