// Presentation locale only. Archive identifiers, aliases, medal values and flag paths are not rewritten.
import {getLocale,t,getFormatLocale} from './i18n.mjs';
const regions=new Intl.DisplayNames(['en-GB'],{type:'region',fallback:'none'});
const special=Object.freeze({
 AHO:'Netherlands Antilles',AIN:'Individual Neutral Athletes',ANZ:'Australasia',BOH:'Bohemia',COR:'Unified Korean Team',CRT:'Crete',EOR:'Refugee Olympic Team',ROT:'Refugee Olympic Team',EUA:'United Team of Germany',EUN:'Unified Team (1992)',FRG:'West Germany',GDR:'East Germany',IOA:'Independent Olympic Athletes',IOP:'Independent Olympic Participants',LBN:'Lebanon',LIB:'Lebanon',MAL:'Malaya',MIX:'Mixed teams',ZZX:'Mixed teams',NBO:'North Borneo',NFL:'Newfoundland',OAR:'Olympic Athletes from Russia',RHO:'Rhodesia',ROC:'Russian Olympic Committee',RU1:'Russian Empire',SAA:'Saar',SCG:'Serbia and Montenegro',TCH:'Czechoslovakia',TPE:'Chinese Taipei',UAR:'United Arab Republic',UNK:'Unverified delegation',URS:'Soviet Union',VNM:'South Vietnam',WIF:'West Indies Federation',YAR:'North Yemen',YMD:'South Yemen',YUG:'Yugoslavia',GBR:'Great Britain',USA:'United States',PRK:'North Korea',KOR:'South Korea',CZE:'Czechia',CGO:'Republic of the Congo',COD:'Democratic Republic of the Congo',IVB:'British Virgin Islands',ISV:'US Virgin Islands',HKG:'Hong Kong, China',PLE:'Palestine',KOS:'Kosovo',MKD:'North Macedonia',SWZ:'Eswatini',TLS:'Timor-Leste',CIV:'Côte d’Ivoire'
});
export function countryName(code,year,svFallback,isoCode){
 if(getLocale()!=='en')return svFallback;
 const n=String(code||''),y=Number(year);
 if(n==='TPE'&&y>0&&y<1984)return y===1956?'Republic of China (Taiwan)':'Taiwan';
 if(n==='SCG'&&y>0&&y<2003)return 'Yugoslavia';
 if(n==='ROC'&&y===2018)return special.OAR;
 if(Object.hasOwn(special,n))return special[n];
 if(/^[A-Z]{2}$/.test(isoCode||'')){try{const label=regions.of(isoCode);if(label)return label}catch{}}
 return svFallback||n;
}
const sports=Object.freeze({"Cross Country Skiing":"Cross-country skiing","Cross-Country Skiing":"Cross-country skiing","Ice Hockey":"Ice hockey","Alpine Skiing":"Alpine skiing","Ski Jumping":"Ski jumping","Nordic Combined":"Nordic combined","Figure Skating":"Figure skating","Speed Skating":"Speed skating","Short Track Speed Skating":"Short track speed skating","Ski Mountaineering":"Ski mountaineering","Freestyle Skiing":"Freestyle skiing","Equestrianism":"Equestrian","Hockey":"Field hockey","Field Hockey":"Field hockey","Synchronized Swimming":"Artistic swimming","Synchronised Swimming":"Artistic swimming","Artistic Swimming":"Artistic swimming","Tug-Of-War":"Tug of war","Tug of War":"Tug of war","Jeu De Paume":"Jeu de paume","Bobsled":"Bobsleigh","Canoe Sprint":"Canoe sprint","Canoe Slalom":"Canoe slalom","3x3 Basketball":"3×3 basketball","Basketball 3x3":"3×3 basketball","Military Ski Patrol":"Military patrol","Trampolining":"Trampoline gymnastics","Trampoline":"Trampoline gymnastics"});
export function sportLabel(raw,svFallback=raw){return getLocale()==='en'?(sports[raw]||raw):svFallback;}
export function seasonLabel(raw,svFallback=raw){return getLocale()==='en'?raw:svFallback;}
export function medalLabel(raw,svFallback=raw){return getLocale()==='en'?raw:svFallback;}
const cities=Object.freeze({'Aten':'Athens','Athina':'Athens','Antwerpen':'Antwerp','Helsingfors':'Helsinki','Rom':'Rome','Roma':'Rome','München':'Munich','Moskva':'Moscow','Peking':'Beijing','Sotji':'Sochi','Franska Alperna':'French Alps','S:t Moritz':'St. Moritz','Sankt Moritz':'St. Moritz','Torino':'Turin','Mexiko City':'Mexico City','Ciudad de México':'Mexico City','Stockholm · ridsport':'Stockholm · equestrian','Stockholm (ridsport)':'Stockholm (equestrian)'});
export function editionCity(name){return getLocale()==='en'?(cities[name]||name):name;}
// Alpine archive keys vary between historical and modern source editions. Translate only
// their presentation fallback, never the stored event/key or an existing certified title.
const alpineSwedish=Object.freeze({'Combined':'Alpin kombination','Downhill':'Störtlopp','Giant Slalom':'Storslalom','Slalom':'Slalom','Super G':'Super-G','Combined, Team':'Lagtävling i alpin kombination'});
function alpineEventSwedish(label){
 if(label==='Team, Mixed')return 'Parallellslalom, mixlag';
 const suffix=label.match(/^(.+), (Men|Women)$/),prefix=label.match(/^(Men|Women)'s (.+)$/);
 const discipline=suffix?.[1]??prefix?.[2],gender=suffix?.[2]??prefix?.[1];
 return discipline&&Object.hasOwn(alpineSwedish,discipline)?alpineSwedish[discipline]+(gender==='Men'?', herrar':', damer'):null;
}
export function eventLabel(raw,svFallback=raw,sport){
 const label=sport&&raw?.startsWith(sport+' ')?raw.slice(sport.length+1):raw;
 if(getLocale()==='en')return label;
 if(sport==='Alpine Skiing'&&(svFallback===label||svFallback===raw))return alpineEventSwedish(label)||svFallback;
 return svFallback;
}
export const displayNumber=n=>Number(n).toLocaleString(getFormatLocale());
export function delegationNote(code,sv){if(getLocale()!=='en')return sv;return ({MIX:'Mixed teams: historically documented team membership; athletes retain their own NOC. Multinational club teams may appear among participants, while medals belong to their official NOC. The 1924 honorary award is reported separately.',EOR:'Refugee Olympic Team: ROT (2016), EOR (2020 and 2024). Historical results retain the official code.',ROT:'Refugee Olympic Team: ROT (2016), EOR (2020 and 2024). Historical results retain the official code.',LBN:'Lebanon: earlier results use LIB, later LBN. The same Olympic delegation.',LIB:'Lebanon: earlier results use LIB, later LBN. The same Olympic delegation.'})[code]||sv;}
export const originalSwedish=(value)=>getLocale()==='en'&&value?'Swedish source text: '+value:value;
const localitySports=Object.freeze({
"Alpint":"Alpine skiing","Artistisk gymnastik":"Artistic gymnastics","BMX freestyle":"BMX freestyle","BMX racing":"BMX racing","Backhoppning":"Ski jumping","Badminton":"Badminton","Bancykling":"Track cycling","Baseboll":"Baseball","Basket":"Basketball","Basket 3×3":"3×3 basketball","Baskisk pelota":"Basque pelota","Beachvolleyboll":"Beach volleyball","Bob":"Bobsleigh","Bordtennis":"Table tennis","Boxning":"Boxing","Breaking":"Breaking","Brottning":"Wrestling","Bågskytte":"Archery","Cricket":"Cricket","Curling":"Curling","Cykel":"Cycling","Dragkamp":"Tug of war","Fotboll":"Football","Freestyle":"Freestyle skiing","Friidrott":"Athletics","Friidrott (kulstötning)":"Athletics (shot put)","Fäktning":"Fencing","Golf":"Golf","Gymnastik":"Gymnastics","Gång":"Race walking","Handboll":"Handball","Hastighetsåkning på skridskor":"Speed skating","Ishockey":"Ice hockey","Jeu de paume":"Jeu de paume","Judo":"Judo","Kanot":"Canoeing","Kanot sprint":"Canoe sprint","Kanotslalom":"Canoe slalom","Karate":"Karate","Konstsim":"Artistic swimming","Konståkning":"Figure skating","Krocket":"Croquet","Lacrosse":"Lacrosse","Landhockey":"Field hockey","Landsvägscykling":"Road cycling","Längdskidor":"Cross-country skiing","Maraton":"Marathon","Maraton (mål)":"Marathon (finish)","Maraton (start)":"Marathon (start)","Maratonsimning":"Marathon swimming","Militärpatrull":"Military patrol","Modern femkamp":"Modern pentathlon","Modern femkamp (fäktning)":"Modern pentathlon (fencing)","Motorbåt":"Motorboating","Mountainbike":"Mountain biking","Nordisk kombination":"Nordic combined","Polo":"Polo","Racquets":"Racquets","Ridsport":"Equestrian","Ridsport (dressyr, hoppning, fälttävlan)":"Equestrian (dressage, jumping, eventing)","Ridsport (fälttävlan, terrängritt)":"Equestrian (eventing, cross-country)","Rodd":"Rowing","Rodel":"Luge","Roque":"Roque","Rugby":"Rugby","Rugby 7":"Rugby sevens","Rytmisk gymnastik":"Rhythmic gymnastics","Segling":"Sailing","Short track":"Short track","Simhopp":"Diving","Simning":"Swimming","Skateboard":"Skateboarding","Skeleton":"Skeleton","Skidalpinism":"Ski mountaineering","Skidskytte":"Biathlon","Skytte":"Shooting","Snowboard":"Snowboarding","Softboll":"Softball","Sportklättring":"Sport climbing","Surfing":"Surfing","Taekwondo":"Taekwondo","Tennis":"Tennis","Trampolin":"Trampoline gymnastics","Triathlon":"Triathlon","Tyngdlyftning":"Weightlifting","Vattenpolo":"Water polo","Volleyboll":"Volleyball"
});
export function localitySportLabel(sv){return getLocale()==='en'?(localitySports[sv]||sv):sv;}
