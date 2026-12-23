// Build and verify local city photographs. No external API key or paid service.
import {mkdir,readFile,writeFile,rename} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {hostPhotoTitles} from '../public/world-map.mjs';
const ROOT='public/world-photos', LIVE=(process.env.OS_KOLLEN_PRODUCTION_URL||'https://os-arkivet.web.app').replace(/\/$/,'')+'/', MAX=8_000_000;
const UA='OS-arkivet/1.0 (https://os-arkivet.web.app; city photography and attribution)';
const hash=b=>createHash('sha256').update(b).digest('hex');
const wait=ms=>new Promise(r=>setTimeout(r,ms));
const text=v=>String(v||'').replace(/<[^>]*>/g,' ').replace(/&amp;/g,'&').replace(/&quot;/g,'"').replace(/&#39;|&apos;/g,"'").replace(/&nbsp;/g,' ').replace(/\s+/g,' ').trim();
const safe=v=>/^https:\/\/(?:upload|thumb)\.wikimedia\.org\//.test(v||'');
const openLicense=v=>/^(?:public domain|PDM(?: 1\.0)?|CC0(?: 1\.0)?|CC BY(?:-SA)? [1-4]\.\d)$/i.test(v||'');
const imagePath=v=>/^world-photos\/[a-f0-9]{64}\.(?:jpg|png|webp)$/.test(v||'');
const badImage=v=>/(?:^|[\s_(-])(?:flag|coat of arms|wappen|logo|locator map|location map|blank map|emblem|seal of)(?:[\s_).,-]|$)/i.test(v||'');
const typeOf=b=>b.length>512&&b[0]===255&&b[1]===216&&b[2]===255?'jpg':b.length>512&&b.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10]))?'png':b.length>512&&b.toString('ascii',0,4)==='RIFF'&&b.toString('ascii',8,12)==='WEBP'?'webp':null;
const chunks=(items,n)=>Array.from({length:Math.ceil(items.length/n)},(_,i)=>items.slice(i*n,(i+1)*n));
const distinct=items=>[...new Set(items.filter(Boolean))];
const fileName=v=>String(v||'').replace(/^File:/i,'').replace(/_/g,' ').trim();
const fileKey=v=>fileName(v).toLowerCase();
async function request(url,{binary=false,retries=2}={}){
 let err;
 for(let attempt=0;attempt<=retries;attempt++){
  try{
   const r=await fetch(url,{headers:{'User-Agent':UA,'Accept':binary?'image/jpeg,image/png,image/webp':'application/json'},signal:AbortSignal.timeout(15000),redirect:'follow'});
   if(!r.ok){const e=new Error('HTTP '+r.status);if(r.status===404||r.status===400)throw Object.assign(e,{permanent:true});const delay=Number(r.headers.get('retry-after'));if(r.status===429||r.status===503)await wait(Number.isFinite(delay)&&delay>0?Math.min(delay,30)*1000:1500*(attempt+1));throw e;}
   if(!binary){const data=await r.json();if(data?.error)throw Error(data.error.code||'API error');return data;}
   if(Number(r.headers.get('content-length'))>MAX)throw Object.assign(new Error('image too large'),{permanent:true});
   const data=Buffer.from(await r.arrayBuffer());if(data.length>MAX||!typeOf(data))throw Object.assign(new Error('not a supported raster photograph'),{permanent:true});return data;
  }catch(e){err=e;if(e.permanent||attempt===retries)break;await wait(800*(attempt+1));}
 }throw err;
}
const wiki='https://en.wikipedia.org/w/api.php', commons='https://commons.wikimedia.org/w/api.php', wd='https://www.wikidata.org/w/api.php';
async function query(base,params){return request(base+'?'+new URLSearchParams({...params,format:'json',formatversion:'2',maxlag:'5'}));}
function validateInfo(i,file){
 const m=i?.extmetadata||{},license=text(m.LicenseShortName?.value),artist=text(m.Artist?.value),licenseUrl=text(m.LicenseUrl?.value);
 if(!i||!safe(i.thumburl||i.url)||!openLicense(license)||(!artist&&/^CC BY/i.test(license))||!/^image\/(?:jpeg|png|webp)$/.test(i.mime||'')||badImage(file))return null;
 return {file,artist:artist||'Okänd fotograf',license,licenseUrl:/^https?:\/\/creativecommons\.org\//.test(licenseUrl)?licenseUrl:'',source:'https://commons.wikimedia.org/wiki/File:'+encodeURIComponent(file.replace(/ /g,'_')),sourceThumb:i.thumburl||i.url,original:safe(i.url)&&Number(i.size||MAX+1)<=MAX?i.url:''};
}
async function savePhoto(info,bytes){
 const ext=typeOf(bytes),sha256=hash(bytes);if(!ext)throw Error('invalid image');
 const path='world-photos/'+sha256+'.'+ext;await writeFile('public/'+path,bytes);return {...info,path,sha256,bytes:bytes.length};
}
async function restore(entry){
 if(!entry||!imagePath(entry.path)||!openLicense(entry.license)||!entry.file||!entry.artist||!entry.sha256||entry.path.split('/').at(-1).split('.')[0]!==entry.sha256)return null;
 try{let bytes;try{bytes=await readFile('public/'+entry.path);}catch{bytes=await request(LIVE+entry.path,{binary:true,retries:1});}
 if(hash(bytes)!==entry.sha256||!typeOf(bytes))return null;await writeFile('public/'+entry.path,bytes);return entry;}catch{return null;}
}
async function pool(items,n,fn){let cursor=0;await Promise.all(Array.from({length:Math.min(n,items.length)},async()=>{while(cursor<items.length){const i=cursor++;await fn(items[i]);}}));}
const curated={'Stockholm':['Stockholm-Gamla-Stan-panorama.jpg'],'Paris':['Paris skyline.jpg'],'Lillehammer':['A view of Lillehammer.jpg'],'Tokyo':['Minato City, Tokyo, Japan.jpg'],'Los Angeles':['Los Angeles Skyline.jpg']};
const extraTitles={'Olympic Valley, California':['Olympic Valley, California','Olympic Valley'],'Nagano (city)':['Nagano (city)','Nagano, Nagano'],'Lake Placid, New York':['Lake Placid, New York'],'French Alps':['French Alps'],'Pyeongchang County':['Pyeongchang County'],'St. Louis':['St. Louis']};
async function build(){
 await mkdir(ROOT,{recursive:true});
 let prior={};try{const p=await request(LIVE+'world-photos/manifest.json',{retries:1});if(p.version===1&&p.photos)prior=p.photos;}catch(e){console.log('Previous photo manifest unavailable:',e.message);}
 const photos={},missing=[],errors={};
 await pool(hostPhotoTitles,4,async title=>{const restored=await restore(prior[title]);if(restored)photos[title]=restored;});
 const todo=hostPhotoTitles.filter(t=>!photos[t]);console.log('Reused',Object.keys(photos).length,'of',hostPhotoTitles.length,'local images.');
 const fileSets=new Map(todo.map(t=>[t,[]])),items=new Map();
 for(const group of chunks(todo,20)){
  const titles=distinct(group.flatMap(t=>extraTitles[t]||[t]));
  try{
   const d=await query(wiki,{action:'query',titles:titles.join('|'),redirects:'1',prop:'pageimages|pageprops',piprop:'name',pilicense:'free',ppprop:'wikibase_item'});
   const q=d.query||{},pages=q.pages||[],redirects=new Map((q.redirects||[]).map(r=>[r.from,r.to])),normalized=new Map((q.normalized||[]).map(r=>[r.from,r.to]));
   for(const t of group){for(const a of extraTitles[t]||[t]){const n=normalized.get(a)||a,resolved=redirects.get(n)||n,page=pages.find(p=>p.title===resolved);if(!page||page.missing)continue;if(page.pageimage)fileSets.get(t).push(page.pageimage);if(page.pageprops?.wikibase_item)items.set(t,page.pageprops.wikibase_item);}}
  }catch(e){console.warn('Wikipedia metadata:',e.message);}
 }
 for(const group of chunks([...new Set(items.values())],30)){
  try{const data=await query(wd,{action:'wbgetentities',ids:group.join('|'),props:'claims'});for(const [title,id] of items){if(!group.includes(id))continue;const claims=data.entities?.[id]?.claims?.P18||[];for(const c of claims.filter(c=>c.rank!=='deprecated').sort((a,b)=>Number(b.rank==='preferred')-Number(a.rank==='preferred'))){const file=c.mainsnak?.datavalue?.value;if(typeof file==='string')fileSets.get(title).push(file);}}}catch(e){console.warn('Wikidata metadata:',e.message);}
 }
 for(const [t,list] of fileSets)fileSets.set(t,distinct([...list,...(curated[t]||[]),prior[t]?.file].map(fileName).filter(f=>f&&!badImage(f))));
 const infoByFile=new Map();
 async function lookup(files){
  for(const group of chunks(distinct(files).filter(f=>!infoByFile.has(fileKey(f))),15)){
   try{const d=await query(commons,{action:'query',titles:group.map(f=>'File:'+f).join('|'),redirects:'1',prop:'imageinfo',iiprop:'url|extmetadata|mime|size',iiurlwidth:'500'});const q=d.query||{},aliases=new Map([...(q.normalized||[]),...(q.redirects||[])].map(r=>[fileKey(r.from),fileKey(r.to)]));for(const page of q.pages||[]){const file=fileName(page.title),info=validateInfo(page.imageinfo?.[0],file);if(info)infoByFile.set(fileKey(file),info);}for(const f of group){let k=fileKey(f);for(let n=0;n<3&&aliases.has(k);n++)k=aliases.get(k);const info=infoByFile.get(k);if(info)infoByFile.set(fileKey(f),info);}}
   catch(e){console.warn('Commons metadata:',e.message);}
   await wait(350);
  }
 }
 await lookup([...fileSets.values()].flat());
 async function downloadFor(title){
  const files=fileSets.get(title)||[];
  for(const f of files){const info=infoByFile.get(fileKey(f));if(!info)continue;for(const url of distinct([info.sourceThumb,info.original])){try{const bytes=await request(url,{binary:true,retries:1});photos[title]=await savePhoto(info,bytes);console.log('Photo:',title,info.file,info.license);return;}catch(e){errors[title]=e.message;}}}
  errors[title]??='No usable freely licensed raster image';missing.push(title);
 }
 // Limit simultaneous image downloads; retry alternate licensed images on error.
 await pool(todo,2,downloadFor);
 const ordered=Object.fromEntries(hostPhotoTitles.filter(t=>photos[t]).map(t=>[t,photos[t]]));
 const manifest={version:1,expected:hostPhotoTitles.length,available:Object.keys(ordered).length,missing:missing.sort(),photos:ordered};
 await writeFile(ROOT+'/manifest.json.tmp',JSON.stringify(manifest,null,2)+'\n');await rename(ROOT+'/manifest.json.tmp',ROOT+'/manifest.json');
 for(const [title,entry] of Object.entries(ordered)){const b=await readFile('public/'+entry.path);if(hash(b)!==entry.sha256||!typeOf(b)||!openLicense(entry.license))throw Error('Invalid local image for '+title);}
 console.log('WORLD_PHOTOS',manifest.available+'/'+manifest.expected);
 for(const t of missing)console.warn('::warning title=City photo missing::'+t+' — '+errors[t]);
}
if(process.argv.includes('--selftest')){
 const check=(v,m)=>{if(!v)throw Error(m)};
 check(hostPhotoTitles.length===46,'host list');check(openLicense('CC BY-SA 4.0'),'free licence');check(!openLicense('CC BY-NC 4.0'),'NC rejected');check(!openLicense('fair use'),'fair use rejected');
 check(!imagePath('../foo.jpg'),'path traversal');check(imagePath('world-photos/'+'a'.repeat(64)+'.jpg'),'asset path');
 check(!typeOf(Buffer.from('<html>error</html>')),'HTML error rejected');check(badImage('Flag of Greece.svg'),'flag rejected');check(!badImage('Stockholm-Gamla-Stan-panorama.jpg'),'city accepted');
 console.log('World photo builder self-test passed');
}else await build();
