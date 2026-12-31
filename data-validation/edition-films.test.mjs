import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {getReplay} from '../public/result-page.mjs'
import {listEditionFilms,filmsForEdition,mountEditionFilms} from '../public/edition-films.mjs'
import {mediaEntries,filterMedia,sortDocumentaries,documentaryYear,mountMedia} from '../public/media-page.mjs'
const all=mediaEntries(),films=listEditionFilms()
assert(films.length>=10)
assert.equal(all.filter(x=>x.kind==='documentary').length,films.length)
assert.equal(new Set(films.map(f=>f.id)).size,films.length)
assert.deepEqual(filterMedia(all,{kind:'documentary'}),sortDocumentaries(films))
for(const f of films){
 for(const id of f.editionIds)assert(filmsForEdition(id).some(x=>x.id===f.id))
 for(const label of f.editionLabels)assert(filterMedia(all,{kind:'documentary',edition:label}).some(x=>x.id===f.id))
 assert(!filterMedia(all,{kind:'clip'}).some(x=>x===f))
 assert.equal(f.type,'video')
 assert.match(f.id,/^[A-Za-z0-9_-]{11}$/)
}
const anchors={'1948-Winter':'WfaFnZ6sEnY','1964-Summer':'WHt0eAdCCns','1976-Winter':'ZgYdEHiz30E','1976-Summer':'ZgYdEHiz30E','2000-Summer':'7xHMsL6sSLQ','2006-Winter':'nUs1NMiO_sU','1956-Summer':'EDA5BvvtDsM','1988-Winter':'Ddaw1TeQOfw','1992-Summer':'ck2jpaLoOMA','1994-Winter':'O7KofJh_bp4','2004-Summer':'gapat6kMlBU'}
for(const [id,video] of Object.entries(anchors))assert(filmsForEdition(id).some(x=>x.id===video),id)
assert(!filmsForEdition('1956-Equestrian').some(f=>f.id===anchors['1956-Summer']))
assert(!filmsForEdition('1992-Winter').some(f=>f.id===anchors['1992-Summer']))
assert.equal(filmsForEdition('9999-Winter').length,0)
const both=films.find(f=>f.id==='ZgYdEHiz30E');assert.deepEqual(both.editionIds,['1976-Summer','1976-Winter']);assert.deepEqual(both.editionLabels,['Montréal 1976','Innsbruck 1976']);assert.equal(all.filter(f=>f.id===both.id).length,1);assert.equal(filterMedia(all,{kind:'documentary',edition:'Montréal 1976'}).find(f=>f.id===both.id)?.id,both.id);assert.equal(filterMedia(all,{kind:'documentary',edition:'Innsbruck 1976'}).find(f=>f.id===both.id)?.id,both.id);assert.equal(filterMedia(all,{kind:'documentary',edition:'S:t Moritz 1948'}).find(f=>f.id===anchors['1948-Winter'])?.id,anchors['1948-Winter']);
const turinClip=all.find(f=>f.kind==='clip'&&f.id==='nUs1NMiO_sU');assert(turinClip.start>0&&turinClip.end>turinClip.start);assert(films.some(f=>f.id===turinClip.id&&f.start===0));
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

// Media documentary ordering, including dual-edition cross-year records and stable ties.
const fixture=[{id:'unknown',year:null},{id:'old',year:1932},{id:'part1',year:2008},{id:'multi',year:1932,editionIds:['1932-Winter','1980-Winter']},{id:'part2',year:2008},{id:'invalid',year:'n/a'},{id:'new',editionId:'2024-Summer'}]
assert.deepEqual(sortDocumentaries(fixture).map(f=>f.id),['new','part1','part2','multi','old','unknown','invalid'])
assert.deepEqual(fixture.map(f=>f.id),['unknown','old','part1','multi','part2','invalid','new'])
assert.equal(documentaryYear(fixture[3]),1980)
assert.equal(documentaryYear({year:2026,editionIds:['1932-Winter','1980-Winter']}),1980)
assert.equal(documentaryYear(films.find(f=>f.id==='a2Nn1oYeJ3g')),1980)
const sorted=filterMedia(all,{kind:'documentary'})
assert(sorted.every((f,i)=>i===0||documentaryYear(sorted[i-1])>=documentaryYear(f)))
assert.deepEqual(sorted.filter(f=>f.year===1948).map(f=>f.id),films.filter(f=>f.year===1948).map(f=>f.id))
// Exercise the actual Media component's Documentary tab rendering with the same DOM contract.
class MediaElement extends Element {
 constructor(tag){super(tag);this.dataset={};this.value='';this.listeners={}}
 addEventListener(name,fn){this.listeners[name]=fn}
 get firstElementChild(){return this.children[0]}
 append(...nodes){for(const node of nodes)node.tagName==='#fragment'?super.append(...node.children):super.append(node)}
 click(){this.onclick?.()}
}
const mediaHead=new MediaElement('head');globalThis.document={head:mediaHead,createElement:t=>new MediaElement(t),createDocumentFragment:()=>new MediaElement('#fragment'),getElementById:id=>mediaHead.children.find(n=>n.id===id)}
const mediaHost=new MediaElement('main');mountMedia(mediaHost,{home(){},sportLabel:v=>v,profile(){},event(){},game(){}})
const mediaContent=mediaHost.children[1],tabs=mediaContent.children[0].children[0],gridMedia=mediaContent.children[3];tabs.children.find(t=>t.dataset.kind==='documentary').click();
const titles=()=>gridMedia.children.map(c=>c.children[0].children[1].children[1].textContent)
assert.deepEqual(titles(),sorted.map(f=>f.title))
assert.equal(mediaContent.children[2].textContent,sorted.length+' inslag')
const select=mediaContent.children[1].children[1].children[1];select.value='Lake Placid 1980';select.onchange();
assert.deepEqual(titles(),filterMedia(sorted,{kind:'documentary',edition:'Lake Placid 1980'}).map(f=>f.title))
assert(titles().length>0)
console.log('PASS Media documentary descending Olympic year, multi-edition latest, stable ties, unknown last, actual tab card render and edition filtering')

const approvedEditionFilms = [
  ['1964-Winter','hU6EG3sC3VU'],['1984-Winter','SIH9sQrrsJ0'],['1972-Summer','sqn4_FNiC9s'],
  ['1984-Summer','1eBKsE3ahZI'],['1972-Summer','TyXhi5I-TWs'],['1994-Winter','EfBvv9onC2M'],['1996-Summer','FTa8s2ht7kw']
]
for (const [editionId,id] of approvedEditionFilms) {
 const film=films.find(f=>f.id===id)
 assert.deepEqual(film.editionIds,[editionId]);assert.equal(film.start,0)
 assert.equal(all.filter(f=>f.id===id).length,1)
 assert.equal(filmsForEdition(editionId).filter(f=>f.id===id).length,1)
 assert(filterMedia(all,{kind:'documentary',edition:film.edition}).some(f=>f.id===id))
}
const approvedRaceClips = [
 [1968,'Athletics',"Athletics Men's 1,500 metres",'kYzvUhVS-iw','58429'],
 [1972,'Swimming',"Swimming Men's 200 metres Butterfly",'IF3kIvu7PZM','113912'],
 [2004,'Athletics',"Athletics Women's Pole Vault",'GVdOB4nA7eI','52554'],
 [2012,'Gymnastics',"Gymnastics Men's Individual All-Around",'eeNy8Yn5MLI','123056']
]
for(const [year,sport,event,id,athleteId] of approvedRaceClips){
 const clip=all.find(f=>f.id===id)
 assert.equal(clip.kind,'clip');assert.equal(clip.start,0);assert.equal(clip.athleteId,athleteId)
 assert.equal(getReplay({year,season:'Summer',sport,event}).id,id)
 assert.equal(getReplay({year,season:'Winter',sport,event}),undefined)
 assert.equal(all.filter(f=>f.id===id).length,1)
 assert(filterMedia(all,{kind:'clip',athlete:athleteId}).some(f=>f.id===id))
 const result=JSON.parse(readFileSync(new URL('../public/results/'+year+'-summer-'+sport.toLowerCase()+'-v1.json',import.meta.url)))
 assert(result.events.find(e=>e.event===event).rows.some(r=>r.id===athleteId&&r.rank===1&&r.medal==='Gold'))
}
assert(!all.some(f=>f.id==='0kfdKo6qSDc'))
console.log('PASS eleven 25 Dec iPhone-approved videos, exact edition and gold-medalist event bindings, failed upload excluded')

const extraApprovedFilms=[
 ['1908-Summer','es5LLX1uSmk'],['1904-Summer','OcnW105Jww4'],['1948-Summer','kYxaTthAqVc'],
 ['1932-Winter','9h0RK6h7h5A'],['1924-Summer','IuNCR8REJQs'],['2010-Winter','RWFsB7irHXg'],
 ['2020-Summer','KrffI0HjlEE'],['2016-Summer','El1_ENLEmKA'],['1904-Summer','VlnsFOA4hEo']
]
for (const [editionId,id] of extraApprovedFilms){
 const film=films.find(f=>f.id===id)
 assert.deepEqual(film.editionIds,[editionId]);assert.equal(film.start,0)
 assert.equal(all.filter(f=>f.id===id).length,1);assert.equal(filmsForEdition(editionId).filter(f=>f.id===id).length,1)
 assert(filterMedia(all,{kind:'documentary',edition:film.edition}).some(f=>f.id===id))
}
const extraApprovedClips=[
 [1992,'Summer','Athletics',"Athletics Women's 10,000 metres",'qwPVaHzxnm4','122584'],
 [2004,'Summer','Athletics',"Athletics Men's 1,500 metres",'YTF-dde9j_o','31890'],
 [1992,'Summer','Badminton',"Badminton Men's Singles",'gXSGuj2Jnzg','16152'],
 [2012,'Summer','Swimming',"Swimming Men's 200 metres Butterfly",'LGMoYB8ORYo','67496'],
 [1994,'Winter','Short Track Speed Skating',"Short Track Speed Skating Men's 5,000 metres Relay",'FLjTNnaBHr8',null]
]
for(const [year,season,sport,event,id,athleteId] of extraApprovedClips){
 const clip=all.find(f=>f.id===id)
 assert.equal(clip.kind,'clip');assert.equal(clip.start,0);assert.equal(getReplay({year,season,sport,event}).id,id)
 assert.equal(getReplay({year,season:season==='Summer'?'Winter':'Summer',sport,event}),undefined)
 assert.equal(all.filter(f=>f.id===id).length,1)
 const result=JSON.parse(readFileSync(new URL('../public/results/'+year+'-'+season.toLowerCase()+'-'+sport.toLowerCase().replaceAll(' ','-')+'-v1.json',import.meta.url)))
 const rows=result.events.find(e=>e.event===event).rows
 if(athleteId){assert.equal(clip.athleteId,athleteId);assert(rows.some(r=>r.id===athleteId&&r.rank===1&&r.medal==='Gold'));assert(filterMedia(all,{kind:'clip',athlete:athleteId}).some(f=>f.id===id))}
 else{assert.equal(clip.athleteId,undefined);assert.equal(rows.filter(r=>r.noc==='ITA'&&r.rank===1&&r.medal==='Gold').length,4)}
}
assert(!all.some(f=>['0kfdKo6qSDc','zm7kASrwYIs','3IqE2KEqZJI'].includes(f.id)))
assert(filmsForEdition('1904-Summer').filter(f=>['OcnW105Jww4','VlnsFOA4hEo'].includes(f.id)).length===2)
console.log('PASS fourteen additional 25 Dec iPhone-approved videos, exact edition and race scope, held alternatives excluded')

const approved1932Film=films.find(f=>f.id==='3c4Z8cbcIiA')
assert.deepEqual(approved1932Film.editionIds,['1952-Summer'])
assert.equal(approved1932Film.start,0)
assert.equal(all.filter(f=>f.id==='3c4Z8cbcIiA').length,1)
assert(filmsForEdition('1952-Summer').some(f=>f.id==='3c4Z8cbcIiA'))
for(const [year,season,sport,event,id,athleteId] of [
 [1988,'Summer','Diving',"Diving Men's Springboard",'qP20D5vQsmM','71665'],
 [1952,'Summer','Athletics',"Athletics Women's 100 metres",'MlWPWTkP5Ug','53136'],
 [1998,'Winter','Figure Skating',"Figure Skating Women's Singles",'fOIqIXNbOoM','70400'],
 [1952,'Summer','Athletics',"Athletics Men's 5,000 metres",'TARoxICJUPE','134080'],
 [1952,'Summer','Athletics',"Athletics Men's 10,000 metres",'qINaVe0oyx0','134080']
]){
 const clip=getReplay({year,season,sport,event})
 assert.equal(clip.id,id);assert.equal(clip.athleteId,athleteId);assert.equal(clip.start,0)
 assert.equal(all.filter(f=>f.id===id).length,1)
 assert.equal(getReplay({year,season:season==='Summer'?'Winter':'Summer',sport,event}),undefined)
 const result=JSON.parse(readFileSync(new URL('../public/results/'+year+'-'+season.toLowerCase()+'-'+sport.toLowerCase().replaceAll(' ','-')+'-v1.json',import.meta.url)))
 assert(result.events.find(e=>e.event===event).rows.some(r=>r.id===athleteId&&r.rank===1&&r.medal==='Gold'))
 assert(filterMedia(all,{kind:'clip',athlete:athleteId}).some(f=>f.id===id))
}
// All six exact uploads were confirmed playing on 26 Dec 2026.
for(const [edition,id,sport,athleteId,golds] of [
 ['1980-Winter','gUF2ptVA-eE','Speed Skating','47192',5],
 ['1968-Winter','ue11XBp2l-M','Alpine Skiing','59745',3],
 ['2008-Summer','3o7I0FxFNeQ','Swimming','94406',8]
]){
 const f=films.find(f=>f.id===id);assert.deepEqual(f.editionIds,[edition]);assert.equal(f.start,0)
 assert.equal(all.filter(x=>x.id===id).length,1);assert(filmsForEdition(edition).some(x=>x.id===id))
 const result=JSON.parse(readFileSync(new URL('../public/results/'+edition.toLowerCase()+'-'+sport.toLowerCase().replaceAll(' ','-')+'-v1.json',import.meta.url)))
 assert.equal(result.events.filter(e=>e.rows.some(r=>r.id===athleteId&&r.rank===1&&r.medal==='Gold')).length,golds)
}
for(const [year,season,sport,event,id,athleteId,noc] of [
 [1992,'Winter','Luge',"Luge Men's Singles",'YBYtfiG_NXI','44574','GER'],
 [1968,'Winter','Figure Skating',"Figure Skating Women's Singles",'WAyJJgWcszk','35785','USA'],
 [1964,'Summer','Volleyball',"Volleyball Women's Volleyball",'coM7vkwh3js',undefined,'JPN']
]){
 const clip=getReplay({year,season,sport,event});assert.equal(clip.id,id);assert.equal(clip.athleteId,athleteId);assert.equal(clip.start,0)
 assert.equal(all.filter(f=>f.id===id).length,1)
 assert.equal(getReplay({year,season:season==='Summer'?'Winter':'Summer',sport,event}),undefined)
 const result=JSON.parse(readFileSync(new URL('../public/results/'+year+'-'+season.toLowerCase()+'-'+sport.toLowerCase().replaceAll(' ','-')+'-v1.json',import.meta.url)))
 const gold=result.events.find(e=>e.event===event).rows.filter(r=>r.noc===noc&&r.rank===1&&r.medal==='Gold')
 if(athleteId)assert(gold.some(r=>r.id===athleteId));else assert.equal(gold.length,12)
}
console.log('PASS six 26 Dec user-approved official videos, exact 3 films and 3 competition scopes; no duplicate IDs')
console.log('PASS five further 25 Dec iPhone-confirmed videos, exact medal rows and both distinct Helsinki Zátopek race scopes; six additional confirmations checked')

