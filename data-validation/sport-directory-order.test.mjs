import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {decorateSport} from '../public/sport-cards.mjs';
import {setLocale,getFormatLocale} from '../public/i18n.mjs';
import {sportLabel} from '../public/locale-labels.mjs';

const html=readFileSync('public/index.html','utf8');
const start=html.indexOf('function sportDirectoryEntries('),end=html.indexOf('function renderSportPage(){',start);
assert(start>=0&&end>start);
const sv={Archery:'Bågskytte',Athletics:'Friidrott','Alpine Skiing':'Alpint',Alpinism:'Alpinism','Table Tennis':'Bordtennis','Ski Jumping':'Backhoppning',Wrestling:'Brottning','Art Competitions':'Konsttävlingar','Water Polo':'Vattenpolo','Equestrianism':'Ridsport','Fencing':'Fäktning'};
const rows=Object.entries(sv).map(([k])=>[k,{rawKey:k}]);const norm=s=>s.normalize('NFD').replace(/\p{M}/gu,'').toLowerCase();
const t=s=>sv[s]??s,display=s=>sportLabel(s,t(s));
const order=new Function('window','norm','t','osDisplaySport',html.slice(start,end)+';return sportDirectoryEntries')({osLocaleUi:{getFormatLocale}},norm,t,display);
for(const [locale,expected] of [
 ['en',['Alpine Skiing','Alpinism','Archery','Art Competitions','Athletics','Equestrianism','Fencing','Ski Jumping','Table Tennis','Water Polo','Wrestling']],
 ['sv',['Alpinism','Alpine Skiing','Ski Jumping','Table Tennis','Wrestling','Archery','Athletics','Fencing','Art Competitions','Equestrianism','Water Polo']]
]){
 setLocale(locale,{reload:false});
 const result=order(rows,'');assert.deepEqual(result.map(r=>r[0]),expected);
 for(const row of result)assert(rows.includes(row),'identifiers/entries must not be rewritten');
 assert.deepEqual(order(rows,'bag').map(r=>r[0]),['Archery']);assert.deepEqual(order(rows,'archer').map(r=>r[0]),['Archery']);
 assert.deepEqual(order(rows,'ski jump').map(r=>r[0]),['Ski Jumping']);
}
assert(!html.includes('class="sportArrow"'));
assert(html.includes('b.onclick=()=>chooseSport(b.dataset.sport)'));
assert(html.includes("d.editions.size===1?' Game':' Games'"));

class Element{
 constructor(tag){this.tagName=tag;this.children=[];this.dataset={};this.attributes={};this.className='';this.textContent='';this.classList={add(){}}}
 setAttribute(k,v){this.attributes[k]=v}
 append(...c){this.children.push(...c)}
 replaceChildren(...c){this.children=c}
 querySelector(sel){return this.children.find(x=>x.tagName===sel||x.className===sel.slice(1))||null}
}
globalThis.document={createElement:tag=>new Element(tag)};
const tile=new Element('button');tile.dataset.sport='Ski Jumping';const name=new Element('strong');name.textContent='Ski jumping';const small=new Element('small');small.textContent='1924–2026 · 25 Games';tile.append(name,small);setLocale('en',{reload:false});decorateSport(tile,[{season:'Winter'}],()=> '');
assert.equal(tile.children.length,2);assert.equal(tile.children[1].children.length,1);assert.equal(tile.children[1].children[0].children[0].textContent,'Ski jumping');assert.equal(tile.attributes['aria-label'],'Ski jumping, Winter Olympics, 1924–2026 · 25 Games');assert.equal(tile.dataset.sport,'Ski Jumping');
console.log('PASS sport directory visible-label A-Z/Swedish collation, both-language search, stable archive keys, arrow-free accessible cards');
