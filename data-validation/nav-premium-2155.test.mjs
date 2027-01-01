import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {mountGameDirectory} from '../public/game-cards.mjs';
import {setLocale} from '../public/i18n.mjs';
class Element{constructor(t){this.tagName=t;this.children=[];this.dataset={};this.hidden=false;this.attributes={};this.value='';this.textContent='';this.placeholder=''}append(...n){this.children.push(...n)}replaceChildren(...n){this.children=n}before(n){this.preceding=n}setAttribute(k,v){this.attributes[k]=v}}
const flush=()=>new Promise(r=>queueMicrotask(r));
for(const [locale,full,game,country] of [['sv','Sök namn, sport, land eller år','Sök värdstad eller år','Sök land'],['en','Search name, sport, country or year','Search host city or year','Search countries']]){
 setLocale(locale,{reload:false});let event,mode='games';globalThis.document={createElement:t=>new Element(t),body:{addEventListener(n,f){assert.equal(n,'os-reset');event=f}}};const main=new Element('main'),search=new Element('input');search.placeholder=full;
 const wrap=new Element('div'),season=new Element('select'),results=new Element('div'),future=new Element('div'),count=new Element('p'),more=new Element('button');
 mountGameDirectory({main,search,searchWrap:wrap,season,results,future,count,more,getGames:()=>[],upcoming:()=>[],city:()=>'',isCancelled:()=>false,open(){},getMode:()=>mode,render(){},ready:Promise.resolve()});await flush();
 assert.equal(search.placeholder,game);mode='nations';search.placeholder=country;event();await flush();assert.equal(search.placeholder,country,'game directory must not overwrite country-scoped placeholder');
 mode='games';event();await flush();assert.equal(search.placeholder,game);mode='people';event();await flush();assert.equal(search.placeholder,full,'restore general search only if Games owned it');
}
const src=readFileSync('public/premium.js','utf8');assert(src.includes("countrySearchLabel=tr('Sök land','Search countries')"));assert(src.includes("tr(\"Sök i hela arkivet\",\"Search the entire archive\")"));assert.match(src,/#section-nav :is\(button,a\)\[aria-current=page\]\{background:#0c1c30;color:#fff;text-decoration:none;box-shadow:none\}/);
for(const [file,reg] of [['public/game-cards.css',/os-game-seasons button\[aria-pressed=true\]\{background:#0c1c30;color:#fff/],['public/media-page.css',/media-tabs button\[aria-pressed=true\]\{background:#0c1c30;color:white/],['public/olympic.css',/background:#0c1c30;color:#fff;border-color:#0c1c30/],['public/heritage.css',/odd-view-nav button\[aria-pressed=true\]:hover\{background:#0c1c30;color:#fff/]])assert.match(readFileSync(file,'utf8'),reg);
assert.match(readFileSync('public/navigation.css','utf8'),/nav3-country-directory #sectionTop\{border-top:0/);
console.log('PASS premium navy active tabs across main/context/directory/media/statistics/history, country-filter ownership in Swedish and English, unchanged global search.');

// The legacy in-page suggestion handler previously covered the filtered country
// grid with athlete results (e.g. "Sw" -> Swahn). The country input is now a
// scoped searchbox; the distinct header archive search stays a combobox.
const html=readFileSync('public/index.html','utf8');
const legacy=html.slice(html.indexOf('function closeSuggestions()'),html.indexOf("$('q').addEventListener('input',refreshSuggestions)"));
assert(legacy.includes("$('q').dataset.searchScope==='country'||document.activeElement!==$('q')"));
let calls=0,opened=0,cleared=0,activeElement;const input={dataset:{searchScope:'country'},attrs:new Map([['aria-expanded','true']]),value:'Sw',setAttribute(k,v){this.attrs.set(k,v)},removeAttribute(k){this.attrs.delete(k)},blur(){}};const list={hidden:false};const $=id=>id==='q'?input:list;activeElement=input;
const sandbox=new Function('$','document','findSuggestions','openPersonById','clearTimeout','timer',`let suggestionRows=[{id:'wrong-athlete'}],suggestionActive=0;${legacy};return {refreshSuggestions,chooseSuggestion,closeSuggestions}`)($,{activeElement},()=>{calls++;return []},()=>opened++,()=>cleared++,null);
sandbox.refreshSuggestions();sandbox.chooseSuggestion(0);assert.equal(calls,0);assert.equal(opened,0);assert.equal(cleared,0);assert(list.hidden);assert(!input.attrs.has('aria-expanded'));
delete input.dataset.searchScope;sandbox.refreshSuggestions();assert.equal(calls,1);assert.equal(input.attrs.get('aria-expanded'),'false');
assert(src.includes("input.setAttribute('role','searchbox');input.removeAttribute('aria-autocomplete');input.setAttribute('aria-controls','country-directory')"));
assert(src.includes("delete input.dataset.searchScope;lastCountrySignature='';input.setAttribute('role','combobox')"));
assert(src.includes("$('q').addEventListener('input',()=>{if($('q').dataset.searchScope==='country'){countryDirectoryView(true);queueHistory()}})"));
assert(html.includes("if(id==='q'&&$('q').dataset.searchScope==='country')return;timer=setTimeout"));
console.log('PASS scoped country search disables athlete suggestions and stale selection; other search suggestions remain available');


// Both athlete-directory labels are concise in either locale, without taking
// ownership of the country, Games, or global search controls.
const labelStart=src.indexOf('function athleteDirectorySearchView(on){'),labelEnd=src.indexOf('function updateSection(){',labelStart);
assert(labelStart>=0&&labelEnd>labelStart);
assert(src.includes("athleteSearchLabel=tr('Sök idrottare','Search athletes')"));
for(const [athlete,archive,aria,country,game] of [['Sök idrottare','Sök namn, sport, land eller år','Sök','Sök land','Sök värdstad eller år'],['Search athletes','Search name, sport, country or year','Search','Search countries','Search host city or year']]){
 const attrs=new Map([['aria-label',aria],['role','combobox'],['aria-autocomplete','list'],['aria-controls','suggestions']]);
 const control={placeholder:archive,value:'Gunde Svan',getAttribute:k=>attrs.get(k),setAttribute:(k,v)=>attrs.set(k,v)};
 const render=new Function('$','athleteSearchLabel','originalArchiveSearch','archiveSearchLabel',src.slice(labelStart,labelEnd)+';return athleteDirectorySearchView')(()=>control,athlete,archive,aria);
 render(true);assert.equal(control.placeholder,athlete);assert.equal(attrs.get('aria-label'),athlete);assert.equal(control.value,'Gunde Svan');assert.equal(attrs.get('role'),'combobox');assert.equal(attrs.get('aria-controls'),'suggestions');
 render(false);assert.equal(control.placeholder,archive);assert.equal(attrs.get('aria-label'),aria);
 render(true);control.placeholder=country;attrs.set('aria-label',country);render(false);assert.equal(control.placeholder,country);assert.equal(attrs.get('aria-label'),country);
 render(true);control.placeholder=game;render(false);assert.equal(control.placeholder,game);assert.equal(attrs.get('aria-label'),aria);
}
assert(src.includes("athleteDirectorySearchView(!main.hidden&&!showCountries&&['people','winners'].includes(actualKey()))"));
console.log('PASS concise localized athlete search label for both athlete views; country, Games, global search and autocomplete preserved.');


// The legacy athlete dropdown must localize its hint and metadata while the country guard stays.
const legacyStart=html.indexOf('function refreshSuggestions()'),legacyEnd=html.indexOf("$('q').addEventListener('input',refreshSuggestions)",legacyStart);
const suggest=html.slice(legacyStart,legacyEnd);
assert(suggest.includes("osUi('Idrottare · välj för att öppna profilen','Athletes · choose to open profile')"));
assert(suggest.includes('p.summary.nocs.map(c=>osDisplayCountry(c))'));assert(suggest.includes('osDisplaySport(r.sport)'));
for(const locale of ['sv','en']){
 const q={dataset:{},value:'Gunde Svan',setAttribute(){},removeAttribute(){}}, box={hidden:true,innerHTML:''}; const $=id=>id==='q'?q:box;
 const candidate={name:'Gunde Svan',summary:{nocs:['SWE']},records:[{sport:'Cross Country Skiing'}]};
 const render=new Function('$','document','findSuggestions','closeSuggestions','flagHTML','esc','osUi','osDisplayCountry','osDisplaySport','unique',
 'let suggestionRows=[],suggestionActive=-1;'+suggest+';return refreshSuggestions;')($,{activeElement:q},()=>[candidate],()=>{box.hidden=true},()=>'',String,(sv,en)=>locale==='sv'?sv:en,()=>locale==='sv'?'Sverige':'Sweden',()=>locale==='sv'?'Längdskidor':'Cross-country skiing',xs=>[...new Set(xs)]);
 render();assert.equal(box.hidden,false);assert(box.innerHTML.includes(locale==='sv'?'Sverige · Längdskidor':'Sweden · Cross-country skiing'));assert(box.innerHTML.includes(locale==='sv'?'Idrottare · välj för att öppna profilen':'Athletes · choose to open profile'));q.dataset.searchScope='country';render();assert.equal(box.hidden,true);
}
console.log('PASS bilingual legacy athlete dropdown hint, country/sport metadata and country guard');
