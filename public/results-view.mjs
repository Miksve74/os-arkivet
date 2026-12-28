import {getLocale,t as lt,getFormatLocale} from './i18n.mjs';
const awards=['Guld','Silver','Brons'];const awardLabel=i=>lt(awards[i],['Gold','Silver','Bronze'][i]);const displayHead=v=>lt(v,({Nation:'Nation','OS-år':'Olympic year',Guld:'Gold',Silver:'Silver',Brons:'Bronze',Totalt:'Total'})[v]||v)
const symbols=['🥇','🥈','🥉']
export function ordered(rows,key,dir){
 const ranks=new Map()
 let rank=0,previous=''
 rows.forEach((row,i)=>{
  const score=row.slice(1,4).join('/')
  if(score!==previous)rank=i+1
  ranks.set(row,rank);previous=score
 })
 const sorted=key<0?rows:[...rows].sort((a,b)=>dir*(key===0?a[0].localeCompare(b[0],getFormatLocale(),{numeric:true}):a[key]-b[key]))
 return {sorted,ranks}
}
function mark(node,i){
 node.classList.add('result-metal','metal-'+i)
 node.setAttribute('aria-label',awardLabel(i))
 node.title=awardLabel(i)
}
function headers(grid){
 const heads=Array.from(grid.tHead?.rows[0]?.cells||[])
 for(const th of heads){
  th.scope='col'
  const btn=th.querySelector('button')||th
  const label=btn.textContent.trim()
  const i=symbols.findIndex(x=>label.includes(x))
  if(i>=0){
   mark(btn,i)
   btn.textContent=awardLabel(i)
  }
  if(btn.dataset.sort){
   const dir=label.includes('↑')?'ascending':label.includes('↓')?'descending':'none'
   th.setAttribute('aria-sort',dir)
   if(i<0)btn.textContent=label.replace(/[↑↓]/g,'').trim()
   btn.title=lt("Sortera efter ","Sort by ")+btn.textContent
  }
 }
}
function people(grid){
 grid.classList.add('result-grid','result-people')
 const ranked=grid.classList.contains('rankingTable')
 const who=ranked?1:0
 for(const tr of grid.tBodies[0].rows){
  const cell=tr.cells[who]
  const title=document.createElement('strong')
  title.className='result-person'
  title.append(...cell.childNodes)
  cell.append(title)
  const meta=document.createElement('span')
  meta.className='result-meta'
  if(!ranked){
   meta.append(...tr.cells[1].childNodes)
   tr.cells[1].remove()
  }
  const sport=tr.cells[who+1]
  const names=[...sport.querySelectorAll('.archiveSportBadge')].map(x=>x.title).filter(Boolean)
  if(names.length)meta.append((ranked?'':' · ')+names.join(', '))
  cell.append(meta)
  sport.remove()
 }
 const row=grid.tHead.rows[0]
 row.cells[2].remove()
 if(!ranked)row.cells[1].remove()
 row.cells[who].title=lt("Idrottare, nation och sport","Athlete, nation and sport")
 headers(grid)
}
function decorate(root){
 for(const grid of root.querySelectorAll('table:not([data-polished])')){
  grid.dataset.polished='1'
  if(grid.matches('.athleteSportTable')){people(grid);continue}
  if(grid.matches('.fullResultTable,.editionMedalTable')||grid.parentElement.id==='results'){
   grid.classList.add('result-grid')
   if(grid.querySelector('.gameRow'))grid.classList.add('result-games')
   headers(grid)
  }
 }
 for(const item of root.querySelectorAll('.sportMedalLine>span:first-child,.fullResultPlace,.award>h3')){
  const i=symbols.findIndex(x=>item.textContent.startsWith(x))
  if(i<0)continue
  const badge=document.createElement('span')
  mark(badge,i)
  badge.classList.add('result-award')
  const rankIcon=item.matches('.fullResultPlace')
  badge.textContent=rankIcon?String(i+1):awardLabel(i)
  if(rankIcon)badge.dataset.gloryRank='same'
  const rest=item.textContent.slice(symbols[i].length).trimStart()
  item.replaceChildren(badge,(rest===awards[i]||rest===awardLabel(i))?'':(rest.startsWith('*')?'':' ')+rest)
 }
}
export function attachResults(api){
 const results=document.getElementById('results')
 const details=document.getElementById('detailBody')
 let setting={key:-1,dir:1},scope='',history=null
 document.body.addEventListener('os-reset',()=>{history=null})
 document.body.addEventListener('os-history',e=>{history=e.detail})
 function medalGrid(rows,nations,choose){
  const grid=results.querySelector(':scope > table')
  if(!grid||!rows.length||!grid.tHead||grid.tHead.rows[0].cells.length!==(nations?6:5))return
  const id=api.scope()
  if(scope!==id){scope=id;setting={key:-1,dir:1}}
  const labels=[nations?'Nation':'OS-år',...awards,'Totalt']
  const offset=nations?1:0
  grid.dataset.polished='1'
  grid.classList.add('result-grid','result-medals')
  const head=grid.tHead.rows[0]
  grid.setAttribute('aria-label',nations?lt("Medaljliga, placering efter guld, silver och brons","Medal table, ranked by gold, silver and bronze"):lt("Medaljer per OS","Medals by Games"))
  if(nations){
   head.cells[0].title=lt("Placering efter guld, silver och brons","Rank by gold, silver and bronze")
   head.cells[0].setAttribute('aria-label',head.cells[0].title)
  }
  function draw(){
   const {key,dir}=setting
   const {sorted,ranks}=ordered(rows,key,dir)
   const visible=sorted.slice(0,api.limit())
   const body=grid.tBodies[0]
   body.replaceChildren()
   for(const r of visible){
    const tr=body.insertRow()
    if(nations){
     const rank=tr.insertCell()
     rank.className='rank'
     rank.textContent=ranks.get(r)
    }
    const label=tr.insertCell()
    if(nations){
     const code=api.code(r[0])
     if(code){
      const link=document.createElement('button')
      link.type='button';link.className='result-country'
      link.innerHTML=api.flag(code);link.append(r[0])
      link.onclick=()=>choose(code)
      label.append(link)
     }else label.textContent=r[0]
    }else label.textContent=r[0]
    for(const n of r.slice(1,5)){
     const td=tr.insertCell()
     td.className='medalnum';td.textContent=n
     if(!+n)td.classList.add('result-zero')
    }
   }
   api.drills(labels,visible)
   for(const [i,tr] of [...body.rows].entries()){
    for(const [j,label] of labels.entries()){
     const btn=tr.cells[j+offset].querySelector('.drill')
     if(btn)btn.setAttribute('aria-label',[visible[i][0],displayHead(label),btn.textContent,lt("Visa medaljörer","Show medallists")].join(' · '))
    }
   }
   for(const [k,label] of labels.entries()){
    const th=head.cells[k+offset]
    th.setAttribute('aria-sort',k!==key?'none':dir>0?'ascending':'descending')
   }
  }
  labels.forEach((label,k)=>{
   const th=head.cells[k+offset],btn=document.createElement('button')
   th.scope='col';btn.type='button';btn.className='sorthead'
   btn.textContent=displayHead(label)
   if(k>0&&k<4)mark(btn,k-1)
   btn.title=lt("Sortera efter ","Sort by ")+displayHead(label)
   btn.onclick=()=>{
    setting={key:k,dir:k===setting.key?-setting.dir:k===0?1:-1}
    draw()
   }
   th.replaceChildren(btn)
  })
  draw()
 }
 document.body.addEventListener('os-nations',({detail})=>medalGrid(detail.rows,true,detail.choose))
 new MutationObserver(()=>{
  if(history&&api.history()&&results.querySelector(':scope > table:not([data-polished])')){
   medalGrid([...history].sort((a,b)=>parseInt(b[0])-parseInt(a[0])),false)
  }
  decorate(results)
 }).observe(results,{childList:true})
 new MutationObserver(()=>decorate(details)).observe(details,{childList:true})
}
