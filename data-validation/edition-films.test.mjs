import assert from 'node:assert/strict'
import {listEditionFilms,filmsForEdition,mountEditionFilms} from '../public/edition-films.mjs'
import {mediaEntries,filterMedia} from '../public/media-page.mjs'
const all=mediaEntries(),films=listEditionFilms()
assert(films.length>=5)
assert.equal(all.filter(x=>x.kind==='documentary').length,films.length)
assert.equal(new Set(films.map(f=>f.id)).size,films.length)
assert.deepEqual(filterMedia(all,{kind:'documentary'}),films)
for(const f of films){
 assert(filmsForEdition(f.editionId).some(x=>x.id===f.id))
 assert(filterMedia(all,{kind:'documentary',edition:f.edition}).some(x=>x.id===f.id))
 assert(!filterMedia(all,{kind:'clip'}).some(x=>x===f))
 assert.equal(f.type,'video')
 assert.match(f.id,/^[A-Za-z0-9_-]{11}$/)
}
const anchors={'1956-Summer':'EDA5BvvtDsM','1988-Winter':'Ddaw1TeQOfw','1992-Summer':'ck2jpaLoOMA','1994-Winter':'O7KofJh_bp4','2004-Summer':'gapat6kMlBU'}
for(const [id,video] of Object.entries(anchors))assert(filmsForEdition(id).some(x=>x.id===video),id)
assert(!filmsForEdition('1956-Equestrian').some(f=>f.id===anchors['1956-Summer']))
assert(!filmsForEdition('1992-Winter').some(f=>f.id===anchors['1992-Summer']))
assert.equal(filmsForEdition('9999-Winter').length,0)
// Minimal DOM verifies player stays lazy and is discarded on closure.
class Element {
 constructor(tag){this.tagName=tag;this.children=[];this.attributes={};this.isConnected=false}
 append(...nodes){for(const node of nodes){node.isConnected=true;this.children.push(node)}}
 setAttribute(k,v){this.attributes[k]=v}
 replaceChildren(...nodes){this.children=[];this.append(...nodes)}
 querySelector(){return null}
 focus(){}
 scrollIntoView(){}
}
const head=new Element('head')
globalThis.document={head,createElement:t=>new Element(t),getElementById:id=>head.children.find(n=>n.id===id)}
const host=new Element('div')
const ui=mountEditionFilms(host,'1994-Winter')
const section=host.children[0]
const [heading,grid,player]=section.children
assert.match(heading.textContent,/Dokumentärer/)
assert(player.hidden);assert.equal(player.children.length,0)
const button=grid.children[0];button.onclick()
assert.equal(button.attributes['aria-expanded'],'true');assert(!player.hidden)
const frame=player.children[1],url=new URL(frame.src)
assert.equal(url.origin,'https://www.youtube-nocookie.com');assert.equal(url.pathname,'/embed/'+anchors['1994-Winter'])
assert.equal(frame.allowFullscreen,true)
ui.close();assert(player.hidden);assert.equal(player.children.length,0);assert.equal(button.attributes['aria-expanded'],'false')
assert.equal(mountEditionFilms(new Element('div'),'9999-Summer'),null)
console.log('PASS edition films: shared catalog, precise edition scope, lazy iframe, closure cleanup')
