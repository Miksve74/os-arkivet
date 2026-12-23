export function fold(value) {
  return String(value).toLowerCase().replaceAll('æ','ae').replaceAll('ø','o')
    .normalize('NFD').replace(/\p{M}/gu,'').replace(/[^\p{L}\p{N}]+/gu,' ').trim()
}

export function searchIndex({games,sports,countries}) {
 const index=[...games,...sports,...countries].map(item=>({
  ...item,terms:[item.label,item.alias,...(item.extra||[])].filter(Boolean).map(fold)
 }))
 return (value,people=[])=>{
  const term=fold(value)
  if(term.length<2)return []
  const tokens=term.split(' ')
  const hits=[]
  for(const item of index){
   const words=item.terms.join(' ')
   if(!tokens.every(t=>words.includes(t)))continue
   const exact=item.terms.includes(term)
   const score=exact?0:item.terms.some(x=>x.startsWith(term))?1:tokens.every(t=>words.split(' ').some(w=>w.startsWith(t)))?2:3
   hits.push({...item,exact,score})
  }
  hits.push(...people.map(p=>({...p,score:p.exact?0:2})))
  hits.sort((a,b)=>a.score-b.score)
  const groups=new Map()
  for(const hit of hits){
   if(!groups.has(hit.kind))groups.set(hit.kind,[])
   groups.get(hit.kind).push(hit)
  }
  // Reserve space for each category before filling the remaining places.
  const buckets=[...groups.values()]
  const counts=buckets.map(g=>Math.min(g.length,2))
  let left=12-counts.reduce((a,b)=>a+b,0)
  for(const [i,g] of buckets.entries()){
   const more=Math.min(left,g.length-counts[i])
   counts[i]+=more;left-=more
  }
  return buckets.flatMap((g,i)=>g.slice(0,counts[i]))
 }
}

/** Preserve the archive's existing medal-ranked order among equally good matches. */
export function rankPeople(bucket,terms,forms,limit=8){
  if(!terms.length||terms[0].length<2)return []
  const query=terms.join(' '), exact=[],partial=[]
  for(const person of bucket){
    if(!terms.every(q=>person.tokens.some(token=>token.startsWith(q))))continue
    if(forms(person).includes(query))exact.push(person)
    else if(partial.length<limit)partial.push(person)
    if(exact.length>=limit)break
  }
  return [...exact,...partial].slice(0,limit)
}

export function shareUrl(href,target){
  const url=new URL(href)
  url.search=''
  url.hash=''
  if(target.person)url.searchParams.set('person',target.person)
  else if(target.edition)url.searchParams.set('edition',target.edition)
  return url.href
}
export function readShareTarget(href){
  const params=new URL(href).searchParams
  const person=params.get('person'),edition=params.get('edition')
  if(person&&/^(id:|name:).{1,250}$/u.test(person))return {person}
  if(edition&&(/^(?:\d{4}-(?:Summer|Winter)|1956-Equestrian)$/.test(edition)))return {edition}
  return null
}
