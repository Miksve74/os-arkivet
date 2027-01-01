import assert from 'node:assert/strict';
import {sportParticipationPeriods,decorateSport} from '../public/sport-cards.mjs';
import {setLocale} from '../public/i18n.mjs';
const e=(season,years)=>years.map(year=>({year:String(year),season}));
const summer=[1896,1900,1904,1908,1912,1920,1924,1928,1932,1936,1948,1952,1956,1960,1964,1968,1972,1976,1980,1984,1988,1992,1996,2000,2004,2008,2012,2016,2020,2024];
const winter=[1924,1928,1932,1936,1948,1952,1956,1960,1964,1968,1972,1976,1980,1984,1988,1992,1994,1998,2002,2006,2010,2014,2018,2022,2026];
const check=(sport,games,expected)=>assert.equal(sportParticipationPeriods(sport,games),expected,sport);
const curling=e('Winter',[1924,1998,2002,2006,2010,2014,2018,2022,2026]);
check('Curling',curling,'1924 · 1998–');
check('Skeleton',e('Winter',[1928,1948,2002,2006,2010,2014,2018,2022,2026]),'1928 · 1948 · 2002–');
check('Alpine Skiing',e('Winter',winter.slice(3)),'1936–'); // 1940/1944 were cancelled.
check('Athletics',e('Summer',[...summer,1906]),'1896–'); // Intercalated games don't create an extra expected slot.
check('Water Polo',e('Summer',summer.slice(1)),'1900–');
check('Archery',e('Summer',[1900,1904,1908,1920,...summer.filter(y=>y>=1972)]),'1900–1908 · 1920 · 1972–');
check('Golf',e('Summer',[1900,1904,2016,2020,2024]),'1900–1904 · 2016–');
check('Figure Skating',[...e('Summer',[1908,1920]),...e('Winter',winter)],'1908 · 1920–');
check('Ice Hockey',[...e('Summer',[1920]),...e('Winter',winter)],'1920–');
check('Alpinism',[...e('Winter',[1924]),...e('Summer',[1932,1936])],'1924 · 1932–1936');
check('Nordic Combined',e('Winter',winter),'1924–2026'); // removed from Alpes 2030.
check('Ski Mountaineering',e('Winter',[2026]),'2026–'); // confirmed Alpes 2030.
check('Breaking',e('Summer',[2024]),'2024'); // absent LA28.
check('Baseball',e('Summer',[1992,1996,2000,2004,2008,2020]),'1992–2008 · 2020'); // returns in 2028, not continuous.
check('Cricket',e('Summer',[1900]),'1900'); // future return is not a completed participation.
check('Lacrosse',e('Summer',[1904,1908]),'1904–1908');
check('Polo',e('Summer',[1900,1908,1920,1924,1936]),'1900 · 1908 · 1920–1924 · 1936');
check('Unreviewed future',e('Summer',[2024]),'2024');
check('Curling',[...curling].reverse(),'1924 · 1998–'); // input order and original data preserved.
assert.equal(curling.length,9);

class Element{constructor(tag){this.tagName=tag;this.children=[];this.dataset={};this.attributes={};this.className='';this.textContent='';this.classList={add(){}}}setAttribute(k,v){this.attributes[k]=v}append(...c){this.children.push(...c)}replaceChildren(...c){this.children=c}querySelector(sel){return this.children.find(x=>x.tagName===sel||x.className===sel.slice(1))||null}}
globalThis.document={createElement:tag=>new Element(tag)};
for(const [locale,expected] of [['sv','9 OS'],['en','9 Games']]){
 setLocale(locale,{reload:false});const tile=new Element('button');tile.dataset.sport='Curling';const name=new Element('strong');name.textContent='Curling';tile.append(name,new Element('small'));decorateSport(tile,curling,()=> '');
 const copy=tile.children[1].children[0];assert.equal(copy.children.length,3);assert.equal(copy.children[1].className,'os-sport-period');assert.equal(copy.children[1].textContent,'1924 · 1998–');assert.equal(copy.children[2].className,'os-sport-games');assert.equal(copy.children[2].textContent,expected);
 assert(tile.attributes['aria-label'].includes(expected));assert.equal(tile.dataset.sport,'Curling');
}
console.log('PASS actual sport runs, cancellation/1906 and season transitions, confirmed open ends, closed historical/returning sports, separate localized game count and exact archive keys');
