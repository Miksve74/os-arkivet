// Same-document history for user-visible routes. Filter changes update a route;
// changing pages or opening a detail creates an entry. Never trap Back at home.
export function routeIdentity(route){
 const base=[route.page,route.page==='archive'?route.key:route.page==='statistics'?route.statistics?.view||'medals':'',route.page==='archive'&&route.key==='sports'?route.filters?.sport||'':'',route.page==='archive'&&['nations','sweden','medals'].includes(route.key)?route.filters?.country||'':'',route.page==='results'?route.result?.event||route.result?.lopp||'':'',route.page==='media'?route.media?.item??'':''];
 const m=route.modal;return JSON.stringify(m?[...base,m.type,m.id||'',m.label||'',m.code||'',m.medal||'',m.sport||'',m.scope?.year||'',m.scope?.season||'',m.scope?.event||'']:base)
}
export function routeURL(route,{locale='sv',legacySports=false,path='/'}={}){
 const p=new URLSearchParams({lang:locale});if(legacySports)p.set('legacySports','1');
 const add=(k,v)=>{if(v!==''&&v!=null)p.set(k,String(v))};
 if(route.modal?.type==='person')add('person',route.modal.id);
 else if(route.modal?.type==='edition')add('edition',route.modal.id);
 else if(route.page==='media')p.set('view','media');
 else if(route.page==='results'){p.set('view','results');for(const k of ['edition','sport','event','lopp','season','sort'])add(k,route.result?.[k]);if(route.result?.explicitAll)add('all','1')}
 else if(route.page==='statistics'){const f=route.statistics||{};add('view',f.view||'medals');add('year',f.year||'all');for(const k of ['season','sport','nation','order','direction','countryA','countryB','gameA','gameB','chart','selectedGame'])add(k,f[k])}
 else if(route.page==='archive'){
  const f=route.filters||{};
  if(route.key==='world'){p.set('world','1');add('game',route.worldGame)}
  else if(route.key==='nations'&&f.country)add('country',f.country);
  else {add('view',route.key);if(route.key==='sports'){add('sport',f.sport);if(f.year&&f.season)add('edition',f.year+'-'+f.season);add('event',f.sportEvent)}}
 }
 return path+'?'+p.toString()
}
export function createBrowserHistory({history,location,restore,readScroll=()=>({}),urlFor,onError=()=>{}}){
 let current=history.state?.medalScopeHistory?.version===1?history.state.medalScopeHistory:null;
 let serial=current?.serial||0,restoring=false,epoch=0;
 function put(method,entry,url){history[method]({...history.state,medalScopeHistory:entry},'',url);current=entry}
 function commit(route,{replace=false}={}){
  if(restoring||!route)return false;
  const key=routeIdentity(route),same=current?.key===key,prev=current;
  const entry={version:1,serial:same||replace&&prev?prev.serial:++serial,key,route,previousKey:same||replace?prev?.previousKey:prev?.key,scroll:readScroll()};
  if(same&&!replace&&JSON.stringify(prev.route)===JSON.stringify(route)&&JSON.stringify(prev.scroll)===JSON.stringify(entry.scroll))return false;
  put(!prev||replace||same?'replaceState':'pushState',entry,urlFor(route));return true;
 }
 function rememberScroll(){if(!current||restoring)return;const scroll=readScroll();if(JSON.stringify(current.scroll)===JSON.stringify(scroll))return;const next={...current,scroll};put('replaceState',next,location.href)}
 async function pop(state){
  const wanted=state?.medalScopeHistory;const token=++epoch;restoring=true;
  if(wanted?.version===1){current=wanted;serial=Math.max(serial,wanted.serial||0)}else current=null;
  try{await restore(wanted?.version===1?wanted.route:null,wanted?.scroll||{},()=>token===epoch)}catch(error){if(token===epoch)onError(error)}finally{if(token===epoch)restoring=false}
 }
 // An ordinary Close returns to its immediately previous in-app base entry,
 // but never uses history.back() on the first direct-link entry.
 function closeTo(route){if(restoring||!current)return false;const key=routeIdentity(route);if(current.previousKey===key){history.back();return true}return commit(route,{replace:true})}
 return {commit,pop,rememberScroll,closeTo,get restoring(){return restoring},get current(){return current}}
}
