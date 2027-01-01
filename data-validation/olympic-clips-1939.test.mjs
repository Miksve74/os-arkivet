import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {listRaceReplays,getReplay} from '../public/result-page.mjs';
import {mediaEntries,filterMedia} from '../public/media-page.mjs';
import {mediaTitle,mediaDescription} from '../public/media-editorial-i18n.mjs';
import {replayCaption} from '../public/replay-captions-en.mjs';
import {setLocale} from '../public/i18n.mjs';
const {cases,previousClipCount,confirmedMessage}=JSON.parse(readFileSync(new URL('./olympic-clips-1939.json',import.meta.url)));
assert.equal(confirmedMessage,'Sentinel_e52bf0ab2fbc8191bb712d4fbcb1a287');
assert.equal(cases.length,20);
assert.equal(new Set(cases.map(c=>c.sport)).size,20);
const list=listRaceReplays(),all=mediaEntries();
assert.equal(list.length,previousClipCount+cases.length);
assert.equal(all.filter(c=>c.kind==='clip').length,139);
assert.equal(new Set(list.map(c=>c.sport)).size,41);
for(const c of cases){
 const bytes=readFileSync('public/'+c.file);
 assert.equal(createHash('sha1').update('blob '+bytes.length+'\0').update(bytes).digest('hex'),c.certificateBlob);
 const d=JSON.parse(bytes);assert.deepEqual([String(d.year),d.season,d.sport],[String(c.year),c.season,c.sport]);
 const e=d.events.filter(x=>x.event===c.event);assert.equal(e.length,1);assert.equal(e[0].rows.length,c.rowCount);
 const winner=e[0].rows.find(r=>r.rank===1&&r.status==='OK');assert.equal(winner.historicalTeam?.noc||winner.noc,c.winnerNoc);
 const clip=getReplay(c);assert(clip,c.event);assert.equal(clip.id,c.id);assert.equal(clip.key,c.key+'-'+c.year);assert.equal(clip.source,c.source);assert.equal(clip.start,c.start);
 assert.equal(list.filter(x=>x.id===c.id).length,1);assert.equal(all.filter(x=>x.id===c.id).length,1);
 assert.equal(getReplay({...c,year:1900}),undefined);
 assert.equal(getReplay({...c,season:c.season==='Winter'?'Summer':'Winter'}),undefined);
 assert.equal(getReplay({...c,sport:'WrongSport'}),undefined);
 for(const lang of ['sv','en']){
  setLocale(lang,{reload:false});const x=all.find(x=>x.id===c.id);assert.equal(mediaTitle(x),lang==='sv'?c.titleSV:c.titleEN);assert.equal(mediaDescription(x),lang==='sv'?c.descriptionSV:c.descriptionEN);
  const hits=filterMedia(all,{kind:'clip',sport:c.sport,query:''});assert(hits.some(x=>x.id===c.id));
 }
 const en=replayCaption(clip,'en');assert.equal(en.title,c.titleEN);assert.equal(replayCaption({...clip,title:'Wrong'},'en'),null);
}
const nils=cases.find(c=>c.id==='qJz7IylFSq8');
assert.equal(nils.start,5150);assert(nils.titleSV.includes('Nils van der Poel'));assert.equal(nils.timestampApprovalMessage,'Sentinel_2ca949194ad88191b3d94f35dcd48ddf');assert.equal(getReplay(nils).start,5150);
console.log('PASS 20 user-confirmed official Olympic clips for 20 formerly uncovered sports; exact certified events/immutable rows, all 139 clips, 41 sports, exact bilingual captions; Nils exact user-verified start 1:25:50');