// Exact shared source withdrawn after six user playback failures and source-specific HTTP403.
// Keep all underlying results, the six women's replays and other editions independent.
assert(!all.some(x=>x.id==='po56zWBC0As'))
for(const event of ['Skiathlon (20 kilometres)','Sprint (Classical)','10 kilometres (Freestyle)','Relay (4 × 7.5 kilometres)','Team Sprint (Freestyle)','50 kilometres (Classical)']){
 const sport='Cross Country Skiing',year=2026,season='Winter'
 assert.equal(getReplay({year,season,sport,event:sport+' '+event+', Men'}),undefined)
 assert(getReplay({year,season,sport,event:sport+' '+event+', Women'}))
}
assert.equal(all.filter(x=>x.kind==='clip'&&x.year===2026&&x.sport==='Cross Country Skiing').length,6)
console.log('PASS withdrawn shared 2026 source; all six women XC clips preserved')


// Both exact uploads confirmed playing by Mikael on 27 Dec 2026 20:20:55 CET.
for(const [edition,id] of [['1972-Summer','QeooFT4PtnU'],['1994-Winter','5iws7ipjLHA']]){
 const f=films.find(x=>x.id===id);assert.deepEqual(f.editionIds,[edition]);assert.equal(f.start,0)
 assert.equal(all.filter(x=>x.id===id).length,1);assert.equal(f.kind,'documentary')
 assert(filmsForEdition(edition).some(x=>x.id===id))
 assert(filterMedia(all,{kind:'documentary',edition:f.edition}).some(x=>x.id===id))
 assert(!filterMedia(all,{kind:'clip'}).some(x=>x.id===id))
 const root=new Element('main'),ui=mountEditionFilms(root,edition)
 const [_,grid,player]=root.children[0].children
 const index=filmsForEdition(edition).findIndex(x=>x.id===id)
 assert(player.hidden);grid.children[index].onclick()
 assert.equal(new URL(player.children[1].src).pathname,'/embed/'+id)
 ui.close();assert(player.hidden);assert.equal(player.children.length,0)
 select.value=f.edition;select.onchange();assert(titles().includes(f.title))
}
assert(sorted.findIndex(f=>f.id==='5iws7ipjLHA')<sorted.findIndex(f=>f.id==='QeooFT4PtnU'))
const kossResults=JSON.parse(readFileSync(new URL('../public/results/1994-winter-speed-skating-v1.json',import.meta.url)))
const kossGolds=kossResults.events.flatMap(e=>e.rows.filter(r=>r.id==='63061'&&r.noc==='NOR'&&r.rank===1&&r.medal==='Gold').map(r=>[e.event,r.time]))
assert.deepEqual(new Map(kossGolds),new Map([["Speed Skating Men's 5,000 metres","6:34.96"],["Speed Skating Men's 1,500 metres","1:51.29"],["Speed Skating Men's 10,000 metres","13:30.55"]]))
const gym=JSON.parse(readFileSync(new URL('../public/results/1972-summer-gymnastics-v1.json',import.meta.url)))
for(const [name,id] of [['Balance Beam','62738'],['Floor Exercise','62738'],['Uneven Bars','53861'],['Horse Vault','53861']])assert(gym.events.find(e=>e.event==="Gymnastics Women's "+name).rows.some(r=>r.id===id&&r.rank===1&&r.medal==='Gold'))
console.log('PASS two 27 Dec owner-confirmed official films: shared Media and edition cards, lazy exact iframe, descending year and multi-event scope')

// Eleven exact user-confirmed shooting videos: Media and distinct certified result routes.
const shooterClips=[[2016,"Rio 2016","Shooting Men's Skeet","skytte-skeet-herrar","QsVI7rezz18","116968","Silver","102734","ITA"],[2016,"Rio 2016","Shooting Men's Free Pistol, 50 metres","skytte-fripistol-50-m-herrar","_dw9t4z36dM","54882","Gold","54882","KOR"],[2012,"London 2012","Shooting Men's Skeet","skytte-skeet-herrar","NSxCn5Zia7k","41120","Silver","45525","USA"],[2012,"London 2012","Shooting Women's Skeet","skytte-skeet-damer","vxmzpuO5rK0","100315","Gold","100315","USA"],[2012,"London 2012","Shooting Women's Air Rifle, 10 metres","skytte-luftgevar-10-m-damer","pIO4lU-sMts","132957","Gold","132957","CHN"],[2004,"Aten 2004","Shooting Men's Double Trap","skytte-dubbeltrap-herrar","Qdckqd_SLL0","2025","Gold","2025","UAE"],[2012,"London 2012","Shooting Men's Double Trap","skytte-dubbeltrap-herrar","BuiVFwhrV2c","24860","Silver","130876","GBR"],[2012,"London 2012","Shooting Men's Trap","skytte-trap-herrar","eePghcx_OIg","19407","Gold","19407","CRO"],[2012,"London 2012","Shooting Women's Trap","skytte-trap-damer","Gob6Yv_SSAY","102758","Gold","102758","ITA"],[2012,"London 2012","Shooting Men's Air Pistol, 10 metres","skytte-luftpistol-10-m-herrar","lqxXA6iQqpg","54882","Gold","54882","KOR"],[2008,"Peking 2008","Shooting Women's Air Rifle, 10 metres","skytte-luftgevar-10-m-damer","XRApM4lQ8pg","65144","Gold","65144","CZE"]]

const shootingOnly=filterMedia(all,{kind:'clip',sport:'Shooting'})
assert(!all.some(x=>x.id==='2iXqtZ8Q1ZQ'));assert.equal(getReplay({year:2004,season:'Summer',sport:'Shooting',event:"Shooting Women's Skeet"}),undefined)
assert.equal(shootingOnly.length,11)
assert.equal(new Set(shootingOnly.map(c=>c.id)).size,11)
assert(shootingOnly.every((c,i)=>!i||shootingOnly[i-1].year>=c.year))
for(const [year,edition,event,key,id,athleteId,medal,gold,noc] of shooterClips){
 const scope={year,season:'Summer',sport:'Shooting',event}
 const clip=getReplay(scope);assert.equal(clip.id,id)
 assert.equal(clip.edition,edition);assert.equal(clip.athleteId,athleteId);assert.equal(clip.key,key+'-'+year);assert.equal(clip.start,0)
 assert.equal(clip.source,'Olympic Games');assert.equal(all.filter(x=>x.id===id).length,1)
 assert.equal(getReplay({...scope,season:'Winter'}),undefined)
 assert.equal(getReplay({...scope,sport:'Archery'}),undefined)
 assert(filterMedia(all,{kind:'clip',edition,sport:'Shooting',athlete:athleteId}).some(x=>x.id===id))
 const cert=JSON.parse(readFileSync(new URL('../public/results/'+year+'-summer-shooting-v1.json',import.meta.url)))
 const certified=cert.events.find(e=>e.event===event).rows
 assert(certified.some(r=>r.id===athleteId&&r.medal===medal))
 assert(certified.some(r=>r.id===gold&&r.noc===noc&&r.rank===1&&r.medal==='Gold'))
}
select.value='';tabs.children.find(t=>t.dataset.kind==='clip').click()
const shootingSelect=mediaContent.children[1].children[2].children[1];shootingSelect.value='Shooting';shootingSelect.onchange()
assert.deepEqual(titles(),shootingOnly.map(c=>c.title))
assert.equal(mediaContent.children[2].textContent,'11 inslag')
assert(titles().some(t=>t.includes('Marcus Svensson'))&&titles().some(t=>t.includes('Håkan Dahlby')))
select.value='London 2012';select.onchange();assert.equal(titles().length,7)
console.log('PASS eleven 28 Dec user-confirmed official shooting videos: exact event scopes, Swedish silver rows, actual Media sports and edition filters, no duplicate')

// Exact user-confirmed new full Mark Spitz 200m freestyle, no duplicates with 200m butterfly or seven-gold documentary.
const spitzScope={year:1972,season:'Summer',sport:'Swimming',event:"Swimming Men's 200 metres Freestyle"}
const spitzFree=getReplay(spitzScope);assert.equal(spitzFree.id,'8U3jaoaQI3c')
assert.equal(spitzFree.title,'Mark Spitz tar OS-guld på 200 meter frisim');assert.equal(spitzFree.athleteId,'113912');assert.equal(spitzFree.start,0)
assert.equal(all.filter(x=>x.id===spitzFree.id).length,1)
assert.equal(getReplay({...spitzScope,event:"Swimming Men's 200 metres Butterfly"}).id,'IF3kIvu7PZM')
assert.equal(all.filter(x=>x.id==='TyXhi5I-TWs').length,1)
assert(filterMedia(all,{kind:'clip',sport:'Swimming',edition:'München 1972',athlete:'113912'}).some(x=>x.id===spitzFree.id))
assert.equal(getReplay({...spitzScope,season:'Winter'}),undefined)
const spitzCert=JSON.parse(readFileSync(new URL('../public/results/1972-summer-swimming-v1.json',import.meta.url)))
assert(spitzCert.events.find(e=>e.event===spitzScope.event).rows.some(r=>r.id==='113912'&&r.noc==='USA'&&r.rank===1&&r.medal==='Gold'&&r.time==='1:52.78'))
assert.equal(spitzCert.events.filter(e=>e.rows.some(r=>r.id==='113912'&&r.medal==='Gold')).length,7)
assert.equal(all.filter(x=>x.id==='mark-spitz-pjrchive'&&x.athleteId==='113912'&&x.kind==='podcast').length,1)
console.log('PASS new Spitz 200m freestyle exact event/athlete medal and existing butterfly/doc retained; original interview in Media')

const skanaker=filterMedia(all,{kind:'podcast',sport:'Shooting',athlete:'111582',query:'Ragnar Skanåker'});
assert.equal(skanaker.length,1);assert.equal(skanaker[0].qid,'Q1335226');assert.equal(skanaker[0].source,'Mentala Mästare · Podbean');
// Explicit reviewed Podbean catalogue, including the three source-tested additions.
assert.deepEqual(all.filter(x=>x.embed?.startsWith('https://www.podbean.com/')).map(x=>x.id).sort(),["annemiek-van-vleuten-drive","bryony-page-supporting-champions","ct-pan-golfs-next-gen","daniela-silivas-dance-dad-la28","inbee-park-drop-zone-rio-gold","jacqueline-pfeifer-spiel-satz","jay-barrs-easton-target-archery","justin-huish-easton-target-archery","katie-smith-her-business-playbook","lydia-ko-drop-zone-rio-silver","matt-kuchar-golfs-next-gen","mikael-lofgren-torsbytalks","nelly-korda-leave-it-in-the-locker-room","ragnar-skanaker-mentala-mastare","scott-moir-skate-ontario","scottie-scheffler-drop-zone-masters-2022","shaun-white-agrr-olympic-career","xander-schauffele-drop-zone","xiyu-lin-golfs-next-gen"]);
select.value='';tabs.children.find(t=>t.dataset.kind==='podcast').click();
const pbSearch=mediaContent.children[1].children[0];pbSearch.value='Ragnar Skanåker';pbSearch.oninput();
assert.equal(titles().length,1);assert.equal(titles()[0],skanaker[0].title);
const pbDialog=mediaHost.children[2],pbPlayer=pbDialog.children[1];
MediaElement.prototype.hasAttribute=function(k){return this[k]!==undefined||this.attributes[k]!==undefined};
MediaElement.prototype.showModal=function(){this.open=true};
MediaElement.prototype.close=function(){this.open=false;this.listeners.close?.()};
assert.equal(pbPlayer.children.length,0);gridMedia.children[0].children[0].click();
assert.equal(pbPlayer.children[0].src,skanaker[0].embed);assert.equal(pbPlayer.children[0].className,'media-audio media-podbean');
assert.equal(pbDialog.children[3].children.length,1);assert.equal(pbDialog.children[3].children[0].textContent,'Visa idrottarprofil');
pbDialog.close();assert.equal(pbPlayer.children.length,0);
console.log('PASS Media exact Ragnar Podbean card, no preload, official player, internal profile CTA and close cleanup');
shootingSelect.value='Golf';shootingSelect.onchange();
for(const [athlete,qid,slug,name,embed] of [["140674","Q34703749","nelly-korda-leave-it-in-the-locker-room","Nelly Korda","https://www.podbean.com/player-v2/?from=embed&i=efscj-fb67bd-pb&square=1&share=1&download=1&fonts=Arial&skin=1&font-color=auto&rtl=0&logo_link=episode_page&btn-skin=7&size=300"],["140619","Q27306341","xander-schauffele-drop-zone","Xander Schauffele","https://www.podbean.com/player-v2/?from=embed&i=fbfu7-17a9b0f-pb&square=1&share=1&download=1&fonts=Arial&skin=1&font-color=&rtl=0&logo_link=&btn-skin=7&size=300"],["64576","Q654877","matt-kuchar-golfs-next-gen","Matt Kuchar","https://www.podbean.com/player-v2/?from=embed&i=4kp5h-1b58b25-pb&square=1&share=1&download=0&fonts=Trebuchet%20MS&skin=f6f6f6&font-color=000000&rtl=0&logo_link=episode_page&btn-skin=c73a3a&size=300"]]) {
 const matches=filterMedia(all,{kind:'podcast',sport:'Golf',athlete,query:name});assert.equal(matches.length,1);const item=matches[0];assert.equal(item.qid,qid);assert.equal(item.id,slug);assert.equal(item.embed,embed);assert.equal(all.filter(x=>x.id===slug||x.embed===embed).length,1);
 pbSearch.value=name;pbSearch.oninput();assert.equal(titles().length,1);assert.equal(titles()[0],item.title);assert.equal(pbPlayer.children.length,0);gridMedia.children[0].children[0].click();assert.equal(pbPlayer.children[0].src,embed);assert.equal(pbPlayer.children[0].className,'media-audio media-podbean');assert.equal(pbDialog.children[3].children.length,1);pbDialog.close();assert.equal(pbPlayer.children.length,0);
}
shootingSelect.value='';pbSearch.value='';shootingSelect.onchange();
console.log('PASS golf interviews in Media, exact athlete filters, lazy official embeds and cleanup');

for (const [athlete,qid,slug,name,embed,sport] of [["50932","Q1154954","justin-huish-easton-target-archery","Justin Huish","https://www.podbean.com/player-v2/?from=embed&i=kddgn-fedb23-pb&square=1&share=1&download=1&fonts=Arial&skin=1&font-color=auto&rtl=0&logo_link=episode_page&btn-skin=7&size=300","Archery"],["8174","Q1369789","jay-barrs-easton-target-archery","Jay Barrs","https://www.podbean.com/player-v2/?from=embed&i=5wjsr-e8c7f4-pb&square=1&share=1&download=1&fonts=Arial&skin=1&font-color=auto&rtl=0&logo_link=episode_page&btn-skin=7&size=300","Archery"],["141730","Q24689189","bryony-page-supporting-champions","Bryony Page","https://www.podbean.com/player-v2/?from=embed&i=i4gbf-16e8811-pb&square=1&share=1&download=1&fonts=Arial&skin=1&font-color=auto&rtl=0&logo_link=episode_page&btn-skin=12&size=300","Gymnastics"]]) {
 shootingSelect.value=sport;shootingSelect.onchange();
 const matches=filterMedia(all,{kind:'podcast',sport,athlete,query:name});assert.equal(matches.length,1);const item=matches[0];assert.equal(item.qid,qid);assert.equal(item.id,slug);assert.equal(item.embed,embed);assert.equal(all.filter(x=>x.id===slug||x.embed===embed).length,1);
 pbSearch.value=name;pbSearch.oninput();assert.equal(titles().length,1);assert.equal(titles()[0],item.title);assert.equal(pbPlayer.children.length,0);gridMedia.children[0].children[0].click();assert.equal(pbPlayer.children[0].src,embed);assert.equal(pbPlayer.children[0].className,'media-audio media-podbean');assert.equal(pbDialog.children[3].children.length,1);pbDialog.close();assert.equal(pbPlayer.children.length,0);
}
shootingSelect.value='';pbSearch.value='';shootingSelect.onchange();
console.log('PASS three original archery and trampolining interviews in Media, exact filters and cleanup');

