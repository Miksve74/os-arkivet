import assert from 'node:assert/strict';
import {setLocale} from '../public/i18n.mjs';
import {listProfileInterviews} from '../public/profile-interviews.mjs';
import {listRaceReplays} from '../public/result-page.mjs';
import {englishProfileMedia} from '../public/profile-media-en.mjs';
import {englishProfileMediaA} from '../public/profile-media-en-a.mjs';
import {listEditionFilms} from '../public/edition-films.mjs';
import {replayCaption} from '../public/replay-captions-en.mjs';
import {mediaTitle,mediaDescription} from '../public/media-editorial-i18n.mjs';
import {photoCreditText} from '../public/profile-editorial-i18n.mjs';
const all={...englishProfileMedia,...englishProfileMediaA};assert.equal(Object.keys(all).length,963);
const items=listProfileInterviews();assert.equal(items.length,963);
setLocale('en',{reload:false});for(const item of items){assert.equal(mediaTitle(item),all[item.id][2]);assert.equal(mediaTitle({...item,source:'Unknown'}),item.title);assert.equal(mediaTitle({...item,title:item.title+'?'}),item.title+'?');}
const docs=listEditionFilms();assert.equal(docs.length,62);for(const item of docs){assert.notEqual(mediaTitle(item),item.title);assert.notEqual(mediaDescription(item),item.description);assert.equal(mediaTitle({...item,title:item.title+'?'}),item.title+'?');}
const clips=listRaceReplays();assert.equal(clips.length,119);for(const item of clips){const en=replayCaption(item);assert(en);assert.equal(mediaTitle(item),en.title);assert.equal(mediaDescription(item),en.description);assert.equal(mediaTitle({...item,key:'other'}),item.title);}
assert.equal(photoCreditText('Sportbild – inte ett porträtt av Jenny Thompson'),'Sport illustration – not a portrait of Jenny Thompson');assert.equal(photoCreditText('Bundesarchiv, Bild 183-34311-0002 / CC-BY-SA 3.0'),'Bundesarchiv, Bild 183-34311-0002 / CC-BY-SA 3.0');
setLocale('sv',{reload:false});for(const item of items)assert.equal(mediaTitle(item),item.title);for(const item of [...clips,...docs]){assert.equal(mediaTitle(item),item.title);assert.equal(mediaDescription(item),item.description);}assert.equal(photoCreditText('Sportbild – inte ett porträtt av Jenny Thompson'),'Sportbild – inte ett porträtt av Jenny Thompson');
console.log('Profile media, replay captions and photo captions exact source/localisation PASS');
const {mediaLanguage}=await import('../public/media-editorial-i18n.mjs');setLocale('en',{reload:false});assert.equal(mediaLanguage('Svenska/norska'),'Swedish/Norwegian');setLocale('sv',{reload:false});assert.equal(mediaLanguage('Svenska/norska'),'Svenska/norska');

setLocale('en',{reload:false});assert.equal(mediaLanguage('Nederländska'),'Dutch');setLocale('sv',{reload:false});assert.equal(mediaLanguage('Nederländska'),'Nederländska');

setLocale('en',{reload:false});assert.equal(mediaLanguage('Franska'),'French');setLocale('sv',{reload:false});assert.equal(mediaLanguage('Franska'),'Franska');
