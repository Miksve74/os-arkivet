import {t} from './i18n.mjs'
// Canonical navigation is independent from the archive's legacy data modes.
export const primaryLinks=Object.freeze({games:t("Spel","Games"),sports:t("Sporter","Sports"),nations:t("Länder","Countries"),people:t("Idrottare","Athletes"),results:t("Resultat & statistik","Results & statistics"),media:t("Media","Media")})
export const sections=Object.freeze({
 games:[['games',t("Alla spel","All Games")],['world',t("Världskartan","World map")]],
 sports:[['sports',t("Alla sporter","All sports")],['forgotten',t("Glömda OS-grenar","Forgotten Olympic events")]],
 nations:[['nations',t("Alla länder","All countries")],['sweden',t("Mitt OS-land","My Olympic nation")]],
 people:[['people',t("Alla idrottare","All athletes")],['winners',t("Medaljörer","Medallists")]],
 results:[['results',t("Resultat","Results")],['medals',t("Medaljtabeller","Medal tables")],['rankings',t("Topplistor","Rankings")],['comparisons',t("Jämförelser","Comparisons")]]
})
export const aliases=Object.freeze({spel:'games',sports:'sports',sporter:'sports',länder:'nations',countries:'nations',idrottare:'people',athletes:'people',medaljörer:'winners',statistics:'history',stats:'history',medaljtabeller:'medals',topplistor:'rankings',jämförelser:'comparisons',resultat:'results',worldmap:'world',favorite:'sweden'})
export function routeKey(key){return Object.hasOwn(aliases,key)?aliases[key]:key}
export function sectionOf(key){
 if(['world','1912-Summer','games'].includes(key)||/^\d{4}(?:-(Summer|Winter|Equestrian))?$/.test(key||''))return 'games'
 if(key==='forgotten')return 'sports'
 if(key==='sweden')return 'nations'
 if(key==='winners')return 'people'
 if(['medals','history','stats','rankings','comparisons','board'].includes(key))return 'results'
 return Object.hasOwn(primaryLinks,key)?key:''
}
export const activeTab=key=>({history:'medals',stats:'medals',board:'rankings'})[key]||key
export function resultScope(params){
 const edition=params.get('edition'),sport=params.get('sport'),event=params.get('event'),lopp=params.get('lopp')
 return { ...(edition&&/^(?:\d{4}-(?:Summer|Winter|Equestrian)|year:\d{4})$/.test(edition)?{edition}:{}),...(sport&&sport.length<=160?{sport}:{}),...(event&&event.length<=500?{event}:{}),...(lopp&&lopp.length<=180&&/^[\p{L}\p{N}-]+$/u.test(lopp)?{lopp}:{}) }
}
export function resultURL(scope={}){return '?'+new URLSearchParams({view:'results',...Object.fromEntries(Object.entries(scope).filter(([,v])=>v))})}
export function initialNavigation(params){
 const view=routeKey(params.get('view')||'')
 if(sectionOf(view))return {key:view,scope:['results','sports'].includes(view)?resultScope(params):undefined}
 if(params.get('world')==='1')return null // the existing classic world initialiser owns this
 if(params.has('person')||params.has('country')||params.has('edition'))return null // existing validated share links
 const athlete=params.get('athlete')
 if(athlete&&/^(?:id:)?[\w-]{1,200}$/.test(athlete))return {person:athlete.startsWith('id:')?athlete:'id:'+athlete}
 const game=params.get('game')
 if(game&&/^\d{4}(?:-(Summer|Winter|Equestrian))?$/.test(game))return {key:game}
 const model=routeKey(params.get('model')||'')
 return sectionOf(model)?{key:model}:null
}
