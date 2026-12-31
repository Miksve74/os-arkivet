// Display-only labels for the historical archive. The archive's exact event
// identifiers, year, sport, phase and results remain independent of language.
import {sportEventSwedish} from './sport-event-labels-sv.mjs';
const suffix=source=>{
 const m=String(source||'').match(/\s+[–—-]\s+(Final|Kval|Qualification)$/i);
 if(!m)return '';
 return /^final$/i.test(m[1])?'Final':'Qualification';
};
function englishEvent(sport,event){
 const raw=String(event||'').trim(),prefix=String(sport||'').trim();
 const label=prefix&&raw.toLowerCase().startsWith(prefix.toLowerCase()+' ')?raw.slice(prefix.length+1):raw;
 return label.replace(/\bTug-Of-War\b/gi,'tug of war').replace(/\bepee\b/gi,'épée').replace(/^tug of war$/i,'Tug of war');
}
export function heritageArchiveEventLabel(sport,event,sourceTitle,year,season,locale){
 const title=String(sourceTitle||'').trim();
 if(locale==='en'){
  const base=englishEvent(sport,event);
  const phase=suffix(title);
  return phase&&!base.endsWith(' – '+phase)?base+' – '+phase:base;
 }
 if(title)return title; // exact certified Swedish label, including its phase
 const value=sportEventSwedish[sport]?.[event];
 const label=Array.isArray(value)?value[1]?.[String(year)+'|'+season]||value[0]:value;
 // Every date-scoped historical archive event is covered by the certified map.
 // For an unseen raw key, keep it exact, rather than inventing a translation.
 return label||englishEvent(sport,event);
}