shootingSelect.value='Golf';shootingSelect.onchange();
for (const [athlete,qid,slug,name,embed] of [["140621","Q15913730","ct-pan-golfs-next-gen","C.T. Pan","https://www.podbean.com/player-v2/?from=embed&i=e5nwi-1b5148b-pb&square=1&share=1&download=0&fonts=Trebuchet%20MS&skin=f6f6f6&font-color=000000&rtl=0&logo_link=episode_page&btn-skin=c73a3a&size=300"],["140676","Q6707639","lydia-ko-drop-zone-rio-silver","Lydia Ko","https://www.podbean.com/player-v2/?from=embed&i=ps9ce-e41d9c-pb&square=1&share=1&download=1&fonts=Arial&skin=1&font-color=&rtl=0&logo_link=&btn-skin=7&size=300"],["140693","Q2690977","inbee-park-drop-zone-rio-gold","Inbee Park","https://www.podbean.com/player-v2/?from=embed&i=572ad-e41db6-pb&square=1&share=1&download=1&fonts=Arial&skin=1&font-color=&rtl=0&logo_link=&btn-skin=7&size=300"],["147121","Q30161386","scottie-scheffler-drop-zone-masters-2022","Scottie Scheffler","https://www.podbean.com/player-v2/?from=embed&i=2strv-122885b-pb&square=1&share=1&download=1&fonts=Arial&skin=1&font-color=&rtl=0&logo_link=&btn-skin=7&size=300"]]) {
 const matches=filterMedia(all,{kind:'podcast',sport:'Golf',athlete,query:name});assert.equal(matches.length,1);const item=matches[0];assert.equal(item.qid,qid);assert.equal(item.id,slug);assert.equal(item.embed,embed);assert.equal(all.filter(x=>x.id===slug||x.embed===embed).length,1);
 pbSearch.value=name;pbSearch.oninput();assert.equal(titles().length,1);assert.equal(titles()[0],item.title);assert.equal(pbPlayer.children.length,0);gridMedia.children[0].children[0].click();assert.equal(pbPlayer.children[0].src,embed);assert.equal(pbPlayer.children[0].className,'media-audio media-podbean');assert.equal(pbDialog.children[3].children.length,1);pbDialog.close();assert.equal(pbPlayer.children.length,0);
}
shootingSelect.value='';pbSearch.value='';shootingSelect.onchange();
console.log('PASS four more golf originals in Media, exact filters and cleanup');


// Three confirmed official historical highlights, precise athlete and edition scope, not full race.
for(const [edition,id,sport,athlete,noc,golds] of [["1996-Summer","iI22Px-SvE4","Modern Pentathlon","91856","KAZ",1],["1964-Summer","zwVKAVDmgac","Swimming","107383","USA",4],["1960-Summer","FPVdpJZJi-o","Athletics","103298","USA",3]]){
 const f=films.find(x=>x.id===id);assert.deepEqual(f.editionIds,[edition]);assert.equal(f.start,0);assert.equal(f.source,'Olympic Games · YouTube')
 assert.equal(all.filter(x=>x.id===id).length,1);assert.equal(f.kind,'documentary')
 assert(filmsForEdition(edition).some(x=>x.id===id));assert(filterMedia(all,{kind:'documentary',edition:f.edition}).some(x=>x.id===id))
 assert(!filterMedia(all,{kind:'clip'}).some(x=>x.id===id))
 const root=new Element('main'),ui=mountEditionFilms(root,edition)
 const [_,grid,player]=root.children[0].children,index=filmsForEdition(edition).findIndex(x=>x.id===id)
 assert(player.hidden);grid.children[index].onclick();assert.equal(new URL(player.children[1].src).pathname,'/embed/'+id)
 ui.close();assert(player.hidden);assert.equal(player.children.length,0)
 const results=JSON.parse(readFileSync(new URL('../public/results/'+edition.toLowerCase()+'-'+sport.toLowerCase().replaceAll(' ','-')+'-v1.json',import.meta.url)))
 assert.equal(results.events.filter(e=>e.rows.some(r=>r.id===athlete&&r.noc===noc&&r.rank===1&&r.medal==='Gold')).length,golds)
}
for(const held of ['OLa_T_LC_Zk','vSrRDOWue2I'])assert(!all.some(x=>x.id===held))
console.log('PASS three 29 Dec Mikael-confirmed historical highlights with exact certified gold scopes and lazy edition player; two unconfirmed excluded')

// Two verified original interviews in Media; exact certified results and lazy widget.
const media2030=[{"id":"140681","name":"Xiyu Lin","qid":"Q18821588","sport":"Golf","noc":"CHN","birth":"1996-02-25","old":"70003","slug":"xiyu-lin-golfs-next-gen","title":"Xiyu Lin om OS-karriären och vägen fram för unga golfare","en":"Xiyu Lin on her Olympic career and opening doors for young golfers","source":"Golf’s Next GEN · AJGA · Podbean","provider":"podbean","duration":"42 min","embed":"https://www.podbean.com/player-v2/?from=embed&i=7gy8u-1ba57b6-pb&square=1&share=1&download=0&fonts=Trebuchet%20MS&skin=f6f6f6&font-color=000000&rtl=0&logo_link=episode_page&btn-skin=c73a3a&size=300","rows":[["2016-summer-golf-v1.json","Golf Women's Individual","70003","Lin Xiyu",38,"OK","",289],["2020-summer-golf-v1.json","Golf Individual, Women","140681","Janet Lin",9,"OK","",274],["2024-summer-golf-v1.json","Golf Individual, Women","140681","Janet Lin",3,"OK","Bronze",281]]},{"id":"138231","name":"Nick Willis","qid":"Q9112","sport":"Athletics","noc":"NZL","birth":"1983-04-25","old":"130734","slug":"nick-willis-physical-performance-rio","title":"Nick Willis om OS-bronset på 1 500 meter i Rio 2016","en":"Nick Willis on his Olympic 1500 metres bronze at Rio 2016","source":"The Physical Performance Show · Libsyn","provider":"libsyn","duration":"55 min","embed":"https://html5-player.libsyn.com/embed/episode/id/4919436/height/90/theme/custom/thumbnail/yes/direction/forward/render-playlist/no/custom-color/87A93A/","rows":[["2004-summer-athletics-v1.json","Athletics Men's 1,500 metres","130734","Nick Willis",null,"AC","",null],["2008-summer-athletics-v1.json","Athletics Men's 1,500 metres","130734","Nick Willis",2,"OK","Silver",null],["2012-summer-athletics-v1.json","Athletics Men's 1,500 metres","130734","Nicholas Willis",9,"OK","",null],["2016-summer-athletics-v1.json","Athletics Men's 1,500 metres","130734","Nick Willis",3,"OK","Bronze",null],["2020-summer-athletics-v1.json","Athletics 1,500 metres, Men","138231","Nick Willis",null,"AC","",null]]}];

for (const {id:athlete,qid,slug,name,embed,sport,noc,provider,rows} of media2030){
 shootingSelect.value=sport;shootingSelect.onchange();
 const matches=filterMedia(all,{kind:'podcast',sport,athlete,query:name});assert.equal(matches.length,1);const item=matches[0];assert.equal(item.qid,qid);assert.equal(item.id,slug);assert.equal(item.embed,embed);assert.equal(all.filter(x=>x.id===slug||x.embed===embed).length,1);
 pbSearch.value=name;pbSearch.oninput();assert.equal(titles().length,1);assert.equal(titles()[0],item.title);assert.equal(pbPlayer.children.length,0);gridMedia.children[0].children[0].click();assert.equal(pbPlayer.children[0].src,embed);assert.equal(pbPlayer.children[0].className,provider==='acast'?'media-audio':'media-audio media-'+provider);assert.equal(pbDialog.children[3].children.length,1);pbDialog.close();assert.equal(pbPlayer.children.length,0);
 for(const [file,event,id,certName,rank,status,medal,score] of rows){
  const d=JSON.parse(readFileSync(new URL('../public/results/'+file,import.meta.url)));const rr=d.events.filter(e=>e.event===event).flatMap(e=>e.rows).filter(r=>r.id===id);
  assert.equal(rr.length,1);assert.deepEqual([rr[0].name,rr[0].noc,rr[0].rank,rr[0].status,rr[0].medal,rr[0].score??null],[certName,noc,rank,status,medal,score]);
 }
}
shootingSelect.value='';pbSearch.value='';shootingSelect.onchange();
console.log('PASS Lin and Willis originals in Media, exact eight result rows, filtering, lazy playback and cleanup');

// Talks at Google original: exact certified results and lazy widget.
const media2100={"id":"56085","name":"Jackie Joyner-Kersee","qid":"Q209390","sport":"Athletics","noc":"USA","birth":"1962-03-03","slug":"jackie-joyner-kersee-talks-at-google","title":"Jackie Joyner-Kersee om sin OS-karriär och livet efter friidrotten","en":"Jackie Joyner-Kersee on her Olympic career and life after athletics","source":"Talks at Google · Libsyn","provider":"libsyn","duration":"1 tim 2 min","embed":"https://html5-player.libsyn.com/embed/episode/id/20624825/height/90/theme/custom/thumbnail/yes/direction/forward/render-playlist/no/custom-color/f8f9fa/","rows":[["1984-summer-athletics-v1.json","Athletics Women's Long Jump","56085","Jackie Joyner-Kersee",5,"OK","",6.77],["1984-summer-athletics-v1.json","Athletics Women's Heptathlon","56085","Jackie Joyner",2,"OK","Silver",6385],["1988-summer-athletics-v1.json","Athletics Women's Long Jump","56085","Jackie Joyner-Kersee",1,"OK","Gold",7.4],["1988-summer-athletics-v1.json","Athletics Women's Heptathlon","56085","Jackie Joyner-Kersee",1,"OK","Gold",7291],["1992-summer-athletics-v1.json","Athletics Women's Long Jump","56085","Jackie Joyner-Kersee",3,"OK","Bronze",7.07],["1992-summer-athletics-v1.json","Athletics Women's Heptathlon","56085","Jackie Joyner-Kersee",1,"OK","Gold",7044],["1996-summer-athletics-v1.json","Athletics Women's Long Jump","56085","Jackie Joyner-Kersee",3,"OK","Bronze",7],["1996-summer-athletics-v1.json","Athletics Women's Heptathlon","56085","Jackie Joyner-Kersee",null,"DNF","",null]]};

{
 const {id:athlete,qid,slug,name,embed,sport,noc,provider,rows}=media2100;
 shootingSelect.value=sport;shootingSelect.onchange();
 const matches=filterMedia(all,{kind:'podcast',sport,athlete,query:name});assert.equal(matches.length,1);const item=matches[0];assert.equal(item.qid,qid);assert.equal(item.id,slug);assert.equal(item.embed,embed);assert.equal(all.filter(x=>x.id===slug||x.embed===embed).length,1);
 pbSearch.value=name;pbSearch.oninput();assert.equal(titles().length,1);assert.equal(titles()[0],item.title);assert.equal(pbPlayer.children.length,0);gridMedia.children[0].children[0].click();assert.equal(pbPlayer.children[0].src,embed);assert.equal(pbPlayer.children[0].className,'media-audio media-libsyn');assert.equal(pbDialog.children[3].children.length,1);pbDialog.close();assert.equal(pbPlayer.children.length,0);
 for(const [file,event,id,certName,rank,status,medal,score] of rows){
  const d=JSON.parse(readFileSync(new URL('../public/results/'+file,import.meta.url)));const rr=d.events.filter(e=>e.event===event).flatMap(e=>e.rows).filter(r=>r.id===id);
  assert.equal(rr.length,1);assert.deepEqual([rr[0].name,rr[0].noc,rr[0].rank,rr[0].status,rr[0].medal,rr[0].score??null],[certName,noc,rank,status,medal,score]);
 }
}
shootingSelect.value='';pbSearch.value='';shootingSelect.onchange();
console.log('PASS Jackie Joyner-Kersee in Media, exact eight result rows and lazy cleanup');

// Torsbytalks original: ten exact certified biathlon results and lazy widget.
const media2130={"id":"71016","name":"Mikael Löfgren","qid":"Q1386629","sport":"Biathlon","noc":"SWE","birth":"1969-09-02","slug":"mikael-lofgren-torsbytalks","title":"Mikael Löfgren om skidskyttekarriären och OS i Albertville","en":"Mikael Löfgren on his biathlon career and the Albertville Olympics","source":"Torsbytalks · Podbean","provider":"podbean","duration":"46 min","embed":"https://www.podbean.com/player-v2/?from=embed&i=izpyh-f0b6b3-pb&square=1&share=1&download=1&fonts=Arial&skin=1&font-color=auto&rtl=0&logo_link=episode_page&btn-skin=7&size=300","rows":[["1988-winter-biathlon-v1.json","Biathlon Men's 20 kilometres","71016","Mikael Loefgren",51,"OK","","1:05:12.0"],["1988-winter-biathlon-v1.json","Biathlon Men's 10 kilometres Sprint","71016","Mikael Loefgren",22,"OK","","27:01.0"],["1988-winter-biathlon-v1.json","Biathlon Men's 4 x 7.5 kilometres Relay","71016","Mikael Loefgren",7,"OK","","1:29:11.9"],["1992-winter-biathlon-v1.json","Biathlon Men's 20 kilometres","71016","Mikael Löfgren",3,"OK","Bronze","57:59.4"],["1992-winter-biathlon-v1.json","Biathlon Men's 10 kilometres Sprint","71016","Mikael Löfgren",20,"OK","","27:33.3"],["1992-winter-biathlon-v1.json","Biathlon Men's 4 x 7.5 kilometres Relay","71016","Mikael Löfgren",3,"OK","Bronze","1:25:38.2"],["1994-winter-biathlon-v1.json","Biathlon Men's 4 x 7.5 kilometres Relay","71016","Mikael Loefgren",11,"OK","","1:34:38.8"],["1998-winter-biathlon-v1.json","Biathlon Men's 20 kilometres","71016","Mikael Loefgren",20,"OK","","1:00:00.3"],["1998-winter-biathlon-v1.json","Biathlon Men's 10 kilometres Sprint","71016","Mikael Loefgren",25,"OK","","29:31.6"],["1998-winter-biathlon-v1.json","Biathlon Men's 4 x 7.5 kilometres Relay","71016","Mikael Loefgren",10,"OK","","1:25:25.7"]]};

{
 const {id:athlete,qid,slug,name,embed,sport,noc,rows}=media2130;
 shootingSelect.value=sport;shootingSelect.onchange();
 const matches=filterMedia(all,{kind:'podcast',sport,athlete,query:name});assert.equal(matches.length,1);const item=matches[0];assert.equal(item.qid,qid);assert.equal(item.id,slug);assert.equal(item.embed,embed);assert.equal(all.filter(x=>x.id===slug||x.embed===embed).length,1);
 pbSearch.value=name;pbSearch.oninput();assert.equal(titles().length,1);assert.equal(titles()[0],item.title);assert.equal(pbPlayer.children.length,0);gridMedia.children[0].children[0].click();assert.equal(pbPlayer.children[0].src,embed);assert.equal(pbPlayer.children[0].className,'media-audio media-podbean');assert.equal(pbDialog.children[3].children.length,1);pbDialog.close();assert.equal(pbPlayer.children.length,0);
 for(const [file,event,id,certName,rank,status,medal,time] of rows){
  const d=JSON.parse(readFileSync(new URL('../public/results/'+file,import.meta.url)));const rr=d.events.filter(e=>e.event===event).flatMap(e=>e.rows).filter(r=>r.id===id);
  assert.equal(rr.length,1);assert.deepEqual([rr[0].name,rr[0].noc,rr[0].rank,rr[0].status,rr[0].medal,rr[0].time],[certName,noc,rank,status,medal,time]);
 }
}
shootingSelect.value='';pbSearch.value='';shootingSelect.onchange();
console.log('PASS Mikael Löfgren in Media, exact ten result rows and lazy cleanup');

