import assert from 'node:assert/strict';
import fs from 'node:fs';
import { verifiedTopProfile, topProfiles } from '../public/top-profiles.mjs';
const read=p=>fs.readFileSync(new URL('../'+p,import.meta.url),'utf8');
const expected=[["136501","Q15730676","1991-02-24","AUS","Phillip Bellingham","https://www.olympedia.org/athletes/127288","./athlete-portraits/Q15730676.webp"],["149089","Q63928639","1994-10-07","ESP","Oriol Cardona","https://www.olympedia.org/athletes/156349","./athlete-portraits/Q63928639.webp"],["149090","Q81906160","2002-11-22","AIN","Nikita Filippov (ski mountaineer)","https://www.olympedia.org/athletes/140155","./athlete-portraits/Q81906160.webp"],["149091","Q117308894","1997-11-02","FRA","Thibault Anselmet","https://www.olympedia.org/athletes/156501","./athlete-portraits/Q117308894.webp"],["149092","Q137654612","1998-11-20","SUI","Arno Lietha","https://www.olympedia.org/athletes/157092",null],["149093","Q81751325","2002-03-25","ESP","Ot Ferrer","https://www.olympedia.org/athletes/140141","./athlete-portraits/Q81751325.webp"],["149094","Q133090322","2003-06-25","SUI","Jon Kistler","https://www.olympedia.org/athletes/157091",null],["149095","Q137856651","2001-06-01","FRA","Pablo Giner Dalmasso","https://www.olympedia.org/athletes/156502",null],["149096","Q137917055","2005-12-21","CHN","Bu Luer","https://www.olympedia.org/athletes/156265",null],["149097","Q112866506","1997-09-28","BEL","Maximilien Drion","https://www.olympedia.org/athletes/156097","./athlete-portraits/Q112866506.webp"],["149098","Q138018072","1997-08-17","NOR","Hans-Inge Klette","https://www.olympedia.org/athletes/156961",null],["149099","Q137714385","1995-09-18","USA","Cameron Smith (ski mountaineer)","https://www.olympedia.org/athletes/157311",null],["149100","Q81759293","2003-01-21","GER","Finn Hösch","https://www.olympedia.org/athletes/140137","./athlete-portraits/Q81759293.webp"],["149101","Q6836701","1990-01-04","ITA","Michele Boscacci","https://www.olympedia.org/athletes/156752",null],["149102","Q138017713","2000-08-23","POL",null,"https://www.olympedia.org/athletes/156988",null],["149103","Q81742212","2002-08-22","NOR",null,"https://www.olympedia.org/athletes/140145","./athlete-portraits/Q81742212.webp"],["149104","Q102423569","2001-12-10","AUT","Paul Verbnjak","https://www.olympedia.org/athletes/156084",null],["149105","Q137944478","1994-11-14","SVK",null,"https://www.olympedia.org/athletes/157118",null],["149106","Q61670632","1995-12-16","SUI","Marianne Fatton","https://www.olympedia.org/athletes/157051","./athlete-portraits/Q61670632.webp"],["149107","Q117023353","1997-09-27","FRA","Emily Harrop","https://www.olympedia.org/athletes/156445",null],["149108","Q132956210","1994-12-07","ESP","Ana Alonso","https://www.olympedia.org/athletes/156344","./athlete-portraits/Q132956210.webp"],["149109","Q15638507","1995-09-07","GER","Tatjana Paller","https://www.olympedia.org/athletes/156573",null],["149110","Q129716731","1998-07-03","ITA","Giulia Murada","https://www.olympedia.org/athletes/156706",null],["149111","Q81906410","2002-06-07","FRA","Margot Ravinel","https://www.olympedia.org/athletes/140158",null],["149112","Q81646531","2002-02-28","SUI","Caroline Ulrich","https://www.olympedia.org/athletes/140153",null],["149113","Q112876701","2004-06-18","NOR","Ida Waldal","https://www.olympedia.org/athletes/156940",null],["149114","Q136384620","1999-05-07","USA","Anna Gibson","https://www.olympedia.org/athletes/157248",null],["149115","Q128479292","1995-10-03","ITA","Alba De Silvestro","https://www.olympedia.org/athletes/156705",null],["149116","Q124436546","1985-09-09","SVK","Marianna Jagerčíková","https://www.olympedia.org/athletes/157100",null],["149117","Q81902394","2002-11-28","ESP","María Costa (ski mountaineer)","https://www.olympedia.org/athletes/140140",null],["149118","Q132369541","2006-09-10","CHN","Cidan Yuzhen","https://www.olympedia.org/athletes/156240",null],["149119","Q137737884","1995-02-26","AUT","Johanna Hiemer","https://www.olympedia.org/athletes/156060",null],["149120","Q137842345","2006-05-25","GER",null,"https://www.olympedia.org/athletes/156572",null],["149121","Q119854081","1995-09-07","SVK","Rebeka Cully","https://www.olympedia.org/athletes/157099",null],["149122","Q138003869","1992-09-11","POL",null,"https://www.olympedia.org/athletes/156981",null],["149123","Q137920389","1998-06-10","AUS",null,"https://www.olympedia.org/athletes/156036",null]];
const ids=new Set(expected.map(x=>x[0]));
assert.equal(ids.size,36);
assert.equal(expected.filter(x=>x[4]).length,30);
assert.equal(expected.filter(x=>x[6]).length,10);
for(const [id,qid,dob,noc,en,source,photo] of expected){
 const p=topProfiles[id];
 assert(p,id);
 assert.deepEqual([p.qid,p.birth.iso,p.nocs[0],p.wiki[0]?.title??null,p.curated.source,p.photo?.src??null],[qid,dob,noc,en,source,photo]);
 assert.equal(p.wiki.length,en?1:0);
 assert.equal(p.deferPortrait,true);
 assert(p.curated.story.verified&&p.curated.story.paragraphs[0].length>30&&p.curated.story.sources.length>=3);
 if(photo){assert(fs.existsSync(new URL('../public/'+photo.replace(/^\.\//,''),import.meta.url)));assert(p.photo.author&&p.photo.url&&p.photo.source&&p.photo.edit);}
}
const results=JSON.parse(read('public/results/2026-winter-ski-mountaineering-v1.json'));
const rows=results.events.flatMap(e=>e.rows);
assert.equal(rows.length,60);
assert.deepEqual(new Set(rows.map(r=>r.id)),ids);
for(const r of rows){
 assert.equal(verifiedTopProfile([{id:r.id,sport:'Ski Mountaineering',noc:r.noc}])?.qid,topProfiles[r.id].qid);
 assert.equal(verifiedTopProfile([{id:r.id,sport:'Hockey',noc:r.noc}]),null);
 assert.equal(verifiedTopProfile([{id:r.id,sport:'Ski Mountaineering',noc:'ZZZ'}]),null);
}
assert.equal(verifiedTopProfile([{id:'136501',sport:'Cross Country Skiing',noc:'AUS'}])?.qid,'Q15730676');
const src=read('public/athlete-profile.js');
const patterns=new Function('return ('+src.match(/const sportsPatterns=(.*?);\nfunction sportMatch/s)[1]+');')();
for(const d of ['french ski mountaineer','russian skimountaineer','swiss ski mountaineering athlete','ski alpinist','skimo athlete'])assert(patterns['Ski Mountaineering'].test(d));
for(const d of ['alpine skier','mountaineer','cross country skier','mountain runner','ski jumper'])assert(!patterns['Ski Mountaineering'].test(d));
assert(src.includes("nameMatch(name,e)&&yearMatch(records,dateValue(e,'P569'))&&sportMatch(e,records)&&['P8286','P5815','P3171','P1447','P3520'].some"));
console.log('SKM 36 exact reviewed profiles, 60 certified results, 30 verified EN pages, 6 no article, 10 licensed portraits, strict resolver and multi-sport identity passed');
