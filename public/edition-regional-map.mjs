import {editionKey} from './hero-games.mjs';
import {localitySportLabel,editionCity,originalSwedish} from './locale-labels.mjs';
import {getLocale,t as lt,getFormatLocale} from './i18n.mjs';
/* Edition-only view. Local Natural Earth map, no remote map tiles or requests.
   Host centres, reviewed locality coordinates, and unlocated venue names are
   deliberately different things. Do not infer coordinates from venue wording. */
const W=720,H=405,BASE_W=720,BASE_H=360,SVG='http://www.w3.org/2000/svg';
const normalize=s=>String(s??'').normalize('NFKD').replace(/\p{M}/gu,'').toLowerCase().replace(/[’'–—\-]/g,' ').replace(/\s+/g,' ').trim();
const clamp=(v,l,h)=>Math.max(l,Math.min(h,v));
const valid=c=>Array.isArray(c)&&c.length===2&&Number.isFinite(c[0])&&Number.isFinite(c[1])&&Math.abs(c[0])<=90&&Math.abs(c[1])<=180;
const aliases={'Aten':'Athina','Helsingfors':'Helsinki','Rom':'Roma','Turin':'Torino','Peking':'Beijing','Olympic Valley':'Squaw Valley','Mexiko City':'Ciudad de México','Sotji':'Sochi'};
const swedish={'Athina':'Aten','Helsinki':'Helsingfors','Roma':'Rom','Beijing':'Peking','Sochi':'Sotji','Squaw Valley':'Olympic Valley',"Milano-Cortina d'Ampezzo":'Milano',"Cortina d'Ampezzo":'Cortina d’Ampezzo'};
const byName=(c,coords)=>coords[aliases[c]||c]||coords[Object.keys(coords).find(k=>normalize(k)===normalize(c))];
const radians=x=>x*Math.PI/180;
function separation(a,b){
  const [lat1,lon1]=a.coord,[lat2,lon2]=b.coord;
  const h=Math.sin(radians(lat2-lat1)/2)**2+Math.cos(radians(lat1))*Math.cos(radians(lat2))*Math.sin(radians(lon2-lon1)/2)**2;
  return 12742*Math.asin(Math.sqrt(clamp(h,0,1)));
}
function clusters(points){
  const remaining=new Set(points),out=[];
  for(const first of points){
    if(!remaining.delete(first))continue;
    const group=[first];
    for(let i=0;i<group.length;i++)for(const p of remaining){
      // A far-away competition locality deserves its own regional frame,
      // not a return to a whole-world overview.
      if(separation(group[i],p)<=1700){group.push(p);remaining.delete(p);}
    }
    out.push(group);
  }
  return out;
}
function unwrap(points){
  if(points.length<2)return points.map(p=>({p,x:(p.coord[1]+180)*2,y:(90-p.coord[0])*2}));
  const longitudes=points.map(p=>(p.coord[1]+360)%360).sort((a,b)=>a-b);
  let largest=-1,start=longitudes[0];
  for(let i=0;i<longitudes.length;i++){
    const next=i===longitudes.length-1?longitudes[0]+360:longitudes[i+1],gap=next-longitudes[i];
    if(gap>largest){largest=gap;start=next%360;}
  }
  return points.map(p=>{
    let lon=(p.coord[1]+360)%360;
    if(lon<start)lon+=360;
    return {p,x:(lon+180)*2,y:(90-p.coord[0])*2};
  });
}
function frame(points){
  const q=unwrap(points),xs=q.map(p=>p.x),ys=q.map(p=>p.y);
  const x0=Math.min(...xs),x1=Math.max(...xs),y0=Math.min(...ys),y1=Math.max(...ys);
  // A minimum 12-degree longitude span gives a readable regional map when
  // only one coordinate is available, rather than a misleading street map.
  const spanX=Math.max(24,(x1-x0)*1.5+8),spanY=Math.max(13.5,(y1-y0)*1.5+4.5);
  const width=Math.max(spanX,spanY*W/H),height=width*H/W;
  const cx=(x0+x1)/2,cy=clamp((y0+y1)/2,Math.min(height/2,BASE_H/2),Math.max(BASE_H-height/2,BASE_H/2));
  return {x:cx-width/2,y:cy-height/2,width,height,points:q};
}
function locality(item){
  if(!item||typeof item!=='object'||!String(item.name||'').trim())return null;
  const coord=item.coord??[item.lat,item.lon];
  return {name:String(item.name).trim(),coord:valid(coord)?coord.slice():null,source:item.source??null,kind:item.kind||'Tävlingsort'};
}
export function editionRegionalMapModel({game,city,coordinates={},venueText='',localities=[],complete=false}={}){
  const name=typeof city==='function'?city(game):String(city||game?.city||'');
  const cancelled=!!game?.cancelled||String(game?.notes||'').toLowerCase().includes('cancelled');
  const hostCoord=byName(name,coordinates),items=[];
  // Prefer the independently reviewed locality record to the generic host
  // point if available. A host centre does not prove a competition venue.
  for(const raw of Array.isArray(localities)?localities:[]){const x=locality(raw);if(x)items.push(x);}
  const putHost=(key,label)=>{
    const coord=byName(key,coordinates);
    if(!valid(coord))return;
    if(!items.some(x=>normalize(x.name)===normalize(label)||normalize(x.name)===normalize(key)))items.unshift({name:label,coord:coord.slice(),source:null,kind:'Värdort'});
  };
  // Explicit reviewed localities are the authoritative geographic scope.
  // Never append an unrelated host-centre marker to a historical venue area
  // merely because the display names differ (e.g. Sochi vs Adler).
  if(!items.length){
    if(valid(hostCoord))putHost(name,swedish[name]||name);
    if(name==="Milano-Cortina d'Ampezzo"||normalize(name)==='milano cortina'){
      putHost("Cortina d'Ampezzo","Cortina d’Ampezzo");
    }
  }
  const unique=[],seen=new Set();
  for(const item of items){const k=normalize(item.name);if(!seen.has(k)){seen.add(k);unique.push(item);}}
  const known=unique.filter(p=>valid(p.coord)).map((p,i)=>({...p,number:i+1}));
  const names=String(venueText||'').split(';').map(x=>x.trim().replace(/\.$/,'')).filter(Boolean);
  const venues=[...new Set(names)].filter(x=>!seen.has(normalize(x)));
  // Do not call a list complete unless the external source audit explicitly
  // marked the locality scope complete and every reviewed locality is mapped.
  const checkedComplete=!cancelled&&complete===true&&localities.length>0&&unique.every(p=>valid(p.coord));
  return {name,known,unlocated:unique.filter(p=>!valid(p.coord)),venues,frames:clusters(known).map(frame),complete:checkedComplete,cancelled};
}
function node(tag,attrs={},text){
  const n=document.createElement(tag);for(const [k,v] of Object.entries(attrs))n.setAttribute(k,String(v));if(text!==undefined)n.textContent=text;return n;
}
function svg(tag,attrs={},text){
  const n=document.createElementNS(SVG,tag);for(const [k,v] of Object.entries(attrs))n.setAttribute(k,String(v));if(text!==undefined)n.textContent=text;return n;
}
// Label centres are screen-space only; every actual geographic point and
// connector origin stays at its exact projected coordinate.
export function editionMarkerLayout(f){
  const scale=W/f.width, occupied=[];
  return f.points.map(({p,x,y})=>{
    const px=(x-f.x)*scale,py=(y-f.y)*scale;
    const candidates=[];
    for(let r=34;r<=360;r+=24)for(let i=0;i<24;i++){
      const angle=-Math.PI/2+i*Math.PI/12;
      candidates.push([clamp(px+r*Math.cos(angle),25,W-25),clamp(py+r*Math.sin(angle),25,H-25)]);
    }
    let choice=candidates.find(([cx,cy])=>!(cx>W-112&&cy>H-112)&&occupied.every(([ox,oy])=>Math.hypot(cx-ox,cy-oy)>=44));
    if(!choice)choice=candidates.reduce((best,c)=>Math.min(...occupied.map(o=>Math.hypot(c[0]-o[0],c[1]-o[1])))>Math.min(...occupied.map(o=>Math.hypot(best[0]-o[0],best[1]-o[1])))?c:best,candidates[0]);
    occupied.push(choice);
    return {p,px,py,lx:choice[0],ly:choice[1]};
  });
}
function svgMap(f,name,onSelect){
  const map=svg('svg',{viewBox:`0 0 ${W} ${H}`,role:'group','aria-label':lt("Regional översiktskarta: ","Regional overview map: ")+name,preserveAspectRatio:'xMidYMid meet'});
  map.style.cssText='display:block;width:100%;height:auto;max-height:380px;background:#eaf2f8;border-radius:12px;overflow:hidden';
  map.append(svg('title',{},'Regional karta: '+name));
  const scale=W/f.width;
  for(let k=Math.floor(f.x/BASE_W);k<=Math.floor((f.x+f.width)/BASE_W);k++){
    map.append(svg('image',{href:'./olympic-world.svg',x:(k*BASE_W-f.x)*scale,y:-f.y*scale,width:BASE_W*scale,height:BASE_H*scale,'aria-hidden':'true'}));
  }
  for(const {p,px,py,lx,ly} of editionMarkerLayout(f)){
    const g=svg('g',{class:'edition-map-point','data-point':p.number,role:'button',tabindex:'0','aria-label':p.number+'. '+p.name,'aria-pressed':'false'});
    g.append(svg('title',{},p.number+'. '+p.name));
    g.append(svg('line',{x1:px,y1:py,x2:lx,y2:ly,class:'edition-map-leader',stroke:'#244e64','stroke-width':1.5}));
    g.append(svg('circle',{cx:px,cy:py,r:4.7,class:'edition-map-anchor',fill:'#143c55',stroke:'#fff','stroke-width':2}));
    g.append(svg('circle',{cx:lx,cy:ly,r:21,fill:'transparent',class:'edition-map-hit'}));
    g.append(svg('circle',{cx:lx,cy:ly,r:16,class:'edition-map-dot',fill:'#173a52',stroke:'#fff','stroke-width':2}));
    g.append(svg('text',{x:lx,y:ly,'dominant-baseline':'central','text-anchor':'middle','font-size':16,'font-weight':700,fill:'#fff','font-family':'Arial, sans-serif','pointer-events':'none'},p.number));
    g.addEventListener('click',()=>onSelect(p,g));
    g.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();e.stopPropagation();onSelect(p,g)}});
    map.append(g);
  }
  return map;
}
function zoomIcon(minus=false){
  const icon=svg('svg',{viewBox:'0 0 24 24',width:24,height:24,fill:'none',stroke:'currentColor','stroke-width':1.65,'stroke-linecap':'round','stroke-linejoin':'round','aria-hidden':'true',focusable:'false'});
  icon.append(svg('circle',{cx:10.25,cy:10.25,r:6.5}),svg('path',{d:'M15 15l5.5 5.5M7.4 10.25h5.7'+(minus?'':'M10.25 7.4v5.7')}));
  return icon;
}
export function editionWorldMarkers(model){
  // Each region marker is anchored to its first documented locality, not an
  // invented geographic centre. Remote clusters remain individually visible.
  return model.frames.map(f=>{
    const p=f.points[0]?.p;
    if(!p||!valid(p.coord))return null;
    return {name:p.name,coord:p.coord.slice(),count:f.points.length,
      x:(p.coord[1]+180)*2,y:(90-p.coord[0])*2};
  }).filter(Boolean);
}
export function localityPopupData(details,place){
  // Exact edition-locality key only. Never infer from an alias or another OS.
  if(!details||!place||!Object.hasOwn(details,place))return null;
  const row=details[place];
  if(!Array.isArray(row?.sports)||!row.sports.length||!Array.isArray(row?.venues)||!row.venues.length)return null;
  return row;
}
const mapStyle=`
#edition-regional-map{min-width:0;scroll-margin-top:65px;color:#183a50}
#edition-regional-map [hidden]{display:none!important}
#edition-regional-map .edition-map-visual{margin:10px 0;min-width:0;clear:both;display:flow-root}
#edition-regional-map button{float:none}
#edition-regional-map .edition-localities{clear:both}
#edition-regional-map .edition-map-world{position:relative;display:block;width:100%;margin:0;padding:0;border:1px solid #dfe6ee;border-radius:12px;background:#eaf2f8;overflow:hidden;text-align:left;cursor:pointer}
#edition-regional-map .edition-map-world svg{display:block;width:100%;height:auto;max-height:380px}
#edition-regional-map :is(.edition-map-zoom,.edition-map-zoomout){position:absolute;bottom:10px;right:10px;z-index:2;display:grid;place-items:center;box-sizing:border-box;width:44px;height:44px;padding:0;margin:0;border:1px solid #d5e0e9;border-radius:10px;background:#fffffff5;color:#173a52;box-shadow:0 3px 14px #173a5223;cursor:pointer}
#edition-regional-map .edition-map-zoom svg{width:24px;height:24px}
#edition-regional-map .edition-map-frame{position:relative}
#edition-regional-map :is(.edition-map-point,.edition-world-point){cursor:pointer;outline:none}
#edition-regional-map .edition-world-point:focus-visible circle,#edition-regional-map .edition-world-point:hover circle{stroke:#d9aa54;stroke-width:3}
#edition-regional-map .edition-map-point:is(:hover,:focus-visible) .edition-map-dot{stroke:#d9aa54;stroke-width:4}
#edition-regional-map .edition-map-point[data-selected] :is(.edition-map-anchor,.edition-map-dot){fill:#b07921;stroke:#fff2ce;stroke-width:3}
#edition-regional-map .edition-map-point[data-selected] .edition-map-leader{stroke:#b07921;stroke-width:2.5}
#edition-regional-map .edition-locality-card[data-selected]{border-color:#b07921;background:#fbf4e7}
#edition-regional-map .edition-locality-card[data-selected] .edition-map-badge{background:#a46b1c}
#edition-regional-map .edition-map-region[data-entering]{animation:edition-map-reveal .24s ease-out}
@keyframes edition-map-reveal{from{opacity:.65;transform:scale(.985)}to{opacity:1;transform:scale(1)}}
@media(prefers-reduced-motion:reduce){#edition-regional-map .edition-map-region[data-entering]{animation:none}}
#edition-regional-map .edition-map-region figure{margin:8px 0;min-width:0}
#edition-regional-map .edition-map-region figcaption{font-size:12px;color:#546879;margin:4px 0 0}
#edition-regional-map .edition-localities{list-style:none;padding:0;margin:12px 0;display:grid;grid-template-columns:repeat(auto-fit,minmax(min(150px,100%),1fr));gap:7px;min-width:0}
#edition-regional-map .edition-localities>li{min-width:0;margin:0;padding:0}
#edition-regional-map :is(.edition-locality-card,.edition-locality-static){box-sizing:border-box;display:flex;align-items:center;gap:8px;width:100%;min-height:44px;margin:0;padding:8px 10px;border:1px solid #dfe6ee;border-radius:9px;background:#f8fafb;color:#183a50;text-align:left;white-space:normal;font:inherit;line-height:1.3}
#edition-regional-map button.edition-locality-card{cursor:pointer}
#edition-regional-map .edition-locality-card:hover{background:#eaf2f8;border-color:#95b4c8}
#edition-regional-map .edition-map-badge{display:grid;place-items:center;min-width:25px;height:25px;border-radius:50%;background:#173a52;color:#fff;font-size:12px;font-weight:700;flex:none}
#edition-regional-map .edition-locality-name{min-width:0;overflow-wrap:anywhere;flex:1}
#edition-regional-map .edition-locality-arrow{flex:none;color:#466d84;font-size:20px;line-height:1}
#edition-regional-map .edition-map-small{display:block;font-size:11px;color:#546879;font-weight:600;margin-top:3px}
#edition-regional-map .edition-map-info{margin-top:8px;font-size:12px;line-height:1.5;color:#546879;overflow-wrap:anywhere}
#edition-regional-map .edition-map-info summary{display:inline-flex;align-items:center;gap:7px;cursor:pointer;min-height:44px;color:#315b74;font:700 13px/1.3 Arial,sans-serif;list-style:none;padding:0}
#edition-regional-map .edition-map-info summary::-webkit-details-marker{display:none}
#edition-regional-map .edition-map-info summary::before{content:'i';width:19px;height:19px;display:grid;place-items:center;border:1px solid #92aabc;border-radius:50%;font:700 12px/1 Arial,sans-serif}
#edition-regional-map .edition-map-info p{margin:4px 0;line-height:1.5}
#edition-regional-map .edition-map-sources{margin:6px 0;padding-left:17px;font-size:11px;overflow-wrap:anywhere;color:#546879}
#edition-regional-map button:focus-visible,#edition-regional-map summary:focus-visible{outline:2px solid #166598;outline-offset:3px}
#edition-locality-dialog{position:fixed;inset:0;margin:auto!important;width:min(92vw,480px)!important;max-width:calc(100vw - 20px)!important;max-height:min(85dvh,680px)!important;box-sizing:border-box;padding:0!important;border:1px solid #d1dce9;border-radius:14px;background:#fff;color:#183a50;box-shadow:0 16px 70px #071b3955;overflow:hidden;font:15px/1.4 Arial,sans-serif;text-align:left}
#edition-locality-dialog[open]{display:flex;flex-direction:column}
#edition-locality-dialog::backdrop{background:#081b3680}
#edition-locality-dialog .edition-locality-header{flex:none;display:flex;justify-content:space-between;align-items:center;gap:10px;padding:14px 16px;border-bottom:1px solid #dbe5ed;background:#fff}
#edition-locality-dialog .edition-locality-title{display:flex;gap:8px;align-items:center;min-width:0;margin:0;font:750 19px/1.25 Arial,sans-serif;color:#143a53;overflow-wrap:anywhere}
#edition-locality-dialog .edition-locality-title span:last-child{min-width:0;overflow-wrap:anywhere}
#edition-locality-dialog .edition-locality-close{flex:none;min-height:44px;min-width:44px;margin:0;padding:7px 10px;border:1px solid #dbe5ed;border-radius:8px;background:#f7fafc;color:#143a53;cursor:pointer;font:700 14px/1.2 Arial,sans-serif}
#edition-locality-dialog .edition-locality-content{padding:14px 16px 16px;min-width:0;overflow:auto;overscroll-behavior:contain}
#edition-locality-dialog .edition-locality-sports{display:flex;flex-wrap:wrap;gap:5px;margin:0 0 12px;list-style:none;padding:0}
#edition-locality-dialog .edition-locality-sports li{border-radius:16px;background:#e8f1f6;color:#214b64;padding:4px 8px;font-size:12px;font-weight:700}
#edition-locality-dialog h4{margin:0 0 5px;color:#315b74;font:700 13px/1.3 Arial,sans-serif}
#edition-locality-dialog .edition-locality-venues{padding:0;margin:0;list-style:none}
#edition-locality-dialog .edition-locality-venues li{margin:0;padding:9px 0;border-bottom:1px solid #e6edf2;overflow-wrap:anywhere}
#edition-locality-dialog .edition-locality-venues li:last-child{border-bottom:0}
#edition-locality-dialog .edition-locality-venues strong{display:block;font-size:14px;line-height:1.3}
#edition-locality-dialog .edition-locality-venues small{display:block;font-size:12px;color:#546879;margin-top:3px}
#edition-locality-dialog .edition-map-small{margin:0 0 10px}
`;
function worldMap(model,onRegion){
  const map=svg('svg',{viewBox:`0 0 ${BASE_W} ${BASE_H}`,role:'group','aria-label':lt("Världskarta","World map")});
  map.append(svg('image',{href:'./olympic-world.svg',x:0,y:0,width:BASE_W,height:BASE_H,'aria-hidden':'true'}));
  for(const marker of editionWorldMarkers(model)){
    // Draw the documented region's anchor on the globe. Multiple rings
    // distinguish remote clusters without inventing city positions.
    const group=svg('g',{class:'edition-world-point',role:'button',tabindex:'0','aria-label':marker.name+' · '+marker.count+lt(" orter, zooma in"," locations, zoom in")});group.append(svg('title',{},marker.name+' · '+marker.count+lt(" orter"," locations")));group.addEventListener('click',e=>{e.stopPropagation();onRegion(marker)});group.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();e.stopPropagation();onRegion(marker)}});
    group.append(svg('circle',{cx:marker.x,cy:marker.y,r:17,fill:'#fff',opacity:'.65'}));
    group.append(svg('circle',{cx:marker.x,cy:marker.y,r:11,fill:'#173a52',stroke:'#fff','stroke-width':3}));
    group.append(svg('circle',{cx:marker.x,cy:marker.y,r:3,fill:'#fff'}));
    map.append(group);
  }
  return map;
}
function mapInfo(label,text,sources=[]){
  const details=node('details',{class:'edition-map-info'});
  details.append(node('summary',{},label));
  if(text)details.append(node('p',{},text));
  const links=[...new Set(sources.filter(x=>typeof x==='string'&&/^https:\/\//.test(x)))];
  if(links.length){
    const list=node('ul',{class:'edition-map-sources'});
    // Keep references selectable without sending visitors out of the OS view.
    for(const src of links)list.append(node('li',{},src));
    details.append(list);
  }
  return details;
}
function badge(p){return node('span',{class:'edition-map-badge','aria-hidden':'true'},p.number)}
const localityKinds={'Tävlingsort':'Competition locality','Tävlingszon':'Competition zone','Tävlingsområde':'Competition area','Representativ arenapunkt':'Representative venue point','Tävlingsområde (23 stadsdistrikt)':'Competition area (23 city districts)','Gemensamt tävlingsområde':'Shared competition area','Ungefärligt tävlingsområde':'Approximate competition area','Gemensam bob- och skeletonbana':'Shared bobsleigh and skeleton track','Ortsreferens – exakt arena okänd':'Locality reference – exact venue unknown','Ortsreferens – exakt plats okänd':'Locality reference – exact location unknown','Maratonvändning – nutida minnesmärke':'Marathon turnaround – modern memorial','Maratonstartens område':'Marathon start area','Ortsreferens för historisk maratonstart':'Locality reference for historic marathon start','Representativ tävlingspunkt':'Representative competition point','Ortsreferens':'Locality reference','Värdort':'Host locality'};
function createLocalityPopup(section,edition){
  const dialog=node('dialog',{id:'edition-locality-dialog','aria-labelledby':'edition-locality-heading'});
  const header=node('div',{class:'edition-locality-header'}),title=node('h3',{id:'edition-locality-heading',class:'edition-locality-title'});
  const close=node('button',{type:'button',class:'edition-locality-close','aria-label':lt("Stäng ortsinformation","Close locality information")},lt("Stäng ×","Close ×"));
  const content=node('div',{class:'edition-locality-content'});
  header.append(title,close);dialog.append(header,content);section.append(dialog);
  let opener=null;
  close.addEventListener('click',()=>dialog.close());
  dialog.addEventListener('cancel',e=>{e.preventDefault();e.stopPropagation();dialog.close()});
  dialog.addEventListener('keydown',e=>{if(e.key==='Escape'){e.preventDefault();e.stopPropagation();dialog.close()}});
  dialog.addEventListener('close',()=>{if(opener?.isConnected)opener.focus({preventScroll:true});opener=null;content.replaceChildren()});
  dialog.addEventListener('click',e=>{if(e.target!==dialog)return;const r=dialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dialog.close()});
  return (p,entry,button)=>{
    if(dialog.open)return;
    opener=button;title.replaceChildren();if(p.number)title.append(badge(p));title.append(node('span',{},editionCity(p.name)));content.replaceChildren();
    if(entry.complete!==true)content.append(node('p',{class:'edition-map-small'},lt("Verifierat urval","Verified selection")));
    const sports=node('ul',{class:'edition-locality-sports','aria-label':lt("Idrotter","Sports")});
    for(const sport of entry.sports)sports.append(node('li',{},localitySportLabel(sport)));content.append(sports);
    content.append(node('h4',{},lt("Tävlingsplatser","Competition venues")));
    const venues=node('ul',{class:'edition-locality-venues'}),venueTitles=[];
    for(const v of entry.venues){const li=node('li');const title=node('strong',{},v.name);venueTitles.push([v.name,title]);li.append(title,node('small',{},v.sports.map(localitySportLabel).join(' · ')));venues.append(li)}
    content.append(venues);
    const kind=p.kind&&p.kind!=='Tävlingsort'?lt('Kartpunkt: ','Map marker: ')+lt(p.kind,localityKinds[p.kind]||p.kind)+'.':'';
    const info=[kind,originalSwedish(entry.note||'')].filter(Boolean).join(' ');
    const sourceInfo=mapInfo(lt('Källor och avgränsning','Sources and scope'),info,[p.source,...(entry.sources||[]),...entry.venues.map(v=>v.source)]);
    content.append(sourceInfo);
    if(getLocale()==='en')import('./edition-venue-en.mjs').then(locale=>{
      if(!sourceInfo.isConnected||!dialog.open)return;
      const note=locale.venueNoteEn(edition,p.name,entry.note);
      if(note){const text=[kind,note].filter(Boolean).join(' ');const para=sourceInfo.querySelector('p');if(para)para.textContent=text;else sourceInfo.querySelector('summary').after(node('p',{},text));}
      for(const [name,title] of venueTitles)title.textContent=locale.venueNameEn(edition,p.name,name);
    }).catch(()=>{});
    dialog.showModal();content.scrollTop=0;close.focus({preventScroll:true});
  }
}
export function renderEditionRegionalMap(options={}){
  const model=editionRegionalMapModel(options),section=node('section',{id:'edition-regional-map',class:'edition-regional-map',tabindex:'-1','aria-labelledby':'edition-regional-map-title'});
  section.style.cssText='min-width:0;margin:20px 0 0;padding:16px 0 0;border-top:1px solid #dfe6ee;scroll-margin-top:65px';
  section.append(node('style',{},mapStyle),node('h3',{id:'edition-regional-map-title'},model.cancelled?lt("Planerad värdort","Planned host location"):lt("Tävlingsorter","Competition locations")));
  let revealRegion=()=>{},popup=null;
  function selectPoint(p,opener,fromCard=false){
    revealRegion();
    for(const n of section.querySelectorAll('[data-point],[data-card-point]')){
      const selected=p.number!=null&&String(p.number)===String(n.dataset.point??n.dataset.cardPoint);
      n.toggleAttribute('data-selected',selected);
      if(n.hasAttribute('aria-pressed'))n.setAttribute('aria-pressed',String(selected));
    }
    const marker=section.querySelector('[data-point="'+p.number+'"]');
    if(fromCard&&marker)marker.closest('figure')?.scrollIntoView({block:'nearest',behavior:'instant'});
    const entry=localityPopupData(options.localityDetails,p.name);
    if(entry&&popup)popup(p,entry,opener);
  }
  if(model.frames.length){
    const visual=node('div',{class:'edition-map-visual'});
    const world=node('div',{class:'edition-map-world'});
    world.append(worldMap(model,marker=>{
      revealRegion(true);
      const f=model.frames.find(f=>f.points[0]?.p.name===marker.name);
      const point=f?.points[0]?.p;
      const target=point&&section.querySelector('[data-point="'+point.number+'"]');
      if(target){target.closest('figure')?.scrollIntoView({block:'nearest',behavior:'instant'});target.focus({preventScroll:true});if(f.points.length===1)selectPoint(point,target)}
    }));
    const zoomLabel=node('button',{type:'button',class:'edition-map-zoom','aria-label':lt("Zooma in till regional karta för ","Zoom in to the regional map for ")+model.name,'aria-expanded':'false','aria-controls':'edition-map-region',title:lt("Zooma in","Zoom in")});zoomLabel.append(zoomIcon());world.append(zoomLabel);
    const region=node('div',{id:'edition-map-region',class:'edition-map-region',hidden:''});
    let built=false;
    const hideRegion=()=>{region.hidden=true;region.removeAttribute('data-entering');world.hidden=false;zoomLabel.setAttribute('aria-expanded','false');zoomLabel.focus({preventScroll:true})};
    revealRegion=(focus=false)=>{
      if(!built){
        for(const f of model.frames){
          const figure=node('figure'),frameBox=node('div',{class:'edition-map-frame'});
          frameBox.append(svgMap(f,model.name,(p,marker)=>selectPoint(p,marker)));
          const back=node('button',{type:'button',class:'edition-map-zoomout','aria-label':lt("Zooma ut till världskartan","Zoom out to the world map"),title:lt("Zooma ut","Zoom out")});
          back.append(zoomIcon(true));back.addEventListener('click',hideRegion);frameBox.append(back);figure.append(frameBox);
          if(model.frames.length>1)figure.append(node('figcaption',{},f.points[0].p.name+' · '+f.points.length+(f.points.length===1?lt(" ort"," location"):lt(" orter"," locations"))));
          region.append(figure);
        }
        built=true;
      }
      if(region.hidden){
        zoomLabel.setAttribute('aria-expanded','true');world.hidden=true;region.hidden=false;region.setAttribute('data-entering','');
        if(focus)region.querySelector('.edition-map-zoomout')?.focus({preventScroll:true});
      }
    };
    world.addEventListener('click',()=>revealRegion(true));
    region.addEventListener('animationend',()=>region.removeAttribute('data-entering'));
    visual.append(world,region);section.append(visual);
  }else section.append(node('p',{class:'edition-map-small'},lt("Kartposition saknas för denna upplaga.","No map position is recorded for this edition.")));
  const rows=model.known.concat(model.unlocated);
  if(rows.length){
    const list=node('ul',{class:'edition-localities','aria-label':lt("Värdorter och dokumenterade tävlingsorter","Host and documented competition locations")});
    const hasPopup=rows.some(p=>localityPopupData(options.localityDetails,p.name));
    popup=hasPopup?createLocalityPopup(section,options.editionId||editionKey(options.game||{})):null;
    for(const p of rows){
      const li=node('li'),entry=localityPopupData(options.localityDetails,p.name);
      const card=entry?node('button',{type:'button',class:'edition-locality-card','aria-haspopup':'dialog','aria-controls':'edition-locality-dialog'}):node('div',{class:'edition-locality-static'});
      if(p.number){card.dataset.cardPoint=p.number;card.append(badge(p));if(entry)card.setAttribute('aria-pressed','false')}
      const text=node('span',{class:'edition-locality-name'});text.append(node('strong',{},editionCity(p.name)));
      if(entry&&entry.complete!==true)text.append(node('small',{class:'edition-map-small'},lt("Urval","Selection")));
      else if(!p.coord)text.append(node('small',{class:'edition-map-small'},lt("Kartposition saknas","Map position unavailable")));
      card.append(text);
      if(entry){card.append(node('span',{class:'edition-locality-arrow','aria-hidden':'true'},'›'));card.addEventListener('click',()=>p.number?selectPoint(p,card,true):popup(p,entry,card))}
      li.append(card);list.append(li);
    }
    section.append(list);
  }
  if(model.venues.length){
    section.append(node('h4',{},lt("Dokumenterade arenor och tävlingsplatser (urval)","Documented arenas and competition venues (selection)")));
    const list=node('ul',{class:'edition-venue-list'});list.style.cssText='margin:8px 0 12px;padding-left:22px;line-height:1.55;overflow-wrap:anywhere';
    for(const name of model.venues)list.append(node('li',{},name));section.append(list);
  }
  const fallback=model.complete?lt("Kartpunkterna är representativa platser.","Map markers represent locations."):lt("Visar kända orter och dokumenterade platser. Listan är ett urval och kartpunkterna visar ungefärliga ortscentra.","Shows known locations and documented venues. The list is selective and markers show approximate locality centres.");
  const info=(options.pointNote?(options.pointNoteLocalized?options.pointNote:originalSwedish(options.pointNote)):fallback)+(model.frames.length?lt(" Karta: Natural Earth (public domain)."," Map: Natural Earth (public domain)."):'');
  if(!model.complete&&rows.length)section.append(node('p',{class:'edition-map-small'},lt("Urval av dokumenterade orter","Selection of documented locations")));
  section.append(mapInfo(lt("Kartinfo","Map information"),info,[...(options.geographicSources||[]),...rows.map(p=>p.source)]));
  return section;
}
