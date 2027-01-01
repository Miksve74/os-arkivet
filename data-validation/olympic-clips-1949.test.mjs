import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {listRaceReplays,getReplay} from '../public/result-page.mjs';
import {mediaEntries,filterMedia} from '../public/media-page.mjs';
import {mediaTitle,mediaDescription} from '../public/media-editorial-i18n.mjs';
import {replayCaption} from '../public/replay-captions-en.mjs';
import {setLocale} from '../public/i18n.mjs';
const {cases,previousClipCount,confirmedMessage}=JSON.parse(readFileSync(new URL('./olympic-clips-1949.json',import.meta.url)));
assert.equal(confirmedMessage,'Sentinel_6e10f0071bd48191a50af8b985bce6ad');
assert.equal(cases.length,11);
assert.equal(new Set(cases.map(c=>c.sport)).size,11);
const list=listRaceReplays(),all=mediaEntries();
assert(list.length>=previousClipCount+cases.length);
assert(all.filter(c=>c.kind==='clip').length>=150);
assert(new Set(list.map(c=>c.sport)).size>=52);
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
console.log('PASS 11 further user-confirmed official Olympic clips, 11 formerly uncovered sports; exact certified events/immutable rows, all 150 clips, 52 sports, exact bilingual captions');