// Exact original Shaun White and Petra Kvitová interviews in Media.
const media2200=[{"id":"136786","old":"130018","name":"Shaun White","qid":"Q288656","sport":"Snowboarding","noc":"USA","birth":"1986-09-03","slug":"shaun-white-agrr-olympic-career","title":"Shaun White om OS-karriären och livet efter snowboard","en":"Shaun White on his Olympic career and life after competitive snowboarding","source":"AGRR Magazine Podcast · Podbean","provider":"podbean","duration":"32 min","embed":"https://www.podbean.com/player-v2/?from=embed&i=28k5p-148f47f-pb&square=1&share=1&download=1&fonts=Arial&skin=1&font-color=auto&rtl=0&logo_link=episode_page&btn-skin=c73a3a&size=300","rows":[["2006-winter-snowboarding-v1.json","Snowboarding Men's Halfpipe","130018","Shaun White",1,"OK","Gold",46.8],["2010-winter-snowboarding-v1.json","Snowboarding Men's Halfpipe","130018","Shaun White",1,"OK","Gold",48.4],["2014-winter-snowboarding-v1.json","Snowboarding Men's Halfpipe","130018","Shaun White",4,"OK","",null],["2018-winter-snowboarding-v1.json","Snowboarding Halfpipe, Men","136786","Shaun White",1,"OK","Gold",97.75],["2022-winter-snowboarding-v1.json","Snowboarding Halfpipe, Men","136786","Shaun White",4,"OK","",85.0]]},{"id":"141101","old":"65461","name":"Petra Kvitová","qid":"Q30812","sport":"Tennis","noc":"CZE","birth":"1990-03-08","slug":"petra-kvitova-wta-miami-2023","title":"Petra Kvitová om sin 30:e WTA-titel i Miami 2023","en":"Petra Kvitová on her 30th WTA title in Miami in 2023","source":"WTA Insider Podcast · Libsyn","provider":"libsyn","duration":"11 min","embed":"https://html5-player.libsyn.com/embed/episode/id/26418423/height/90/theme/custom/thumbnail/yes/direction/forward/render-playlist/no/custom-color/000000/","rows":[["2008-summer-tennis-v1.json","Tennis Women's Doubles","65461","Petra Kvitov",17,"OK","",null],["2012-summer-tennis-v1.json","Tennis Women's Singles","65461","Petra Kvitov",5,"OK","",null],["2016-summer-tennis-v1.json","Tennis Women's Singles","65461","Petra Kvitov",3,"OK","Bronze",null],["2020-summer-tennis-v1.json","Tennis Singles, Women","141101","Petra Kvitová",null,"AC","",null]]}];

for (const {id:athlete,qid,slug,name,embed,sport,noc,provider,rows} of media2200){
 shootingSelect.value=sport;shootingSelect.onchange();
 const matches=filterMedia(all,{kind:'podcast',sport,athlete,query:name});assert.equal(matches.length,1);const item=matches[0];assert.equal(item.qid,qid);assert.equal(item.id,slug);assert.equal(item.embed,embed);assert.equal(all.filter(x=>x.id===slug||x.embed===embed).length,1);
 pbSearch.value=name;pbSearch.oninput();assert.equal(titles().length,1);assert.equal(titles()[0],item.title);assert.equal(pbPlayer.children.length,0);gridMedia.children[0].children[0].click();assert.equal(pbPlayer.children[0].src,embed);assert.equal(pbPlayer.children[0].className,'media-audio media-'+provider);assert.equal(pbDialog.children[3].children.length,1);pbDialog.close();assert.equal(pbPlayer.children.length,0);
 for(const [file,event,id,certName,rank,status,medal,score] of rows){
  const d=JSON.parse(readFileSync(new URL('../public/results/'+file,import.meta.url)));const rr=d.events.filter(e=>e.event===event).flatMap(e=>e.rows).filter(r=>r.id===id);
  assert.equal(rr.length,1);assert.deepEqual([rr[0].name,rr[0].noc,rr[0].rank,rr[0].status,rr[0].medal,rr[0].score??null],[certName,noc,rank,status,medal,score]);
 }
}
shootingSelect.value='';pbSearch.value='';shootingSelect.onchange();
console.log('PASS Shaun White and Petra Kvitová in Media, exact nine result rows and lazy cleanup');

// Figure skating original interviews; shared Chock/Bates episode is a single Media entry.
const media2230=[{"id":"157286","old":"81017","name":"Scott Moir","qid":"Q440940","sport":"Figure Skating","noc":"CAN","birth":"1987-09-02","slug":"scott-moir-skate-ontario","title":"Scott Moir om sin OS-karriär och samarbetet med Tessa Virtue","en":"Scott Moir on his Olympic career and partnership with Tessa Virtue","source":"Let’s Talk About It · Skate Ontario · Podbean","provider":"podbean","duration":"58 min","embed":"https://www.podbean.com/player-v2/?from=embed&i=t5q9f-1a3ecac-pb&square=1&share=1&download=1&fonts=Arial&skin=1&font-color=auto&rtl=0&logo_link=episode_page&btn-skin=7&size=300","rows":[["2010-winter-figure-skating-v1.json","Figure Skating Mixed Ice Dancing","81017","Scott Moir",1,"OK","Gold",221.57],["2014-winter-figure-skating-v1.json","Figure Skating Mixed Ice Dancing","81017","Scott Moir",2,"OK","Silver",190.99],["2014-winter-figure-skating-v1.json","Figure Skating Mixed Team","81017","Scott Moir",2,"OK","Silver",65],["2018-winter-figure-skating-v1.json","Figure Skating Ice Dance, Mixed","157286","Scott Moir",1,"OK","Gold",206.07],["2018-winter-figure-skating-v1.json","Figure Skating Team, Mixed","157286","Scott Moir",1,"OK","Gold",73]]},{"id":"135875","old":"20947","name":"Madison Chock","qid":"Q457792","sport":"Figure Skating","noc":"USA","birth":"1992-07-02","slug":"chock-bates-beijing-2022-antidoping-2023","title":"Madison Chock och Evan Bates om väntan på lagmedaljerna från Peking-OS (2023)","en":"Madison Chock and Evan Bates on the wait for their Beijing Olympic team medals (2023)","source":"The Anti-Doping Podcast · Partnership for Clean Competition · Libsyn","provider":"libsyn","duration":"49 min","embed":"https://html5-player.libsyn.com/embed/episode/id/27174051/height/90/theme/custom/thumbnail/yes/direction/forward/render-playlist/no/custom-color/000000/","rows":[["2014-winter-figure-skating-v1.json","Figure Skating Mixed Ice Dancing","20947","Madison Chock",8,"OK","",164.64],["2018-winter-figure-skating-v1.json","Figure Skating Ice Dance, Mixed","135875","Madison Chock",9,"OK","",175.58],["2022-winter-figure-skating-v1.json","Figure Skating Ice Dance, Mixed","135875","Madison Chock",4,"OK","",214.77],["2022-winter-figure-skating-v1.json","Figure Skating Team, Mixed","135875","Madison Chock",1,"OK","Gold",65],["2026-winter-figure-skating-v1.json","Figure Skating Ice Dance, Mixed","135875","Madison Chock",2,"OK","Silver",224.39],["2026-winter-figure-skating-v1.json","Figure Skating Team, Mixed","135875","Madison Chock",1,"OK","Gold",69]]}];
const media2230Co={"id":"8553","name":"Evan Bates","qid":"Q2470854","sport":"Figure Skating","noc":"USA","birth":"1989-02-23","rows":[["2010-winter-figure-skating-v1.json","Figure Skating Mixed Ice Dancing","8553","Evan Bates",11,"OK","",174.3],["2014-winter-figure-skating-v1.json","Figure Skating Mixed Ice Dancing","8553","Evan Bates",8,"OK","",164.64],["2018-winter-figure-skating-v1.json","Figure Skating Ice Dance, Mixed","8553","Evan Bates",9,"OK","",175.58],["2022-winter-figure-skating-v1.json","Figure Skating Ice Dance, Mixed","8553","Evan Bates",4,"OK","",214.77],["2022-winter-figure-skating-v1.json","Figure Skating Team, Mixed","8553","Evan Bates",1,"OK","Gold",65],["2026-winter-figure-skating-v1.json","Figure Skating Ice Dance, Mixed","8553","Evan Bates",2,"OK","Silver",224.39],["2026-winter-figure-skating-v1.json","Figure Skating Team, Mixed","8553","Evan Bates",1,"OK","Gold",69]]};

for (const {id:athlete,qid,slug,name,title,embed,sport,noc,provider} of media2230){
 shootingSelect.value=sport;shootingSelect.onchange();
 const matches=filterMedia(all,{kind:'podcast',sport,athlete,query:name});assert.equal(matches.length,1);const item=matches[0];assert.equal(item.qid,qid);assert.equal(item.id,slug);assert.equal(item.embed,embed);assert.equal(all.filter(x=>x.id===slug||x.embed===embed).length,1);
 pbSearch.value=title;pbSearch.oninput();assert.equal(titles().length,1);assert.equal(titles()[0],item.title);assert.equal(pbPlayer.children.length,0);gridMedia.children[0].children[0].click();assert.equal(pbPlayer.children[0].src,embed);assert.equal(pbPlayer.children[0].className,'media-audio media-'+provider);assert.equal(pbDialog.children[3].children.length,1);pbDialog.close();assert.equal(pbPlayer.children.length,0);
}
assert(filterMedia(all,{kind:'podcast',sport:'Figure Skating',query:'Evan Bates'}).some(x=>x.id===media2230[1].slug));
for(const {noc,rows} of [...media2230,media2230Co])for(const [file,event,id,certName,rank,status,medal,score] of rows){
 const d=JSON.parse(readFileSync(new URL('../public/results/'+file,import.meta.url)));const rr=d.events.filter(e=>e.event===event).flatMap(e=>e.rows).filter(r=>r.id===id);
 assert.equal(rr.length,1);assert.deepEqual([rr[0].name,rr[0].noc,rr[0].rank,rr[0].status,rr[0].medal,rr[0].score??null],[certName,noc,rank,status,medal,score]);
}
shootingSelect.value='';pbSearch.value='';shootingSelect.onchange();
console.log('PASS two original figure skating podcasts in Media, exact 18 result rows, no duplicates and lazy cleanup');

// Source-verified Heather Moyse and Greg Barton original interviews.
const media2300=[{"id":"82726","name":"Heather Moyse","qid":"Q289780","sport":"Bobsleigh","noc":"CAN","birth":"1978-07-23","slug":"heather-moyse-peak-performance-life","title":"Heather Moyse om vägen till fyra OS och drivkraften bakom guldmedaljerna","en":"Heather Moyse on her journey to four Olympics and the mindset behind her gold medals","source":"Peak Performance Life Podcast · Libsyn","duration":"54 min","provider":"libsyn","embed":"https://html5-player.libsyn.com/embed/episode/id/41659440/height/90/theme/custom/thumbnail/no/direction/backward/render-playlist/no/custom-color/7f7769/","rows":[["2006-winter-bobsleigh-v1.json","Bobsleigh Women's Two","82726","Heather Moyse",4,"OK","",null],["2010-winter-bobsleigh-v1.json","Bobsleigh Women's Two","82726","Heather Moyse",1,"OK","Gold",null],["2014-winter-bobsleigh-v1.json","Bobsleigh Women's Two","82726","Heather Moyse",1,"OK","Gold",null],["2018-winter-bobsleigh-v1.json","Bobsleigh Two, Women","82726","Heather Moyse",6,"OK","",null]]},{"id":"8330","name":"Greg Barton","qid":"Q3116184","sport":"Canoeing","noc":"USA","birth":"1959-12-02","slug":"greg-barton-peak-paddle-performance","title":"Greg Barton om sina OS-guld och utvecklingen av tävlingskajaker","en":"Greg Barton on his Olympic gold medals and the evolution of racing kayaks","source":"Peak Paddle Performance Podcast · TC Surfski","duration":"1 tim 51 min","provider":"powerpress","embed":"https://tcsurfski.com/?powerpress_embed=2575-podcast&powerpress_player=mediaelement-audio","rows":[["1984-summer-canoeing-v1.json","Canoeing Men's Kayak Singles, 1,000 metres","8330","Greg Barton",3,"OK","Bronze",null],["1988-summer-canoeing-v1.json","Canoeing Men's Kayak Singles, 1,000 metres","8330","Greg Barton",1,"OK","Gold",null],["1988-summer-canoeing-v1.json","Canoeing Men's Kayak Doubles, 1,000 metres","8330","Greg Barton",1,"OK","Gold",null],["1992-summer-canoeing-v1.json","Canoeing Men's Kayak Singles, 1,000 metres","8330","Greg Barton",3,"OK","Bronze",null],["1992-summer-canoeing-v1.json","Canoeing Men's Kayak Doubles, 1,000 metres","8330","Gregory Mark \"Greg\" Barton",4,"OK","",null]]}];

for (const {id:athlete,qid,slug,name,title,embed,sport,noc,provider,rows} of media2300){
 shootingSelect.value=sport;shootingSelect.onchange();
 const matches=filterMedia(all,{kind:'podcast',sport,athlete,query:name});assert.equal(matches.length,1);const item=matches[0];assert.equal(item.qid,qid);assert.equal(item.id,slug);assert.equal(item.embed,embed);assert.equal(all.filter(x=>x.id===slug||x.embed===embed).length,1);
 pbSearch.value=title;pbSearch.oninput();assert.equal(titles().length,1);assert.equal(titles()[0],item.title);assert.equal(pbPlayer.children.length,0);gridMedia.children[0].children[0].click();assert.equal(pbPlayer.children[0].src,embed);assert.equal(pbPlayer.children[0].className,'media-audio media-'+provider);assert.equal(pbDialog.children[3].children.length,1);pbDialog.close();assert.equal(pbPlayer.children.length,0);
 for(const [file,event,id,certName,rank,status,medal,score] of rows){const d=JSON.parse(readFileSync(new URL('../public/results/'+file,import.meta.url)));const rr=d.events.filter(e=>e.event===event).flatMap(e=>e.rows).filter(r=>r.id===id);assert.equal(rr.length,1);assert.deepEqual([rr[0].name,rr[0].noc,rr[0].rank,rr[0].status,rr[0].medal,rr[0].score??null],[certName,noc,rank,status,medal,score]);}
}
shootingSelect.value='';pbSearch.value='';shootingSelect.onchange();console.log('PASS Moyse/Barton original interviews in Media, exact nine career result rows, no duplicates and lazy cleanup');

// Two original Nordic sailing interviews in Media, distinct people.
const media2330=[{"id":"71267","name":"Fredrik Lööf","qid":"Q3542729","sport":"Sailing","noc":"SWE","birth":"1969-12-13","slug":"fredrik-loof-seilmagasinet","title":"Fredrik Lööf om livet efter OS-guldet och att stötta unga seglare","en":"Fredrik Lööf on life after Olympic gold and supporting young sailors","source":"SEILmagasinet Podcast med Mikkel Thommessen · Acast","language":"Svenska/norska","duration":"20 min","embed":"https://embed.acast.com/5fc4911ab7f5454ffe663e0a/62d1279518f3d2001296ee0e","rows":[["1992-summer-sailing-v1.json","Sailing Men's One Person Dinghy","71267","Freddy Lööf",5,"OK","",68.7],["1996-summer-sailing-v1.json","Sailing Men's One Person Dinghy","71267","Freddy Lööf",5,"OK","",57],["2000-summer-sailing-v1.json","Sailing Men's One Person Dinghy","71267","Freddy Lööf",3,"OK","Bronze",47],["2004-summer-sailing-v1.json","Sailing Men's Two Person Keelboat","71267","Freddy Lööf",12,"OK","",96],["2008-summer-sailing-v1.json","Sailing Men's Two Person Keelboat","71267","Freddy Lööf",3,"OK","Bronze",53],["2012-summer-sailing-v1.json","Sailing Men's Two Person Keelboat","71267","Freddy Lööf",1,"OK","Gold",32]]},{"id":"72290","name":"Peder Lunde, Jr.","qid":"Q352657","sport":"Sailing","noc":"NOR","birth":"1942-02-09","slug":"peder-lunde-jr-seilmagasinet","title":"Peder Lunde jr. om OS-medaljerna och livet som seglare","en":"Peder Lunde Jr. on his Olympic medals and a lifetime of sailing","source":"SEILmagasinet Podcast med Mikkel Thommessen · Acast","language":"Norska","duration":"27 min","embed":"https://embed.acast.com/5fc4911ab7f5454ffe663e0a/663e85d1cede820013224064","rows":[["1960-summer-sailing-v1.json","Sailing Mixed Two Person Heavyweight Dinghy","72290","Peder Lunde Jr.",1,"OK","Gold",null],["1968-summer-sailing-v1.json","Sailing Mixed Two Person Keelboat","72290","Peder Lunde, Jr.",2,"OK","Silver",43.7],["1972-summer-sailing-v1.json","Sailing Mixed Two Person Keelboat (Tempest)","72290","Peder Lunde, Jr.",6,"OK","",70],["1976-summer-sailing-v1.json","Sailing Mixed Three Person Keelboat","72290","Peder Lunde, Jr.",16,"OK","",118.7]]}];

