import {t} from './i18n.mjs'
// Canonical navigation is independent from the archive's legacy data modes.
export const primaryLinks=Object.freeze({games:t("Spel","Games"),sports:t("Sporter","Sports"),nations:t("Länder","Countries"),people:t("Idrottare","Athletes"),results:t("Resultat & statistik","Results & statistics"),media:t("Media","Media")})
export const sections=Object.freeze({
 games:[['games',t("Alla spel","All Games")],['world',t("Världskartan","World map")]],
 sports:[['sports',t("Alla sporter","All sports")],['forgotten',t("Glömda OS-grenar","Forgotten Olympic events")]],
 nations:[['nations',t("Alla länder","All countries")],['sweden',t("Mitt OS-land","My Olympic nation")]],
 people:[['people',t("Alla idrottare","All athletes")],['winners',t("Medaljörer","Medallists")]],
 results:[['results',t("Tävlingsresultat","Competition results")],['medals',t("Medaljligor","Medal tables")],['history',t("Historik & jämförelser","History & comparisons")]]
})
export const aliases=Object.freeze({spel:'games',sports:'sports',sporter:'sports',länder:'nations',countries:'nations',idrottare:'people',athletes:'people',medaljörer:'winners',statistics:'history',stats:'history',medaljtabeller:'medals',topplistor:'rankings',jämförelser:'comparisons',resultat:'results',worldmap:'world',favorite:'sweden'})
export function routeKey(key){return Object.hasOwn(aliases,key)?aliases[key]:key}
export function sectionOf(key){
 if(['world','1912-Summer','games'].includes(key)||/^\d{4}(?:-(Summer|Winter|Equestrian))?$/.test(key||''))return 'games'
 if(key==='forgotten')return 'sports'
 if(key==='sweden')return 'nations'
 if(key==='winners')return 'people'
 if(['medals','history','stats','rankings','comparisons','compare-games','board'].includes(key))return 'results'
 return Object.hasOwn(primaryLinks,key)?key:''
}
export const activeTab=key=>({rankings:'medals',board:'medals',stats:'history',comparisons:'history','compare-games':'history'})[key]||key
export const isStatisticsKey=key=>['medals','rankings','board','history','stats','comparisons','compare-games'].includes(key);
export const statisticRouteKey=key=>key==='board'?'medals':key==='stats'?'history':key;
export function statisticsScope(params){
 const result={};for(const [k,max] of [['sport',160],['nation',8],['countryA',8],['countryB',8],['gameA',40],['gameB',40],['selectedGame',40]]){const v=params.get(k);if(v&&v.length<=max)result[k]=v}
 const year=params.get('year'),season=params.get('season'),order=params.get('order'),direction=params.get('direction'),chart=params.get('chart');
 if(year==='all')result.year='';else if(year&&/^\d{4}$/.test(year))result.year=year;if(['Summer','Winter'].includes(season))result.season=season;if(['g','s','b','total'].includes(order))result.order=order;if(direction==='1'||direction==='-1')result.direction=Number(direction);if(['stack','cumulative'].includes(chart))result.chart=chart;
 return Object.keys(result).length?{statistics:result}:undefined;
}
export function resultScope(params){
 const edition=params.get('edition'),sport=params.get('sport'),event=params.get('event'),lopp=params.get('lopp'),season=params.get('season'),sort=params.get('sort')
 return { ...(edition&&/^(?:\d{4}-(?:Summer|Winter|Equestrian)|year:\d{4})$/.test(edition)?{edition}:{}),...(sport&&sport.length<=160?{sport}:{}),...(event&&event.length<=500?{event}:{}),...(lopp&&lopp.length<=180&&/^[\p{L}\p{N}-]+$/u.test(lopp)?{lopp}:{}),...(['Summer','Winter'].includes(season)?{season}:{}),...(['recent','old','sport'].includes(sort)?{sort}:{}),...(params.get('all')==='1'?{explicitAll:true}:{}) }
}
export function resultURL(scope={}){return '?'+new URLSearchParams({view:'results',...Object.fromEntries(Object.entries(scope).filter(([k,v])=>v&&k!=='explicitAll')),...(scope.explicitAll?{all:'1'}:{})})}
export function initialNavigation(params){
 const view=routeKey(params.get('view')||'')
 if(sectionOf(view))return {key:view,scope:['results','sports'].includes(view)?resultScope(params):isStatisticsKey(view)?statisticsScope(params):undefined}
 if(params.get('world')==='1')return null // the existing classic world initialiser owns this
 if(params.has('person')||params.has('country')||params.has('edition'))return null // existing validated share links
 const athlete=params.get('athlete')
 if(athlete&&/^(?:id:)?[\w-]{1,200}$/.test(athlete))return {person:athlete.startsWith('id:')?athlete:'id:'+athlete}
 const game=params.get('game')
 if(game&&/^\d{4}(?:-(Summer|Winter|Equestrian))?$/.test(game))return {key:game}
 const model=routeKey(params.get('model')||'')
 return sectionOf(model)?{key:model}:null
}
