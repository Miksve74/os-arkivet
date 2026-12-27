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
function svgMap(f,name){
  const map=svg('svg',{viewBox:`0 0 ${W} ${H}`,role:'img','aria-label':'Regional översiktskarta: '+name,preserveAspectRatio:'xMidYMid meet'});
  map.style.cssText='display:block;width:100%;height:auto;max-height:380px;background:#eaf2f8;border-radius:12px;overflow:hidden';
  map.append(svg('title',{},'Regional karta: '+name));
  const scale=W/f.width;
  // Repeat only necessary longitudinal tiles. Handles ±180° without a
  // stretched world map and does not request separate assets.
  for(let k=Math.floor(f.x/BASE_W);k<=Math.floor((f.x+f.width)/BASE_W);k++){
    map.append(svg('image',{href:'./olympic-world.svg',x:(k*BASE_W-f.x)*scale,y:-f.y*scale,width:BASE_W*scale,height:BASE_H*scale,'aria-hidden':'true'}));
  }
  const occupied=[];
  for(const {p,x,y} of f.points){
    const px=(x-f.x)*scale,py=(y-f.y)*scale;
    // Keep every mapped locality identifiable even when nearby venues are
    // geographically close; offset only the number, never the point.
    let lx=px,ly=py-24;
    const candidates=[[0,-25],[25,0],[0,25],[-25,0],[23,-23],[23,23],[-23,-23],[-23,23],[0,-50],[50,0],[0,50],[-50,0]];
    const selected=candidates.map(([dx,dy])=>[clamp(px+dx,19,W-19),clamp(py+dy,19,H-19)]).find(([cx,cy])=>occupied.every(([ox,oy])=>Math.hypot(cx-ox,cy-oy)>=32));
    if(selected)[lx,ly]=selected;
    lx=clamp(lx,19,W-19);ly=clamp(ly,19,H-19);occupied.push([lx,ly]);
    const g=svg('g');g.append(svg('title',{},p.number+'. '+p.name));
    g.append(svg('circle',{cx:px,cy:py,r:4.7,fill:'#143c55',stroke:'#fff','stroke-width':2}));
    g.append(svg('line',{x1:px,y1:py,x2:lx,y2:ly,stroke:'#244e64','stroke-width':1.5}));
    g.append(svg('circle',{cx:lx,cy:ly,r:14,fill:'#173a52',stroke:'#fff','stroke-width':2}));
    g.append(svg('text',{x:lx,y:ly,'dominant-baseline':'central','text-anchor':'middle','font-size':15,'font-weight':700,fill:'#fff','font-family':'Arial, sans-serif'},p.number));
    map.append(g);
  }
  return map;
}
export function renderEditionRegionalMap(options={}){
  const model=editionRegionalMapModel(options),section=node('section',{id:'edition-regional-map',class:'edition-regional-map',tabindex:'-1','aria-labelledby':'edition-regional-map-title'});
  section.style.cssText='min-width:0;margin:20px 0 0;padding:16px 0 0;border-top:1px solid #dfe6ee;scroll-margin-top:65px';
  section.append(node('h3',{id:'edition-regional-map-title'},model.cancelled?'Planerad värdort':'Tävlingsorter'));
  for(const f of model.frames){
    const figure=node('figure');figure.style.cssText='margin:10px 0;min-width:0';
    figure.append(svgMap(f,model.name));section.append(figure);
  }
  if(!model.frames.length){
    section.append(node('p',{class:'note'},'Kartposition saknas för denna upplaga.'));
  }
  const rows=model.known.concat(model.unlocated);
  if(rows.length){
    const list=node('ul',{class:'edition-localities','aria-label':'Värdorter och dokumenterade tävlingsorter'});
    list.style.cssText='list-style:none;padding:0;margin:12px 0;display:grid;grid-template-columns:repeat(auto-fit,minmax(min(190px,100%),1fr));gap:7px;min-width:0';
    for(const p of rows){
      const li=node('li');li.style.cssText='display:flex;gap:8px;align-items:center;padding:8px 10px;border:1px solid #dfe6ee;border-radius:8px;color:#183a50;min-width:0;background:#f8fafb';
      if(p.number){const badge=node('span',{'aria-hidden':'true'},p.number);badge.style.cssText='display:grid;place-items:center;min-width:25px;height:25px;border-radius:50%;background:#173a52;color:#fff;font-size:12px;font-weight:700;flex:none';li.append(badge);}
      const text=node('span');text.style.cssText='min-width:0;overflow-wrap:anywhere';text.append(node('strong',{},p.name));const meta=node('small',{},p.kind+(p.coord?'':' · kartposition saknas'));meta.style.cssText='display:block;color:#546a7b;font-size:11px';text.append(meta);li.append(text);list.append(li);
    }
    section.append(list);
  }
  if(model.venues.length){
    section.append(node('h4',{},'Dokumenterade arenor och tävlingsplatser (urval)'));
    const list=node('ul',{class:'edition-venue-list'});list.style.cssText='margin:8px 0 12px;padding-left:22px;line-height:1.55;overflow-wrap:anywhere';
    for(const name of model.venues)list.append(node('li',{},name));
    section.append(list);
  }
  const note=node('p',{class:'note'},(model.complete?'Kartpunkterna visar ortscentra, inte enskilda arenor.':'Visar kända orter och dokumenterade platser. Listan är ett urval och kartpunkterna visar ungefärliga ortscentra.')+(model.frames.length?' Karta: Natural Earth (public domain).':''));
  section.append(note);
  return section;
}
