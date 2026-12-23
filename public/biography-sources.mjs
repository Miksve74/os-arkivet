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
const auxiliary=/^(?:references|sources|notes|external links|see also|bibliography|further reading|results|career statistics|medal record|olympic results|world cup results|källor|referenser|noter|externa länkar|se även|resultat|meriter|statistik|referanser|eksterne lenker|resultater|web links|weblinks|einzelnachweise|literatur|quellen|ergebnisse|références|liens externes|palmarès|résultats|notas|referencias|enlaces externos|risultati|note|collegamenti esterni)$/iu;
// Score prose, not inflated results tables, references, or formatted section headings.
export function biographyScore(text){
 let skipLevel=0,score=0,paragraphs=0;
 for(const raw of String(text||'').slice(0,40000).split(/\n+/)){
  const line=raw.trim();const heading=line.match(/^(={2,6})\s*(.*?)\s*\1$/);
  if(heading){const level=heading[1].length;if(skipLevel&&level<=skipLevel)skipLevel=0;if(auxiliary.test(heading[2]))skipLevel=level;continue;}
  if(skipLevel||line.length<50||/^[*#|•]/.test(line))continue;
  const letters=(line.match(/\p{L}/gu)||[]).length;
  if(letters<line.length*.48||!/[.!?。！？]/u.test(line))continue;
  score+=Math.min(letters,1800);paragraphs++;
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
