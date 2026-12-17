export function fold(value) {
  return String(value).toLowerCase().replaceAll('æ','ae').replaceAll('ø','o')
    .normalize('NFD').replace(/\p{M}/gu,'').replace(/[^a-z0-9]+/g,' ').trim()
}

export function searchIndex({games,sports,countries}) {
  const index = [...games,...sports,...countries].map(item => ({
    ...item, words:fold(item.label+' '+(item.alias||''))
  }))
  return (value,people=[])=>{
    const term=fold(value)
    if(term.length<2)return []
    const tokens=term.split(' ')
    const found=index.filter(item=>tokens.every(t=>item.words.includes(t)))
      .sort((a,b)=>Number(b.words.startsWith(term))-Number(a.words.startsWith(term)))
    const exactPeople=people.filter(p=>p.exact)
    const exactItems=found.filter(p=>fold(p.label)===term||fold(p.alias||'')===term)
    const rest=[...found.slice(0,5),...people,...found.slice(5,10)]
    return [...new Set([...exactPeople,...exactItems,...rest])].slice(0,10)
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
  if(edition&&/^\d{4}-(Summer|Winter)$/.test(edition))return {edition}
  return null
}
