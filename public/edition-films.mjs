import {getLocale,t} from './i18n.mjs';
import {heroGames} from './hero-games.mjs'

// Verified, rights-holder-hosted documentaries. One catalog for the edition
// dossier and Media. Never substitute a different upload or assume its scope.
const verifiedFilms=[
 // Mikael confirmed exact uploads 2–4 playing in production QA 29 Dec 2026 21:25:57 CET.
 ["1996-Summer","iI22Px-SvE4","Atlanta 1996 – Aleksandr Parygins OS-guld i modern femkamp","Olympic Games visar en historisk återblick på Aleksandr Parygins guld i modern femkamp i Atlanta.","Historisk idrottarberättelse","Olympic Games · YouTube"],
 ["1964-Summer","zwVKAVDmgac","Tokyo 1964 – Don Schollanders fyra OS-guld","Olympic Games blickar tillbaka på Don Schollanders historiska fyra simguld i Tokyo.","Historisk idrottarberättelse","Olympic Games · YouTube"],
 ["1960-Summer","FPVdpJZJi-o","Rom 1960 – Wilma Rudolphs tre OS-guld","Olympic Games återblick på Wilma Rudolphs sprintframgångar i Rom med guld på 100 och 200 meter samt i stafett.","Historisk idrottarberättelse","Olympic Games · YouTube"],
 // Mikael confirmed actual playback of all twelve exact uploads 25 Dec 2026 05:56 CET.
 ["2002-Winter", "BRSl4mAYBSg", "Salt Lake City 2002 – den officiella OS-filmen", "Officiell film från vinterspelen i Salt Lake City 2002.", "Officiell OS-film", "Olympic Games · YouTube"],
 ["1980-Summer", "ArRYdfWazs8", "Moskva 1980 – olympiska höjdpunkter", "Olympic Games visar höjdpunkter från sommarspelen i Moskva.", "Olympisk återblick", "Olympic Games · YouTube"],
 ["1988-Summer", "o2MGfxwl3WM", "Seoul 1988 – Florence Griffith Joyners historiska sprintframgångar", "En historisk berättelse om Florence Griffith Joyners sprintframgångar i Seoul.", "Historisk idrottarberättelse", "Olympic Games · YouTube"],
 ["1998-Winter", "2Kj-zE-0vNg", "Nagano 1998 – Hermann Maiers dramatiska återkomst", "Olympic Games berättar om Hermann Maiers dramatiska återkomst efter fallet i Nagano.", "Historisk idrottarberättelse", "Olympic Games · YouTube"],
 ["1996-Summer", "VfpuHTKgllk", "Atlanta 1996 – en historisk guldstrid i tyngdlyftning", "En historisk olympisk berättelse om guldstriden i tyngdlyftning i Atlanta.", "Historisk återblick", "Olympic Games · YouTube"],
 ["1948-Summer", "Aezipxdr_9E", "London 1948 – Fanny Blankers-Koens historiska karriär", "Olympic Games berättar om Fanny Blankers-Koens historiska karriär och framgångar i London 1948.", "Historisk idrottarberättelse", "Olympic Games · YouTube"],
 // User-tested exact playback 25 December 2026 05:28 CET.
 ["1924-Winter", "W9pEvCWoOzU", "Chamonix 1924 – historiska originalbilder", "Historiskt filmmaterial från de första olympiska vinterspelen, bevarat av Library and Archives Canada.", "Historisk film", "Library and Archives Canada · YouTube"],
 ["1956-Winter", "MFkgoDGBtPk", "Cortina 1956 – en historisk återblick", "Olympic Games blickar tillbaka på vinterspelen i Cortina d’Ampezzo.", "Historisk återblick", "Olympic Games · YouTube"],
 ["1932-Summer", "e4EtIqhdLws", "Los Angeles 1932 – Babe Didriksons två OS-guld", "Olympic Games berättar om Babe Didriksons guld på 80 meter häck och i spjutkastning.", "Historisk idrottarberättelse", "Olympic Games · YouTube"],

 // Mikael verified these seven exact uploads in production QA on 24 December 2026 21:33 CET.
 ["1948-Summer","t0mms8hGwIc","London 1948 – den officiella OS-filmen, del 1","Invigningsceremonin och de första friidrottstävlingarna, ur den officiella OS-filmen.","Officiell OS-film · del 1","Olympic Games · YouTube"],
 ["1948-Summer","MfjqytWixxk","London 1948 – den officiella OS-filmen, del 2","Fortsättningen på den officiella OS-filmen med friidrottstävlingar från Londonspelen.","Officiell OS-film · del 2","Olympic Games · YouTube"],
 ["1920-Summer","no8-2XTpTrU","Antwerpen 1920 – historisk Pathé-journalfilm","En samtida Pathé-journalfilm från de olympiska spelen, bevarad av belgiska CINEMATEK.","Historisk journalfilm","CINEMATEK · YouTube"],
 ["1920-Summer","CNTu99tunuc","Antwerpen 1920 – en historisk återblick","CHRONOS-MEDIA:s historiska återblick på sommarspelen i Antwerpen.","Historisk återblick","CHRONOS-MEDIA History · YouTube"],
 ["1936-Winter","9uHnrPuQ5b8","Garmisch-Partenkirchen 1936 – historisk amatörfilm","Historiska bilder från de olympiska vinterspelen i Garmisch-Partenkirchen, bevarade av det nederländska institutet för bild och ljud.","Historisk amatörfilm","Nederlands Instituut voor Beeld & Geluid · YouTube"],
 ["1924-Summer","kh1cwTKv68w","Paris 1924 – Eric Liddell och Harold Abrahams","Olympic Games visar historiska bilder från de två brittiska löparnas OS-framgångar, restaurerade och färglagda med AI-teknik.","Historisk återblick","Olympic Games · YouTube"],
 ["1956-Equestrian","2cAq8Ifq5Jk","Stockholm 1956 – Ryttar-OS","Per Wiléns historiska dokumentär om ryttartävlingarna i Stockholm, arrangerade separat från övriga sommarspelen i Melbourne.","Dokumentär","Per Wilén · YouTube"],
 // Mikael verified these exact embeds on 24 December 2026 19:55 CET.
 ['1960-Winter','Dk-W8ZEnlwA','Squaw Valley 1960 – historiska bilder från vinterspelen','Originalmaterial från den lokala TV-stationen KCRA, bevarat av Center for Sacramento History. Invigning, tävlingar och folkliv från vinterspelen.','Historisk journalfilm','Center for Sacramento History · YouTube'],
 ['1972-Winter','y-G2G61loOo','Sapporo 1972 – den historiska invigningen','Ett samtida nyhetsinslag från British Movietone om invigningen av de elfte olympiska vinterspelen.','Historisk journalfilm','British Movietone / AP Archive · YouTube'],
 ['1960-Summer','89VCuVYRSKw','Rom 1960 – invigningen och de första tävlingarna','Ett samtida nyhetsinslag från British Movietone om invigningen, simning och simhopp i Rom.','Historisk journalfilm','British Movietone / AP Archive · YouTube'],
 // Mikael confirmed exact uploads on 24 December 2026 18:27 CET.
 [['1932-Winter','1980-Winter'],'a2Nn1oYeJ3g','Lake Placid 1932 & 1980 – det olympiska arvet','Olympic Games och Jonathan Edwards berättar om Lake Placids olympiska arv efter de två vinterspelen.','Olympisk återblick'],
 ['1952-Winter','0GH0OSgEVmM','Oslo 1952 – den historiska invigningen','Ett samtida nyhetsinslag från British Movietone om invigningen, förrättad av prinsessan Ragnhild.','Historisk journalfilm','British Movietone / AP Archive · YouTube'],
 // Verified by Mikael in the production QA player on 24 December 2026.
 ['1968-Summer','pVsQYRZgb10','Mexico City 1968 – den officiella OS-filmen','Hela den officiella filmen från sommarspelen i Mexico City.'],
 ['1968-Winter','PnwAYJWygYY','Grenoble 1968 – den officiella OS-filmen','Hela den officiella filmen från vinterspelen i Grenoble.'],
 ['1928-Summer','4D_ReG_XnEM','Amsterdam 1928 – en historisk återblick','Olympic Games berättar om nymodigheterna under sommarspelen i Amsterdam.','Historisk återblick'],
 ['2006-Winter','nUs1NMiO_sU','Turin 2006 – den officiella OS-filmen','Hela den officiella filmen om vinterspelen i Turin.'],
 ['2004-Summer','gapat6kMlBU','Aten 2004 – den officiella OS-filmen','Hela den officiella filmen om sommarspelen i Aten.'],
 ['2000-Summer','7xHMsL6sSLQ','Sydney 2000 – en olympisk återblick','En dokumentär om sommarspelen i Sydney med simning, cykling, ridsport, baseboll och friidrott.','Olympisk återblick'],
 ['1994-Winter','O7KofJh_bp4','Lillehammer 1994 – den officiella OS-filmen','Hela den officiella filmen om vinterspelen i Lillehammer.'],
 ['1992-Summer','ck2jpaLoOMA','Barcelona 1992 – den officiella OS-filmen','En längre återblick på sommarspelen, med flera av de stora olympiska profilerna.'],
 ['1988-Winter','Ddaw1TeQOfw','Calgary 1988 – den officiella OS-filmen','Den kompletta filmen med berättelser från idrottare och tränare vid vinterspelen.'],
 [['1976-Summer','1976-Winter'],'ZgYdEHiz30E','Montréal & Innsbruck 1976 – den gemensamma OS-filmen','Hela den officiella filmen om både sommarspelen i Montréal och vinterspelen i Innsbruck.'],
 ['1964-Summer','WHt0eAdCCns','Tokyo 1964 – den officiella OS-filmen','Hela den officiella filmen om sommarspelen i Tokyo.'],
 ['1956-Summer','EDA5BvvtDsM','Melbourne 1956 – den officiella OS-filmen','Den restaurerade officiella filmen om spelen i Melbourne.'],
 ['1948-Winter','WfaFnZ6sEnY','S:t Moritz 1948 – den officiella OS-filmen','Hela den officiella filmen om vinterspelen i S:t Moritz.'],
 ['1912-Summer','CvN6DD8fMJ4','Stockholm 1912 – en historisk återblick','Olympic Games blickar tillbaka på sommarspelen i Stockholm.','Historisk återblick'],
 ['1908-Summer','1A7IxdhuzhU','London 1908 – en historisk återblick','Olympic Games blickar tillbaka på sommarspelen i London.','Historisk återblick'],
 ['1904-Summer','VMLTQIfvehE','St Louis 1904 – en historisk återblick','Olympic Games blickar tillbaka på sommarspelen i St Louis.','Historisk återblick'],
 // Mikael confirmed actual playback of these exact videos in iPhone QA 25 Dec 2026 17:56–17:57 CET.
 ["1964-Winter", "hU6EG3sC3VU", "Innsbruck 1964 – historisk journalfilm", "British Movietone blickar tillbaka på vinterspelen i Innsbruck med historiska bilder.", "Historisk journalfilm", "British Movietone / AP Archive · YouTube"],
 ["1984-Winter", "SIH9sQrrsJ0", "Sarajevo 1984 – det olympiska arvet 40 år senare", "AP Archive:s besök i Sarajevo 2024, med olympiska anläggningar, minnesplatser och Katarina Witt om spelens arv.", "Olympisk återblick", "AP Archive · YouTube"],
 ["1972-Summer", "sqn4_FNiC9s", "München 1972 – en olympisk återblick", "IOC Media blickar tillbaka på sommarspelen i München och deras historiska betydelse.", "Olympisk återblick", "IOC Media · YouTube"],
 ["1984-Summer", "1eBKsE3ahZI", "Los Angeles 1984 – Carl Lewis på väg mot olympisk historia", "Olympic Games visar Lewis segrar på 100 meter, i stafett och i längdhopp i Los Angeles.", "Historisk idrottarberättelse", "Olympic Games · YouTube"],
 ["1972-Summer", "TyXhi5I-TWs", "München 1972 – Mark Spitz sju OS-guld", "En olympisk återblick på Mark Spitz historiska simframgångar med sju guld i München.", "Historisk idrottarberättelse", "Olympic Games · YouTube"],
 ["1994-Winter", "EfBvv9onC2M", "Lillehammer 1994 – berättelsen om Dan Jansen", "Del 4 ur den officiella OS-filmen, om den amerikanske skridskoåkaren Dan Jansen.", "Ur officiell OS-film · del 4", "Olympic Games · YouTube"],
 ["1996-Summer", "FTa8s2ht7kw", "Atlanta 1996 – Michael Johnsons historiska dubbla guld", "Olympic Games återblick på Johnsons framgångar på 200 och 400 meter i Atlanta.", "Historisk idrottarberättelse", "Olympic Games · YouTube"],
 // Mikael confirmed these exact uploads in iPhone QA 25 Dec 2026 18:00–18:04 CET.
 ["1908-Summer", "es5LLX1uSmk", "London 1908 – historiska tävlingsbilder", "British Pathés arkivbilder från sommarspelen i London.", "Historisk journalfilm", "British Pathé · YouTube"],
 ["1904-Summer", "OcnW105Jww4", "St Louis 1904 – en kort historisk återblick", "En kortfilm från PBS American Experience om de olympiska spelen i St Louis 1904.", "Historisk återblick", "American Experience | PBS · YouTube"],
 ["1948-Summer", "kYxaTthAqVc", "London 1948 – historisk film ur BFI:s arkiv", "British Film Institute visar historiska bilder från sommarspelen i London.", "Historisk arkivfilm", "BFI National Archive · YouTube"],
 ["1932-Winter", "9h0RK6h7h5A", "Lake Placid 1932 – historisk konståkning", "Originalbilder ur Internationella skridskoförbundets arkiv med herrarnas konståkning under vinterspelen i Lake Placid.", "Historisk arkivfilm", "Skating ISU · YouTube"],
 ["1924-Summer", "IuNCR8REJQs", "Paris 1924 – historiska bilder i färg", "Historiskt olympiskt filmmaterial från Paris 1924, färglagt i efterhand med AI-teknik.", "Historisk arkivfilm · färglagd", "Olympic Games · YouTube"],
 ["2010-Winter", "RWFsB7irHXg", "Vancouver 2010 – olympiska höjdpunkter", "Olympic Games blickar tillbaka på tävlingarna under vinterspelen i Vancouver inför Sotji 2014.", "Olympisk återblick", "Olympic Games · YouTube"],
 ["2020-Summer", "KrffI0HjlEE", "Tokyo 2020 – Storbritanniens olympiska höjdpunkter", "TNT Sports sammanfattar Team GB:s framgångar under sommarspelen i Tokyo.", "Nationell OS-återblick", "TNT Sports · YouTube"],
 ["2016-Summer", "El1_ENLEmKA", "Rio 2016 – olympiska höjdpunkter", "Olympic Games visar en återblick på sommarspelen i Rio de Janeiro.", "Olympisk återblick", "Olympic Games · YouTube"],
 ["1904-Summer", "VlnsFOA4hEo", "St Louis 1904 – lokalhistorisk berättelse om OS", "St Louis Public Radio berättar om stadens ovanliga olympiska spel 1904.", "Historisk återblick", "St. Louis Public Radio (KWMU) · YouTube"],
 // Mikael confirmed actual playback of this exact upload in iPhone QA 25 Dec 2026 19:32 CET.
 ["1952-Summer","3c4Z8cbcIiA","Helsingfors 1952 – Emil Zátopeks historiska trippel","Olympic Games visar historiska tävlingsbilder från Zátopeks tre OS-guld på 5 000 meter, 10 000 meter och i maraton.","Historisk idrottarberättelse","Olympic Games · YouTube"],
 // Mikael confirmed actual playback of these exact originals at 18:30:50 CET, 26 Dec 2026.
 ["1980-Winter","gUF2ptVA-eE","Lake Placid 1980 – Eric Heidens fem OS-guld","Olympic Games blickar tillbaka på Heidens historiska fem guld på skridsko, från 500 till 10 000 meter.","Historisk idrottarberättelse","Olympic Games · YouTube"],
 ["1968-Winter","ue11XBp2l-M","Grenoble 1968 – Jean-Claude Killys tre OS-guld","Olympic Games visar Killys tre alpina guld i störtlopp, slalom och storslalom.","Historisk idrottarberättelse","Olympic Games · YouTube"],
 ["2008-Summer","3o7I0FxFNeQ","Peking 2008 – Michael Phelps åtta OS-guld","Olympic Games samlar Phelps alla åtta guldlopp i Peking, både individuella lopp och stafetter.","Olympisk återblick","Olympic Games · YouTube"],
 // Mikael confirmed both exact uploads playing 27 Dec 2026 20:20:55 CET.
 ["1972-Summer","QeooFT4PtnU","München 1972 – damernas grenfinaler i gymnastik","Olympic Games visar damernas individuella grenfinaler i artistisk gymnastik i sin helhet.","Historisk tävlingsfilm","Olympic Games · YouTube"],
 ["1994-Winter","5iws7ipjLHA","Lillehammer 1994 – Johann Olav Koss tre världsrekord","Olympic Games blickar tillbaka på Koss tre guld och världsrekord på 1 500, 5 000 och 10 000 meter.","Historisk idrottarberättelse","Olympic Games · YouTube"]
]
const editions=new Map(heroGames.map(g=>[g.id,g]))
editions.set('1956-Equestrian',{id:'1956-Equestrian',city:'Stockholm',year:'1956',season:'Summer'})
const editionLabel=game=>(game.city==='St Moritz'?'S:t Moritz':game.city)+' '+game.year
export function listEditionFilms(){
 return verifiedFilms.map(([scope,id,title,description,label='Officiell OS-film',source='Olympic Games · YouTube'])=>{
  const editionIds=Array.isArray(scope)?scope:[scope]
  const games=editionIds.map(key=>editions.get(key))
  if(games.some(g=>!g)||new Set(editionIds).size!==editionIds.length||!editionIds.length||!/^[A-Za-z0-9_-]{11}$/.test(id))throw Error('Invalid edition film: '+scope)
  const editionLabels=games.map(editionLabel),game=games[0]
  return {kind:'documentary',type:'video',editionId:editionIds[0],editionIds,editionLabels,year:Number(game.year),season:games.length===1?game.season:'',edition:editionLabels.join(' / '),id,title,description,label,source,start:0}
 })
}
export function filmsForEdition(id){return listEditionFilms().filter(f=>f.editionIds.includes(id))}
const el=(tag,cls='',value='')=>{const n=document.createElement(tag);n.className=cls;n.textContent=value;return n}
export function mountEditionFilms(root,editionId){
 const items=filmsForEdition(editionId)
 if(!items.length)return null
 if(!document.getElementById('os-edition-films-css')){
  const css=document.createElement('link');css.id='os-edition-films-css';css.rel='stylesheet';css.href='./edition-films.css';document.head.append(css)
 }
 root.querySelector('.edition-films')?.remove()
 const section=el('section','gamePanel edition-films')
 section.setAttribute('aria-label',t('Dokumentärer och OS-filmer','Documentaries and Olympic films'))
 const heading=el('h3','',t('Dokumentärer & OS-filmer','Documentaries & Olympic films'))
 const grid=el('div','edition-film-grid'),player=el('div','edition-film-player')
 let active=null,presentation=null,liveFrame=null,liveTitle=null;const repaint=[];
 const mediaTitle=item=>presentation?.mediaTitle(item)??item.title;
 const mediaDescription=item=>presentation?.mediaDescription(item)??item.description;
 const mediaLabel=value=>presentation?.mediaLabel(value)??value;
 player.hidden=true
 function close(focus=false){
  const button=active;active=null;liveFrame=liveTitle=null;player.replaceChildren();player.hidden=true
  if(button){button.setAttribute('aria-expanded','false');if(focus)button.focus()}
 }
 for(const item of items){
  const button=el('button','edition-film-card');button.type='button';button.setAttribute('aria-expanded','false')
  button.setAttribute('aria-label',t('Spela: ','Play: ')+mediaTitle(item))
  const visual=el('span','edition-film-visual'),img=el('img');img.src='https://i.ytimg.com/vi/'+item.id+'/hqdefault.jpg';img.alt='';img.loading='lazy';img.onerror=()=>img.remove()
  const icon=el('span','edition-film-icon','▶');icon.setAttribute('aria-hidden','true');visual.append(img,icon)
  const copy=el('span','edition-film-copy'),label=el('span','edition-film-label',mediaLabel(item.label)),titleNode=el('strong','',mediaTitle(item)),description=el('span','edition-film-description',mediaDescription(item));copy.append(label,titleNode,description);button.append(visual,copy);repaint.push(()=>{label.textContent=mediaLabel(item.label);titleNode.textContent=mediaTitle(item);description.textContent=mediaDescription(item);button.setAttribute('aria-label',t('Spela: ','Play: ')+mediaTitle(item));if(active===button&&liveFrame){liveFrame.title=mediaTitle(item);if(liveTitle)liveTitle.textContent=mediaTitle(item)}})
  button.onclick=()=>{
   if(active===button){close(true);return}
   close();active=button;button.setAttribute('aria-expanded','true')
   const header=el('div','edition-film-player-header'),title=el('strong','',mediaTitle(item)),stop=el('button','',t('Stäng ×','Close ×'));stop.type='button';stop.onclick=()=>close(true);header.append(title,stop);liveTitle=title
   const frame=el('iframe');liveFrame=frame;frame.title=mediaTitle(item);frame.allow='autoplay; encrypted-media; picture-in-picture; fullscreen';frame.allowFullscreen=true;frame.referrerPolicy='strict-origin-when-cross-origin'
   frame.src='https://www.youtube-nocookie.com/embed/'+item.id+'?autoplay=1&playsinline=1&rel=0&hl='+getLocale()
   player.append(header,frame,el('p','edition-film-credit',item.source));player.hidden=false
   stop.focus({preventScroll:true});player.scrollIntoView({block:'nearest'})
  }
  grid.append(button)
 }
 section.append(heading,grid,player)
 const history=root.querySelector('.gameHistoryIntro')
 if(history)history.before(section)
 else root.querySelector('.os-host')?.after(section)
 if(!section.isConnected)root.append(section)
 if(getLocale()==='en')import('./media-editorial-i18n.mjs').then(mod=>{if(!section.isConnected||getLocale()!=='en')return;presentation=mod;repaint.forEach(fn=>fn())}).catch(()=>{})
 const nav=root.querySelector('.edition-nav')
 if(nav){
  const jump=el('button','',t('Dokumentärer','Documentaries'));jump.type='button';jump.onclick=()=>{section.tabIndex=-1;section.focus({preventScroll:true});section.scrollIntoView({block:'start'})};nav.append(jump)
 }
 return {close}
}
