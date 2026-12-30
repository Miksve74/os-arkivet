const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const sports=new Map(),eventEditions=new Map();
for(const f of fs.readdirSync('public/results').filter(f=>f.endsWith('.json')).sort()){
 const d=JSON.parse(fs.readFileSync(path.join('public/results',f),'utf8'));
 if(!d.sport||!Array.isArray(d.events))continue;
 const s=sports.get(d.sport)||new Map();sports.set(d.sport,s);
 for(const e of d.events){if(!e.event||!e.title)continue;const list=s.get(e.event)||[];s.set(e.event,list);list.push([String(d.year)+'|'+d.season,e.title]);}
}
const labels={},aliases={};
for(const [sport,events] of [...sports].sort(([a],[b])=>a.localeCompare(b))){
 labels[sport]={};
 for(const [event,list] of [...events].sort(([a],[b])=>a.localeCompare(b))){
  const entries=[...list].sort(([a],[b])=>a.localeCompare(b));const latest=entries.at(-1)[1];
  const exceptions=Object.fromEntries(entries.filter(([,title])=>title!==latest));
  labels[sport][event]=Object.keys(exceptions).length?[latest,exceptions]:latest;
  // Only like-for-like individual event spelling changes with no coexistence.
  // Never infer equivalents for different distances, equipment or team formats.
  if(!event.startsWith(sport+' '))continue;
  const m=event.slice(sport.length+1).match(/^(Men|Women)'s (.+)$/);
  if(!m||/team|mixed|relay|doubles|pairs|group/i.test(m[2]))continue;
  const modern=sport+' '+m[2]+', '+m[1],other=events.get(modern);
  if(!other||other.some(([edition])=>list.some(([same])=>same===edition)))continue;
  aliases[event]=modern;
 }
}
const files={'public/sport-event-labels-sv.mjs':'// Generated from exact certified result event titles. No result or athlete key is changed.\nexport const sportEventSwedish='+JSON.stringify(labels)+';\n','public/sport-event-aliases.mjs':'// Exact, non-overlapping historical/modern individual event spelling aliases. Presentation filters only.\nexport const exactSportEventAliases='+JSON.stringify(aliases)+';\n'};
for(const [file,content] of Object.entries(files)){if(process.argv.includes('--check'))assert.equal(fs.readFileSync(file,'utf8'),content);else fs.writeFileSync(file,content);}
console.log(sports.size+' certified sport catalogues; '+Object.values(labels).reduce((n,s)=>n+Object.keys(s).length,0)+' distinct exact event titles; '+Object.keys(aliases).length+' nonoverlapping exact individual spelling aliases');