for (const {id:athlete,qid,slug,name,title,embed,sport,noc,rows} of media2330){
 shootingSelect.value=sport;shootingSelect.onchange();
 const matches=filterMedia(all,{kind:'podcast',sport,athlete,query:name.replace(',','').replace('Jr.','jr.')});assert.equal(matches.length,1);const item=matches[0];assert.equal(item.qid,qid);assert.equal(item.id,slug);assert.equal(item.embed,embed);assert.equal(all.filter(x=>x.id===slug||x.embed===embed).length,1);
 pbSearch.value=title;pbSearch.oninput();assert.equal(titles().length,1);assert.equal(titles()[0],item.title);assert.equal(pbPlayer.children.length,0);gridMedia.children[0].children[0].click();assert.equal(pbPlayer.children[0].src,embed);assert.equal(pbPlayer.children[0].className,'media-audio');assert.equal(pbDialog.children[3].children.length,1);pbDialog.close();assert.equal(pbPlayer.children.length,0);
 for(const [file,event,id,certName,rank,status,medal,score] of rows){const d=JSON.parse(readFileSync(new URL('../public/results/'+file,import.meta.url)));const rr=d.events.filter(e=>e.event===event).flatMap(e=>e.rows).filter(r=>r.id===id);assert.equal(rr.length,1);assert.deepEqual([rr[0].name,rr[0].noc,rr[0].rank,rr[0].status,rr[0].medal,rr[0].score??null],[certName,noc,rank,status,medal,score]);}
}
shootingSelect.value='';pbSearch.value='';shootingSelect.onchange();console.log('PASS Lööf and Lunde original interviews in Media, ten exact results, no duplicate and lazy cleanup');

const media0000=[{"id":"79875","name":"Bode Miller","qid":"Q2129","sport":"Alpine Skiing","noc":"USA","birth":"1977-10-12","slug":"bode-miller-thirty-minute-mentors","title":"Bode Miller om sin alpina karriär och att prestera under press","en":"Bode Miller on his alpine skiing career and performing under pressure","source":"Thirty Minute Mentors · Adam Mendler · Libsyn","language":"Engelska","duration":"30 min","provider":"libsyn","embed":"https://html5-player.libsyn.com/embed/episode/id/18419705/height/90/theme/custom/thumbnail/yes/direction/forward/render-playlist/no/custom-color/000000/","rows":[["1998-winter-alpine-skiing-v1.json","Alpine Skiing Men's Giant Slalom","79875","Bode Miller",null,"DNF","",null],["1998-winter-alpine-skiing-v1.json","Alpine Skiing Men's Slalom","79875","Bode Miller",null,"DNF","",null],["2002-winter-alpine-skiing-v1.json","Alpine Skiing Men's Combined","79875","Bode Miller",2,"OK","Silver",null],["2002-winter-alpine-skiing-v1.json","Alpine Skiing Men's Giant Slalom","79875","Bode Miller",2,"OK","Silver",null],["2002-winter-alpine-skiing-v1.json","Alpine Skiing Men's Slalom","79875","Bode Miller",24,"OK","",null],["2006-winter-alpine-skiing-v1.json","Alpine Skiing Men's Downhill","79875","Bode Miller",5,"OK","",null],["2006-winter-alpine-skiing-v1.json","Alpine Skiing Men's Combined","79875","Bode Miller",null,"DSQ","",null],["2006-winter-alpine-skiing-v1.json","Alpine Skiing Men's Super G","79875","Bode Miller",null,"DNF","",null],["2006-winter-alpine-skiing-v1.json","Alpine Skiing Men's Giant Slalom","79875","Bode Miller",6,"OK","",null],["2006-winter-alpine-skiing-v1.json","Alpine Skiing Men's Slalom","79875","Bode Miller",null,"DNF","",null],["2010-winter-alpine-skiing-v1.json","Alpine Skiing Men's Downhill","79875","Bode Miller",3,"OK","Bronze",null],["2010-winter-alpine-skiing-v1.json","Alpine Skiing Men's Super G","79875","Bode Miller",2,"OK","Silver",null],["2010-winter-alpine-skiing-v1.json","Alpine Skiing Men's Combined","79875","Bode Miller",1,"OK","Gold",null],["2010-winter-alpine-skiing-v1.json","Alpine Skiing Men's Giant Slalom","79875","Bode Miller",null,"DNF","",null],["2010-winter-alpine-skiing-v1.json","Alpine Skiing Men's Slalom","79875","Bode Miller",null,"DNF","",null],["2014-winter-alpine-skiing-v1.json","Alpine Skiing Men's Combined","79875","Bode Miller",6,"OK","",null],["2014-winter-alpine-skiing-v1.json","Alpine Skiing Men's Downhill","79875","Bode Miller",8,"OK","",null],["2014-winter-alpine-skiing-v1.json","Alpine Skiing Men's Giant Slalom","79875","Bode Miller",20,"OK","",null],["2014-winter-alpine-skiing-v1.json","Alpine Skiing Men's Super G","79875","Bode Miller",3,"OK","Bronze",null]]},{"id":"134980","name":"Leontien van Moorsel","qid":"Q234158","sport":"Cycling","noc":"NED","birth":"1970-03-22","slug":"leontien-van-moorsel-inspiratie","title":"Leontien van Moorsel om cykelkarriären, återhämtning och livet efter elitidrotten","en":"Leontien van Moorsel on her cycling career, recovery and life after elite sport","source":"Inspiratie uit het zwarte gat · Acast","language":"Nederländska","duration":"36 min","provider":"acast","embed":"https://embed.acast.com/68de67adcedc54691eb89677/69020f86fc950e90d2a22b71","rows":[["1992-summer-cycling-v1.json","Cycling Women's Individual Pursuit, 3,000 metres","134980","Leontien van Moorsel",8,"OK","",null],["1992-summer-cycling-v1.json","Cycling Women's Road Race, Individual","134980","Leontien van Moorsel",23,"OK","",null],["2000-summer-cycling-v1.json","Cycling Women's Individual Pursuit, 3,000 metres","134980","Leontien Zijlaard-van Moorsel",1,"OK","Gold",null],["2000-summer-cycling-v1.json","Cycling Women's Individual Time Trial","134980","Leontien Zijlaard-van Moorsel",1,"OK","Gold",null],["2000-summer-cycling-v1.json","Cycling Women's Points Race","134980","Leontien Zijlaard-van Moorsel",2,"OK","Silver",16],["2000-summer-cycling-v1.json","Cycling Women's Road Race, Individual","134980","Leontien Zijlaard-van Moorsel",1,"OK","Gold",null],["2004-summer-cycling-v1.json","Cycling Women's Individual Pursuit, 3,000 metres","134980","Leontien Zijlaard-van Moorsel",3,"OK","Bronze",null],["2004-summer-cycling-v1.json","Cycling Women's Individual Time Trial","134980","Leontien Zijlaard-van Moorsel",1,"OK","Gold",null],["2004-summer-cycling-v1.json","Cycling Women's Road Race, Individual","134980","Leontien Zijlaard-van Moorsel",null,"DNF","",null]]}];

for (const {id:athlete,qid,slug,name,title,embed,sport,noc,provider,rows} of media0000){
 shootingSelect.value=sport;shootingSelect.onchange();
 const matches=filterMedia(all,{kind:'podcast',sport,athlete,query:name});assert.equal(matches.length,1);const item=matches[0];assert.equal(item.qid,qid);assert.equal(item.id,slug);assert.equal(item.embed,embed);assert.equal(all.filter(x=>x.id===slug||x.embed===embed).length,1);
 pbSearch.value=title;pbSearch.oninput();assert.equal(titles().length,1);assert.equal(titles()[0],item.title);assert.equal(pbPlayer.children.length,0);gridMedia.children[0].children[0].click();assert.equal(pbPlayer.children[0].src,embed);assert.equal(pbPlayer.children[0].className,provider==='libsyn'?'media-audio media-libsyn':'media-audio');assert.equal(pbDialog.children[3].children.length,1);pbDialog.close();assert.equal(pbPlayer.children.length,0);
 for(const [file,event,id,certName,rank,status,medal,score] of rows){const d=JSON.parse(readFileSync(new URL('../public/results/'+file,import.meta.url)));const rr=d.events.filter(e=>e.event===event).flatMap(e=>e.rows).filter(r=>r.id===id);assert.equal(rr.length,1);assert.deepEqual([rr[0].name,rr[0].noc,rr[0].rank,rr[0].status,rr[0].medal,rr[0].score??null],[certName,noc,rank,status,medal,score]);}
}
shootingSelect.value='';pbSearch.value='';shootingSelect.onchange();console.log('PASS Miller/Van Moorsel in Media, 28 exact career rows, uniqueness and lazy cleanup');

const media0030=[{"id":"56639","name":"Mads Kaggestad","qid":"Q938893","sport":"Cycling","noc":"NOR","birth":"1977-02-22","slug":"mads-kaggestad-ella-gjomle-antidoping","title":"Mads Kaggestad och Ella Gjømle Berg om utövarperspektivet på antidopning","en":"Mads Kaggestad and Ella Gjømle Berg on athletes’ perspectives on anti-doping","source":"Antidoping Norge · Antidoping-podden · Acast","language":"Norska","duration":"19 min","provider":"acast","embed":"https://embed.acast.com/5ece4e1d6bdd224ca43e7d36/64a7ee4ec632c000126edb33","members":["56639"],"rows":[["2004-summer-cycling-v1.json","Cycling Men's Road Race, Individual","56639","Mads Kaggestad",null,"DNF","",null]]},{"id":"139033","name":"Hellen Obiri","qid":"Q438827","sport":"Athletics","noc":"KEN","birth":"1989-12-13","slug":"hellen-obiri-ali-on-the-run-boston","title":"Hellen Obiri, Conner Mantz och Dakotah Popehn inför Boston Marathon 2025","en":"Hellen Obiri, Conner Mantz and Dakotah Popehn ahead of the 2025 Boston Marathon","source":"Ali on the Run Show · Libsyn","language":"Engelska","duration":"48 min","provider":"libsyn","embed":"https://html5-player.libsyn.com/embed/episode/id/36300550/height/90/theme/custom/thumbnail/yes/direction/forward/render-playlist/no/custom-color/000000/","members":["139033","87792"],"rows":[["2012-summer-athletics-v1.json","Athletics Women's 1,500 metres","87792","Hellen Obiri",7,"OK","","4:16.57"],["2016-summer-athletics-v1.json","Athletics Women's 5,000 metres","87792","Hellen Obiri",2,"OK","Silver","14:29.77"],["2020-summer-athletics-v1.json","Athletics 5,000 metres, Women","139033","Hellen Obiri",2,"OK","Silver","14:38.36"],["2020-summer-athletics-v1.json","Athletics 10,000 metres, Women","139033","Hellen Obiri",4,"OK","","30:24.27"],["2024-summer-athletics-v1.json","Athletics Marathon, Women","139033","Hellen Obiri",3,"OK","Bronze","2:23:10"]]}];

for (const {id:athlete,qid,slug,name,title,embed,sport,noc,provider,rows} of media0030){
 shootingSelect.value=sport;shootingSelect.onchange();
 const matches=filterMedia(all,{kind:'podcast',sport,athlete,query:name});assert.equal(matches.length,1);const item=matches[0];assert.equal(item.qid,qid);assert.equal(item.id,slug);assert.equal(item.embed,embed);assert.equal(all.filter(x=>x.id===slug||x.embed===embed).length,1);
 pbSearch.value=title;pbSearch.oninput();assert.equal(titles().length,1);assert.equal(titles()[0],item.title);assert.equal(pbPlayer.children.length,0);gridMedia.children[0].children[0].click();assert.equal(pbPlayer.children[0].src,embed);assert.equal(pbPlayer.children[0].className,provider==='libsyn'?'media-audio media-libsyn':'media-audio');assert.equal(pbDialog.children[3].children.length,1);pbDialog.close();assert.equal(pbPlayer.children.length,0);
 for(const [file,event,id,certName,rank,status,medal,time] of rows){const d=JSON.parse(readFileSync(new URL('../public/results/'+file,import.meta.url)));const rr=d.events.filter(e=>e.event===event).flatMap(e=>e.rows).filter(r=>r.id===id);assert.equal(rr.length,1);assert.deepEqual([rr[0].name,rr[0].noc,rr[0].rank,rr[0].status,rr[0].medal,rr[0].time??null],[certName,noc,rank,status,medal,time]);}
}
shootingSelect.value='';pbSearch.value='';shootingSelect.onchange();console.log('PASS Kaggestad/Obiri in Media exact six career rows, uniqueness and lazy cleanup');

const media0100=[{"id":"110459","name":"Daniela Silivaș","qid":"Q237283","sport":"Gymnastics","noc":"ROU","birth":"1972-05-09","slug":"daniela-silivas-dance-dad-la28","title":"Daniela Silivaș om gymnastiken, Seoul 1988 och vägen till OS-gulden","en":"Daniela Silivaș on gymnastics, Seoul 1988 and the road to Olympic gold","source":"Dance Dad with John Corella · Podbean","language":"Engelska","duration":"55 min","provider":"podbean","embed":"https://www.podbean.com/player-v2/?from=embed&i=esfxn-1b220dc-pb&square=1&share=1&download=1&fonts=Arial&skin=1&font-color=auto&rtl=0&logo_link=episode_page&btn-skin=7&size=300","rows":[["1988-summer-gymnastics-v1.json","Gymnastics Women's Balance Beam","110459","Daniela Silivaș",1,"OK","Gold",19.924,null],["1988-summer-gymnastics-v1.json","Gymnastics Women's Floor Exercise","110459","Daniela Silivaș",1,"OK","Gold",19.937,null],["1988-summer-gymnastics-v1.json","Gymnastics Women's Individual All-Around","110459","Daniela Silivaș",2,"OK","Silver",79.637,null],["1988-summer-gymnastics-v1.json","Gymnastics Women's Team All-Around","110459","Daniela Silivaș",2,"OK","Silver",394.125,null],["1988-summer-gymnastics-v1.json","Gymnastics Women's Uneven Bars","110459","Daniela Silivaș",1,"OK","Gold",20,null],["1988-summer-gymnastics-v1.json","Gymnastics Women's Horse Vault","110459","Daniela Silivaș",3,"OK","Bronze",19.818,null]]},{"id":"8729","name":"Grégory Baugé","qid":"Q553634","sport":"Cycling","noc":"FRA","birth":"1985-01-31","slug":"gregory-bauge-glad-one","title":"Grégory Baugé om bancyklingen och övergången från medaljör till tränare","en":"Grégory Baugé on track cycling and his transition from medallist to coach","source":"The GLAD ONE Podcast · Acast","language":"Franska","duration":"1 tim 7 min","provider":"acast","embed":"https://embed.acast.com/64ca6f7806bb6f0011901426/66242ff809a932001210af8c","rows":[["2008-summer-cycling-v1.json","Cycling Men's Keirin","8729","Grégory Baugé",7,"OK","",null,null],["2008-summer-cycling-v1.json","Cycling Men's Team Sprint","8729","Grégory Baugé",2,"OK","Silver",null,"0:43.651"],["2012-summer-cycling-v1.json","Cycling Men's Sprint","8729","Grégory Baugé",2,"OK","Silver",null,null],["2012-summer-cycling-v1.json","Cycling Men's Team Sprint","8729","Grégory Baugé",2,"OK","Silver",null,"0:43.013"],["2016-summer-cycling-v1.json","Cycling Men's Sprint","8729","Gregory Bauge",7,"OK","",null,null],["2016-summer-cycling-v1.json","Cycling Men's Team Sprint","8729","Grgory Benot Baug",3,"OK","Bronze",null,"0:43.143"]]}];

