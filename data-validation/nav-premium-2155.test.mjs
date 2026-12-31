import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {mountGameDirectory} from '../public/game-cards.mjs';
import {setLocale} from '../public/i18n.mjs';
class Element{constructor(t){this.tagName=t;this.children=[];this.dataset={};this.hidden=false;this.attributes={};this.value='';this.textContent='';this.placeholder=''}append(...n){this.children.push(...n)}replaceChildren(...n){this.children=n}before(n){this.preceding=n}setAttribute(k,v){this.attributes[k]=v}}
const flush=()=>new Promise(r=>queueMicrotask(r));
for(const [locale,full,game,country] of [['sv','Sök namn, sport, land eller år','Sök värdstad eller år','Sök land'],['en','Search name, sport, country or year','Search host city or year','Search countries']]){
 setLocale(locale,{reload:false});let event,mode='games';globalThis.document={createElement:t=>new Element(t),body:{addEventListener(n,f){assert.equal(n,'os-reset');event=f}}};const main=new Element('main'),search=new Element('input');search.placeholder=full;
 const wrap=new Element('div'),season=new Element('select'),results=new Element('div'),future=new Element('div'),count=new Element('p'),more=new Element('button');
 mountGameDirectory({main,search,searchWrap:wrap,season,results,future,count,more,getGames:()=>[],upcoming:()=>[],city:()=>'',isCancelled:()=>false,open(){},getMode:()=>mode,render(){},ready:Promise.resolve()});await flush();
 assert.equal(search.placeholder,game);mode='nations';search.placeholder=country;event();await flush();assert.equal(search.placeholder,country,'game directory must not overwrite country-scoped placeholder');
 mode='games';event();await flush();assert.equal(search.placeholder,game);mode='people';event();await flush();assert.equal(search.placeholder,full,'restore general search only if Games owned it');
}
const src=readFileSync('public/premium.js','utf8');assert(src.includes("countrySearchLabel=tr('Sök land','Search countries')"));assert(src.includes("tr(\"Sök i hela arkivet\",\"Search the entire archive\")"));assert.match(src,/#section-nav :is\(button,a\)\[aria-current=page\]\{background:#0c1c30;color:#fff;text-decoration:none;box-shadow:none\}/);
for(const [file,reg] of [['public/game-cards.css',/os-game-seasons button\[aria-pressed=true\]\{background:#0c1c30;color:#fff/],['public/media-page.css',/media-tabs button\[aria-pressed=true\]\{background:#0c1c30;color:white/],['public/olympic.css',/background:#0c1c30;color:#fff;border-color:#0c1c30/],['public/heritage.css',/odd-view-nav button\[aria-pressed=true\]:hover\{background:#0c1c30;color:#fff/]])assert.match(readFileSync(file,'utf8'),reg);
assert.match(readFileSync('public/navigation.css','utf8'),/nav3-country-directory #sectionTop\{border-top:0/);
console.log('PASS premium navy active tabs across main/context/directory/media/statistics/history, country-filter ownership in Swedish and English, unchanged global search.');
