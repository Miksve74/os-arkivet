const labels=['Guld','Silver','Brons','Totalt']
const fmt=n=>n.toLocaleString('sv-SE')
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
function compare(rows,selection){
 const panel=el('section','os-compare')
 const fields=el('div','os-picks'),table=el('table','')
 const inputs=['Från','Till'].map((title,i)=>{
  const label=el('label','',title)
  const select=el('select','')
  for(const [text] of rows)select.add(new Option(text,text))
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
  table.replaceChildren()
  const header=table.createTHead().insertRow()
  for(const title of ['Valör',a[0],b[0],'Skillnad'])header.append(el('th','',title))
  const body=table.createTBody()
  delta(a,b).forEach((d,i)=>{
   const row=body.insertRow()
   const name=el('th','',labels[i])
   name.scope='row'
   row.append(name,el('td','',fmt(a[i+1])),el('td','',fmt(b[i+1])),el('td',d>0?'plus':d<0?'minus':'',(d>0?'+':'')+fmt(d)))
  })
 }
 inputs.forEach((input,i)=>input.onchange=()=>draw(i))
 draw(1)
 table.setAttribute('aria-live','polite')
 table.setAttribute('aria-label','Medaljer vid två spel och förändring från det första till det andra')
 panel.append(el('h3','','Jämför två OS'),fields,table)
 return panel
}
export function mountInsights(api){
 const byId=id=>document.getElementById(id)
 const stats=el('section','os-insights'),top=el('section','os-top'),fav=el('div','os-fav')
 const selections=new Map()
 byId('chartbox').before(stats)
 byId('rankingTools').after(top)
 byId('favbox').append(fav)
 const compareSlot=el('div','os-compare-slot')
 byId('chartbox').after(compareSlot)
 document.body.addEventListener('os-reset',()=>{
  for(const n of [stats,top,fav,compareSlot])n.replaceChildren()
  const {view,favorite}=api.state()
  if(view!=='sweden')return
  if(!favorite){
   fav.append(el('p','','Välj ett favoritland för att se medaljer, aktiva och topplistor. Valet sparas i den här webbläsaren.'))
   for(const [code,label] of [['SWE','Sverige'],['NOR','Norge'],['FIN','Finland'],['DEN','Danmark']]){
    if(Array.from(byId('favorite').options).some(o=>o.value===code))fav.append(action(label,()=>api.choose(code)))
   }
  }else{
   fav.append(action('Landets topplista →',()=>api.rankCountry(favorite)),action('Byt land',()=>byId('favorite').focus()))
  }
 })
 document.body.addEventListener('os-history',({detail:rows})=>{
  stats.replaceChildren()
  compareSlot.replaceChildren()
  if(!rows.length)return
  const {view,favorite,country,sport,season}=api.state()
  if(!['stats','sweden'].includes(view))return
  const {totals,best,max}=highlights(rows)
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
   line.append(el('strong','',fmt(max)+' medaljer'),el('span','','Flest i urvalet · '+best.join(' och ')))
   stats.append(line)
  }
  if(rows.length>1){
   const key=JSON.stringify([view,view==='sweden'?favorite:country,sport,season])
   if(!selections.has(key))selections.set(key,[])
   compareSlot.append(compare(rows,selections.get(key)))
  }
 })
 document.body.addEventListener('os-ranking',({detail:list})=>{
  top.replaceChildren()
  if(!list.length)return
  const leaders=list.filter(p=>p.rank<=3)
  const rail=el('div','os-rail-ranks')
  top.append(el('h3','','I toppen'),rail)
  for(const p of leaders.slice(0,12)){
   const card=action('',()=>api.open(p.id))
   const rank=el('span','os-place',p.rank)
   const flags=el('span','os-emblems')
   flags.innerHTML=p.nocs.map(api.flag).join('')
   card.append(rank,flags,el('strong','',p.name),el('span','os-athletics',p.sports.map(api.translate).join(' · ')),
    el('span','os-score',p.g+' guld · '+p.s+' silver · '+p.b+' brons'),
    el('span','os-sum',p.total+' medalj'+(p.total===1?'':'er')+' på '+p.games+' OS'))
   rail.append(card)
  }
  if(leaders.length>12)top.append(el('p','note','Fler delar placering. Alla visas i tabellen nedan.'))
 })
}