for (const {id:athlete,qid,slug,name,title,embed,sport,noc,provider,rows} of media0100){
 shootingSelect.value=sport;shootingSelect.onchange();
 const matches=filterMedia(all,{kind:'podcast',sport,athlete,query:name});assert.equal(matches.length,1);const item=matches[0];assert.equal(item.qid,qid);assert.equal(item.id,slug);assert.equal(item.embed,embed);assert.equal(all.filter(x=>x.id===slug||x.embed===embed).length,1);
 pbSearch.value=title;pbSearch.oninput();assert.equal(titles().length,1);assert.equal(titles()[0],item.title);assert.equal(pbPlayer.children.length,0);gridMedia.children[0].children[0].click();assert.equal(pbPlayer.children[0].src,embed);assert.equal(pbPlayer.children[0].className,provider==='podbean'?'media-audio media-podbean':'media-audio');assert.equal(pbDialog.children[3].children.length,1);pbDialog.close();assert.equal(pbPlayer.children.length,0);
 for(const [file,event,id,certName,rank,status,medal,score,time] of rows){const d=JSON.parse(readFileSync(new URL('../public/results/'+file,import.meta.url)));const rr=d.events.filter(e=>e.event===event).flatMap(e=>e.rows).filter(r=>r.id===id);assert.equal(rr.length,1);assert.deepEqual([rr[0].name,rr[0].noc,rr[0].rank,rr[0].status,rr[0].medal,rr[0].score??null,rr[0].time??null],[certName,noc,rank,status,medal,score,time]);}
}
shootingSelect.value='';pbSearch.value='';shootingSelect.onchange();console.log('PASS Silivaș/Baugé in Media, exact twelve career rows, uniqueness and lazy cleanup');

const media0130=[{"id":"149114","name":"Anna Gibson","qid":"Q136384620","sport":"Ski Mountaineering","noc":"USA","birth":"1999-05-07","slug":"anna-gibson-cam-smith-freetrail-olympic","title":"Anna Gibson och Cam Smith inför skidalpinismens OS-debut 2026","en":"Anna Gibson and Cam Smith ahead of ski mountaineering’s Olympic debut in 2026","source":"The Freetrail Podcast · Dylan Bowman · Libsyn","language":"Engelska","duration":"1 tim 13 min","provider":"libsyn","embed":"https://html5-player.libsyn.com/embed/episode/id/39998740/height/90/theme/custom/thumbnail/yes/direction/forward/render-playlist/no/custom-color/000000/","rows":[["2026-winter-ski-mountaineering-v1.json","Ski Mountaineering Relay, Mixed","149114","Anna Gibson",4,"OK","","27:40.43"],["2026-winter-ski-mountaineering-v1.json","Ski Mountaineering Sprint, Women","149114","Anna Gibson",9,"OK","","3:15.69"]]},{"id":"149099","name":"Cam Smith","qid":"Q137714385","sport":"Ski Mountaineering","noc":"USA","birth":"1995-09-18","slug":"cam-smith-freetrail-mountain","title":"Cam Smith om sin väg in i skidalpinism och bergslöpning","en":"Cam Smith on his path into ski mountaineering and mountain running","source":"The Freetrail Podcast · Dylan Bowman · Libsyn","language":"Engelska","duration":"1 tim 17 min","provider":"libsyn","embed":"https://html5-player.libsyn.com/embed/episode/id/22132562/height/90/theme/custom/thumbnail/yes/direction/forward/render-playlist/no/custom-color/000000/","rows":[["2026-winter-ski-mountaineering-v1.json","Ski Mountaineering Relay, Mixed","149099","Cam Smith",4,"OK","","27:40.43"],["2026-winter-ski-mountaineering-v1.json","Ski Mountaineering Sprint, Men","149099","Cam Smith",11,"OK","","2:50.74"]]}];

for (const {id:athlete,qid,slug,name,title,embed,sport,noc,provider,rows} of media0130){
 shootingSelect.value=sport;shootingSelect.onchange();
 const matches=filterMedia(all,{kind:'podcast',sport,athlete,query:name});assert.equal(matches.length,1);const item=matches[0];assert.equal(item.qid,qid);assert.equal(item.id,slug);assert.equal(item.embed,embed);assert.equal(all.filter(x=>x.id===slug||x.embed===embed).length,1);
 pbSearch.value=title;pbSearch.oninput();assert.equal(titles().length,1);assert.equal(titles()[0],item.title);assert.equal(pbPlayer.children.length,0);gridMedia.children[0].children[0].click();assert.equal(pbPlayer.children[0].src,embed);assert.equal(pbPlayer.children[0].className,'media-audio media-libsyn');assert.equal(pbDialog.children[3].children.length,1);pbDialog.close();assert.equal(pbPlayer.children.length,0);
 for(const [file,event,id,certName,rank,status,medal,time] of rows){const d=JSON.parse(readFileSync(new URL('../public/results/'+file,import.meta.url)));const rr=d.events.filter(e=>e.event===event).flatMap(e=>e.rows).filter(r=>r.id===id);assert.equal(rr.length,1);assert.deepEqual([rr[0].name,rr[0].noc,rr[0].rank,rr[0].status,rr[0].medal,rr[0].time??null],[certName,noc,rank,status,medal,time]);}
}
assert.equal(filterMedia(all,{kind:'podcast',sport:'Ski Mountaineering',query:'Cam Smith'}).filter(x=>media0130.some(y=>y.slug===x.id)).length,2);
shootingSelect.value='';pbSearch.value='';shootingSelect.onchange();console.log('PASS Gibson/Smith in Media, exact four career rows, unique episodes and lazy cleanup');

const media0200=[{"id":"65818","name":"Perrine Laffont","qid":"Q15712845","sport":"Freestyle Skiing","noc":"FRA","birth":"1998-10-28","slug":"perrine-laffont-extraterrien","title":"Perrine Laffont om puckelpist, laganda och ambitioner","en":"Perrine Laffont on moguls, teamwork and ambition","source":"Extraterrien – Sport · Acast","language":"Franska","duration":"56 min","provider":"acast","embed":"https://embed.acast.com/85b0db36-e94b-4f90-a1ef-6d5919e60498/e6303f0d-f335-441e-b705-1498771a4dde","rows":[["2014-winter-freestyle-skiing-v1.json","Freestyle Skiing Women's Moguls","65818","Perrine Laffont",14,"OK","",null,null],["2018-winter-freestyle-skiing-v1.json","Freestyle Skiing Moguls, Women","65818","Perrine Laffont",1,"OK","Gold",78.65,null],["2022-winter-freestyle-skiing-v1.json","Freestyle Skiing Moguls, Women","65818","Perrine Laffont",4,"OK","",77.36,null],["2026-winter-freestyle-skiing-v1.json","Freestyle Skiing Moguls, Women","65818","Perrine Laffont",3,"OK","Bronze",78.0,null],["2026-winter-freestyle-skiing-v1.json","Freestyle Skiing Dual Moguls, Women","65818","Perrine Laffont",4,"OK","",null,null]]},{"id":"119937","name":"Marielle Thompson","qid":"Q514175","sport":"Freestyle Skiing","noc":"CAN","birth":"1992-06-15","slug":"marielle-thompson-low-pressure","title":"Marielle Thompson om skicross och det kanadensiska landslagets framgångar","en":"Marielle Thompson on ski cross and the Canadian national team’s success","source":"Low Pressure Podcast · Libsyn","language":"Engelska","duration":"1 tim 33 min","provider":"libsyn","embed":"https://html5-player.libsyn.com/embed/episode/id/30979823/height/90/theme/custom/thumbnail/no/direction/backward/render-playlist/no/custom-color/3f5e5e/","rows":[["2014-winter-freestyle-skiing-v1.json","Freestyle Skiing Women's Ski Cross","119937","Marielle Thompson",1,"OK","Gold",null,null],["2018-winter-freestyle-skiing-v1.json","Freestyle Skiing Ski Cross, Women","119937","Marielle Thompson",17,"OK","",null,null],["2022-winter-freestyle-skiing-v1.json","Freestyle Skiing Ski Cross, Women","119937","Marielle Thompson",2,"OK","Silver",null,null],["2026-winter-freestyle-skiing-v1.json","Freestyle Skiing Ski Cross, Women","119937","Marielle Thompson",14,"OK","",null,null]]}];

for (const {id:athlete,qid,slug,name,title,embed,sport,noc,provider,rows} of media0200){
 shootingSelect.value=sport;shootingSelect.onchange();
 const matches=filterMedia(all,{kind:'podcast',sport,athlete,query:name});assert.equal(matches.length,1);const item=matches[0];assert.equal(item.qid,qid);assert.equal(item.id,slug);assert.equal(item.embed,embed);assert.equal(all.filter(x=>x.id===slug||x.embed===embed).length,1);
 pbSearch.value=title;pbSearch.oninput();assert.equal(titles().length,1);assert.equal(titles()[0],item.title);assert.equal(pbPlayer.children.length,0);gridMedia.children[0].children[0].click();assert.equal(pbPlayer.children[0].src,embed);assert.equal(pbPlayer.children[0].className,provider==='libsyn'?'media-audio media-libsyn':'media-audio');assert.equal(pbDialog.children[3].children.length,1);pbDialog.close();assert.equal(pbPlayer.children.length,0);
 for(const [file,event,id,certName,rank,status,medal,score,time] of rows){const d=JSON.parse(readFileSync(new URL('../public/results/'+file,import.meta.url)));const rr=d.events.filter(e=>e.event===event).flatMap(e=>e.rows).filter(r=>r.id===id);assert.equal(rr.length,1);assert.deepEqual([rr[0].name,rr[0].noc,rr[0].rank,rr[0].status,rr[0].medal,rr[0].score??null,rr[0].time??null],[certName,noc,rank,status,medal,score,time]);}
}
shootingSelect.value='';pbSearch.value='';shootingSelect.onchange();console.log('PASS Laffont/Thompson in Media, exact nine career rows, unique episodes and lazy cleanup');

const media0230=[{"id":"157227","name":"Guillaume Cizeron","qid":"Q5616031","sport":"Figure Skating","nocs":["FRA"],"birth":"1994-11-12","ids":["157227","135869"],"slug":"guillaume-cizeron-gabriella-papadakis-belle-trace","title":"Guillaume Cizeron och Gabriella Papadakis om isdans och OS-guldet i Peking 2022","en":"Guillaume Cizeron and Gabriella Papadakis on ice dance and Olympic gold at Beijing 2022","source":"Belle Trace – Florence Masnada · Acast","language":"Franska","duration":"54 min","embed":"https://embed.acast.com/178b0a7a-024e-410c-96b9-ed5d19751add/638ccf0eac0ab600122215d8","rows":[["2018-winter-figure-skating-v1.json","Figure Skating Ice Dance, Mixed","157227","Guillaume Cizeron","FRA",2,"OK","Silver",205.28,null],["2022-winter-figure-skating-v1.json","Figure Skating Ice Dance, Mixed","157227","Guillaume Cizeron","FRA",1,"OK","Gold",226.98,null],["2026-winter-figure-skating-v1.json","Figure Skating Ice Dance, Mixed","157227","Guillaume Cizeron","FRA",1,"OK","Gold",225.82,null],["2026-winter-figure-skating-v1.json","Figure Skating Team, Mixed","157227","Guillaume Cizeron","FRA",6,"OK","",24,null],["2018-winter-figure-skating-v1.json","Figure Skating Ice Dance, Mixed","135869","Gabriella Papadakis","FRA",2,"OK","Silver",205.28,null],["2022-winter-figure-skating-v1.json","Figure Skating Ice Dance, Mixed","135869","Gabriella Papadakis","FRA",1,"OK","Gold",226.98,null]]},{"id":"151549","name":"Michaël Guigou","qid":"Q445935","sport":"Handball","nocs":["FRA"],"birth":"1982-01-28","ids":["151549","43698"],"slug":"michael-guigou-belle-trace","title":"Michaël Guigou om fransk handboll, OS-gulden och ledarskap","en":"Michaël Guigou on French handball, Olympic gold and leadership","source":"Belle Trace – Florence Masnada · Acast","language":"Franska","duration":"50 min","embed":"https://embed.acast.com/178b0a7a-024e-410c-96b9-ed5d19751add/6394b8cb28c3c900110851d1","rows":[["2004-summer-handball-v1.json","Handball Men's Handball","43698","Michaël Guigou","FRA",5,"OK","",null,null],["2008-summer-handball-v1.json","Handball Men's Handball","43698","Michaël Guigou","FRA",1,"OK","Gold",null,null],["2012-summer-handball-v1.json","Handball Men's Handball","43698","Michal Yves Robert Guigou","FRA",1,"OK","Gold",null,null],["2016-summer-handball-v1.json","Handball Men's Handball","43698","Michal Yves Robert Guigou","FRA",2,"OK","Silver",null,null],["2016-summer-handball-v2.json","Handball Men's Handball","43698","Michal Yves Robert Guigou","FRA",2,"OK","Silver",null,null],["2020-summer-handball-v1.json","Handball Handball, Men","151549","Michaël Guigou","FRA",1,"OK","Gold",null,null]]},{"id":"131154","name":"Katarina Witt","qid":"Q58028","sport":"Figure Skating","nocs":["GDR","GER"],"birth":"1965-12-03","ids":["131154"],"slug":"katarina-witt-belle-trace","title":"Katarina Witt om konståkning, OS-guld och pressen under kalla kriget","en":"Katarina Witt on figure skating, Olympic gold and the pressure of the Cold War","source":"Belle Trace – Florence Masnada · Acast","language":"Engelska","duration":"19 min","embed":"https://embed.acast.com/178b0a7a-024e-410c-96b9-ed5d19751add/65cf63a80357880016689098","rows":[["1984-winter-figure-skating-v1.json","Figure Skating Women's Singles","131154","Katarina Witt","GDR",1,"OK","Gold",3.2,null],["1988-winter-figure-skating-v1.json","Figure Skating Women's Singles","131154","Katarina Witt","GDR",1,"OK","Gold",null,null],["1994-winter-figure-skating-v1.json","Figure Skating Women's Singles","131154","Katarina Witt","GER",7,"OK","",11.0,null]]}];

for (const {id:athlete,qid,slug,name,title,embed,sport,rows} of media0230){
 shootingSelect.value=sport;shootingSelect.onchange();
 const matches=filterMedia(all,{kind:'podcast',sport,athlete,query:name});assert.equal(matches.length,1);const item=matches[0];assert.equal(item.qid,qid);assert.equal(item.id,slug);assert.equal(item.embed,embed);assert.equal(all.filter(x=>x.id===slug||x.embed===embed).length,1);
 pbSearch.value=title;pbSearch.oninput();assert.equal(titles().length,1);assert.equal(titles()[0],item.title);assert.equal(pbPlayer.children.length,0);gridMedia.children[0].children[0].click();assert.equal(pbPlayer.children[0].src,embed);assert.equal(pbPlayer.children[0].className,'media-audio');assert.equal(pbDialog.children[3].children.length,1);pbDialog.close();assert.equal(pbPlayer.children.length,0);
 for(const [file,event,id,certName,noc,rank,status,medal,score,time] of rows){const d=JSON.parse(readFileSync(new URL('../public/results/'+file,import.meta.url)));const rr=d.events.filter(e=>e.event===event).flatMap(e=>e.rows).filter(r=>r.id===id);assert.equal(rr.length,1);assert.deepEqual([rr[0].name,rr[0].noc,rr[0].rank,rr[0].status,rr[0].medal,rr[0].score??null,rr[0].time??null],[certName,noc,rank,status,medal,score,time]);}
}
assert(filterMedia(all,{kind:'podcast',query:'Gabriella Papadakis'}).some(x=>x.id===media0230[0].slug));
assert(filterMedia(all,{kind:'podcast',query:'Gabriella Papadakis'}).some(x=>x.id==='gabriella-papadakis-anything-goes-skate-america'));
shootingSelect.value='';pbSearch.value='';shootingSelect.onchange();console.log('PASS Belle Trace 3 Media entries, 15 unchanged certificate rows, unique originals, lazy cleanup');

