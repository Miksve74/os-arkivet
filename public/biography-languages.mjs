import {BIOGRAPHY_SOURCE_VERSION,extractBiography,selectBiography} from './biography-sources.mjs';
import {validSource,validTranslation} from './biography-translation.mjs';

export const BIOGRAPHY_RECHECK_MS=30*86400000;
function sourceOnly(a){
 if(!validSource(a))return null;
 const {alternates,languageCheckedAt,translation,...source}=a;
 return source;
}
// Each alternate is an independently identity-checked Wikipedia article,
// not a translation of the selected source. Its revision and licence stay separate.
export function mergeLanguages(primary,cached){
 if(!validSource(primary))return null;
 const alternatives={};
 for(const a of [cached,primary]){
  for(const candidate of [a,...Object.values(a?.alternates||{})]){
   if(!validSource(candidate)||!['sv','en'].includes(candidate.lang)||candidate.lang===primary.lang)continue;
   if(!alternatives[candidate.lang]||candidate.revision>alternatives[candidate.lang].revision)
    alternatives[candidate.lang]=sourceOnly(candidate);
  }
 }
 return {...primary,alternates:alternatives,languageCheckedAt:Math.max(Number(primary.languageCheckedAt)||0,Number(cached?.languageCheckedAt)||0)};
}
export function fromCandidates(candidates,previous,{now=Date.now(),checked=true,preservePrimary=false}={}){
 const valid=candidates.filter(Boolean).filter(a=>Number.isSafeInteger(a.revision)&&a.revision>0);
 const articles=valid.map(({text,...source})=>({...source,...extractBiography(text,{lang:source.lang}),sourceVersion:BIOGRAPHY_SOURCE_VERSION})).filter(validSource);
 // Never displace an approved primary with raw newly fetched text.
 const selected=articles.find(a=>a.lang===selectBiography(valid)?.lang);
 const same=articles.find(a=>a.lang===previous?.lang&&a.revision>previous.revision);
 const winner=validSource(previous)?(preservePrimary?previous:same||previous):selected;
 if(!winner)return null;
 let result=mergeLanguages(winner,previous);
 for(const a of articles)result=mergeLanguages(result,a);
 if(checked)result.languageCheckedAt=now;
 return result;
}
export function needsLanguages(a,now=Date.now()){
 if(!validSource(a))return true;
 return !Number.isFinite(a.languageCheckedAt)||now-a.languageCheckedAt>=BIOGRAPHY_RECHECK_MS;
}
export function biographyViews(a){
 if(!validSource(a))return [];
 const views=[];
 const original=source=>({id:source.lang,lang:source.lang,sections:source.sections,source,method:null});
 if(a.lang==='sv')views.push(original(a));
 else if(validTranslation(a))views.push({id:'sv',lang:'sv',sections:a.translation.sections,source:a,method:a.translation.method});
 else if(validSource(a.alternates?.sv)&&a.alternates.sv.lang==='sv')views.push(original(a.alternates.sv));
 if(a.lang==='en')views.push(original(a));
 else if(validSource(a.alternates?.en)&&a.alternates.en.lang==='en')views.push(original(a.alternates.en));
 if(!['sv','en'].includes(a.lang))views.push(original(a));
 return views;
}
export function selectView(a,requested='sv'){
 const views=biographyViews(a);
 return views.find(v=>v.id===requested)||views[0]||null;
}
export function languageLabel(lang){
 try{return new Intl.DisplayNames(['sv'],{type:'language'}).of(lang)||lang;}catch{return lang;}
}
