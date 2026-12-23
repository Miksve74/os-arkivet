// Biography source selection, independent of presentation and translation.
// Requests are bounded, lazy and restricted to identity-verified Wikipedia sitelinks.
const COUNTRY_LANGS={
 NOR:'no nn',SWE:'sv',DEN:'da',FIN:'fi sv',ISL:'is',GER:'de',FRG:'de',GDR:'de',AUT:'de',SUI:'de fr it',LIE:'de',FRA:'fr',MON:'fr',BEL:'nl fr de',NED:'nl',LUX:'fr de lb',
 ITA:'it',SMR:'it',ESP:'es ca eu gl',AND:'ca es',POR:'pt',GRE:'el',CYP:'el tr',TUR:'tr',IRL:'en ga',GBR:'en',MLT:'mt en',
 POL:'pl',CZE:'cs',TCH:'cs sk',SVK:'sk',HUN:'hu',ROU:'ro',BUL:'bg',ALB:'sq',CRO:'hr',SLO:'sl',SRB:'sr',YUG:'sr hr sl',SCG:'sr',BIH:'bs hr sr',MNE:'sr',MKD:'mk',KOS:'sq sr',EST:'et',LAT:'lv',LTU:'lt',
 RUS:'ru',URS:'ru uk be',EUN:'ru uk be',ROC:'ru',AIN:'ru be',UKR:'uk ru',BLR:'be ru',MDA:'ro ru',GEO:'ka',ARM:'hy',AZE:'az',KAZ:'kk ru',UZB:'uz ru',KGZ:'ky ru',TJK:'tg ru',TKM:'tk ru',
 CHN:'zh',HKG:'zh',TPE:'zh',JPN:'ja',KOR:'ko',PRK:'ko',MGL:'mn',VIE:'vi',THA:'th',INA:'id',MAS:'ms',SGP:'en zh ms ta',PHI:'tl en',BRU:'ms',CAM:'km',LAO:'lo',MYA:'my',TLS:'pt',
 IND:'hi en',PAK:'ur en',BAN:'bn',SRI:'si ta',NEP:'ne',BHU:'dz',MDV:'dv',AFG:'fa ps',IRI:'fa',ISR:'he ar',PLE:'ar',IRQ:'ar ku',SYR:'ar',JOR:'ar',LIB:'ar',KSA:'ar',UAE:'ar',QAT:'ar',BRN:'ar',KUW:'ar',OMA:'ar',YEM:'ar',
 USA:'en',CAN:'en fr',AUS:'en',NZL:'en mi',BRA:'pt',ARG:'es',BOL:'es',CHI:'es',COL:'es',ECU:'es',PAR:'es',PER:'es',URU:'es',VEN:'es',MEX:'es',CUB:'es',DOM:'es',PUR:'es',CRC:'es',ESA:'es',GUA:'es',HON:'es',NCA:'es',PAN:'es',HAI:'fr ht',
 ALG:'ar fr',MAR:'ar fr',TUN:'ar fr',EGY:'ar',LBA:'ar',SUD:'ar',ETH:'am',ERI:'ti ar',SOM:'so',KEN:'en sw',TAN:'sw en',UGA:'en sw',RSA:'en af',ANG:'pt',MOZ:'pt',CPV:'pt',GBS:'pt',STP:'pt',MAD:'mg fr',
 SEN:'fr',CIV:'fr',CMR:'fr en',COD:'fr',CGO:'fr',GAB:'fr',GUI:'fr',MLI:'fr',NIG:'fr',BUR:'fr',BEN:'fr',TOG:'fr',CHA:'fr ar',CAF:'fr',DJI:'fr ar',RWA:'rw fr en',BDI:'rn fr',GEQ:'es fr'
};
const isLanguage=lang=>/^[a-z]{2,3}(?:-[a-z]{2,10})?$/.test(lang);
const blocked=new Set(['simple','commons','species','media','meta','test','wikidata','incubator','outreach']);
export function biographyPages(sitelinks,records=[],seed=[]){
 const available=new Map();
 for(const [site,p] of Object.entries(sitelinks||{})){
  if(!site.endsWith('wiki'))continue;
  const lang=site.slice(0,-4).replace(/_/g,'-');
  if(isLanguage(lang)&&!blocked.has(lang)&&typeof p?.title==='string'&&p.title.trim())available.set(lang,p.title);
 }
 for(const p of seed){if(isLanguage(p?.lang||'')&&!blocked.has(p.lang)&&typeof p.title==='string'&&!available.has(p.lang))available.set(p.lang,p.title);}
 const local=records.flatMap(r=>(COUNTRY_LANGS[r.noc]||'').split(' ').filter(Boolean));
 const preferred=[...new Set(['sv','en',...local,'no'])].filter(l=>available.has(l));
 // A lesser-known athlete may only have an article in another edition.
 const otherOrder=['de','fr','es','it','pt','ru','ja','zh','nl','pl','ko'];
 const remaining=[...new Set([...otherOrder,...available.keys()])].filter(l=>available.has(l)&&!preferred.includes(l));
 const candidates=(preferred.length>=2?preferred:[...preferred,...remaining.slice(0,3)]).slice(0,5);
 return candidates.map(lang=>({lang,title:available.get(lang)}));
}
// Keep original narrative and headings. Auxiliary sections (including all their
// subheadings) are not biographical prose; never synthesize or infer new facts.
const auxiliary=/^(?:references|sources|notes|citations|footnotes|external links|see also|bibliography|further reading|results|career statistics|medal record|olympic results|world cup results|competitive record|competition record|record|statistics|personal bests|career best times|personal best times|season standings|individual podiums|season titles|records and achievements|källor|referenser|noter|fotnoter|externa länkar|se även|resultat|meriter|statistik|personliga rekord|referanser|eksterne lenker|se også|resultater|meritter|statistikk|web links|weblinks|einzelnachweise|literatur|quellen|ergebnisse|statistik|bestleistungen|références|sources|liens externes|voir aussi|palmarès|résultats|statistiques|notas|referencias|enlaces externos|véase también|resultados|estadísticas|risultati|note|collegamenti esterni|palmarès|statistiche|przypisy|linki zewnętrzne|wyniki|ссылки|примечания|результаты|литература|脚注|出典|外部リンク|関連項目|成績|参考资料|参考文献|外部链接|比赛成绩|각주|외부 링크|경력 통계)$/iu;
const auxiliaryPattern=/(?:\b(?:results|standings|statistics|medal table|medal record|resultat|resultater|placeringar|plasseringer|statistik|statistikk|resultados|estadísticas|résultats|statistiques|ergebnisse|platzierungen|risultati|statistiche)\s*$|^(?:results|resultat|resultater|sammenlagtplasseringer|sammanlagda placeringar|statistics|statistik|medal record)\b)/iu;
const headingLine=/^(={2,6})\s*(.*?)\s*\1$/;
function isAuxiliary(title){
 const t=title.normalize('NFKC').trim().replace(/\s+/g,' ');
 return auxiliary.test(t)||auxiliaryPattern.test(t);
}
function prose(line){
 if(line.length<20||/^(?:[*#|•;]|https?:\/\/|www\.|\[\d+\]|\(\w{2,3}\)\s)/iu.test(line))return false;
 if(/^(?:all results are sourced|all results are taken|results sourced|alle resultater er hentet|alla resultat är hämtade)/iu.test(line))return false;
 const letters=(line.match(/\p{L}/gu)||[]).length;
 return letters>=line.length*.48&&(/[.!?。！？…]/u.test(line)||line.length>=100);
}
function parseNarrative(text){
 let path=[],paragraphs=[],sections=[],skipLevel=0;const seen=new Set();
 const flush=()=>{if(paragraphs.length){sections.push({path:path.map(p=>({...p})),paragraphs});paragraphs=[];}};
 for(const raw of String(text||'').replace(/\r\n?/g,'\n').split(/\n+/)){
  const line=raw.trim();const h=line.match(headingLine);
  if(h){
   flush();const level=h[1].length,title=h[2].trim();
   if(skipLevel&&level<=skipLevel)skipLevel=0;
   while(path.length&&path.at(-1).level>=level)path.pop();
   if(skipLevel)continue;
   if(isAuxiliary(title)){skipLevel=level;continue;}
   if(title)path.push({title,level});continue;
  }
  if(skipLevel||!prose(line))continue;
  const key=line.normalize('NFC').replace(/\s+/g,' ').toLowerCase();
  if(seen.has(key))continue;seen.add(key);paragraphs.push(line);
 }
 flush();return sections;
}
// Cap the display by complete sentences, never cut a word in half.
function fitParagraph(paragraph,budget,lang){
 if(paragraph.length<=budget)return paragraph;
 if(budget<100)return '';
 let sentences=[];
 try{sentences=[...new Intl.Segmenter(lang,{granularity:'sentence'}).segment(paragraph)].map(s=>s.segment);}catch{sentences=paragraph.match(/[^.!?。！？]+[.!?。！？]+(?:\s+|$)/gu)||[];}
 let text='';for(const sentence of sentences){if((text+sentence).length>budget)break;text+=sentence;}
 return text.trim();
}
export const BIOGRAPHY_SOURCE_VERSION=2;
export function extractBiography(text,{lang='en',maxChars=16000}={}){
 const original=parseNarrative(text);
 const total=original.reduce((n,s)=>n+s.paragraphs.reduce((sum,p)=>sum+p.length,0),0);
 let remaining=maxChars,sections=[],characterCount=0;
 // Reserve a share for later parts of longer careers rather than taking the
 // first N characters and losing retirement / later Olympics entirely.
 for(let i=0;i<original.length&&remaining>=100;i++){
  const section=original[i];const rest=original.length-i;
  let quota=total<=maxChars?remaining:Math.min(remaining,Math.max(300,Math.floor(remaining/rest)));
  const kept=[];
  for(const p of section.paragraphs){
   const fitted=fitParagraph(p,quota,lang);if(!fitted)continue;
   kept.push(fitted);quota-=fitted.length;remaining-=fitted.length;characterCount+=fitted.length;
   if(quota<100)break;
  }
  if(kept.length)sections.push({path:section.path,paragraphs:kept});
 }
 return {sections,characterCount,truncated:characterCount<total};
}
// Score the same relevant narrative that the importer can display.
export function biographyScore(text){
 let score=0,paragraphs=0;
 for(const section of parseNarrative(String(text||'').slice(0,120000))){
  for(const line of section.paragraphs){const letters=(line.match(/\p{L}/gu)||[]).length;score+=Math.min(letters,1800);paragraphs++;}
 }
 return Math.min(score,12000)+Math.min(paragraphs,15)*30;
}
export function verifiedBiography(page,rights,lang,qid){
 if(!/^Q\d+$/.test(qid||'')||page?.pageprops?.wikibase_item!==qid||page.pageprops.disambiguation!==undefined||typeof page.extract!=='string'||!/^https?:\/\/creativecommons\.org\/licenses\/by-sa\//.test(rights?.url||''))return null;
 const text=page.extract.trim(),score=biographyScore(text);
 if(text.length<120||score<65)return null;
 const url=page.fullurl||('https://'+lang+'.wikipedia.org/wiki/'+encodeURIComponent(page.title.replace(/ /g,'_')));
 return {text,score,lang,title:page.title,url,revision:page.lastrevid||null,license:rights.text||'CC BY-SA',licenseUrl:rights.url};
}
export function selectBiography(candidates){
 const ranked=candidates.filter(Boolean).sort((a,b)=>b.score-a.score||Number(b.lang==='sv')-Number(a.lang==='sv')||Number(b.lang==='en')-Number(a.lang==='en'));
 if(!ranked.length)return null;
 // Prefer Swedish only when its substantive prose is nearly as rich.
 const sv=ranked.find(a=>a.lang==='sv');return sv&&sv.score>=ranked[0].score*.85?sv:ranked[0];
}

 // De-duplicate only an isolated birth-date clause matching the verified profile.
 // Never remove the complete opening sentence: it can contain unique career facts.
export function omitDuplicateBirth(text,birth,lang){
 if(!birth?.iso||!['sv','en','no','nb','nn','da'].includes(lang))return text;
 const [year,month,day]=birth.iso.split('-').map(Number);
 if(!year)return text;
 const normalize=s=>s.toLowerCase().replace(/\./g,'').trim().replace(/\s+/g,' ');
 const forms=new Set([String(year)]);
 if(birth.precision>=11&&month&&day){
  try{const date=new Date(Date.UTC(year,month-1,day));const monthName=new Intl.DateTimeFormat(lang,{month:'long',timeZone:'UTC'}).format(date);forms.add(normalize(day+' '+monthName+' '+year));forms.add(normalize(monthName+' '+day+', '+year));}catch{}
 }
 const isDuplicate=raw=>forms.has(normalize(raw));
 return text.replace(/\s*\((?:born|född|født)\s+([^()]+)\)|,\s*(?:born|född|født)\s+([^,]+),/iu,(full,paren,comma)=>isDuplicate(paren||comma)?'':full);
}
