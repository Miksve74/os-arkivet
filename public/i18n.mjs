// Locale is presentation only: never translate archive keys, names, IDs, scopes or source text.
const KEY='os.locale'
const supported=value=>value==='sv'||value==='en'
let current
function readLocale(){
 try{const explicit=new URL(globalThis.location.href).searchParams.get('lang');if(supported(explicit))return explicit}catch{}
 try{const saved=globalThis.localStorage.getItem(KEY);if(supported(saved))return saved}catch{}
 return 'sv'
}
export function getLocale(){return current??=readLocale()}
export function t(sv,en){return getLocale()==='en'?(en??sv):sv}
export function getFormatLocale(){return t('sv-SE','en-GB')}
export function initLocale(){const locale=getLocale();if(globalThis.document?.documentElement)document.documentElement.lang=locale;return locale}
export function setLocale(locale,{reload=true}={}){
 if(!supported(locale))return false
 current=locale
 let saved=false
 try{globalThis.localStorage.setItem(KEY,locale);saved=true}catch{}
 if(globalThis.location&&globalThis.history){
  // If a lang parameter is explicit, update it; otherwise use storage without touching URL.
  const url=new URL(location.href)
  if(url.searchParams.has('lang')||!saved){url.searchParams.set('lang',locale);history.replaceState(history.state,'',url)}
 }
 initLocale()
 if(reload&&globalThis.location?.reload)location.reload()
 return true
}
