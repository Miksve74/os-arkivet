import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const css=readFileSync(new URL('../public/media-page.css',import.meta.url),'utf8');
const js=readFileSync(new URL('../public/media-page.mjs',import.meta.url),'utf8');
function rule(selector){
 const escaped=selector.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
 const match=css.match(new RegExp(escaped+'\\s*\\{([^}]*)\\}'));assert(match,selector);
 return new Map(match[1].split(';').filter(Boolean).map(d=>{const i=d.indexOf(':');return [d.slice(0,i).trim(),d.slice(i+1).trim()]}));
}
const grid=rule('#media-page .media-filters');assert.equal(grid.get('display'),'grid');assert.equal(grid.get('align-items'),'end');assert.equal(grid.get('grid-template-columns'),'minmax(0,1.7fr) repeat(3,minmax(0,1fr)) auto');
const box=rule('#media-page .media-filters :is(input,select)');
for(const property of ['height','min-height','max-height'])assert.equal(box.get(property),'44px');assert.equal(box.get('margin'),'0');assert.equal(box.get('min-width'),'0');assert.equal(box.get('width'),'100%');assert.equal(box.get('box-sizing'),'border-box');assert.equal(box.get('font'),'400 16px/1.2 Arial,sans-serif');
const reset=rule('#media-page .media-filters .media-reset');assert.equal(reset.get('height'),'44px');assert.equal(reset.get('margin'),'0');assert.equal(reset.get('align-self'),'end');assert.equal(reset.get('align-items'),'center');
assert.match(css,/@media\(max-width:950px\)\{#media-page \.media-filters\{grid-template-columns:repeat\(3,minmax\(0,1fr\)\) auto\}#media-page \.media-filters input\{grid-column:1\/-1\}\}/);
assert.match(css,/@media\(max-width:650px\)\{#media-page \.media-filters\{grid-template-columns:repeat\(2,minmax\(0,1fr\)\)\}/);
assert.match(js,/filters\.append\(search\)[\s\S]+const year=makeSelect[\s\S]+const sport=makeSelect[\s\S]+const athlete=makeSelect[\s\S]+filters\.append\(reset\)/);
assert.match(js,/search\.oninput=render/);assert.match(js,/reset\.onclick=\(\)=>\{search\.value=year\.value=sport\.value=athlete\.value='';tabs\.firstElementChild\.click\(\)\}/);
console.log('PASS Media filter equal 44px geometry, zero inherited margin, desktop/tablet/mobile grids, preserved search/reset/selection');