const media0300=[{"id":"84626","name":"Mats Näslund","qid":"Q742452","sport":"Ice Hockey","nocs":["SWE"],"birth":"1959-10-31","ids":["84626"],"slug":"mats-naslund-femtefemman","title":"Mats Näslund om hockeykarriären, Stanley Cup och återkomsten till NHL","en":"Mats Näslund on his hockey career, the Stanley Cup and his return to the NHL","source":"Femtefemman · Acast","language":"Svenska","duration":"1 tim 18 min","embed":"https://embed.acast.com/9881476d-e25f-4b4f-8dfc-dfcc11d27de1/61faf338567b9f0013c19262","rows":[["1980-winter-ice-hockey-v1.json","Ice Hockey Men's Ice Hockey","84626","Mats Näslund","SWE",3,"OK","Bronze",null,null],["1992-winter-ice-hockey-v1.json","Ice Hockey Men's Ice Hockey","84626","Mats Näslund","SWE",5,"OK","",null,null],["1994-winter-ice-hockey-v1.json","Ice Hockey Men's Ice Hockey","84626","Mats Näslund","SWE",1,"OK","Gold",null,null]]},{"id":"112706","name":"Håkan Södergren","qid":"Q1339803","sport":"Ice Hockey","nocs":["SWE"],"birth":"1959-06-14","ids":["112706"],"slug":"hakan-sodergren-sporthuset","title":"Håkan Södergren om hockeyminnen, Tre Kronor och karriären som tv-expert","en":"Håkan Södergren on hockey memories, Sweden’s national team and his broadcasting career","source":"Sporthuset · Acast","language":"Svenska","duration":"1 tim 9 min","embed":"https://embed.acast.com/651a7761ebbe5d00111d5805/681272d5f3c711a5d0223d2e","rows":[["1984-winter-ice-hockey-v1.json","Ice Hockey Men's Ice Hockey","112706","Håkan Södergren","SWE",3,"OK","Bronze",null,null],["1988-winter-ice-hockey-v1.json","Ice Hockey Men's Ice Hockey","112706","Håkan Södergren","SWE",3,"OK","Bronze",null,null]]},{"id":"143185","name":"Giles Scott","qid":"Q20063711","sport":"Sailing","nocs":["GBR"],"birth":"1987-06-23","ids":["108000","143185"],"slug":"giles-scott-seilmagasinet","title":"Giles Scott om Finnjollen, OS-guldet i Rio och uppladdningen inför Tokyo","en":"Giles Scott on Finn sailing, Olympic gold in Rio and preparing for Tokyo","source":"SEILmagasinet Podcast med Mikkel Thommessen · Acast","language":"Engelska","duration":"22 min","embed":"https://embed.acast.com/5fc4911ab7f5454ffe663e0a/619e8d80a107c40013869207","rows":[["2016-summer-sailing-v1.json","Sailing Men's One Person Heavyweight Dinghy","108000","Giles Scott","GBR",1,"OK","Gold",36,null],["2020-summer-sailing-v1.json","Sailing One-Person Heavyweight Dinghy (Finn), Men","143185","Giles Scott","GBR",1,"OK","Gold",36,null]]}];

for (const {id:athlete,qid,slug,name,title,embed,sport,rows} of media0300){
 shootingSelect.value=sport;shootingSelect.onchange();
 const matches=filterMedia(all,{kind:'podcast',sport,athlete,query:name});assert.equal(matches.length,1);const item=matches[0];assert.equal(item.qid,qid);assert.equal(item.id,slug);assert.equal(item.embed,embed);assert.equal(all.filter(x=>x.id===slug||x.embed===embed).length,1);
 pbSearch.value=title;pbSearch.oninput();assert.equal(titles().length,1);assert.equal(titles()[0],item.title);assert.equal(pbPlayer.children.length,0);gridMedia.children[0].children[0].click();assert.equal(pbPlayer.children[0].src,embed);assert.equal(pbPlayer.children[0].className,'media-audio');assert.equal(pbDialog.children[3].children.length,1);pbDialog.close();assert.equal(pbPlayer.children.length,0);
 for(const [file,event,id,certName,noc,rank,status,medal,score,time] of rows){const d=JSON.parse(readFileSync(new URL('../public/results/'+file,import.meta.url)));const rr=d.events.filter(e=>e.event===event).flatMap(e=>e.rows).filter(r=>r.id===id);assert.equal(rr.length,1);assert.deepEqual([rr[0].name,rr[0].noc,rr[0].rank,rr[0].status,rr[0].medal,rr[0].score??null,rr[0].time??null],[certName,noc,rank,status,medal,score,time]);}
}
shootingSelect.value='';pbSearch.value='';shootingSelect.onchange();console.log('PASS Näslund, Södergren and Scott in Media, exact seven certificate scopes, uniqueness and lazy cleanup');

const media0330=[{"id":"88288","name":"Mattias Öhlund","qid":"Q944255","sport":"Ice Hockey","nocs":["SWE"],"birth":"1976-09-09","ids":["88288"],"slug":"mattias-ohlund-holmgren-moter","title":"Mattias Öhlund om hockeykarriären, OS-guldet och livet i NHL","en":"Mattias Öhlund on his hockey career, Olympic gold and life in the NHL","source":"Holmgren Möter – Niklas Holmgren · Acast","language":"Svenska","duration":"1 tim 33 min","provider":"acast","embed":"https://embed.acast.com/1ec35e91-e601-43e0-b217-0fb2a8f44aee/eb297277-8b3a-430d-950d-8820ea55a988","rows":[["1998-winter-ice-hockey-v1.json","Ice Hockey Men's Ice Hockey","88288","Mattias Ohlund","SWE",5,"OK","",null,null],["2002-winter-ice-hockey-v1.json","Ice Hockey Men's Ice Hockey","88288","Mattias Öhlund","SWE",5,"OK","",null,null],["2006-winter-ice-hockey-v1.json","Ice Hockey Men's Ice Hockey","88288","Mattias Öhlund","SWE",1,"OK","Gold",null,null],["2010-winter-ice-hockey-v1.json","Ice Hockey Men's Ice Hockey","88288","Mattias Öhlund","SWE",5,"OK","",null,null]]},{"id":"119569","name":"Michael Thelvén","qid":"Q653592","sport":"Ice Hockey","nocs":["SWE"],"birth":"1961-01-07","ids":["119569"],"slug":"michael-thelven-holmgren-moter","title":"Michael Thelvén om Djurgården, Boston Bruins och livet som hockeyexpert","en":"Michael Thelvén on Djurgården, the Boston Bruins and his career as a hockey analyst","source":"Holmgren Möter – Niklas Holmgren · Acast","language":"Svenska","duration":"1 tim 38 min","provider":"acast","embed":"https://embed.acast.com/1ec35e91-e601-43e0-b217-0fb2a8f44aee/60de0ded75acb20014a8ec60","rows":[["1984-winter-ice-hockey-v1.json","Ice Hockey Men's Ice Hockey","119569","Michael Thelvén","SWE",3,"OK","Bronze",null,null]]},{"id":"89492","name":"Stefan Örnskog","qid":"Q948426","sport":"Ice Hockey","nocs":["SWE"],"birth":"1969-04-04","ids":["89492"],"slug":"stefan-ornskog-bla-vibbar","title":"Stefan Örnskog om OS-guldet i Lillehammer 1994 och åren i HV71","en":"Stefan Örnskog on Olympic gold at Lillehammer 1994 and his years at HV71","source":"Blå Vibbar · Daniel Högberg · Libsyn","language":"Svenska","duration":"58 min","provider":"libsyn","embed":"https://html5-player.libsyn.com/embed/episode/id/9396194/height/90/theme/custom/thumbnail/yes/direction/forward/render-playlist/no/custom-color/000000/","rows":[["1994-winter-ice-hockey-v1.json","Ice Hockey Men's Ice Hockey","89492","Stefan Örnskog","SWE",1,"OK","Gold",null,null]]}];

for (const {id:athlete,qid,slug,name,title,embed,sport,rows,provider} of media0330){
 shootingSelect.value=sport;shootingSelect.onchange();
 const matches=filterMedia(all,{kind:'podcast',sport,athlete,query:name});assert.equal(matches.length,1);const item=matches[0];assert.equal(item.qid,qid);assert.equal(item.id,slug);assert.equal(item.embed,embed);assert.equal(all.filter(x=>x.id===slug||x.embed===embed).length,1);
 pbSearch.value=title;pbSearch.oninput();assert.equal(titles().length,1);assert.equal(titles()[0],item.title);assert.equal(pbPlayer.children.length,0);gridMedia.children[0].children[0].click();assert.equal(pbPlayer.children[0].src,embed);assert.equal(pbPlayer.children[0].className,provider==='libsyn'?'media-audio media-libsyn':'media-audio');assert.equal(pbDialog.children[3].children.length,1);pbDialog.close();assert.equal(pbPlayer.children.length,0);
 for(const [file,event,id,certName,noc,rank,status,medal,score,time] of rows){const d=JSON.parse(readFileSync(new URL('../public/results/'+file,import.meta.url)));const rr=d.events.filter(e=>e.event===event).flatMap(e=>e.rows).filter(r=>r.id===id);assert.equal(rr.length,1);assert.deepEqual([rr[0].name,rr[0].noc,rr[0].rank,rr[0].status,rr[0].medal,rr[0].score??null,rr[0].time??null],[certName,noc,rank,status,medal,score,time]);}
}
shootingSelect.value='';pbSearch.value='';shootingSelect.onchange();console.log('PASS Öhlund, Thelvén and Örnskog in Media, exact six certificate scopes, uniqueness and lazy cleanup');

const media0400=[{"id":"149123","name":"Lara Hamilton","qid":"Q137920389","sport":"Ski Mountaineering","nocs":["AUS"],"birth":"1998-06-10","ids":["149123"],"slug":"lara-hamilton-challenges-that-change-us","title":"Lara Hamilton om skidalpinismen och vägen mot OS 2026","en":"Lara Hamilton on ski mountaineering and her road to the 2026 Olympics","source":"Challenges That Change Us · Ali Flynn · Acast","language":"Engelska","duration":"59 min","provider":"acast","embed":"https://embed.acast.com/624a4a024a85240012f497d4/693cbf549bb376c45d720d1c","rows":[["2026-winter-ski-mountaineering-v1.json","Ski Mountaineering Relay, Mixed","149123","Lara Hamilton","AUS",12,"OK","",null,"32:33.45"],["2026-winter-ski-mountaineering-v1.json","Ski Mountaineering Sprint, Women","149123","Lara Hamilton","AUS",18,"OK","",null,"3:39.25"]]},{"id":"37","name":"Ann Kristin Aarønes","qid":"Q270197","sport":"Football","nocs":["NOR"],"birth":"1973-01-19","ids":["37"],"slug":"ann-kristin-aarones-typisk-uavgjort","title":"Ann Kristin Aarønes om norsk damfotboll och VM-guldet 1995","en":"Ann Kristin Aarønes on Norwegian women’s football and the 1995 World Cup title","source":"Typisk Uavgjort · iÅlesund · Acast","language":"Norska","duration":"44 min","provider":"acast","embed":"https://embed.acast.com/69b17f72a9beefe722d6df91/6a29345e74e72c6295dd4e0f","rows":[["1996-summer-football-v1.json","Football Women's Football","37","Ann Kristin Aarønes","NOR",3,"OK","Bronze",null,null]]}];

for (const {id:athlete,qid,slug,name,title,embed,sport,rows,provider} of media0400){
 shootingSelect.value=sport;shootingSelect.onchange();
 const matches=filterMedia(all,{kind:'podcast',sport,athlete,query:name});assert.equal(matches.length,1);const item=matches[0];assert.equal(item.qid,qid);assert.equal(item.id,slug);assert.equal(item.embed,embed);assert.equal(all.filter(x=>x.id===slug||x.embed===embed).length,1);
 pbSearch.value=title;pbSearch.oninput();assert.equal(titles().length,1);assert.equal(titles()[0],item.title);assert.equal(pbPlayer.children.length,0);gridMedia.children[0].children[0].click();assert.equal(pbPlayer.children[0].src,embed);assert.equal(pbPlayer.children[0].className,provider==='libsyn'?'media-audio media-libsyn':'media-audio');assert.equal(pbDialog.children[3].children.length,1);pbDialog.close();assert.equal(pbPlayer.children.length,0);
 for(const [file,event,id,certName,noc,rank,status,medal,score,time] of rows){const d=JSON.parse(readFileSync(new URL('../public/results/'+file,import.meta.url)));const rr=d.events.filter(e=>e.event===event).flatMap(e=>e.rows).filter(r=>r.id===id);assert.equal(rr.length,1);assert.deepEqual([rr[0].name,rr[0].noc,rr[0].rank,rr[0].status,rr[0].medal,rr[0].score??null,rr[0].time??null],[certName,noc,rank,status,medal,score,time]);}
}
shootingSelect.value='';pbSearch.value='';shootingSelect.onchange();console.log('PASS Hamilton and Aarønes in Media, exact three certificate scopes, uniqueness and lazy cleanup');

const media0430=[{"id":"49081","name":"Steinar Hoen","qid":"Q947814","sport":"Athletics","nocs":["NOR"],"birth":"1971-02-08","ids":["49081"],"slug":"steinar-hoen-kompodden","title":"Steinar Hoen om Bislett Games och internationell friidrott","en":"Steinar Hoen on the Bislett Games and international athletics","source":"Kompodden · Kommunikasjonsforeningen · Acast","language":"Norska","duration":"54 min","provider":"acast","embed":"https://embed.acast.com/64e46e675fcb340011bafcdd/6a16ab798ff41815a8c7249d","rows":[["1992-summer-athletics-v1.json","Athletics Men's High Jump","49081","Steinar Hoen","NOR",null,"AC","",null,null],["1996-summer-athletics-v1.json","Athletics Men's High Jump","49081","Steinar Hoen","NOR",5,"OK","",2.32,null]]},{"id":"50427","name":"Rune Høydahl","qid":"Q2625324","sport":"Cycling","nocs":["NOR"],"birth":"1969-12-10","ids":["50427"],"slug":"rune-hoydahl-gode-dager","title":"Rune Høydahl om sin karriär inom mountainbike","en":"Rune Høydahl on his mountain biking career","source":"Gode Dager · Acast","language":"Norska","duration":"74 min","provider":"acast","embed":"https://embed.acast.com/5f846dbc69fe620b14900d0f/644e3c6ff2675e00117660ff","rows":[["1996-summer-cycling-v1.json","Cycling Men's Mountainbike, Cross-Country","50427","Rune Høydahl","NOR",11,"OK","",null,"2:28:16"],["2000-summer-cycling-v1.json","Cycling Men's Mountainbike, Cross-Country","50427","Rune Høydahl","NOR",null,"DNF","",null,null]]},{"id":"100714","name":"Linn-Kristin Riegelhuth Koren","qid":"Q18755","sport":"Handball","nocs":["NOR"],"birth":"1984-08-01","ids":["100714"],"slug":"linn-kristin-riegelhuth-koren-gode-dager","title":"Linn-Kristin Riegelhuth Koren om att växa upp som elitidrottare","en":"Linn-Kristin Riegelhuth Koren on growing up as an elite athlete","source":"Gode Dager · Acast","language":"Norska","duration":"52 min","provider":"acast","embed":"https://embed.acast.com/5f846dbc69fe620b14900d0f/61edccd683f7a700132767f9","rows":[["2008-summer-handball-v1.json","Handball Women's Handball","100714","Linn-Kristin Riegelhuth Koren","NOR",1,"OK","Gold",null,null],["2012-summer-handball-v1.json","Handball Women's Handball","100714","Linn-Kristin Ullevoldster Riegelhuth Koren","NOR",1,"OK","Gold",null,null],["2016-summer-handball-v1.json","Handball Women's Handball","100714","Linn-Kristin Ullevoldster Riegelhuth Koren","NOR",3,"OK","Bronze",null,null],["2016-summer-handball-v2.json","Handball Women's Handball","100714","Linn-Kristin Ullevoldster Riegelhuth Koren","NOR",3,"OK","Bronze",null,null]]}];

