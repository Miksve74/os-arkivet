import {getLocale,initLocale} from './i18n.mjs';

// The underlying encyclopaedia retains its authored Swedish text, medal
// classification, source identifiers and stable bookmark keys. English is a
// display layer loaded only when the user has selected English.
export function heritageTranslator(dictionary){
 const direct=s=>Object.prototype.hasOwnProperty.call(dictionary,s)?dictionary[s]:null;
 const rules=[
  [/^(\d+) av (\d+) artiklar( · Prova att rensa filtren\.)?$/u,(m)=>m[1]+' of '+m[2]+' articles'+(m[3]?' · Try clearing the filters.':'')],
  [/^(\d+) av (\d+) artiklar · OS (\d{4})$/u,m=>m[1]+' of '+m[2]+' articles · Games '+m[3]],
  [/^(\d+) artiklar$/u,m=>m[1]+' articles'],
  [/^(\d+) grenar$/u,m=>m[1]+' events'],
  [/^(\d+) medaljresultat$/u,m=>m[1]+' medal results'],
  [/^(\d+) svenska idrottsmedaljresultat$/u,m=>m[1]+' Swedish sports medal results'],
  [/^(\d+) blandlagsresultat$/u,m=>m[1]+' mixed-team results'],
  [/^(\d+) konstmedaljer i urval$/u,m=>m[1]+' art medals in this selection'],
  [/^Blandlag: (\d+)$/u,m=>'Mixed teams: '+m[1]],
  [/^Konst \(urval\): (\d+)$/u,m=>'Art (selection): '+m[1]],
  [/^Bild (\d+) av (\d+)$/u,m=>'Image '+m[1]+' of '+m[2]],
  [/^(\d+) av (\d+)$/u,m=>m[1]+' of '+m[2]],
  [/^Förekom (\d{4})$/u,m=>'Featured in '+m[1]],
  [/^Bildgalleri: (.+)$/u,m=>'Image gallery: '+(direct(m[1])??m[1])],
  [/^(?:Spara|Ta bort bokmärke för) (.+)$/u,m=>(m[0].startsWith('Spara')?'Save ':'Remove bookmark for ')+(direct(m[1])??m[1])],
  [/^(\d+) verifierade gren-\/årslistor · (\d+) deltagarposter utan verifierad slutplacering\.$/u,m=>m[1]+' verified event/year result lists · '+m[2]+' participation records without a verified final placing.'],
  [/^(\d+) korrigerade deltagarposter från huvudarkivet\. Verifierade slutplaceringar saknas för denna artikel\.$/u,m=>m[1]+' corrected participation records from the main archive. Verified final placings are unavailable for this article.'],
  [/^Källa: (.+)$/u,m=>'Source: '+m[1]],
  [/^OS: (.+)$/u,m=>'Games: '+m[1]],
  [/^(🥇 Guld|🥈 Silver|🥉 Brons) (\d+)$/u,m=>(direct(m[1])??m[1])+' '+m[2]],
 ];
 function key(s,compound=true){
  // Exact authored translations take precedence; preserve original tokens otherwise.
  const found=direct(s);if(found!==null)return found;
  for(const [re,f] of rules){const match=s.match(re);if(match)return f(match);}
  const counted=s.match(/^(.+) \((\d+)\)$/u);
  if(counted&&direct(counted[1])!==null)return direct(counted[1])+' ('+counted[2]+')';
  if(compound&&s.includes(' · ')){
   return s.split(' · ').map(part=>key(part,false)).join(' · ');
  }
  return s;
 }
 return value=>{
  const raw=String(value??''),trim=raw.trim();if(!trim)return raw;
  const translated=key(trim);
  return translated===trim?raw:raw.replace(trim,translated);
 };
}

export async function mountHeritageLocale(doc=document){
 const locale=initLocale();
 if(locale!=='en')return null; // no translation data or observer for Swedish visitors
 // The international edition contains the same historical data, but its
 // presentation is not Sweden-centric. Keep every authored section in SV.
 const swedenOnly=new Set(['Svensk och nordisk koppling','Sverige och medaljörer']);
 for(const heading of doc.querySelectorAll('#entries article .copy h3')){
  if(!swedenOnly.has(heading.textContent.trim()))continue;
  for(let n=heading;n&&(n===heading||n.tagName!=='H3');n=n.nextElementSibling){
   // Section bodies are the article's introductory paragraphs/lists only.
   // Preserve later historical tables, archive controls and sources.
   if(n!==heading&&['DETAILS','FIGURE','TABLE','H4'].includes(n.tagName))break;
   n.hidden=true;n.classList.add('heritage-sweden-only');
  }
 }
 const medalTab=doc.getElementById('oddSwedenView');if(medalTab){medalTab.hidden=true;medalTab.classList.add('heritage-sweden-only');}
 const {heritageEnglish}=await import('./heritage-en.mjs');
 const translate=heritageTranslator(heritageEnglish);
 const ignore=node=>!!node?.closest?.('script,style,textarea,.medal-heading-original,[data-no-translate]');
 const attrs=['alt','title','aria-label','placeholder'];
 const lastText=new WeakMap();
 function textNode(node){
  if(ignore(node.parentElement)||lastText.get(node)===node.nodeValue)return;
  const original=node.nodeValue,translated=translate(original);
  if(translated!==original)node.nodeValue=translated;
  lastText.set(node,translated);
 }
 function element(el){
  if(ignore(el))return;
  // Implicit option values must remain the original archive filter keys.
  if(el.tagName==='OPTION'&&!el.hasAttribute('value'))el.setAttribute('value',el.value);
  for(const attr of attrs)if(el.hasAttribute(attr)){
    const original=el.getAttribute(attr),translated=translate(original);
    if(translated!==original)el.setAttribute(attr,translated);
  }
  // The actual SVG placeholder is superseded by the original heritage-layout illustrations.
 }
 function scan(node){
  if(node.nodeType===3){textNode(node);return;}
  if(node.nodeType!==1||ignore(node))return;
  element(node);
  const walker=doc.createTreeWalker(node,NodeFilter.SHOW_ELEMENT|NodeFilter.SHOW_TEXT,{
   acceptNode:n=>ignore(n.nodeType===1?n:n.parentElement)?NodeFilter.FILTER_REJECT:NodeFilter.FILTER_ACCEPT
  });
  for(let n=walker.nextNode();n;n=walker.nextNode()){if(n.nodeType===1)element(n);else textNode(n);}
 }
 scan(doc.body);
 doc.title=translate(doc.title);
 const home=doc.querySelector('header a[href="./index.html"]');if(home)home.href='./index.html?lang=en';
 // Rebind presentation search/sorting, but keep canonical Swedish title, source
 // year text, medal snapshots, gallery keys and bookmark storage unchanged.
 window.oddApplyLocale?.(translate,'en-GB');
 let pending=false;const changed=new Set();
 const flush=()=>{pending=false;for(const node of changed)if(node.isConnected){if(node.nodeType===3)textNode(node);else scan(node);}changed.clear();};
 const observer=new MutationObserver(records=>{
  for(const r of records){
   if(r.type==='characterData'){changed.add(r.target);continue;}
   if(r.type==='attributes'){if(!ignore(r.target))element(r.target);continue;}
   for(const n of r.addedNodes)changed.add(n);
  }
  if(changed.size&&!pending){pending=true;queueMicrotask(flush);}
 });
 observer.observe(doc.body,{subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:attrs});
 // Localize a synchronous redraw triggered by oddApplyLocale before observation.
 scan(doc.body);
 doc.documentElement.dataset.heritageLocale='en';
 return observer;
}
