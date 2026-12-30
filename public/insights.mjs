import {t,getLocale,getFormatLocale} from './i18n.mjs'
const editionDisplay=value=>getLocale()==='en'?String(value).replace(/^(\d{4}) Vinter(?= |$)/,'$1 Winter').replace(/^(\d{4}) Sommar(?= |$)/,'$1 Summer'):value
const labels=[t("Guld","Gold"),'Silver',t("Brons","Bronze"),t("Totalt","Total")]
const fmt=n=>n.toLocaleString(getFormatLocale())
export function highlights(rows){
 const totals=[0,0,0,0],best=[]
 let max=0
 for(const row of rows){
  totals.forEach((v,i)=>totals[i]=v+Number(row[i+1]))
  if(+row[4]>max){best.length=0;max=+row[4]}
  if(max&&+row[4]===max)best.push(row[0])
 }
 return {totals,best,max}
}
export function delta(a,b){return labels.map((_,i)=>Number(b[i+1])-Number(a[i+1]))}
function el(type,cls,text){
 const n=document.createElement(type)
 n.className=cls
 if(text!=null)n.textContent=text
 return n
}
function action(text,click){
 const b=el('button','os-act',text)
 b.type='button'
 b.onclick=click
 return b
}
export function countryRanking(rows,order){
 const compare=(a,b)=>(order==='total'?b.total-a.total:0)||b.g-a.g||b.s-a.s||b.b-a.b
 const sorted=rows.filter(x=>x.total>0).sort((a,b)=>compare(a,b)||a.noc.localeCompare(b.noc))
 let rank=0
 return sorted.map((x,i)=>{
  if(!i||compare(sorted[i-1],x))rank=i+1
  return {...x,rank}
 })
}
function bars(a,b){
 const region=el('div','stat-bars')
 region.setAttribute('aria-hidden','true')
 const max=Math.max(1,a[4],b[4])
 for(const i of [4,1,2,3]){
  const row=el('div','stat-pair')
  const left=el('div','stat-left'),right=el('div','stat-right')
  for(const [side,data] of [[left,a],[right,b]]){
   const fill=el('i','')
   fill.style.width=100*data[i]/max+'%'
   side.append(fill)
  }
  row.append(el('strong','',fmt(a[i])),left,el('span','',labels[i-1]),right,el('strong','',fmt(b[i])))
  region.append(row)
 }
 return region
}
function countryDuel(panel,rows,api,prefs){
 const options=[...rows].sort((a,b)=>api.countryName(a.noc).localeCompare(api.countryName(b.noc),getFormatLocale()))
 if(options.length<2){panel.append(el('p','note',t("Färre än två nationer i urvalet.","Fewer than two nations in the selection.")));return}
 const fields=el('div','os-picks'),result=el('div','stat-duel')
 result.setAttribute('aria-live','polite')
 const inputs=[t("Land 1","Country 1"),t("Land 2","Country 2")].map((title,i)=>{
  const label=el('label','',title),select=el('select','')
  for(const r of options)select.add(new Option(api.countryName(r.noc)+' · '+r.noc,r.noc))
  const id=prefs[i]||['SWE','NOR'][i]
  select.value=options.some(x=>x.noc===id)?id:rows[i].noc
  fields.append(label);label.append(select)
  return select
 })
 function draw(changed){
  if(inputs[0].value===inputs[1].value){
   const other=inputs[1-changed]
   other.selectedIndex=(other.selectedIndex+1)%options.length
  }
  const [a,b]=inputs.map((input,i)=>{
   prefs[i]=input.value
   const r=options[input.selectedIndex]
   return [api.countryName(r.noc),r.g,r.s,r.b,r.total]
  })
  const names=el('div','stat-names')
  for(const [i,row] of [a,b].entries()){
   const name=el('strong','')
   name.innerHTML=api.flag(inputs[i].value)
   name.append(document.createTextNode(row[0]))
   names.append(name)
  }
  const diff=Math.abs(a[4]-b[4])
  const text=diff?(a[4]>b[4]?a[0]:b[0])+t(" har "," has ")+fmt(diff)+(diff===1?t(" medalj mer."," more medal."):t(" fler medaljer."," more medals.")):t("Länderna har lika många medaljer.","The countries have the same number of medals.")
  const chart=bars(a,b)
  chart.removeAttribute('aria-hidden')
  for(const [i,r] of [...chart.children].entries()){
   const k=[4,1,2,3][i]
   r.setAttribute('role','img')
   r.setAttribute('aria-label',labels[k-1]+', '+a[0]+' '+a[k]+', '+b[0]+' '+b[k])
  }
  result.replaceChildren(names,chart,el('p','stat-diff',text))
 }
 inputs.forEach((s,i)=>s.onchange=()=>draw(i))
 panel.append(fields,result)
 draw(1)
}
function board(panel,rows,api,state,prefs){
 const controls=el('div','stat-controls'),body=el('div','stat-board')
 const buttons=[]
 for(const pairs of [[['countries',t("Länder","Countries")],['people',t("Idrottare","Athletes")]],[['total',t("Flest medaljer","Most medals")],['gold',t("Flest guld","Most gold medals")]]]){
  const group=el('div','stat-choice')
  for(const [value,title] of pairs){
   const key=['countries','people'].includes(value)?'kind':'order'
   const btn=action(title,()=>{prefs[key]=value;draw()})
   group.append(btn);buttons.push([btn,key,value])
  }
  controls.append(group)
 }
 function draw(){
  for(const [b,key,v] of buttons)b.setAttribute('aria-pressed',String(prefs[key]===v))
  const people=prefs.kind==='people'
  const list=people?api.olympians(prefs.order):countryRanking(rows,prefs.order)
  const desc=people?(state.country?api.countryName(state.country):t("Alla länder","All countries"))+t(" · Lagmedaljer räknas för varje medaljör."," · Team medals count for each medallist."):t("Alla länder · Lagmedaljer räknas en gång per lag.","All countries · Team medals count once per team.")
  body.replaceChildren(el('p','note',desc))
  if(!list.length){body.append(el('p','',t("Inga registrerade medaljer i urvalet.","No recorded medals in this selection.")));return}
  const head=el('div','stat-entry stat-head')
  for(const l of ['#',people?t("Idrottare","Athletes"):t("Land","Country"),...labels])head.append(el('span','',l))
  body.append(head)
  const key=prefs.order==='total'?'total':'g'
  for(const r of list.slice(0,10)){
   const btn=action('',()=>people?api.open(r.id):api.openCountry(r.noc))
   btn.className='stat-entry'
   const name=el('span','stat-name')
   const flags=el('span','stat-flags')
   flags.innerHTML=(people?r.nocs:[r.noc]).map(code=>api.flag(code,false)).join('')
   name.append(flags,el('strong','',people?r.name:api.countryName(r.noc)))
   if(people)name.append(el('small','',r.sports.map(api.translate).join(' · ')))
   btn.append(el('span','',r.rank),name)
   for(const k of ['g','s','b','total'])btn.append(el('span',k===key?'stat-key':'',fmt(r[k])))
   body.append(btn)
  }
  if(list[10]?.rank===list[9]?.rank&&list.length>10)body.append(el('p','note',t("Fler delar sista placeringen. De tio första visas.","More share the last position. The first ten are displayed.")))
 }
 panel.append(controls,body)
 draw()
}
function explore(stats,slot,api,state,prefs,byId){
 const menu=el('div','stat-menu'),panel=el('section','stat-panel')
 const chart=byId('chartbox')
 const buttons=[]
 const scope=[state.sport&&api.translate(state.sport),state.season&&api.translate(state.season),api.year()].filter(Boolean).join(' · ')||t("Alla OS","All Games")
 function change(mode){
  prefs.mode=mode
  stats.classList.toggle('stat-alt',mode!=='overview')
  for(const [btn,id] of buttons)btn.setAttribute('aria-pressed',String(id===mode))
  chart.classList.toggle('stat-away',mode!=='overview')
  slot.hidden=mode==='board'
  panel.replaceChildren()
  if(mode==='overview')return
  panel.append(el('h3','',mode==='duel'?t("Jämför två länder","Compare two countries"):t("Topp 10","Top 10")),el('p','stat-scope',scope))
  const rows=api.countryRows()
  if(mode==='duel')countryDuel(panel,rows,api,prefs.pair)
  else board(panel,rows,api,state,prefs)
 }
 for(const [key,label] of [['overview',t("OS-historik","Olympic history")],['duel',t("Jämför länder","Compare countries")],['board',t("Topplistor","Rankings")]]){
  const btn=action(label,()=>change(key))
  menu.append(btn);buttons.push([btn,key])
 }
 stats.prepend(menu)

 stats.append(panel)
 change(prefs.mode)
}
function compare(rows,selection){
 const panel=el('section','os-compare')
 const fields=el('div','os-picks'),table=el('table','')
 const inputs=[t("Från","From"),t("Till","To")].map((title,i)=>{
  const label=el('label','',title)
  const select=el('select','')
  for(const [text] of rows)select.add(new Option(editionDisplay(text),text))
  if(rows.some(r=>r[0]===selection[i]))select.value=selection[i]
  else select.selectedIndex=rows.length-2+i
  label.append(select)
  fields.append(label)
  return select
 })
 function draw(changed){
  if(inputs[0].value===inputs[1].value){
   const other=inputs[1-changed]
   other.selectedIndex=(other.selectedIndex+(changed?rows.length-1:1))%rows.length
  }
  const [a,b]=inputs.map((input,i)=>{
   selection[i]=input.value
   return rows[input.selectedIndex]
  })
  graphic.replaceChildren(bars(a,b))
  table.replaceChildren()
  const header=table.createTHead().insertRow()
  for(const title of [t("Valör","Medal"),editionDisplay(a[0]),editionDisplay(b[0]),t("Skillnad","Difference")])header.append(el('th','',title))
  const body=table.createTBody()
  delta(a,b).forEach((d,i)=>{
   const row=body.insertRow()
   const name=el('th','',labels[i])
   name.scope='row'
   row.append(name,el('td','',fmt(a[i+1])),el('td','',fmt(b[i+1])),el('td',d>0?'plus':d<0?'minus':'',(d>0?'+':'')+fmt(d)))
  })
 }
 const graphic=el('div','stat-graphic')
 inputs.forEach((input,i)=>input.onchange=()=>draw(i))
 draw(1)
 table.setAttribute('aria-live','polite')
 table.setAttribute('aria-label',t("Medaljer vid två spel och förändring från det första till det andra","Medals at two Games and the change from the first to the second"))
 panel.append(el('h3','',t("Jämför två OS","Compare two Games")),fields,graphic,table)
 return panel
}
export function mountInsights(api){
 const byId=id=>document.getElementById(id)
 const stats=el('section','os-insights'),top=el('section','os-top'),fav=el('div','os-fav')
 document.body.addEventListener('os-stat-view',e=>{prefs.mode=e.detail;stats.querySelector('.stat-menu button:nth-child('+({overview:1,duel:2,board:3}[e.detail]||1)+')')?.click()})
 const selections=new Map(),prefs={mode:'overview',kind:'countries',order:'total',pair:[]}
 byId('chartbox').before(stats)
 byId('rankingTools').after(top)
 byId('favbox').append(fav)
 const compareSlot=el('div','os-compare-slot')
 byId('chartbox').after(compareSlot)
 document.body.addEventListener('os-reset',()=>{
  for(const n of [stats,top,fav,compareSlot])n.replaceChildren()
  const {view,favorite}=api.state()
  stats.classList.remove('stat-alt')
  byId('chartbox').classList.remove('stat-away')
  compareSlot.hidden=false
  if(view!=='stats')prefs.mode='overview'
  if(view!=='sweden')return
  if(!favorite){
   fav.append(el('p','',t("Välj ett favoritland för att se medaljer, aktiva och topplistor. Valet sparas i den här webbläsaren.","Choose a favourite country to see medals, athletes and rankings. Your choice is saved in this browser.")))
   for(const [code,label] of [['SWE',t("Sverige","Sweden")],['NOR',t("Norge","Norway")],['FIN',t("Finland","Finland")],['DEN',t("Danmark","Denmark")]]){
    if(Array.from(byId('favorite').options).some(o=>o.value===code))fav.append(action(label,()=>api.choose(code)))
   }
  }else{
   fav.append(action(t("Landets topplista →","Country rankings →"),()=>api.rankCountry(favorite)),action(t("Byt land","Change country"),()=>byId('favorite').focus()))
  }
 })
 document.body.addEventListener('os-history',({detail:rows})=>{
  stats.replaceChildren()
  compareSlot.replaceChildren()
  if(!rows.length){byId('chartbox').classList.remove('stat-away');return}
  const {view,favorite,country,sport,season}=api.state()
  if(!['stats','sweden'].includes(view))return
  const {totals,best,max}=highlights(rows)
  if(view==='stats'&&prefs.country!==country){prefs.country=country;prefs.pair=[country||'SWE',country==='NOR'?'SWE':'NOR'];prefs.kind=country?'people':'countries'}
  if(view==='stats'&&!sport){
   const numbers=el('div','os-totals')
   totals.forEach((n,i)=>{
    const part=el('div','')
    part.append(el('strong','',fmt(n)),el('span','',labels[i]))
    numbers.append(part)
   })
   stats.append(numbers)
  }
  if(best.length){
   const line=el('div','os-record')
   line.append(el('strong','',fmt(max)+t(" medaljer"," medals")),el('span','',t("Flest i urvalet · ","Most in selection · ")+best.map(editionDisplay).join(t(" och "," and "))))
   stats.append(line)
  }
  if(rows.length>1){
   const key=JSON.stringify([view,view==='sweden'?favorite:country,sport,season])
   if(!selections.has(key))selections.set(key,[])
   compareSlot.append(compare(rows,selections.get(key)))
  }
  if(view==='stats')explore(stats,compareSlot,api,api.state(),prefs,byId)
 })
 document.body.addEventListener('os-ranking',({detail:list})=>{
  top.replaceChildren()
  if(!list.length)return
  const leaders=list.filter(p=>p.rank<=3)
  const rail=el('div','os-rail-ranks')
  top.append(el('h3','',t("I toppen","At the top")),rail)
  for(const p of leaders.slice(0,12)){
   const card=action('',()=>api.open(p.id))
   const rank=el('span','os-place',p.rank)
   const flags=el('span','os-emblems')
   flags.innerHTML=p.nocs.map(api.flag).join('')
   card.append(rank,flags,el('strong','',p.name),el('span','os-athletics',p.sports.map(api.translate).join(' · ')),
    el('span','os-score',p.g+t(" guld · "," gold · ")+p.s+t(" silver · "," silver · ")+p.b+t(" brons"," bronze")),
    el('span','os-sum',p.total+(p.total===1?t(' medalj',' medal'):t(' medaljer',' medals'))+t(' på ',' at ')+p.games+t(' OS',' Games')))
   rail.append(card)
  }
  if(leaders.length>12)top.append(el('p','note',t("Fler delar placering. Alla visas i tabellen nedan.","More share this position. All are shown in the table below.")))
 })
}
