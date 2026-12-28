import {parseQuestion,validateIntent,hostClarification,answerArchive,answerWinner,reviewedWinnerName} from './ask-core.mjs?v=3'
const message=(status,message)=>({status,message,links:[]})
function element(tag,text){const e=document.createElement(tag);if(text)e.textContent=text;return e}
function describe(q){return [q.kind==='winner'?'Vinnare':q.kind==='bothSeasons'?'Medalj i både sommar- och vinter-OS':q.kind==='noGold'?'Länder utan OS-guld':q.kind==='rank'?'Flest '+(q.metric==='gold'?'guld':'medaljer'):q.kind==='edition'?'Spelfakta: '+q.metric:q.kind==='compare'?'Jämförelse':'Medaljer',q.person,q.other,q.year,q.season==='Winter'?'vinter-OS':q.season==='Summer'?'sommar-OS':null,q.country,q.sport,q.event,q.sex==='F'?'damer':q.sex==='M'?'herrar':null].filter(Boolean).join(' · ')}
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
 let token=0,controller=null,reviewedNames=null
 function stop(){token++;controller?.abort();controller=null;submit.disabled=false;cancel.hidden=true;form.removeAttribute('aria-busy')}
 function paint(r){output.replaceChildren();output.hidden=false;const p=element('p',r.message);p.className='ask-answer-text';output.append(p);for(const l of r.links||[]){if(typeof l.href!=='string'||!l.href.startsWith('?'))continue;const a=element('a',l.label+' →');a.href=l.href;output.append(a)}}
 async function compute(q,id){
  if(q.kind==='winner'){
   // Reviewed name evidence remains lazy; never fetch the archive for a winner.
   const signal=controller.signal
   const names=reviewedNames?Promise.resolve(reviewedNames):fetch('./athlete-name-patches.json',{cache:'no-store',signal}).then(r=>r.ok?r.json():null).then(rows=>{if(Array.isArray(rows)&&rows.length<=30000){reviewedNames=rows;return rows}return []}).catch(()=>[])
   const [rows,patches]=await Promise.all([api.results(q,signal),names])
   if(id!==token)return
   paint(answerWinner(q,rows,(r,d)=>reviewedWinnerName(r,d,patches,api.preferredName)))
  }else {
   const data=await api.archive()
   if(id!==token)return
   paint(answerArchive(q,data))
  }
 }
 async function ask(e){
  e.preventDefault();stop();
  const question=input.value.trim();if(!question)return
  const id=token;controller=new AbortController();submit.disabled=true;cancel.hidden=false;form.setAttribute('aria-busy','true');paint(message('loading','Söker i OS-arkivet…'))
  try{
   const conflict=hostClarification(question);if(conflict){paint(message('clarify',conflict));return}
   let q=parseQuestion(question)
   if(!q){
    // Optional same-origin intent parser; no credentials; never displays model prose or calculates facts with it.
    if(api.aiEnabled&&question.length<=220&&!/[<>\u0000-\u001f]/u.test(question)){
     const requested=await requestIntent(question,controller.signal)
     if(id!==token)return
     const answer=requested.intent
     if(answer){
      output.replaceChildren(element('p','Tolka frågan så här? '+describe(answer)))
      const yes=element('button','Ja, sök');yes.type='button';output.append(yes)
      yes.onclick=async()=>{if(id!==token)return;yes.disabled=true;controller=new AbortController();submit.disabled=true;cancel.hidden=false;form.setAttribute('aria-busy','true');paint(message('loading','Söker i OS-arkivet…'));try{await compute(answer,id)}catch{if(id===token)paint(message('error','Arkivet kunde inte läsas in. Försök igen.'))}finally{if(id===token)stop()}}
      return
     }
     if(requested.category==='quota_limit'||requested.category==='unavailable'){paint(message('clarify',requested.category==='quota_limit'?'Frågetolkningen har nått sin gräns. Prova att ange år, gren och herrar/damer.':'Frågetolkningen är tillfälligt otillgänglig. Prova att ange år, gren och herrar/damer.'));return}
    }
    paint(message('clarify','Prova en fråga om en vinnare, medaljrekord, två idrottare eller deltagarantal. Ange år, gren och herrar/damer när det behövs.'))
   } else await compute(q,id)
  }catch{if(id===token)paint(message('error','Arkivet kunde inte läsas in. Försök igen.'))}
  finally{if(id===token){controller=null;submit.disabled=false;cancel.hidden=true;form.removeAttribute('aria-busy')}}
 }
 cancel.onclick=()=>{stop();paint(message('cancel','Sökningen avbröts.'));input.focus()}
 form.addEventListener('submit',ask)
 const home=host.closest('#home');if(home)new MutationObserver(()=>{if(home.hidden)stop()}).observe(home,{attributes:true,attributeFilter:['hidden']})
}