for (const {id:athlete,qid,slug,name,title,embed,sport,rows,provider} of media0430){
 shootingSelect.value=sport;shootingSelect.onchange();
 const matches=filterMedia(all,{kind:'podcast',sport,athlete,query:name});assert.equal(matches.length,1);const item=matches[0];assert.equal(item.qid,qid);assert.equal(item.id,slug);assert.equal(item.embed,embed);assert.equal(all.filter(x=>x.id===slug||x.embed===embed).length,1);
 pbSearch.value=title;pbSearch.oninput();assert.equal(titles().length,1);assert.equal(titles()[0],item.title);assert.equal(pbPlayer.children.length,0);gridMedia.children[0].children[0].click();assert.equal(pbPlayer.children[0].src,embed);assert.equal(pbPlayer.children[0].className,provider==='libsyn'?'media-audio media-libsyn':'media-audio');assert.equal(pbDialog.children[3].children.length,1);pbDialog.close();assert.equal(pbPlayer.children.length,0);
 for(const [file,event,id,certName,noc,rank,status,medal,score,time] of rows){const d=JSON.parse(readFileSync(new URL('../public/results/'+file,import.meta.url)));const rr=d.events.filter(e=>e.event===event).flatMap(e=>e.rows).filter(r=>r.id===id);assert.equal(rr.length,1);assert.deepEqual([rr[0].name,rr[0].noc,rr[0].rank,rr[0].status,rr[0].medal,rr[0].score??null,rr[0].time??null],[certName,noc,rank,status,medal,score,time]);}
}
shootingSelect.value='';pbSearch.value='';shootingSelect.onchange();console.log('PASS Hoen, Høydahl and Riegelhuth Koren in Media, exact eight certificate scopes, uniqueness and lazy cleanup');

const media0500=[{"id":"107199","name":"Martin Schmitt","qid":"Q44713","sport":"Ski Jumping","nocs":["GER"],"birth":"1978-01-29","ids":["107199"],"slug":"martin-schmitt-hambuchen-friends","title":"Martin Schmitt om backhoppningen och OS-guldet 2002","en":"Martin Schmitt on ski jumping and his 2002 Olympic gold","source":"Hambüchen & Friends · Eurosport · Acast","language":"Tyska","duration":"33 min","provider":"acast","embed":"https://embed.acast.com/61e68c2ad9ce860012706146/62066b863172080012d887c0","rows":[["1998-winter-ski-jumping-v1.json","Ski Jumping Men's Normal Hill, Individual","107199","Martin Schmitt","GER",19,"OK","",199.5,null],["1998-winter-ski-jumping-v1.json","Ski Jumping Men's Large Hill, Individual","107199","Martin Schmitt","GER",14,"OK","",233.7,null],["1998-winter-ski-jumping-v1.json","Ski Jumping Men's Large Hill, Team","107199","Martin Schmitt","GER",2,"OK","Silver",897.4,null],["2002-winter-ski-jumping-v1.json","Ski Jumping Men's Normal Hill, Individual","107199","Martin Schmitt","GER",7,"OK","",250.0,null],["2002-winter-ski-jumping-v1.json","Ski Jumping Men's Large Hill, Individual","107199","Martin Schmitt","GER",10,"OK","",240.4,null],["2002-winter-ski-jumping-v1.json","Ski Jumping Men's Large Hill, Team","107199","Martin Schmitt","GER",1,"OK","Gold",974.1,null],["2006-winter-ski-jumping-v1.json","Ski Jumping Men's Large Hill, Individual","107199","Martin Schmitt","GER",19,"OK","",212.6,null],["2006-winter-ski-jumping-v1.json","Ski Jumping Men's Large Hill, Team","107199","Martin Schmitt","GER",4,"OK","",922.6,null],["2010-winter-ski-jumping-v1.json","Ski Jumping Men's Normal Hill, Individual","107199","Martin Schmitt","GER",10,"OK","",256.0,null],["2010-winter-ski-jumping-v1.json","Ski Jumping Men's Large Hill, Individual","107199","Martin Schmitt","GER",30,"OK","",182.4,null],["2010-winter-ski-jumping-v1.json","Ski Jumping Men's Large Hill, Team","107199","Martin Schmitt","GER",2,"OK","Silver",1035.8,null]]},{"id":"106347","name":"Aljona Savchenko","qid":"Q57518","sport":"Figure Skating","nocs":["UKR","GER"],"birth":"1984-01-19","ids":["106347"],"slug":"aljona-savchenko-hambuchen-friends","title":"Aljona Savchenko om vägen till OS-guldet i paråkning 2018","en":"Aljona Savchenko on her journey to Olympic pairs gold in 2018","source":"Hambüchen & Friends · Eurosport · Acast","language":"Tyska","duration":"36 min","provider":"acast","embed":"https://embed.acast.com/61e68c2ad9ce860012706146/6210d0d13443010014c05b0a","rows":[["2002-winter-figure-skating-v1.json","Figure Skating Mixed Pairs","106347","Aliona Savchenko","UKR",15,"OK","",null,null],["2006-winter-figure-skating-v1.json","Figure Skating Mixed Pairs","106347","Aliona Savchenko","GER",6,"OK","",180.15,null],["2010-winter-figure-skating-v1.json","Figure Skating Mixed Pairs","106347","Aljona Savchenko","GER",3,"OK","Bronze",210.6,null],["2014-winter-figure-skating-v1.json","Figure Skating Mixed Pairs","106347","Aliona Savchenko","GER",3,"OK","Bronze",215.78,null],["2018-winter-figure-skating-v1.json","Figure Skating Pairs, Mixed","106347","Aljona Sawtchenko","GER",1,"OK","Gold",235.9,null],["2018-winter-figure-skating-v1.json","Figure Skating Team, Mixed","106347","Aljona Sawtchenko","GER",7,"OK","",16,null]]}];

for (const {id:athlete,qid,slug,name,title,embed,sport,rows,provider} of media0500){
 shootingSelect.value=sport;shootingSelect.onchange();
 const matches=filterMedia(all,{kind:'podcast',sport,athlete,query:name});assert.equal(matches.length,1);const item=matches[0];assert.equal(item.qid,qid);assert.equal(item.id,slug);assert.equal(item.embed,embed);assert.equal(all.filter(x=>x.id===slug||x.embed===embed).length,1);
 pbSearch.value=title;pbSearch.oninput();assert.equal(titles().length,1);assert.equal(titles()[0],item.title);assert.equal(pbPlayer.children.length,0);gridMedia.children[0].children[0].click();assert.equal(pbPlayer.children[0].src,embed);assert.equal(pbPlayer.children[0].className,provider==='libsyn'?'media-audio media-libsyn':'media-audio');assert.equal(pbDialog.children[3].children.length,1);pbDialog.close();assert.equal(pbPlayer.children.length,0);
 for(const [file,event,id,certName,noc,rank,status,medal,score,time] of rows){const d=JSON.parse(readFileSync(new URL('../public/results/'+file,import.meta.url)));const rr=d.events.filter(e=>e.event===event).flatMap(e=>e.rows).filter(r=>r.id===id);assert.equal(rr.length,1);assert.deepEqual([rr[0].name,rr[0].noc,rr[0].rank,rr[0].status,rr[0].medal,rr[0].score??null,rr[0].time??null],[certName,noc,rank,status,medal,score,time]);}
}
shootingSelect.value='';pbSearch.value='';shootingSelect.onchange();console.log('PASS Schmitt and Savchenko in Media, exact 17 certificate scopes, uniqueness and lazy cleanup');

const media0530=[{"id":"64100","name":"Ingrid Kristiansen","qid":"Q256770","sport":"Athletics","nocs":["NOR"],"birth":"1956-03-21","ids":["64100"],"slug":"ingrid-kristiansen-hennes-verden","title":"Ingrid Kristiansen om världsrekorden, OS och löparkarriären","en":"Ingrid Kristiansen on world records, the Olympics and her running career","source":"Hennes Verden · Acast","language":"Norska","duration":"53:41","embed":"https://embed.acast.com/6abf678e01239e8aeef117ac/6abf67b7893be0f2ba7c689b","provider":"acast","rows":[["1984-summer-athletics-v1.json","Athletics Women's Marathon","64100","Ingrid Kristiansen","NOR",4,"OK","",null,"2:27:34"],["1988-summer-athletics-v1.json","Athletics Women's 10,000 metres","64100","Ingrid Kristiansen","NOR",null,"DNF","",null,null]]}];

for (const {id:athlete,qid,slug,name,title,embed,sport,rows,provider} of media0530){
 shootingSelect.value=sport;shootingSelect.onchange();
 const matches=filterMedia(all,{kind:'podcast',sport,athlete,query:name});assert.equal(matches.length,1);const item=matches[0];assert.equal(item.qid,qid);assert.equal(item.id,slug);assert.equal(item.embed,embed);assert.equal(all.filter(x=>x.id===slug||x.embed===embed).length,1);
 pbSearch.value=title;pbSearch.oninput();assert.equal(titles().length,1);assert.equal(titles()[0],item.title);assert.equal(pbPlayer.children.length,0);gridMedia.children[0].children[0].click();assert.equal(pbPlayer.children[0].src,embed);assert.equal(pbPlayer.children[0].className,provider==='libsyn'?'media-audio media-libsyn':'media-audio');assert.equal(pbDialog.children[3].children.length,1);pbDialog.close();assert.equal(pbPlayer.children.length,0);
 for(const [file,event,id,certName,noc,rank,status,medal,score,time] of rows){const d=JSON.parse(readFileSync(new URL('../public/results/'+file,import.meta.url)));const rr=d.events.filter(e=>e.event===event).flatMap(e=>e.rows).filter(r=>r.id===id);assert.equal(rr.length,1);assert.deepEqual([rr[0].name,rr[0].noc,rr[0].rank,rr[0].status,rr[0].medal,rr[0].score??null,rr[0].time??null],[certName,noc,rank,status,medal,score,time]);}
}
shootingSelect.value='';pbSearch.value='';shootingSelect.onchange();console.log('PASS Ingrid Kristiansen in Media, exact two certificate scopes, uniqueness and lazy cleanup');

const media0700=[{"id":"14852","name":"Espen Bredesen","qid":"Q542821","sport":"Ski Jumping","nocs":["NOR"],"birth":"1968-02-02","ids":["14852"],"slug":"espen-bredesen-subjektiv-idrett","title":"Espen Bredesen om V-stilen och OS-guldet i Lillehammer 1994","en":"Espen Bredesen on the V-style and his Olympic gold at Lillehammer 1994","source":"Subjektiv idrett · Acast","language":"Norska","duration":"42:17","embed":"https://embed.acast.com/633eeed2fc7f5a0012ad28b2/65c810562cea4f001719733e","provider":"acast","rows":[["1992-winter-ski-jumping-v1.json","Ski Jumping Men's Large Hill, Individual","14852","Espen Bredesen","NOR",57,"OK","",74.1,null],["1992-winter-ski-jumping-v1.json","Ski Jumping Men's Large Hill, Team","14852","Espen Bredesen","NOR",7,"OK","",538.0,null],["1992-winter-ski-jumping-v1.json","Ski Jumping Men's Normal Hill, Individual","14852","Espen Bredesen","NOR",58,"OK","",127.1,null],["1994-winter-ski-jumping-v1.json","Ski Jumping Men's Large Hill, Individual","14852","Espen Bredesen","NOR",2,"OK","Silver",266.5,null],["1994-winter-ski-jumping-v1.json","Ski Jumping Men's Large Hill, Team","14852","Espen Bredesen","NOR",4,"OK","",898.8,null],["1994-winter-ski-jumping-v1.json","Ski Jumping Men's Normal Hill, Individual","14852","Espen Bredesen","NOR",1,"OK","Gold",282.0,null],["1998-winter-ski-jumping-v1.json","Ski Jumping Men's Normal Hill, Individual","14852","Espen Bredesen","NOR",36,"OK","",82.5,null]]},{"id":"80725","name":"Magnus Moan","qid":"Q370579","sport":"Nordic Combined","nocs":["NOR"],"birth":"1983-08-26","ids":["80725"],"slug":"magnus-moan-subjektiv-idrett","title":"Magnus Moan om OS-karriären och den nordiska kombinationens framtid","en":"Magnus Moan on his Olympic career and the future of Nordic combined","source":"Subjektiv idrett · Acast","language":"Norska","duration":"55:38","embed":"https://embed.acast.com/633eeed2fc7f5a0012ad28b2/65e3d740cedd730017cc420d","provider":"acast","rows":[["2006-winter-nordic-combined-v1.json","Nordic Combined Men's Individual","80725","Magnus Moan","NOR",3,"OK","Bronze",null,null],["2006-winter-nordic-combined-v1.json","Nordic Combined Men's Sprint","80725","Magnus Moan","NOR",2,"OK","Silver",null,null],["2010-winter-nordic-combined-v1.json","Nordic Combined Men's Large Hill / 10 km, Individual","80725","Magnus Hovdal Moan","NOR",15,"OK","",null,"27:09.9"],["2010-winter-nordic-combined-v1.json","Nordic Combined Men's Normal Hill / 10 km, Individual","80725","Magnus Hovdal Moan","NOR",9,"OK","",null,"26:22.7"],["2010-winter-nordic-combined-v1.json","Nordic Combined Men's Team","80725","Magnus Hovdal Moan","NOR",5,"OK","",null,"50:25.9"],["2014-winter-nordic-combined-v1.json","Nordic Combined Men's Large Hill / 10 km, Individual","80725","Magnus Hovdal Moan","NOR",2,"OK","Silver",null,"23:28.1"],["2014-winter-nordic-combined-v1.json","Nordic Combined Men's Normal Hill / 10 km, Individual","80725","Magnus Hovdal Moan","NOR",5,"OK","",null,"24:02.9"],["2014-winter-nordic-combined-v1.json","Nordic Combined Men's Team","80725","Magnus Hovdal Moan","NOR",1,"OK","Gold",null,"47:13.5"]]}];

for (const {id:athlete,qid,slug,name,title,embed,sport,rows,provider} of media0700){
 shootingSelect.value=sport;shootingSelect.onchange();
 const matches=filterMedia(all,{kind:'podcast',sport,athlete,query:name});assert.equal(matches.length,1);const item=matches[0];assert.equal(item.qid,qid);assert.equal(item.id,slug);assert.equal(item.embed,embed);assert.equal(all.filter(x=>x.id===slug||x.embed===embed).length,1);
 pbSearch.value=title;pbSearch.oninput();assert.equal(titles().length,1);assert.equal(titles()[0],item.title);assert.equal(pbPlayer.children.length,0);gridMedia.children[0].children[0].click();assert.equal(pbPlayer.children[0].src,embed);assert.equal(pbPlayer.children[0].className,provider==='libsyn'?'media-audio media-libsyn':'media-audio');assert.equal(pbDialog.children[3].children.length,1);pbDialog.close();assert.equal(pbPlayer.children.length,0);
 for(const [file,event,id,certName,noc,rank,status,medal,score,time] of rows){const d=JSON.parse(readFileSync(new URL('../public/results/'+file,import.meta.url)));const rr=d.events.filter(e=>e.event===event).flatMap(e=>e.rows).filter(r=>r.id===id);assert.equal(rr.length,1);assert.deepEqual([rr[0].name,rr[0].noc,rr[0].rank,rr[0].status,rr[0].medal,rr[0].score??null,rr[0].time??null],[certName,noc,rank,status,medal,score,time]);}
}
shootingSelect.value='';pbSearch.value='';shootingSelect.onchange();console.log('PASS Bredesen and Moan in Media, exact fifteen certificate rows, uniqueness and lazy cleanup');
