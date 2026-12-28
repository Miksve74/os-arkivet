// Shared country / edition thumbnail loader. Canonical archive person only;
// the profile's existing identity and licensed-photo resolver remains authoritative.
const TTL=5*60*1000,MAX=120,MAX_IN_FLIGHT=2,MAX_ATTEMPTS=18;
export function createListPortraitLoader({lookup,peek,resolve,observer=globalThis.IntersectionObserver,now=Date.now,maxAttempts=MAX_ATTEMPTS}={}){
 const memories=new Map(),jobs=new Map(),queue=[],mounts=new Map();let running=0,attemptTimes=[];
 const isVisible=f=>f.isConnected&&f.dataset.listVisible==='1';
 const remember=(id,photo)=>{memories.delete(id);memories.set(id,{photo,at:now()});while(memories.size>MAX)memories.delete(memories.keys().next().value)};
 const paint=(frame,photo,credit)=>{if(!isVisible(frame)||frame.dataset.portraitLoaded||!photo?.src||photo.illustration)return;const img=new Image();img.alt='';img.className='portrait-star-photo';img.decoding='async';img.onload=()=>{if(!isVisible(frame))return;frame.replaceChildren(img);frame.dataset.portraitLoaded='1';credit?.(photo)};img.onerror=()=>{};img.src=photo.src;};
 function pump(){while(running<MAX_IN_FLIGHT&&queue.length){const job=queue.shift(),id=job.id;if(![...job.frames.keys()].some(isVisible)){jobs.delete(id);continue;}attemptTimes=attemptTimes.filter(t=>now()-t<TTL);if(attemptTimes.length>=maxAttempts){jobs.delete(id);continue;}attemptTimes.push(now());running++;const controller=new AbortController();job.controller=controller;
  Promise.resolve().then(()=>resolve(job.person,controller.signal)).then(photo=>{const safe=photo?.src&&!photo.illustration?photo:null;remember(id,safe);for(const [f,credit] of job.frames)paint(f,safe,credit)}).catch(()=>remember(id,null)).finally(()=>{jobs.delete(id);running--;pump()});}}
 function schedule(frame,credit){if(!isVisible(frame))return;const id=frame.dataset.portraitId;if(!/^id:(?:\d+|local-[a-z]+-\d+)$/.test(id||''))return;const p=lookup(id);if(!p||p.id!==id||!Array.isArray(p.records)||!p.records.length||!p.records.every(r=>String(r.canonicalAthleteId||r.id)===id.slice(3)))return;
  const immediately=peek?.(p);if(immediately?.src&&!immediately.illustration){paint(frame,immediately,credit);return;}
  const cached=memories.get(id);if(cached&&now()-cached.at<TTL){paint(frame,cached.photo,credit);return;}
  if(jobs.has(id)){jobs.get(id).frames.set(frame,credit);return;}const job={id,person:p,frames:new Map([[frame,credit]])};jobs.set(id,job);queue.push(job);pump();}
 return function mount(root,credit){for(const [r,old] of mounts)if(!r.isConnected){old.disconnect();mounts.delete(r)}mounts.get(root)?.disconnect();if(!observer)return;const frames=[...root.querySelectorAll('[data-portrait-id]')];const io=new observer(entries=>{for(const entry of entries){const f=entry.target;f.dataset.listVisible=entry.isIntersecting?'1':'0';if(entry.isIntersecting&&!f.dataset.portraitLoaded&&!(globalThis.document?.hidden))schedule(f,photo=>credit?.(f,photo))}},{threshold:0.1});mounts.set(root,io);for(const f of frames)io.observe(f);return ()=>{io.disconnect();for(const f of frames)delete f.dataset.listVisible;};};
}
