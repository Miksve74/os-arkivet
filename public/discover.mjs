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
    return [...found.slice(0,5),...people.slice(0,5),...found.slice(5,10)].slice(0,10)
  }
}
