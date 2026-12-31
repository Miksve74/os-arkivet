import {getLocale,t as lt,getFormatLocale} from './i18n.mjs';
// Photo selections point only to existing, edition-specific AI artwork for the same sport.
const photos={
 'Alpine Skiing':'2010-Winter','Athletics':'2008-Summer','Biathlon':'2022-Winter',
 'Cross Country Skiing':'2018-Winter','Cross-Country Skiing':'2018-Winter',
 'Cycling':'2012-Summer','Cycling Track':'2012-Summer','Track Cycling':'2012-Summer',
 'Diving':'1992-Summer','Fencing':'1900-Summer','Gymnastics':'1988-Summer','Artistic Gymnastics':'1988-Summer',
 'Ice Hockey':'2006-Winter','Ski Jumping':'1972-Winter',
 'Swimming':'2024-Summer'
}
const dedicated={'Alpinism':'alpinism','Badminton':'badminton','Baseball':'baseball','Baseball/Softball':'baseball','Basketball':'basketball','Football':'football','Curling':'curling','Figure Skating':'figure-skating'}
Object.assign(dedicated,{
  "Fencing": "fencing-modern",
  "Biathlon": "biathlon-stadium",
  "Cross Country Skiing": "cross-country-skiing-wide",
  "Cross-Country Skiing": "cross-country-skiing-wide",
  "Basque Pelota": "basque-pelota-pre-serve",
  "Tug-Of-War": "tug-of-war",
  "Tug of War": "tug-of-war",
  "Aeronautics": "aeronautics",
  "Roque": "roque",
  "Croquet": "croquet",
  "Jeu De Paume": "jeu-de-paume",
  "Jeu de Paume": "jeu-de-paume",
  "Racquets": "racquets",
  "Military Patrol": "military-patrol",
  "Military Ski Patrol": "military-patrol",
  "Motorboating": "motorboating",
  "Art Competitions": "art-competitions",
  "Polo": "polo",
  "Alpinism": "alpinism-historical",
  "Bobsleigh": "bobsleigh-competition",
  "Bobsled": "bobsleigh-competition",
  "Table Tennis": "table-tennis",
  "Boxing": "boxing",
  "Breaking": "breaking",
  "Wrestling": "wrestling",
  "Archery": "archery",
  "Cricket": "cricket-history-1900",
  "Freestyle Skiing": "freestyle-skiing-film-poster",
  "Gymnastics": "gymnastics-film-poster",
  "Artistic Gymnastics": "gymnastics-film-poster",
  "Golf": "golf",
  "Handball": "handball",
  "Hockey": "field-hockey",
  "Field Hockey": "field-hockey",
  "Judo": "judo",
  "Canoeing": "canoeing-kayak",
  "Canoe": "canoeing-kayak",
  "Canoe Sprint": "canoeing-kayak",
  "Canoe Slalom": "canoe-slalom",
  "Karate": "karate",
  "Karate Kata": "karate",
  "Karate Kumite": "karate",
  "Lacrosse": "lacrosse-history-1904",
  "Luge": "luge",
  "Modern Pentathlon": "modern-pentathlon",
  "Nordic Combined": "nordic-combined-skate",
  "Rhythmic Gymnastics": "rhythmic-gymnastics",
  "Rowing": "rowing",
  "Rugby": "rugby-historical",
  "Rugby Sevens": "rugby-sevens",
  "Sailing": "sailing",
  "Shooting": "shooting",
  "Speed Skating": "speed-skating",
  "Short Track Speed Skating": "short-track",
  "Skeleton": "skeleton",
  "Ski Mountaineering": "ski-mountaineering",
  "Snowboarding": "snowboard-halfpipe",
  "Softball": "softball",
  "Sport Climbing": "sport-climbing",
  "Surfing": "surfing",
  "Synchronized Swimming": "artistic-swimming",
  "Synchronised Swimming": "artistic-swimming",
  "Artistic Swimming": "artistic-swimming",
  "Taekwondo": "taekwondo",
  "Tennis": "tennis",
  "Trampoline Gymnastics": "trampoline",
  "Trampolining": "trampoline",
  "Trampoline": "trampoline",
  "Triathlon": "triathlon",
  "Volleyball": "volleyball",
  "Water Polo": "water-polo",
  "Weightlifting": "weightlifting",
  "Skateboarding": "skateboarding",
  "Equestrianism": "equestrian",
  "Equestrian": "equestrian",
  "Equestrian Jumping": "equestrian",
  "Equestrian Eventing": "equestrian",
  "Equestrian Dressage": "equestrian",
  "Marathon Swimming": "marathon-swimming",
  "Beach Volleyball": "beach-volleyball",
  "3x3 Basketball": "basketball-3x3",
  "Basketball 3x3": "basketball-3x3",
  "Roller Hockey": "roller-hockey",
  "Ice Stock Sport": "ice-stock-sport"
})
const historicalSports=new Set(["Cricket","Lacrosse","Basque Pelota","Tug-Of-War","Tug of War","Aeronautics","Roque","Croquet","Jeu De Paume","Jeu de Paume","Racquets","Military Patrol","Military Ski Patrol","Motorboating","Art Competitions","Polo","Alpinism","Rugby","Ice Stock Sport"])
export function isHistoricalSport(sport){return historicalSports.has(sport)}
export function sportPhoto(sport){
 if(dedicated[sport])return './sport-images/'+dedicated[sport]+'.webp'
 const id=photos[sport]
 return id?'./olympic-heroes/'+id+'.webp':null
}
export function seasonInfo(editions){
 const seasons=new Set(Array.from(editions,e=>e.season))
 const winter=seasons.has('Winter'),summer=seasons.has('Summer')
 return {label:winter&&summer?lt("Sommar & vinter","Summer & winter"):winter?lt("Vinter-OS","Winter Olympics"):summer?lt("Sommar-OS","Summer Olympics"):'',kind:winter&&summer?'both':winter?'winter':summer?'summer':'other'}
}
const elt=(tag,cls,txt)=>{
 const el=document.createElement(tag)
 if(cls)el.className=cls
 if(txt!==undefined)el.textContent=txt
 return el
}
export function sportVisual(name,editions,iconHTML,{detail=false}={}){
 const info=seasonInfo(editions),visual=elt('span','os-sport-visual')
 visual.dataset.kind=info.kind
 if(isHistoricalSport(name))visual.dataset.historical='true'
 visual.setAttribute('aria-hidden','true')
 const icon=elt('span','os-sport-symbol')
 icon.innerHTML=iconHTML(name)
 visual.append(icon)
 const image=sportPhoto(name)
 if(image){
  const img=elt('img','os-sport-image')
  img.alt=''
  img.loading=detail?'eager':'lazy'
  img.decoding='async'
  img.onload=()=>visual.classList.add('has-photo')
  img.onerror=()=>{img.remove();visual.querySelector('.os-sport-ai')?.remove()}
  img.src=image
  visual.append(img)
  const credit=elt('span','os-sport-ai',isHistoricalSport(name)?lt("Historisk AI-bild","Historical AI image"):lt("AI-illustration","AI illustration"))
  credit.title=isHistoricalSport(name)?lt("AI-genererad tidstypisk illustration, inte ett autentiskt historiskt fotografi.","AI-generated period illustration, not an authentic historical photograph."):lt("AI-genererad illustration av sporten.","AI-generated illustration of the sport.")
  visual.append(credit)
 }
 if(info.label)visual.append(elt('span','os-sport-season',info.label))
 return visual
}
export function decorateSport(tile,editions,iconHTML){
 if(tile.dataset.premiumCard)return
 const name=tile.dataset.sport,label=tile.querySelector('strong')?.textContent||name
 const meta=tile.querySelector('small')?.textContent||''
 const info=seasonInfo(editions)
 const visual=sportVisual(name,editions,iconHTML)
 const content=elt('span','os-sport-content')
 const copy=elt('span','os-sport-copy')
 copy.append(elt('strong','',label),elt('small','',meta))
 const arrow=elt('span','sportArrow','↗')
 arrow.setAttribute('aria-hidden','true')
 content.append(copy,arrow)
 tile.replaceChildren(visual,content)
 tile.dataset.premiumCard='true'
 tile.setAttribute('aria-label',[label,info.label,meta].filter(Boolean).join(', '))
}
