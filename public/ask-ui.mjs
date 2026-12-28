import {t as tr,getLocale} from './i18n.mjs'
import {englishSyntax} from './ask-en.mjs'
import {validateIntent,hostClarification,reviewedWinnerName,fold} from './ask-core.mjs?v=3'
import {answerEvent,externalSubject,resolveHostQuestion} from './ask-v2.mjs?v=2'
import {answerSportMedals,answerRaceCompare} from './ask-v21.mjs?v=1'
import {questionIntent22,answerArchive22,reviewedBirthProfiles} from './ask-v22.mjs?v=1'
const message=(status,message)=>({status,message,links:[]})
function element(tag,text){const e=document.createElement(tag);if(text)e.textContent=text;return e}
function describe(q){return [q.kind==='winner'?tr('Vinnare',"Winner"):q.kind==='bothSeasons'?tr('Medalj i både sommar- och vinter-OS',"Medals in both Summer and Winter Olympics"):q.kind==='noGold'?tr('Länder utan OS-guld',"Countries without Olympic gold"):q.kind==='rank'?tr('Flest ',"Most ")+(q.metric==='gold'?tr('guld',"gold"):tr('medaljer',"medals")):q.kind==='edition'?tr('Spelfakta: ',"Games facts: ")+q.metric:q.kind==='compare'?tr('Jämförelse',"Comparison"):tr('Medaljer',"Medals"),q.person,q.other,q.year,q.season==='Winter'?tr('vinter-OS',"Winter Olympics"):q.season==='Summer'?tr('sommar-OS',"Summer Olympics"):null,q.country,q.sport,q.event,q.sex==='F'?tr('damer',"women"):q.sex==='M'?tr('herrar',"men"):null].filter(Boolean).join(' · ')}
async function requestIntent(question,signal){
 const timed=new AbortController(),abort=()=>timed.abort()
 if(signal.aborted)abort();else signal.addEventListener('abort',abort,{once:true})
 const timeout=setTimeout(abort,12000)
 try{
  const response=await fetch('/api/ask',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({question}),signal:timed.signal,cache:'no-store',credentials:'same-origin'})
  if(!/^application\/json/i.test(response.headers.get('Content-Type')||''))return {intent:null,category:'unavailable'}
  const data=await response.json();if(!response.ok)return {intent:null,category:response.status===429?'quota_limit':response.status===503?'unavailable':['host_conflict','model_response_shape','model_response_json','model_intent_rejected'].includes(data.category)?data.category:'unsupported'}
  return {intent:validateIntent(data.intent),category:'unsupported'}
 }catch{return {intent:null,category:'unavailable'}}
 finally{clearTimeout(timeout);signal.removeEventListener('abort',abort)}
}
export function mountAsk(host,api){
 const form=host.querySelector('form'),input=host.querySelector('input'),submit=host.querySelector('[type=submit]'),cancel=host.querySelector('[data-ask-cancel]'),output=host.querySelector('[data-ask-output]')
 let token=0,controller=null,reviewedNames=null,lastConfirmed=null,lastSelections={}
 function stop(){token++;controller?.abort();controller=null;submit.disabled=false;cancel.hidden=true;form.removeAttribute('aria-busy')}
 function paint(r){output.replaceChildren();output.hidden=false;const p=element('p',r.message);p.className='ask-answer-text';output.append(p);for(const l of r.links||[]){if(typeof l.href!=='string'||!l.href.startsWith('?'))continue;const a=element('a',l.label+' →');a.href=l.href;output.append(a)}for(const src of r.birthSources||[]){if(!/^https:\/\/www\.olympedia\.org\/athletes\/[1-9]\d{0,9}$/.test(src.url||'')&&!['https://sok.se/idrottare/idrottare/g/gunde-svan.html','https://www.olympedia.org/statistics/age','https://www.olympics.com/ioc/news/oscar-swahn-1847-1927-eyes-and-reactions-still-sharp','https://stillmed.olympics.com/media/Documents/Olympic-Games/Factsheets/Records-of-medals-at-the-Games-of-the-Olympiad.pdf#page=3'].includes(src.url))continue;const a=element('a',src.title+' →');a.href=src.url;a.target='_blank';a.rel='noopener noreferrer';output.append(a)}}
 async function external(question,id){
  let subject=externalSubject(question)
  if(!subject&&/^(?:vem ar|vem var|who is|who was|beratta om|tell me about|nar foddes|when was|nar dog|nar avled|dodsdatum for|when did|hur lang ar|hur lang var|langden pa|how tall is|how tall was|fodelsedatum for|fodelsedatum pa)\b/.test(fold(question))){
   const [{listPortraitSeeds},{topProfiles}]=await Promise.all([import('./list-portrait-seeds.mjs'),import('./top-profiles.mjs')])
   const checked=Object.values(topProfiles).filter(p=>p?.verifiedName===true&&p.curated?.story?.verified===true&&/^https:\/\/www\.olympedia\.org\/athletes\/\d+$/.test(p.curated.source||'')).map(p=>({...p,identitySource:p.curated.source,officialSources:p.curated.story.sources||[]}))
   subject=externalSubject(question,[...Object.values(listPortraitSeeds),...checked])
  }
  if(!subject)return false
  if(id!==token||controller?.signal.aborted)return true
  const {lookupExternal,safeOfficialLink}=await import('./ask-external.mjs?v=2')
  const result=await lookupExternal(subject,{signal:controller.signal})
  if(id!==token)return true
  if(!['ok','related'].includes(result.status)){paint(message('clarify',result.status==='conflict'?tr('Källorna skiljer sig. Jag vill inte ge en osäker uppgift.',"Sources disagree. I cannot provide an unreliable answer."):result.status==='rate-limited'?tr('Den externa källan har nått sin gräns. Prova senare.',"The external source has reached its limit. Try again later."):tr('Jag hittar inget verifierat källutdrag just nu.',"I cannot find a verified source excerpt right now.")));return true}
  output.replaceChildren();output.hidden=false
  output.append(element('strong',result.kind==='structured'?tr('Wikidata · strukturerad uppgift',"Wikidata · structured fact"):result.status==='related'?tr('Relaterat källutdrag – källan besvarar inte hela frågan',"Related source excerpt – the source does not answer the whole question"):tr('Wikipedia · källutdrag',"Wikipedia · source excerpt")))
  const p=element('p',result.summary);p.className='ask-answer-text';output.append(p)
  for(const src of result.sources||[]){
   if(result.kind==='structured'&&src.kind==='wikidata'&&src.license==='CC0'&&/^https:\/\/www\.wikidata\.org\/wiki\/Q[1-9]\d{0,14}#P(?:569|570|2048)$/.test(src.url||'')){
    const c=element('p',src.attribution+' · CC0');output.append(c);const a=element('a',tr('Källa →',"Source →"));a.href=src.url;a.target='_blank';a.rel='noopener noreferrer';output.append(a);continue
   }
   if(!/^https:\/\/(?:sv|en)\.wikipedia\.org\/w\/index\.php\?oldid=\d+$/.test(src.url||'')||src.license!=='CC BY-SA 4.0')continue
   const c=element('p',src.title+' · '+src.attribution+' · '+src.license+' · '+(src.language==='sv'?tr('svenska',"Swedish"):'English'));output.append(c)
   const a=element('a',tr('Källa och artikelversion ',"Source and article revision ")+src.revision+' →');a.href=src.url;a.target='_blank';a.rel='noopener noreferrer';output.append(a)
   if(/^https:\/\/(?:sv|en)\.wikipedia\.org\/w\/index\.php\?title=[^&]+&action=history$/.test(src.historyUrl||'')){const h=element('a',tr('Versionshistorik →',"Revision history →"));h.href=src.historyUrl;h.target='_blank';h.rel='noopener noreferrer';output.append(h)}
  }
  for(const src of result.relatedSources||[]){
   if(!['official-reference','identity-reference'].includes(src.kind)||typeof safeOfficialLink!=='function')continue
   const url=src.kind==='identity-reference'&&/^https:\/\/www\.olympedia\.org\/athletes\/[1-9]\d{0,9}$/.test(src.url||'')?src.url:safeOfficialLink(src.url);if(!url)continue
   const a=element('a',src.title+tr(' · källhänvisning, sidan har inte hämtats i denna sökning →'," · source reference; this page was not retrieved in this search →"));a.href=url;a.target='_blank';a.rel='noopener noreferrer';output.append(a)
  }
  return true
 }
 async function compute(q,id,selections={}){
  if(['winner','eventResult','sportMedals','raceCompare'].includes(q.kind)){
   // Reviewed name evidence remains lazy; never fetch the archive for a winner.
   const signal=controller.signal
   const names=reviewedNames?Promise.resolve(reviewedNames):fetch('./athlete-name-patches.json',{cache:'no-store',signal}).then(r=>r.ok?r.json():null).then(rows=>{if(Array.isArray(rows)&&rows.length<=30000){reviewedNames=rows;return rows}return []}).catch(()=>[])
   const [rows,patches,other]=await Promise.all([api.results(q,signal),names,q.kind==='raceCompare'?api.results({...q,year:q.otherYear},signal):Promise.resolve(null)])
   if(id!==token)return
   const prefer=(r,d)=>reviewedWinnerName(r,d,patches,api.preferredName);const answer=q.kind==='sportMedals'?answerSportMedals(q,rows,api.countryLabel):q.kind==='raceCompare'?answerRaceCompare(q,rows,other,prefer):answerEvent(q,rows,prefer);if(answer.status==='ok'){lastConfirmed=q;lastSelections={}}paint(answer)
  }else {
   const archive=await api.archive()
   if(id!==token)return
   let data=archive
   if(q.kind==='birth'){const [{listPortraitSeeds},{topProfiles}]=await Promise.all([import('./list-portrait-seeds.mjs'),import('./top-profiles.mjs')]);if(id!==token)return;data={...archive,birthProfiles:reviewedBirthProfiles(listPortraitSeeds,topProfiles)}}
   const answer=answerArchive22(q,data,selections);if(answer.status==='ok'){lastConfirmed=q;lastSelections=answer.selections||{}}paint(answer)
   if(answer.choices?.length&&['person','other'].includes(answer.choiceField)){
    for(const choice of answer.choices){
     const button=element('button',choice.label);button.type='button';button.className='ask-person-choice';output.append(button)
     button.onclick=async()=>{if(id!==token)return;controller=new AbortController();submit.disabled=true;cancel.hidden=false;form.setAttribute('aria-busy','true');paint(message('loading',tr('Söker i OS-arkivet…',"Searching the Olympic archive…")));try{await compute(q,id,{...answer.selections,[answer.choiceField]:choice.id})}catch{if(id===token)paint(message('error',tr('Arkivet kunde inte läsas in. Försök igen.',"The archive could not be loaded. Try again.")))}finally{if(id===token){controller=null;submit.disabled=false;cancel.hidden=true;form.removeAttribute('aria-busy')}}}
    }
   }
  }
 }
 async function ask(e){
  e.preventDefault();stop();
  const question=input.value.trim();if(!question)return
  const id=token;controller=new AbortController();submit.disabled=true;cancel.hidden=false;form.setAttribute('aria-busy','true');paint(message('loading',tr('Söker i OS-arkivet…',"Searching the Olympic archive…")))
  try{
   const previous=lastConfirmed,previousSelections=lastSelections;lastConfirmed=null;lastSelections={};
   const resolved=resolveHostQuestion(getLocale()==='en'?englishSyntax(question):question);const conflict=resolved.conflict?resolved.message:hostClarification(resolved.text);if(conflict){paint(message('clarify',conflict));return}
   let q=questionIntent22(question,previous)
   if(!q){
    if(await external(question,id))return
    if(id!==token)return
    paint(message('clarify',tr('Jag kunde inte tolka frågan säkert. Prova t.ex. ”Vilka tog medaljerna i herrarnas stavhopp 2024?” eller ”Hur många medaljer tog Sverige i sommar-OS 2024?”.',"I could not interpret that question safely. Try “Who won the medals in the men's pole vault in 2024?” or “How many medals did Sweden win at the 2024 Summer Olympics?”")))
    // No automatic model calls. The existing free-only guarded interpreter
    // remains optional, with a second explicit confirmation of its intent.
    if(getLocale()==='sv'&&api.aiEnabled&&!/^(och|and|what about|hur ar det med)\b/.test(fold(question))&&question.length<=220&&!/[<>\u0000-\u001f]/u.test(question)){
     const tryAI=element('button',tr('Försök tolka frågan',"Try interpreting the question"));tryAI.type='button';output.append(tryAI)
     tryAI.onclick=async()=>{
      if(id!==token)return;tryAI.disabled=true;controller=new AbortController();submit.disabled=true;cancel.hidden=false;form.setAttribute('aria-busy','true');paint(message('loading',tr('Tolkar frågan…',"Interpreting the question…")))
      try{
       const requested=await requestIntent(question,controller.signal);if(id!==token)return
       const answer=requested.intent
       if(answer){
        output.replaceChildren(element('p',tr('Tolka frågan så här? ',"Interpret the question like this? ")+describe(answer)))
        const yes=element('button',tr('Ja, sök',"Yes, search"));yes.type='button';output.append(yes)
        yes.onclick=async()=>{if(id!==token)return;yes.disabled=true;controller=new AbortController();submit.disabled=true;cancel.hidden=false;form.setAttribute('aria-busy','true');paint(message('loading',tr('Söker i OS-arkivet…',"Searching the Olympic archive…")));try{await compute(answer,id)}catch{if(id===token)paint(message('error',tr('Arkivet kunde inte läsas in. Försök igen.',"The archive could not be loaded. Try again.")))}finally{if(id===token){controller=null;submit.disabled=false;cancel.hidden=true;form.removeAttribute('aria-busy')}}}
       }else paint(message('clarify',requested.category==='quota_limit'?tr('Frågetolkningen har nått sin gräns. Prova att ange år, gren och herrar/damer.',"The question interpreter has reached its limit. Try specifying the year, event and men's/women's category."):tr('Jag kunde inte tolka frågan säkert. Prova att ange år, gren och herrar/damer.',"I could not interpret the question safely. Try specifying the year, event and men's/women's category.")))
      }catch{if(id===token)paint(message('clarify',tr('Frågetolkningen är tillfälligt otillgänglig.',"The question interpreter is temporarily unavailable.")))}
      finally{if(id===token){controller=null;submit.disabled=false;cancel.hidden=true;form.removeAttribute('aria-busy')}}
     }
    }
   } else await compute(q,id,/^(och|and|what about|hur ar det med)\b/.test(fold(question))?previousSelections:{})
  }catch{if(id===token)paint(message('error',tr('Arkivet kunde inte läsas in. Försök igen.',"The archive could not be loaded. Try again.")))}
  finally{if(id===token){controller=null;submit.disabled=false;cancel.hidden=true;form.removeAttribute('aria-busy')}}
 }
 cancel.onclick=()=>{stop();paint(message('cancel',tr('Sökningen avbröts.',"Search cancelled.")));input.focus()}
 form.addEventListener('submit',ask)
 const home=host.closest('#home');if(home)new MutationObserver(()=>{if(home.hidden){lastConfirmed=null;lastSelections={};stop()}}).observe(home,{attributes:true,attributeFilter:['hidden']})
}
