import assert from 'node:assert/strict'
import {decorateMedalRow} from '../public/medal-headings.mjs'
// Deliberately small DOM contract double: test preservation of actual button
// identity, listener, original label, state and redraw behavior without a browser.
class El{
 constructor(tag,text=''){this.tagName=tag.toUpperCase();this.dataset={};this.attributes=new Map();this.children=[];this.parent=null;this._text=text;this.ownerDocument=doc}
 get textContent(){return this._text+this.children.map(c=>c.textContent).join('')}
 set textContent(x){this._text=x;this.children=[]}
 get childNodes(){if(this._text){let t=new El('#text',this._text);t.parent=this;this.children.unshift(t);this._text=''}return this.children.slice()}
 append(...nodes){for(const n of nodes){if(n.parent)n.parent.children=n.parent.children.filter(c=>c!==n);n.parent=this;this.children.push(n)}}
 get title(){return this.getAttribute('title')||''}
 set title(v){this.setAttribute('title',v)}
 getAttribute(n){return this.attributes.get(n)??null}
 setAttribute(n,v){this.attributes.set(n,v)}
 hasAttribute(n){return this.attributes.has(n)}
 querySelector(s){
  if(s==='button')return this.children.find(x=>x.tagName==='BUTTON')||null
  if(s===':scope > .medal-heading-art')return this.children.find(x=>x.className?.split(' ').includes('medal-heading-art'))||null
  throw Error(s)
 }
}
const doc={createElement:tag=>new El(tag)}
const th=(text,button=false)=>{const a=new El('th',button?'':text);if(button)a.append(new El('button',text));return a}
const gold=th('🥇 ↑',true),silver=th('Silver',true),bronze=th('Brons',true),total=th('Totalt',true),name=th('Idrottare',true)
const row={cells:[name,gold,silver,bronze,total]}
gold.setAttribute('aria-sort','ascending')
let count=0;const actualButton=gold.querySelector('button');actualButton.onclick=()=>count++
actualButton.dataset.sort='g';actualButton.title='Sortera efter Guld'
decorateMedalRow(row)
assert.equal(gold.querySelector('button'),actualButton)
assert.equal(actualButton.title,'Sortera efter Guld')
assert.equal(actualButton.getAttribute('aria-label'),'Guld')
assert.equal(gold.getAttribute('aria-sort'),'ascending')
assert.equal(actualButton.textContent,'🥇 ↑')
actualButton.onclick();assert.equal(count,1)
for(const [cell,kind] of [[gold,'gold'],[silver,'silver'],[bronze,'bronze'],[total,'total']]){
 assert.equal(cell.dataset.medalColumn,kind)
 const art=cell.querySelector('button').querySelector(':scope > .medal-heading-art')
 assert(art);assert.equal(art.getAttribute('aria-hidden'),'true')
 assert.equal(art.children.length,kind==='total'?3:1)
}
assert.deepEqual(total.querySelector('button').querySelector(':scope > .medal-heading-art').children.map(c=>c.className),['medal-heading-piece medal-heading-piece-silver','medal-heading-piece medal-heading-piece-bronze','medal-heading-piece medal-heading-piece-gold'])
assert.equal(name.dataset.medalColumn,undefined)
decorateMedalRow(row);assert.equal(actualButton.children.length,2)
const nonSort=th('Guld'),ordinary=th('Totalt'),history={cells:[th('OS-år'),nonSort,th('Silver'),th('Brons'),ordinary]}
decorateMedalRow(history);assert.equal(nonSort.querySelector('button'),null);assert.equal(ordinary.dataset.medalColumn,'total')
nonSort.textContent='Guld';decorateMedalRow(history);assert(nonSort.querySelector(':scope > .medal-heading-art'))
const unrelated={cells:[th('Land'),th('Totalt')]};decorateMedalRow(unrelated);assert.equal(unrelated.cells[1].dataset.medalColumn,undefined)
const iconOnly=th('');iconOnly.title='Brons';decorateMedalRow({cells:[th('Gren'),iconOnly]});assert.equal(iconOnly.dataset.medalColumn,'bronze')
console.log('MEDAL HEADING REGRESSIONS PASS: retained button/events, labels, sort state, three-medal order, static headers, redraws and non-medal totals')
