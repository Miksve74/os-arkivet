import {t} from './i18n.mjs'
// Medal art is a presentation enhancement for table headers only. Keep the
// existing button and its event handler, sort state, scope and keyboard focus.
const labels={gold:t('Guld','Gold'),silver:'Silver',bronze:t('Brons','Bronze'),total:t('Totalt','Total')}
const textKinds=new Map([['guld','gold'],['silver','silver'],['brons','bronze'],['totalt','total'],['gold','gold'],['bronze','bronze'],['total','total'],['🥇','gold'],['🥈','silver'],['🥉','bronze']])
const sortKinds={g:'gold',s:'silver',b:'bronze',total:'total'}
function kindOf(th){
 const target=th.querySelector('button')||th
 const sort=target.dataset.sort
 if(sort&&Object.hasOwn(sortKinds,sort))return sortKinds[sort]
 const normalized=target.textContent.trim().replace(/[↑↓▲▼↕]/gu,'').trim()
 const noEmoji=normalized.replace(/[🥇🥈🥉]/gu,'').trim().toLowerCase()
 if(textKinds.has(noEmoji))return textKinds.get(noEmoji)
 if(textKinds.has(normalized))return textKinds.get(normalized)
 // A few matchups already use an icon and no header text.
 for(const value of [target.getAttribute('aria-label'),target.title,th.getAttribute('aria-label'),th.title]){
  const key=value?.replace(/^(?:Sortera efter|Sort by)\s+/i,'').trim().toLowerCase()
  if(textKinds.has(key))return textKinds.get(key)
 }
 return null
}
function symbol(doc,kind){
 const icon=doc.createElement('span')
 icon.className='medal-heading-art medal-heading-'+kind
 icon.setAttribute('aria-hidden','true')
 for(const medal of kind==='total'?['silver','bronze','gold']:[kind]){
  const piece=doc.createElement('span');piece.className='medal-heading-piece medal-heading-piece-'+medal;icon.append(piece)
 }
 return icon
}
function decorate(th,kind){
 const target=th.querySelector('button')||th
 if(target.querySelector(':scope > .medal-heading-art'))return
 const doc=th.ownerDocument
 const old=doc.createElement('span');old.className='medal-heading-original'
 const original=target.textContent
 const textArrow=original.match(/[↑↓▲▼↕]\s*$/u)?.[0].trim()
 old.append(...target.childNodes)
 // Preserve original text in the DOM for existing table readers. The explicit
 // ARIA label expresses the same header name, without duplicate image names.
 old.setAttribute('aria-hidden','true')
 target.append(old,symbol(doc,kind))
 target.dataset.medalHeading=kind
 th.dataset.medalColumn=kind
 target.setAttribute('aria-label',labels[kind])
 if(!target.title)target.title=target===th?labels[kind]:t('Sortera efter ','Sort by ')+labels[kind]
 if(textArrow&&!th.hasAttribute('aria-sort')){
  const arrow=doc.createElement('span');arrow.className='medal-heading-arrow';arrow.textContent=textArrow;arrow.setAttribute('aria-hidden','true');target.append(arrow)
 }
}
export function decorateMedalRow(row){
 // A view which serves its own approved art and sort indicator owns the header.
 if(row.closest?.('table[data-medal-heading-owner]'))return;
 const cells=[...row.cells].filter(th=>th.tagName==='TH')
 const kinds=cells.map(kindOf)
 // Totalt means medals only when the same heading row contains the medal
 // columns. Other totals (starters, countries, observations) are untouched.
 if(!kinds.some(k=>k==='gold'||k==='silver'||k==='bronze'))return
 cells.forEach((th,i)=>{if(kinds[i])decorate(th,kinds[i])})
}
export function attachMedalHeadings(doc=document){
 const root=doc.body
 if(!root)return
 // Match the root-relative site installation and also work on the heritage page.
 if(!doc.querySelector('link[data-medal-headings]')){
  const sheet=doc.createElement('link');sheet.rel='stylesheet'
  sheet.href=new URL('./medal-headings.css',import.meta.url).href
  sheet.dataset.medalHeadings='1';doc.head.append(sheet)
 }
 // Initial static tables (including historical archive) and every dynamic
 // redraw. Batch only affected thead rows, after existing sort decorators.
 const pending=new Set()
 let scheduled=false
 function schedule(row){if(row)pending.add(row)}
 function collect(node){
  if(node?.nodeType!==1)return
  const head=node.closest('thead')
  if(head){for(const row of head.rows)schedule(row);return}
  for(const row of node.querySelectorAll('thead tr'))schedule(row)
 }
 function flush(){
  scheduled=false
  for(const row of pending)if(row.isConnected)decorateMedalRow(row)
  pending.clear()
 }
 collect(root);flush()
 const observer=new MutationObserver(records=>{
  for(const record of records){
   if(record.target.nodeType===3){collect(record.target.parentElement);continue}
   if(record.target.closest?.('thead'))collect(record.target)
   for(const node of record.addedNodes)collect(node)
  }
  if(pending.size&&!scheduled){scheduled=true;queueMicrotask(flush)}
 })
 observer.observe(root,{childList:true,subtree:true,characterData:true})
 return observer
}
