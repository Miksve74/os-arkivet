import {readDefaultYear,preferredEdition,addCombinedYears,editionMatches,scopedYear} from './preferences.mjs';
import {replayCaption} from './replay-captions-en.mjs';
import {editionCity,eventLabel,countryName,originalSwedish,sportLabel} from './locale-labels.mjs';
import {getLocale,t as lt,getFormatLocale} from './i18n.mjs';
import {resultScope,resultURL} from './navigation.mjs'
import {heroGames} from './hero-games.mjs'
import {sportPhoto} from './sport-cards.mjs'

const raceReplays=new Map()
const editionsWithReplay={1928:'S:t Moritz 1928',1948:'S:t Moritz 1948',1960:'Squaw Valley 1960',1988:'Calgary 1988',1994:'Lillehammer 1994',1998:'Nagano 1998',2002:'Salt Lake City 2002',2006:'Turin 2006',2014:'Sotji 2014',2018:'Pyeongchang 2018',2022:'Peking 2022',2026:'Milano Cortina 2026'}
const isCrossCountry=row=>row.season==='Winter'&&row.sport==='Cross Country Skiing'
// Exact edition, season, sport and source event identity; existing XC keys stay stable.
const replayScope=(year,season,sport,event)=>JSON.stringify([Number(year),season,sport,event])
const addReplay=(event,key,id,title,description,source,start,end,year=2026,scope={})=>{
 const {season='Winter',sport='Cross Country Skiing',...extra}=scope
 const scopeKey=replayScope(year,season,sport,event)
 if(raceReplays.has(scopeKey))throw Error('Duplicate replay scope '+scopeKey)
 raceReplays.set(scopeKey,{key:key+'-'+year,id,title,description,source,start,end,edition:editionsWithReplay[year],year,season,sport,event,...extra})
}
// Six men's 2026 replays were withdrawn 26 Dec 2026: shared Eurosport source no longer embeddable.
const women=(event,key,id,title,description,source,start,end)=>addReplay('Cross Country Skiing '+event+', Women',key+'-damer',id,title,description,source,start,end)
women('Skiathlon (20 kilometres)','skiathlon','8FziuunMtFc','Karlsson och Andersson tar guld och silver','Damernas skiathlon','Eurosport France')
women('10 kilometres (Freestyle)','10-km','I3FYYswg6Y0','Frida Karlsson vinner 10 km fristil','Damernas 10 km fristil','Olympic Games')
women('Relay (4 × 7.5 kilometres)','stafett','as099ifKXXE','Ebba Anderssons dramatiska stafettsträcka','Ett ögonblick ur damernas stafett','Olympic Games')
women('Sprint (Classical)','sprint','Sj2iofEkSog','Linn Svahn leder en svensk trippel','Damernas sprintfinal · ur OS-kanalens sammandrag','Olympic Games',283,319)
women('50 kilometres (Classical)','50-km','Sj2iofEkSog','Ebba Andersson tar guld på femmilen','Damernas 50 km · ur OS-kanalens sammandrag','Olympic Games',192,282)
women('Team Sprint (Freestyle)','sprintstafett','MyNGujgE2W4','Sundling och Dahlqvist tar OS-guld','Målgången i damernas sprintstafett','Olympic Games')
const beijing=(event,key,id,title,description,source='Olympic Games')=>addReplay('Cross Country Skiing '+event,key,id,title,description,source,undefined,undefined,2022)
beijing('Skiathlon (30 kilometres), Men','skiathlon-herrar','Isr97rqDKZk','Bolsjunov vinner herrarnas skiathlon','Höjdpunkter från herrarnas skiathlon','TNT Sports')
beijing('Sprint (Freestyle), Men','sprint-herrar','UoQNZqaWj7k','Klæbo vinner sprinten i fristil','Herrarnas sprintfinal','TNT Sports')
beijing('15 kilometres (Classical), Men','15-km-herrar','LG4Jyc4eaDk','Niskanen tar guld på 15 km','Ett klipp från herrarnas 15 km klassiskt','TNT Sports')
beijing('Relay (4 × 10 kilometres), Men','stafett-herrar','U5dWBeqvqZk','Ryska olympiska kommittén vinner stafetten','Höjdpunkter från herrarnas stafett')
beijing('Team Sprint (Classical), Men','sprintstafett-herrar','6hx9WauCg-U','Valnes och Klæbo vinner sprintstafetten','Ett klipp från herrarnas sprintstafett','TNT Sports')
beijing('50 kilometres (Freestyle), Men','50-km-herrar','44sG4MPVsQU','Bolsjunov vinner den förkortade femmilen','Höjdpunkter från herrarnas masstart')
beijing('Skiathlon (15 kilometres), Women','skiathlon-damer','cIWUz2tSmI0','Johaug tar spelens första guld','Höjdpunkter från damernas skiathlon','TNT Sports')
beijing('Sprint (Freestyle), Women','sprint-damer','ws25_0_Soqw','Sundling vinner sprintfinalen','Damernas sprintfinal i fristil','TNT Sports')
beijing('10 kilometres (Classical), Women','10-km-damer','9uc5pBIzMTU','Johaug vinner 10 km klassiskt','Höjdpunkter från damernas 10 km')
beijing('Relay (4 × 5 kilometres), Women','stafett-damer','SzWfRQXGIZ0','Damernas stafett 4 × 5 km','Höjdpunkter från damernas stafett','TNT Sports')
beijing('Team Sprint (Classical), Women','sprintstafett-damer','Mdea60qxyN4','Tyskland och Sverige gör upp om guldet','Den täta spurten i damernas sprintstafett')
beijing('30 kilometres (Freestyle), Women','30-km-damer','lEyzcgPDF9o','Johaug tar guld på tremilen','Ett klipp från damernas masstart')
const pyeongchang=(event,key,id,title,description,source='Olympic Games',start,end)=>addReplay('Cross Country Skiing '+event,key,id,title,description,source,start,end,2018)
pyeongchang("Skiathlon (30 kilometres), Men","skiathlon-herrar","HFUf3O1y9mc","Krüger kör upp sig till guld","Höjdpunkter från herrarnas skiathlon")
pyeongchang("Sprint (Classical), Men","sprint-herrar","HIkp3LIAqvs","Klæbo vinner den klassiska sprinten","Höjdpunkter från herrarnas sprint","TNT Sports")
pyeongchang("15 kilometres (Freestyle), Men","15-km-herrar","NSXhixkxAnQ","Cologna tar sitt tredje raka 15 km-guld","Höjdpunkter från herrarnas 15 km fristil","TNT Sports")
pyeongchang("Relay (4 × 10 kilometres), Men","stafett-herrar","uScq2krDyZc","Norge vinner herrarnas stafett","Höjdpunkter från 4 × 10 km")
pyeongchang("Team Sprint (Freestyle), Men","sprintstafett-herrar","FPtE7ITSeQQ","Sundby och Klæbo tar guld","Höjdpunkter från herrarnas sprintstafett")
pyeongchang("50 kilometres (Classical), Men","50-km-herrar","fW5k7_oxdrs","Niskanen vinner den klassiska femmilen","Höjdpunkter från herrarnas masstart")
pyeongchang("Skiathlon (15 kilometres), Women","skiathlon-damer","MAuOIuRVQn0","Charlotte Kalla tar OS-guld","Höjdpunkter från damernas skiathlon")
pyeongchang("Sprint (Classical), Women","sprint-damer","9fnQv4M2l90","Stina Nilsson tar OS-guld i sprint","Höjdpunkter från damernas klassiska sprint","TNT Sports")
pyeongchang("10 kilometres (Freestyle), Women","10-km-damer","fyKNX7pMXFk","Haga tar guld och Kalla silver","Höjdpunkter från damernas 10 km fristil")
pyeongchang("Relay (4 × 5 kilometres), Women","stafett-damer","EMMa6hOD46Q","Norge tar guld och Sverige silver","Höjdpunkter från damernas stafett","TNT Sports")
pyeongchang("Team Sprint (Freestyle), Women","sprintstafett-damer","H1ksZmGaRVA","USA tar guld och Sverige silver","Avgörandet i damernas sprintstafett")
pyeongchang("30 kilometres (Classical), Women","30-km-damer","BRmu6VWyg98","Bjørgen vinner tremilen","Ett minutklipp om Bjørgens historiska tremilsguld")
const sochi=(event,key,id,title,description,source='Olympic Games',start,end)=>addReplay('Cross Country Skiing '+event,key,id,title,description,source,start,end,2014)
sochi("Men's 30 km Skiathlon","skiathlon-herrar","1UMKx6bqj3k","Cologna tar guld och Hellner silver","Höjdpunkter från herrarnas skiathlon")
sochi("Men's Sprint","sprint-herrar","156xthDE5zY","Hattestad vinner sprinten i fristil","Höjdpunkter från herrarnas sprintfinal")
sochi("Men's 15 kilometres","15-km-herrar","83McKylI5uk","Cologna tar sitt andra guld i Sotji","Höjdpunkter från herrarnas 15 km klassiskt")
sochi("Men's 4 x 10 kilometres Relay","stafett-herrar","fXMDH349t-U","Sverige tar guld i herrstafetten","Höjdpunkter från herrarnas stafett")
sochi("Men's Team Sprint","sprintstafett-herrar","yMUqndbMRdA","Finland vinner herrarnas sprintstafett","Avgörandet ur OS-kanalens sammandrag","Olympic Games",148,177)
sochi("Men's 50 kilometres","50-km-herrar","fredVDoCUAU","Höjdpunkter från herrarnas femmil","Herrarnas 50 km i fristil")
sochi("Women's 15 km Skiathlon","skiathlon-damer","LVVKxWZoEVk","Bjørgen tar guld och Kalla silver","Höjdpunkter från damernas skiathlon")
sochi("Women's Sprint","sprint-damer","bJA2x6fZwzQ","Falla vinner sprinten i fristil","Höjdpunkter från damernas sprintfinal")
sochi("Women's 10 kilometres","10-km-damer","fQxtvRfmtzI","Kowalczyk tar guld och Kalla silver","Höjdpunkter från damernas 10 km klassiskt")
sochi("Women's 4 x 5 kilometres Relay","stafett-damer","q8ciTTSr5Rc","Kallas upphämtning ger Sverige guld","Höjdpunkter från damernas stafett")
sochi("Women's Team Sprint","sprintstafett-damer","5tTmtH_DBPU","Norge tar guld i damernas sprintstafett","Höjdpunkter från den klassiska sprintstafetten")
sochi("Women's 30 kilometres","30-km-damer","UUfXbuKfjsI","Bjørgen vinner damernas tremil","Höjdpunkter från damernas 30 km fristil")
const historical=(year,event,key,id,title,description,source='Olympic Games',start,end)=>addReplay('Cross Country Skiing '+event,key,id,title,description,source,start,end,year)
historical(2006,"Men's 50 kilometres",'50-km-herrar','3Cya0OT4Ug8','Giorgio Di Centa vinner femmilen','Höjdpunkter från herrarnas 50 km fristil','Eurosport Italia')
historical(2006,"Men's 4 x 10 kilometres Relay",'stafett-herrar','nUs1NMiO_sU','Italien tar guld i herrstafetten','Avgörandet ur den officiella OS-filmen','Olympic Games',4319,4583)
historical(2002,"Women's 15 kilometres",'15-km-damer','lSD44ULCjB0','Belmondos upphämtning efter stavbrottet','Avgörandet på 15 km ur den officiella OS-filmen','Olympic Games',451,663)
historical(1998,"Women's 30 kilometres",'30-km-damer','K5y0att1C28','Damernas tremil i Nagano','Höjdpunkter från damernas 30 km')
historical(1998,"Men's 50 kilometres",'50-km-herrar','aTPPc2ZS4Jc','Dæhlie vinner sitt sista OS-lopp','Höjdpunkter från herrarnas femmil')
historical(1998,"Men's 10 kilometres",'10-km-herrar','tVTnavf3QI4','Philip Boits historiska målgång','Ett ögonblick från herrarnas 10 km klassiskt')
historical(1994,"Men's 4 x 10 kilometres Relay",'stafett-herrar','v2GVe4yB0BM','Italien och Norge gör upp om stafettguldet','Spurten ur den officiella OS-filmen','Olympic Games',902,1251)
historical(1988,"Men's 30 kilometres",'30-km-herrar','6oZCTYLK0xI','Herrarnas 30 km i Calgary','Loppbilder ur den officiella OS-filmen','Olympic Games',385,475)
historical(1988,"Men's 15 kilometres",'15-km-herrar','6oZCTYLK0xI','Herrarnas 15 km i Calgary','Loppbilder ur den officiella OS-filmen','Olympic Games',510,575)
historical(1988,"Men's 4 x 10 kilometres Relay",'stafett-herrar','6oZCTYLK0xI','Starten på herrarnas stafett','Starten och de tidiga sträckorna ur den officiella OS-filmen','Olympic Games',705,805)
historical(1988,"Men's 50 kilometres",'50-km-herrar','6oZCTYLK0xI','Herrarnas femmil i Calgary','Loppbilder ur den officiella OS-filmen','Olympic Games',1370,1490)
historical(1960,"Men's 50 kilometres",'50-km-herrar','E7LHqLowjIU','Herrarnas femmil i Squaw Valley','Loppbilder ur den officiella OS-filmen','History San José',86,236)
historical(1928,"Men's 50 kilometres",'50-km-herrar','xuA0I-WF3B8','Femmilen i S:t Moritz 1928','Loppbilder ur den officiella OS-filmen The White Stadium','Florian C. Reithner / The White Stadium',1959,2560)
historical(1948,"Men's 50 kilometres",'50-km-herrar','0CWl0cnV6vQ','Mora-Nisses OS-femmil','Loppbilder från herrarnas 50 km','PeriscopeFilm II',820,972)
historical(1948,"Men's 18 kilometres",'18-km-herrar','0Xeellto4NE','Martin Lundströms OS-guld på 18 km','Loppbilder ur den italienska journalfilmen','Archivio Luce Cinecittà',34,91)
// The official Olympic Games upload was verified on the existing iPhone QA player.
addReplay("Biathlon Men's 10 kilometres Sprint",'skidskytte-sprint-herrar','bN7l1ztW-wI','Bjørndalen vinner 10 km sprint i Sotji','Höjdpunkter från herrarnas OS-sprint i skidskytte','Olympic Games',0,undefined,2014,{season:'Winter',sport:'Biathlon',athleteId:'11951',athlete:'Ole Einar Bjørndalen',language:'Engelska',duration:'3 min'})
// Official Olympic Games uploads: actual playback confirmed by Mikael on iPhone, 24 Dec 2026.
addReplay("Gymnastics Women's Team All-Around",'gymnastik-lagmangkamp-damer','Bwa5Bf656As','Kerri Strugs avgörande hopp i Atlanta','Hoppet i damernas lagmångkamp där USA tog OS-guld','Olympic Games',0,undefined,1996,{season:'Summer',sport:'Gymnastics',edition:'Atlanta 1996',athleteId:'115870',athlete:'Kerri Strug',duration:'1 min'})
addReplay("Judo Men's Open Class",'judo-oppen-klass-herrar','vhUBGcf1XII','Anton Geesink tar guld i Tokyo','Höjdpunkter från finalen i judons öppna klass','Olympic Games',0,undefined,1964,{season:'Summer',sport:'Judo',edition:'Tokyo 1964',athleteId:'39332',athlete:'Anton Geesink',duration:'3 min'})
addReplay("Athletics Women's 400 metres",'friidrott-400-m-damer','KOVhDUkmIvk','Cathy Freeman vinner 400 meter i Sydney','Australiens OS-guld på 400 meter, 49,11 sekunder','Olympic Games',0,undefined,2000,{season:'Summer',sport:'Athletics',edition:'Sydney 2000',athleteId:'36975',athlete:'Cathy Freeman',duration:'1 min'})
// Olympic Games historical competition clips with actual playback confirmed by Mikael, 24 Dec 2026.
addReplay("Ice Hockey Men's Ice Hockey",'ishockey-herrar','Mer7rlADBQg','Miracle on Ice – USA besegrar Sovjetunionen','USA vinner med 4–3 i slutrundan och tar senare OS-guld efter segern mot Finland','Olympic Games',0,undefined,1980,{season:'Winter',sport:'Ice Hockey',edition:'Lake Placid 1980',duration:'3 min'})
addReplay("Gymnastics Women's Team All-Around",'gymnastik-lagmangkamp-damer','Yi_5xbd5xdE','Nadia Comănecis första perfekta tia','Den historiska 10,0-poängen i barr under damernas lagmångkamp','Olympic Games',0,undefined,1976,{season:'Summer',sport:'Gymnastics',edition:'Montréal 1976',athleteId:'22570',athlete:'Nadia Comăneci',duration:'3 min'})
addReplay("Athletics Men's 400 metres",'friidrott-400-m-herrar','t2G8KVzTwfw','Derek Redmonds oförglömliga semifinal','Skadad under 400-meterssemifinalen tar Redmond sig mot mållinjen med stöd av sin far','Olympic Games',0,undefined,1992,{season:'Summer',sport:'Athletics',edition:'Barcelona 1992',athleteId:'99493',athlete:'Derek Redmond',duration:'3 min'})
// Seven original Olympic Games videos: Mikael confirmed actual playback on iPhone, 24 Dec 2026.
addReplay("Athletics Men's 800 metres",'friidrott-800-m-herrar','Gik85qKTyh8','David Rudishas världsrekord på 800 meter','Höjdpunkter från finalen där Rudisha tog guld med världsrekordet 1:40,91','Olympic Games',0,undefined,2012,{season:'Summer',sport:'Athletics',edition:'London 2012',athleteId:'103274',athlete:'David Rudisha',duration:'2 min'})
addReplay("Tennis Women's Singles",'tennis-singel-damer','flflusBYttk','Serena Williams tar OS-guld i singel','Höjdpunkter från damernas singelfinaler i London','Olympic Games',0,undefined,2012,{season:'Summer',sport:'Tennis',edition:'London 2012',athleteId:'130667',athlete:'Serena Williams',duration:'3 min'})
addReplay("Ice Hockey Men's Ice Hockey",'ishockey-herrar','A9vv38T521E','Tjeckien tar ishockeyguld i Nagano','OS-finalen mellan Tjeckien och Ryssland','Olympic Games',0,undefined,1998,{season:'Winter',sport:'Ice Hockey',edition:'Nagano 1998',duration:'52 min'})
addReplay("Ice Hockey Men's Ice Hockey",'ishockey-herrar','LCddweIlUaI','Sidney Crosbys avgörande guldmål','Crosbys mål i förlängningen av OS-finalen mellan Kanada och USA','Olympic Games',0,undefined,2010,{season:'Winter',sport:'Ice Hockey',edition:'Vancouver 2010',athleteId:'23930',athlete:'Sidney Crosby',duration:'34 sek'})
addReplay("Weightlifting Men's Super-Heavyweight",'tyngdlyftning-supertungvikt-herrar','lssO92BNsJc','Matthias Steiner minns sitt dramatiska OS-guld','Olympic Rewind: Steiner ser tillbaka på sitt guld i supertungvikt i Peking','Olympic Games',0,undefined,2008,{season:'Summer',sport:'Weightlifting',edition:'Peking 2008',athleteId:'114810',athlete:'Matthias Steiner',duration:'8 min'})
addReplay('Archery Team, Recurve, Women','bagskytte-lag-damer','-Mw_XY3_caQ','Sydkorea tar guld i damernas lagbågskytte','Lagfinalen i bågskytte i Paris','Olympic Games',0,undefined,2024,{season:'Summer',sport:'Archery',edition:'Paris 2024',duration:'35 min'})
addReplay('Alpine Skiing Downhill, Men','alpint-stortlopp-herrar','W6r9UpYVnpo','Herrarnas störtlopp i Milano Cortina','Hela störtloppet där Franjo von Allmen vann OS-guld','Olympic Games',0,undefined,2026,{season:'Winter',sport:'Alpine Skiing',edition:'Milano Cortina 2026',athleteId:'148617',athlete:'Franjo von Allmen',duration:'2 tim 14 min'})
// Five original uploads: Mikael confirmed actual playback on iPhone at 09:50 CET, 24 Dec 2026.
addReplay('Swimming 100 metres Freestyle, Women','simning-100-m-frisim-damer','4Rukre8uxx4','Sarah Sjöström tar OS-guld på 100 meter frisim','Sjöström vinner damernas final i Paris med 52,16 sekunder','Olympic Games',0,undefined,2024,{season:'Summer',sport:'Swimming',edition:'Paris 2024',athleteId:'140286',athlete:'Sarah Sjöström',duration:'6 min'})
addReplay('Swimming 50 metres Freestyle, Women','simning-50-m-frisim-damer','UwvnXFUcFSE','Sarah Sjöström tar OS-guld på 50 meter frisim','Sjöström vinner damernas final i Paris med 23,71 sekunder','Olympic Games',0,undefined,2024,{season:'Summer',sport:'Swimming',edition:'Paris 2024',athleteId:'140286',athlete:'Sarah Sjöström',duration:'2 min'})
addReplay('Athletics Pole Vault, Men','friidrott-stavhopp-herrar','P0HLeKJBqJk','Mondo Duplantis sätter världsrekord på 6,25 meter','OS-guldet och världsrekordhoppet i stavhopp i Paris','Olympic Games',0,undefined,2024,{season:'Summer',sport:'Athletics',edition:'Paris 2024',athleteId:'138816',athlete:'Mondo Duplantis',duration:'3 min'})
addReplay('Table Tennis Singles, Men','bordtennis-singel-herrar','tSINU_6au8s','Truls Möregårdh mot Fan Zhendong i OS-finalen','Hela herrarnas singelfinal: Fan tar guld och Möregårdh silver','Olympic Games',0,undefined,2024,{season:'Summer',sport:'Table Tennis',edition:'Paris 2024',athleteId:'146994',athlete:'Truls Möregårdh',duration:'1 tim'})
addReplay('Swimming 4 × 100 metres Medley Relay, Mixed','simning-medleystafett-mixed','yq07qk27LbA','Storbritannien tar guld i mixed medleystafett','Storbritanniens OS-guld på 4 × 100 meter mixed medley i Tokyo, 3:37,58','Team GB',0,undefined,2020,{season:'Summer',sport:'Swimming',edition:'Tokyo 2020',duration:'2 min 28 sek'})
// Verified original historical story; Mikael confirmed actual playback 11:53 CET, 24 Dec 2026.
addReplay("Athletics Men's 1,500 metres",'friidrott-1500-m-herrar','vW3NKCy3BMQ','Josy Barthels sensationella OS-guld på 1 500 meter','En historisk återblick ur Olympic Games On The Record om Luxemburgs guld i Helsingfors 1952','Olympic Games',0,undefined,1952,{season:'Summer',sport:'Athletics',edition:'Helsingfors 1952',athleteId:'8267',athlete:'Josy Barthel'})
// Mikael verified these four exact uploads in production QA, 24 Dec 2026 18:27 CET.
addReplay("Tennis Men's Singles",'tennis-singel-herrar','pQQrifqFycc','Andy Murray besegrar Roger Federer i OS-finalen','Höjdpunkter från herrarnas singel i London 2012, Murray vinner finalen med 6–2, 6–1, 6–4','Olympic Games',0,undefined,2012,{season:'Summer',sport:'Tennis',edition:'London 2012',athleteId:'83558',athlete:'Andy Murray'})
addReplay("Athletics Men's 10,000 metres",'friidrott-10000-m-herrar','qINaVe0oyx0','Emil Zátopeks dubbla banguld i Helsingfors','Historisk återblick på Zátopeks OS-guld på 5 000 meter (14:06,6) och 10 000 meter (29:17,0)','Olympic Games',0,undefined,1952,{season:'Summer',sport:'Athletics',edition:'Helsingfors 1952',athleteId:'134080',athlete:'Emil Zátopek'})
addReplay("Weightlifting Men's Featherweight",'tyngdlyftning-fjadervikt-herrar','jKsT-zG-w0k','Naim Süleymanoğlus världsrekord i Seoul','Guld och världsrekord i fjädervikt, 342,5 kg totalt','Olympic Games',0,undefined,1988,{season:'Summer',sport:'Weightlifting',edition:'Seoul 1988',athleteId:'116336',athlete:'Naim Süleymanoğlu'})
addReplay("Alpine Skiing Women's Downhill",'alpint-stortlopp-damer','FAHmZxySlDo','Tina Maze och Dominique Gisin delar OS-guldet i störtlopp','Höjdpunkter från damernas störtlopp i Sotji: båda åkarna vinner guld på 1:41,57','Olympic Games',0,undefined,2014,{season:'Winter',sport:'Alpine Skiing',edition:'Sotji 2014'})
// Mikael verified these exact embeds on 24 Dec 2026 19:55 CET.
addReplay("Bobsleigh Men's Two",'bob-tvåmans-herrar','-E-6AJ5mvKE','Tony Nash och Robin Dixon tar OS-guld i tvåmansbob','Historiska tävlingsbilder från Innsbruck 1964. Storbritannien vinner på 4:21,90.','British Pathé',0,undefined,1964,{season:'Winter',sport:'Bobsleigh',edition:'Innsbruck 1964'})
addReplay("Alpine Skiing Men's Slalom",'alpint-slalom-herrar','q_3q0Cj2nkM','Alberto Tombas dubbla OS-guld i Calgary','Höjdpunkter från den olympiska debuten 1988, då Tomba vann både slalom (1:39,47) och storslalom (2:06,37).','Olympic Games',0,undefined,1988,{season:'Winter',sport:'Alpine Skiing',edition:'Calgary 1988',athleteId:'120913',athlete:'Alberto Tomba'})
// Mikael confirmed actual playback of both exact uploads 25 Dec 2026 05:28 CET.
addReplay("Freestyle Skiing Men's Moguls",'puckelpist-herrar','_9OWCw919tg','Edgar Grospiron tar OS-guld i puckelpist','Höjdpunkter från herrarnas puckelpist i Albertville 1992.','Olympic Games',0,undefined,1992,{season:'Winter',sport:'Freestyle Skiing',edition:'Albertville 1992',athleteId:'43174',athlete:'Edgar Grospiron'})
addReplay("Athletics Men's 10,000 metres",'friidrott-10000-m-herrar','mglwnEG86Xs','Lasse Viréns OS-guld på 10 000 meter','Höjdpunkter från herrarnas 10 000 meter i München 1972.','Olympic Games',0,undefined,1972,{season:'Summer',sport:'Athletics',edition:'München 1972',athleteId:'126777',athlete:'Lasse Virén'})
// Mikael confirmed actual playback of all twelve exact uploads 25 Dec 2026 05:56 CET.
addReplay("Athletics Men's Marathon","friidrott-maraton-herrar","4nwKqihvCPA","Abebe Bikila tar maratonguld barfota i Rom","Historiska tävlingsbilder från maratonloppet i Rom 1960.","Olympic Games",0,undefined,1960,{"season": "Summer", "sport": "Athletics", "edition": "Rom 1960", "athleteId": "11467", "athlete": "Abebe Bikila"})
addReplay("Athletics Women's 800 metres","friidrott-800-m-damer","pfUkaWH1Dno","Kelly Holmes tar OS-guld på 800 meter","Höjdpunkter från damernas 800 meter i Aten 2004.","Olympic Games",0,undefined,2004,{"season": "Summer", "sport": "Athletics", "edition": "Aten 2004", "athleteId": "49498", "athlete": "Kelly Holmes"})
addReplay("Athletics Men's 400 metres","friidrott-400-m-herrar","6n14GVVWKB0","Wayde van Niekerk tar OS-guld på världsrekordtid","Världsrekordloppet i herrarnas 400 meter i Rio 2016.","Olympic Games",0,undefined,2016,{"season": "Summer", "sport": "Athletics", "edition": "Rio 2016", "athleteId": "124804", "athlete": "Wayde van Niekerk"})
addReplay("Athletics Women's Heptathlon","friidrott-sjukamp-damer","G-rEnjNWnMg","Jessica Ennis tar OS-guld i sjukamp","Höjdpunkter från Jessica Ennis OS-guld i sjukamp i London 2012.","Olympic Games",0,undefined,2012,{"season": "Summer", "sport": "Athletics", "edition": "London 2012", "athleteId": "32710", "athlete": "Jessica Ennis-Hill"})
addReplay("Tennis Women's Singles","tennis-singel-damer","zFCpLsC82Nc","Monica Puig tar Puerto Ricos första OS-guld","Höjdpunkter från damernas singel i Rio 2016, där Monica Puig vann finalen.","Olympic Games",0,undefined,2016,{"season": "Summer", "sport": "Tennis", "edition": "Rio 2016", "athleteId": "97449", "athlete": "Monica Puig"})
addReplay("Athletics Men's 100 metres","friidrott-100-m-herrar","QXE6wtvT4sY","Jesse Owens tar OS-guld på 100 meter","Historiska tävlingsbilder från herrarnas 100 meter i Berlin 1936.","Olympic Games",0,undefined,1936,{"season": "Summer", "sport": "Athletics", "edition": "Berlin 1936", "athleteId": "90226", "athlete": "Jesse Owens"})
// Mikael confirmed actual playback of these exact videos in iPhone QA 25 Dec 2026 17:57 CET.
addReplay("Athletics Men's 1,500 metres","friidrott-1500-m-herrar","kYzvUhVS-iw","Kip Keino tar OS-guld på 1 500 meter","Höjdpunkter från herrarnas OS-final där Kip Keino vann på 3:34,9.","Olympic Games",0,undefined,1968,{"season":"Summer","sport":"Athletics","edition":"Mexico City 1968","athleteId":"58429","athlete":"Kip Keino","duration":"2 min 10 sek"})
addReplay("Swimming Men's 200 metres Butterfly","simning-200-m-fjaril-herrar","IF3kIvu7PZM","Mark Spitz tar OS-guld på 200 meter fjäril","Hela finalen på herrarnas 200 meter fjäril, där Spitz vann på 2:00,70.","Olympic Games",0,undefined,1972,{"season":"Summer","sport":"Swimming","edition":"München 1972","athleteId":"113912","athlete":"Mark Spitz","duration":"13 min 32 sek"})
addReplay("Athletics Women's Pole Vault","friidrott-stavhopp-damer","GVdOB4nA7eI","Jelena Isinbajeva tar OS-guld i stavhopp","Höjdpunkter från damernas stavhopp i Aten, där Isinbajeva vann med världsrekordet 4,91 meter.","Olympic Games",0,undefined,2004,{"season":"Summer","sport":"Athletics","edition":"Aten 2004","athleteId":"52554","athlete":"Jelena Isinbajeva","duration":"3 min 10 sek"})
addReplay("Gymnastics Men's Individual All-Around","gymnastik-individuell-mangkamp-herrar","eeNy8Yn5MLI","Kōhei Uchimura tar OS-guld i individuell mångkamp","Höjdpunkter från herrarnas individuella mångkamp i London, som Uchimura vann med 92,690 poäng.","Olympics Gymnastics",0,undefined,2012,{"season":"Summer","sport":"Gymnastics","edition":"London 2012","athleteId":"123056","athlete":"Kōhei Uchimura","duration":"6 min 59 sek"})
// Mikael confirmed these exact uploads in iPhone QA 25 Dec 2026 18:00–18:03 CET.
addReplay("Athletics Women's 10,000 metres","friidrott-10000-m-damer","qwPVaHzxnm4","Derartu Tulu tar OS-guld på 10 000 meter","Höjdpunkter från damernas final i Barcelona där Tulu vann på 31:06,02.","Olympic Games",0,undefined,1992,{"season":"Summer","sport":"Athletics","edition":"Barcelona 1992","athleteId":"122584","athlete":"Derartu Tulu","duration":"3 min 11 sek"})
addReplay("Athletics Men's 1,500 metres","friidrott-1500-m-herrar","YTF-dde9j_o","Hicham El Guerrouj tar OS-guld på 1 500 meter","Finalen i Aten där El Guerrouj vann på 3:34,18 före Bernard Lagat.","Olympic Games",0,undefined,2004,{"season":"Summer","sport":"Athletics","edition":"Aten 2004","athleteId":"31890","athlete":"Hicham El Guerrouj"})
addReplay("Badminton Men's Singles","badminton-singel-herrar","gXSGuj2Jnzg","Alan Budikusuma tar OS-guld mot Ardy Wiranata","Hela den helindonesiska herrfinalen i badminton från Barcelona 1992.","Olympic Games",0,undefined,1992,{"season":"Summer","sport":"Badminton","edition":"Barcelona 1992","athleteId":"16152","athlete":"Alan Budikusuma"})
addReplay("Swimming Men's 200 metres Butterfly","simning-200-m-fjaril-herrar","LGMoYB8ORYo","Chad le Clos besegrar Michael Phelps på 200 meter fjäril","Herrarnas final i London, där le Clos vann på 1:52,96, fem hundradelar före Phelps.","Olympic Games",0,undefined,2012,{"season":"Summer","sport":"Swimming","edition":"London 2012","athleteId":"67496","athlete":"Chad le Clos"})
addReplay("Short Track Speed Skating Men's 5,000 metres Relay","shorttrack-5000-m-stafett-herrar","FLjTNnaBHr8","Italien tar OS-guld i herrarnas shorttrackstafett","Höjdpunkter från 5 000 meter stafett i Lillehammer 1994, där Italien vann på 7:11,74.","Olympic Games",0,undefined,1994,{"season":"Winter","sport":"Short Track Speed Skating","edition":"Lillehammer 1994"})
// Mikael confirmed these exact uploads in iPhone QA 25 Dec 2026 19:32 CET.
addReplay("Diving Men's Springboard","simhopp-svikt-herrar","qP20D5vQsmM","Greg Louganis kommer tillbaka och tar OS-guld i svikthopp","Historiska höjdpunkter från herrarnas svikthopp på 3 meter i Seoul, där Louganis vann med 730,80 poäng.","Olympic Games",0,undefined,1988,{"season":"Summer","sport":"Diving","edition":"Seoul 1988","athleteId":"71665","athlete":"Greg Louganis"})
addReplay("Athletics Women's 100 metres","friidrott-100-m-damer","MlWPWTkP5Ug","Marjorie Jackson tar OS-guld på 100 meter","Höjdpunkter från damernas 100 meter i Helsingfors 1952 där Jackson vann på 11,5 sekunder.","Olympic Games",0,undefined,1952,{"season":"Summer","sport":"Athletics","edition":"Helsingfors 1952","athleteId":"53136","athlete":"Marjorie Jackson"})
addReplay("Figure Skating Women's Singles","konstakning-singel-damer","fOIqIXNbOoM","Tara Lipinski tar OS-guld i konståkning","Historiska tävlingsbilder från damernas singel i Nagano 1998, där 15-åriga Tara Lipinski vann.","Olympic Games",0,undefined,1998,{"season":"Winter","sport":"Figure Skating","edition":"Nagano 1998","athleteId":"70400","athlete":"Tara Lipinski"})
addReplay("Athletics Men's 5,000 metres","friidrott-5000-m-herrar","TARoxICJUPE","Emil Zátopek tar OS-guld på 5 000 meter","Historiska tävlingsbilder från herrarnas 5 000 meter i Helsingfors, där Zátopek vann på 14:06,6.","Olympic Games",0,undefined,1952,{"season":"Summer","sport":"Athletics","edition":"Helsingfors 1952","athleteId":"134080","athlete":"Emil Zátopek"})
// Mikael confirmed actual playback of exact originals at 18:30:50 CET, 26 Dec 2026.
addReplay("Luge Men's Singles","rodel-singel-herrar","YBYtfiG_NXI","Georg Hackl tar sitt första OS-guld","Olympic Games blickar tillbaka på Hackls första OS-guld i herrarnas rodel i Albertville 1992.","Olympic Games",0,undefined,1992,{"season":"Winter","sport":"Luge","edition":"Albertville 1992","athleteId":"44574","athlete":"Georg Hackl"})
addReplay("Figure Skating Women's Singles","konstakning-singel-damer","WAyJJgWcszk","Peggy Fleming tar OS-guld i konståkning","Olympic Games berättar om Peggy Flemings guld i damernas konståkning i Grenoble 1968.","Olympic Games",0,undefined,1968,{"season":"Winter","sport":"Figure Skating","edition":"Grenoble 1968","athleteId":"35785","athlete":"Peggy Fleming"})
addReplay("Volleyball Women's Volleyball","volleyboll-damer","coM7vkwh3js","Japan tar damernas första OS-guld i volleyboll","Historiska höjdpunkter från Japans seger vid den första olympiska damturneringen i volleyboll i Tokyo 1964.","Olympic Games",0,undefined,1964,{"season":"Summer","sport":"Volleyball","edition":"Tokyo 1964"})
// Mikael confirmed eleven of twelve exact Olympic Games shooting uploads in QA, 28 Dec 2026 12:50:49 CET; clip 11 excluded after owner correction 12:52:01 CET.
addReplay("Shooting Men's Skeet","skytte-skeet-herrar","QsVI7rezz18","Marcus Svensson tar OS-silver i skeet","Hela herrarnas skeetfinal i Rio 2016, där Gabriele Rossetti vann guld och Marcus Svensson silver.","Olympic Games",0,undefined,2016,{"season":"Summer","sport":"Shooting","edition":"Rio 2016","athleteId":"116968","athlete":"Marcus Svensson"})
addReplay("Shooting Men's Free Pistol, 50 metres","skytte-fripistol-50-m-herrar","_dw9t4z36dM","Jin Jong-oh tar sitt tredje raka OS-guld på 50 m fripistol","Olympic Games visar kval och final i herrarnas fripistol i Rio 2016.","Olympic Games",0,undefined,2016,{"season":"Summer","sport":"Shooting","edition":"Rio 2016","athleteId":"54882","athlete":"Jin Jong-oh"})
addReplay("Shooting Men's Skeet","skytte-skeet-herrar","NSxCn5Zia7k","Vincent Hancock och Anders Golding i skeetfinalen","Hela herrarnas skeetfinal i London 2012, där Vincent Hancock tog guld och Anders Golding silver för Danmark.","Olympic Games",0,undefined,2012,{"season":"Summer","sport":"Shooting","edition":"London 2012","athleteId":"41120","athlete":"Anders Golding"})
addReplay("Shooting Women's Skeet","skytte-skeet-damer","vxmzpuO5rK0","Kim Rhode tar OS-guld i skeet","Hela damernas skeetfinal i London 2012.","Olympic Games",0,undefined,2012,{"season":"Summer","sport":"Shooting","edition":"London 2012","athleteId":"100315","athlete":"Kim Rhode"})
addReplay("Shooting Women's Air Rifle, 10 metres","skytte-luftgevar-10-m-damer","pIO4lU-sMts","Yi Siling tar OS-guld i 10 m luftgevär","Hela damernas final i London 2012, där Yi Siling vann det första guldet vid spelen.","Olympic Games",0,undefined,2012,{"season":"Summer","sport":"Shooting","edition":"London 2012","athleteId":"132957","athlete":"Yi Siling"})
addReplay("Shooting Men's Double Trap","skytte-dubbeltrap-herrar","Qdckqd_SLL0","Ahmed bin Hasher Al-Maktoum tar OS-guld i dubbeltrap","Höjdpunkter från herrarnas dubbeltrap i Aten 2004, då Förenade arabemiraten tog sitt första olympiska guld.","Olympic Games",0,undefined,2004,{"season":"Summer","sport":"Shooting","edition":"Aten 2004","athleteId":"2025","athlete":"Ahmed bin Hasher Al-Maktoum"})
addReplay("Shooting Men's Double Trap","skytte-dubbeltrap-herrar","BuiVFwhrV2c","Håkan Dahlby tar OS-silver i dubbeltrap","Hela herrarnas dubbeltrapfinal i London 2012, där Peter Wilson tog guld och Håkan Dahlby silver.","Olympic Games",0,undefined,2012,{"season":"Summer","sport":"Shooting","edition":"London 2012","athleteId":"24860","athlete":"Håkan Dahlby"})
addReplay("Shooting Men's Trap","skytte-trap-herrar","eePghcx_OIg","Giovanni Cernogoraz tar OS-guld i trap","Hela herrarnas trapfinal i London 2012.","Olympic Games",0,undefined,2012,{"season":"Summer","sport":"Shooting","edition":"London 2012","athleteId":"19407","athlete":"Giovanni Cernogoraz"})
addReplay("Shooting Women's Trap","skytte-trap-damer","Gob6Yv_SSAY","Jessica Rossi tar OS-guld i trap","Hela damernas trapfinal i London 2012.","Olympic Games",0,undefined,2012,{"season":"Summer","sport":"Shooting","edition":"London 2012","athleteId":"102758","athlete":"Jessica Rossi"})
addReplay("Shooting Men's Air Pistol, 10 metres","skytte-luftpistol-10-m-herrar","lqxXA6iQqpg","Jin Jong-oh tar OS-guld i 10 m luftpistol","Herrarnas final i luftpistol i London 2012.","Olympic Games",0,undefined,2012,{"season":"Summer","sport":"Shooting","edition":"London 2012","athleteId":"54882","athlete":"Jin Jong-oh"})
addReplay("Shooting Women's Air Rifle, 10 metres","skytte-luftgevar-10-m-damer","XRApM4lQ8pg","Kateřina Emmons tar OS-guld i 10 m luftgevär","Höjdpunkter från damernas luftgevär i Peking 2008, där Kateřina Emmons vann guld för Tjeckien.","Olympic Games",0,undefined,2008,{"season":"Summer","sport":"Shooting","edition":"Peking 2008","athleteId":"65144","athlete":"Kateřina Emmons"})
// Mikael confirmed exact 200m freestyle replay playing 28 Dec 2026 12:55:13 CET.
addReplay("Swimming Men's 200 metres Freestyle","simning-200-m-frisim-herrar","8U3jaoaQI3c","Mark Spitz tar OS-guld på 200 meter frisim","Hela herrarnas 200 meter frisim i München 1972, där Spitz vann på 1:52,78.","Olympics Aquatics",0,undefined,1972,{"season":"Summer","sport":"Swimming","edition":"München 1972","athleteId":"113912","athlete":"Mark Spitz"})
// 20 official Olympic uploads; Mikael confirmed actual playback 1 Jan 2027, 20:43 CET (all exact numbered QA links).
addReplay("Curling Team, Women","curling-lag-damer","uzE50spsOoQ","Sverige möter Sydkorea i damernas curlingfinal","Hela guldfinalen i Pyeongchang 2018.","Olympic Games",0,undefined,2018,{"season":"Winter","sport":"Curling","edition":"Pyeongchang 2018"})
addReplay("Speed Skating 10,000 metres, Men","skridsko-10000m-herrar","qJz7IylFSq8","Nils van der Poels OS-guld på 10 000 meter","Nils van der Poels lopp i Peking 2022, där han vann guld på världsrekordtid. Spelaren startar vid hans åkning.","Olympic Games",5150,undefined,2022,{"season":"Winter","sport":"Speed Skating","edition":"Peking 2022"})
addReplay("Ski Jumping Normal Hill, Individual, Women","backhoppning-normalbacke-damer","P8wl36XJlxg","Maren Lundby tar OS-guld i backhoppning","Höjdpunkter från damernas normalbacke i Pyeongchang 2018.","Olympic Games",0,undefined,2018,{"season":"Winter","sport":"Ski Jumping","edition":"Pyeongchang 2018"})
addReplay("Nordic Combined Men's Team","nordisk-kombination-lag","gkpzP7w3nCo","Norge tar OS-guld i nordisk kombination","Höjdpunkter från lagets stora backe och 4 × 5 km i Sotji 2014.","Olympic Games",0,undefined,2014,{"season":"Winter","sport":"Nordic Combined","edition":"Sotji 2014"})
addReplay("Snowboarding Halfpipe, Men","snowboard-halfpipe-herrar","he03dVkhLTM","Shaun White tar OS-guld i halfpipe på sitt sista åk","Höjdpunkter från herrarnas halfpipe i Pyeongchang 2018.","Olympic Games",0,undefined,2018,{"season":"Winter","sport":"Snowboarding","edition":"Pyeongchang 2018"})
addReplay("Skeleton Skeleton, Women","skeleton-damer","6rtShh2tjCM","Damernas final i skeleton","Hela finalåket i Pyeongchang 2018, där Lizzy Yarnold vann guld.","Olympic Games",0,undefined,2018,{"season":"Winter","sport":"Skeleton","edition":"Pyeongchang 2018"})
addReplay("Basketball Basketball, Men","basket-herrar","uJs693eNfuQ","USA möter Frankrike i herrarnas basketfinal","Hela guldfinalen i Paris 2024.","Olympic Games",0,undefined,2024,{"season":"Summer","sport":"Basketball","edition":"Paris 2024"})
addReplay("Baseball Baseball, Men","baseboll-herrar","dDszxsfQGSg","Japan möter USA i basebollfinalen","Hela guldfinalen i Tokyo 2020.","Olympic Games",0,undefined,2020,{"season":"Summer","sport":"Baseball","edition":"Tokyo 2020"})
addReplay("Softball Softball, Women","softboll-damer","k_-aNFeYPuc","Japan möter USA i damernas softbollfinal","Hela guldfinalen i Tokyo 2020.","Olympic Games",0,undefined,2020,{"season":"Summer","sport":"Softball","edition":"Tokyo 2020"})
addReplay("Skateboarding Street, Men","skateboard-street-herrar","lnGvPESpmjY","Herrarnas final i skateboard street","Hela finalen i Paris 2024, där Yuto Horigome tog guld.","Olympics Skateboarding",0,undefined,2024,{"season":"Summer","sport":"Skateboarding","edition":"Paris 2024"})
addReplay("Rugby Sevens Men's Rugby Sevens","rugby-sevens-herrar","EEbjBodEddw","Fiji möter Storbritannien i rugbyfinalen","Herrarnas guldfinal i sjumannarugby i Rio 2016.","Olympic Games",0,undefined,2016,{"season":"Summer","sport":"Rugby Sevens","edition":"Rio 2016"})
addReplay("Hockey Men's Hockey","landhockey-herrar","kfDKRzVHTqQ","Argentina möter Belgien i herrarnas landhockeyfinal","Herrarnas guldfinal i Rio 2016.","Olympic Games",0,undefined,2016,{"season":"Summer","sport":"Hockey","edition":"Rio 2016"})
addReplay("Wrestling Super-Heavyweight, Greco-Roman (≤130 kg), Men","brottning-130kg-herrar","HUZV9nDlNgA","Mijaín López vinner sitt femte raka OS-guld","Guldfinalen i grekisk-romersk brottning, 130 kg, i Paris 2024.","Olympic Games",0,undefined,2024,{"season":"Summer","sport":"Wrestling","edition":"Paris 2024"})
addReplay("Fencing Men's epee, Team","faktning-varja-lag-herrar","aa1GtKVfCG4","Frankrike tar OS-guld i värja, lag","Herrarnas lagtävling i värja i Rio 2016.","Olympic Games",0,undefined,2016,{"season":"Summer","sport":"Fencing","edition":"Rio 2016"})
addReplay("Water Polo Water Polo, Women","vattenpolo-damer","LWZePVUWfwk","USA möter Spanien i damernas vattenpolofinal","Hela guldfinalen i Tokyo 2020.","Olympics Aquatics",0,undefined,2020,{"season":"Summer","sport":"Water Polo","edition":"Tokyo 2020"})
addReplay("Taekwondo Men's Flyweight","taekwondo-flugvikt-herrar","tHeoxZ_RH14","Zhao Shuai tar OS-guld i taekwondo","Herrarnas final i flugvikt i Rio 2016.","Olympic Games",0,undefined,2016,{"season":"Summer","sport":"Taekwondo","edition":"Rio 2016"})
addReplay("Cycling Men's BMX","cykling-bmx-herrar","vrPEfe3IyRY","Connor Fields tar OS-guld i BMX","Herrarnas BMX-tävling i Rio 2016.","Olympic Games",0,undefined,2016,{"season":"Summer","sport":"Cycling","edition":"Rio 2016"})
addReplay("Rowing Women's Coxed Eights","rodd-atta-damer","paRQ7IgYLhk","Damernas final i rodd – åtta med styrman","Hela finalen i Rio 2016.","Olympic Games",0,undefined,2016,{"season":"Summer","sport":"Rowing","edition":"Rio 2016"})
addReplay("Canoe Sprint Canoe Singles (C1), 1,000 metres, Men","kanot-c1-1000m-herrar","QhoLtKXHmAA","Herrarnas final i kanot C1, 1 000 meter","Hela sprintfinalen i Tokyo 2020.","Olympic Games",0,undefined,2020,{"season":"Summer","sport":"Canoeing","edition":"Tokyo 2020"})
addReplay("Football Men's Football","fotboll-herrar","kn5uevla61U","Brasilien möter Tyskland i herrarnas fotbollsfinal","Hela guldfinalen i Rio 2016.","Olympic Games",0,undefined,2016,{"season":"Summer","sport":"Football","edition":"Rio 2016"})
// 11 more official Olympic uploads; Mikael confirmed actual playback 1 Jan 2027, 20:50 CET (all exact numbered QA links).
addReplay("Handball Men's Handball","handboll-herrar","RtFuCFaYT7I","Sverige möter Frankrike i herrarnas handbollsfinal","Hela guldfinalen i London 2012, där Sverige tog silver.","Olympic Games",0,undefined,2012,{"season":"Summer","sport":"Handball","edition":"London 2012"})
addReplay("Equestrian Jumping Team, Open","ridsport-laghoppning","Cf0gahRcnfw","Sverige tar OS-guld i laghoppning","Höjdpunkter från den svenska lagsegern i Tokyo 2020.","FEI",0,undefined,2020,{"season":"Summer","sport":"Equestrianism","edition":"Tokyo 2020"})
addReplay("Boxing Women's Flyweight","boxning-flugvikt-damer","jIc0JudpiUE","Nicola Adams tar historiens första OS-guld i damboxning","Höjdpunkter från Adams väg till guldet i flugvikt i London 2012.","Olympic Games",0,undefined,2012,{"season":"Summer","sport":"Boxing","edition":"London 2012"})
addReplay("Golf Individual, Men","golf-herrar","oADI5M6Rqto","Scottie Scheffler tar OS-guld i golf","Höjdpunkter från herrarnas individuella tävling i Paris 2024.","Olympic Games",0,undefined,2024,{"season":"Summer","sport":"Golf","edition":"Paris 2024"})
addReplay("Modern Pentathlon Women's Individual","modern-femkamp-damer","oytMbzI-8t8","Chloe Esposito tar OS-guld i modern femkamp","Höjdpunkter från damernas tävling i Rio 2016, där Esposito satte olympiskt rekord.","Olympic Games",0,undefined,2016,{"season":"Summer","sport":"Modern Pentathlon","edition":"Rio 2016"})
addReplay("Sailing Men's Windsurfer","segling-vindsurfing-herrar","hmafoMOBWkU","Herrarnas vindsurfing – medaljracet","Medaljracet i Rio 2016, där Dorian van Rijsselberghe vann guld.","Olympic Games",0,undefined,2016,{"season":"Summer","sport":"Sailing","edition":"Rio 2016"})
addReplay("Ski Mountaineering Relay, Mixed","skidalpinism-mixedstafett","-dhsJhG5PR8","Mixedstafetten i skidalpinism","Hela tävlingen i Milano Cortina 2026, där Frankrike vann guld.","Olympic Games",0,undefined,2026,{"season":"Winter","sport":"Ski Mountaineering","edition":"Milano Cortina 2026"})
addReplay("Karate Kumite (≤61 kilograms), Women","karate-kumite-61kg-damer","9T_4hezJdPw","Damernas final i karate, kumite 61 kg","Finalen i Tokyo 2020, där Jovana Preković vann guld.","TNT Sports",0,undefined,2020,{"season":"Summer","sport":"Karate","edition":"Tokyo 2020"})
addReplay("Triathlon Men's Olympic Distance","triathlon-herrar","YM-D8z5cVFM","Bröderna Brownlee tar guld och silver i triathlon","Höjdpunkter från herrarnas triathlon i Rio 2016.","Olympic Games",0,undefined,2016,{"season":"Summer","sport":"Triathlon","edition":"Rio 2016"})
addReplay("Sport Climbing Combined, Women","sportklattring-damer","khb7pSEUedc","Janja Garnbret tar OS-guld i sportklättring","Damernas kombinerade tävling vid Tokyo 2020.","Olympic Games",0,undefined,2020,{"season":"Summer","sport":"Sport Climbing","edition":"Tokyo 2020"})
addReplay("Surfing Shortboard, Men","surfing-herrar","O_VSmuh3a2g","Kauli Vaast tar OS-guld i surfing","Höjdpunkter från herrarnas final vid Paris 2024.","Olympics Surfing",0,undefined,2024,{"season":"Summer","sport":"Surfing","edition":"Paris 2024"})
export function listRaceReplays(){return [...raceReplays.values()].map(clip=>({...clip,kind:'clip'}))}
export const getReplay=row=>raceReplays.get(replayScope(row.year,row.season,row.sport,row.event))

let playerAPI
function loadPlayerAPI(){
 if(globalThis.YT?.Player)return Promise.resolve(globalThis.YT)
 if(!playerAPI)playerAPI=new Promise((resolve,reject)=>{
   const script=document.createElement('script')
   script.src='https://www.youtube.com/iframe_api'
   const finish=err=>{
     clearInterval(interval);clearTimeout(timeout)
     if(err){script.remove();playerAPI=null;reject(err)}else resolve(globalThis.YT)
   }
   const interval=setInterval(()=>{if(globalThis.YT?.Player)finish()},80)
   const timeout=setTimeout(()=>finish(Error('Spelaren svarar inte')),9000)
   script.addEventListener('error',()=>finish(Error('Spelaren kunde inte laddas')),{once:true})
   document.head.append(script)
 })
 return playerAPI
}

const country={NOR:'Norge',SWE:'Sverige',GER:'Tyskland',FIN:'Finland',ROC:'ROC',OAR:'OAR'}
const css=`
:host{display:block;color:#091c33;font:16px/1.45 Arial,sans-serif;--pad:max(3vw,(100vw - 1300px)/2);--blue:#004ead}
:host([hidden]),[hidden]{display:none!important}
*{box-sizing:border-box}
button,select{cursor:pointer;color:inherit;font:inherit;background:none;padding:0;border:0;min-height:44px}
button:focus-visible,select:focus-visible,summary:focus-visible{outline:3px solid #1485ef;outline-offset:3px}
.hero{background:#071d38;color:white;position:relative;isolation:isolate;overflow:hidden;padding:clamp(24px,3vw,48px) var(--pad) 24px}
.hero img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;object-position:70% 37%;z-index:-3}
.hero:before{content:'';position:absolute;inset:0;background:linear-gradient(90deg,#03152dfc 0%,#051931c9 32%,#06172e0a 85%),linear-gradient(0deg,#001126c9,transparent 65%);z-index:-2}
h1,.mark{font:clamp(60px,8.5vw,120px)/.95 OSDisplay,Impact,sans-serif;transform:skew(-4deg);letter-spacing:-.02em;margin:0;text-transform:uppercase;width:fit-content}
.mark{font-size:clamp(35px,4.4vw,63px);color:#ffda67;font-variant-numeric:tabular-nums;display:block;margin:6px 0}
#feature{text-align:left;display:block;margin-top:clamp(22px,3vw,48px);max-width:68%}
#feature:hover .winner{text-decoration:underline;text-underline-offset:4px}
.winner{font-size:clamp(16px,1.8vw,23px);font-weight:bold;display:block}
.caption{font-size:clamp(13px,1.3vw,16px);color:#eef5ff}
.tools{position:absolute;right:var(--pad);bottom:24px;display:grid;grid-template-columns:44px 44px;gap:8px}
.tools small{grid-column:span 2;text-align:center;font-size:11px;text-shadow:0 1px 3px #000}
.tools button{font-size:26px;border:1px solid #ffffffac;border-radius:50%;background:#04172e9c}
.tools button:hover{background:#004ead}
.wrap{padding:24px var(--pad) 65px}
.filters{display:grid;grid-template-columns:1fr 1fr .75fr auto;gap:14px;align-items:end}
label{font-weight:bold;font-size:14px}
select{margin-top:5px;width:100%;font-size:16px;font-weight:500;display:block;background:white;padding:0 10px;border:1px solid #b9c9d9;border-radius:5px;min-width:0;height:48px}
label{min-width:0}
#reset,#back,#more{color:var(--blue);font-weight:700}
#reset{padding:0 12px}
#reset:disabled{color:#697a8c;cursor:default}
.totals{display:flex;align-items:baseline;gap:12px;flex-wrap:wrap;margin:25px 0 14px}
h2{font-size:clamp(26px,3vw,38px);letter-spacing:-.045em;margin:0}
#counts,.meta,.note{color:#50637a;font-size:14px}
#list{border-top:2px solid #0a233e}
.entry{border-bottom:1px solid #d5dee7}
.open{display:grid;grid-template-columns:1fr 1.65fr 1.2fr .65fr 24px;align-items:center;width:100%;text-align:left;gap:16px;padding:17px 6px}
.open:hover,.open[aria-expanded=true]{background:#f1f6fc}
.open strong{font-size:clamp(16px,1.5vw,20px);line-height:1.25;display:block;letter-spacing:-.02em}
.open .meta{display:block;margin-top:3px}
.open .time{text-align:right;font-size:18px;font-weight:700;font-variant-numeric:tabular-nums}
.open .champ{font-size:15px;overflow-wrap:anywhere}
.open .champ:before{content:'';display:inline-block;background:#d9a328;border-radius:100%;width:9px;height:9px;margin-right:8px}
.open .plus{font-size:24px;color:var(--blue);text-align:center}
.panel{padding:4px 10px 24px;overflow-wrap:anywhere}
.panel h3{margin:16px 0 5px}
.replay{max-width:620px;margin:12px 0 18px;border:1px solid #cad9e8;border-radius:12px;background:#f4f8fd;overflow:hidden}
.panel .replay-toggle{display:flex;width:100%;align-items:center;gap:12px;padding:13px 15px;color:#0b2949;text-align:left;background:transparent}
.panel .replay-toggle:hover{background:#e8f1fb;text-decoration:none}
.panel .replay-toggle:focus-visible{outline-offset:-4px}
.replay-icon{display:grid;place-items:center;flex:0 0 38px;height:38px;border-radius:50%;background:#004ead;color:white}
.replay-icon::before{content:'';border-block:6px solid transparent;border-left:9px solid white;margin-left:2px}
.replay-toggle[aria-expanded=true] .replay-icon::before{content:'×';border:0;margin:0;font:24px/1 Arial,sans-serif}
.replay-copy{min-width:0;flex:1}
.replay-kicker,.replay-caption{display:block;color:#4b617a;font-size:12px;font-weight:600;line-height:1.35}
.replay-kicker{color:#004ead;text-transform:uppercase;letter-spacing:.08em}
.replay-copy strong{display:block;margin:2px 0;color:#091c33;font-size:16px;line-height:1.25}
.replay-body{padding:0 12px 11px}
.replay-body iframe{display:block;width:100%;aspect-ratio:16/9;min-height:200px;border:0;border-radius:7px;background:#071d38}
.replay-status{margin:0;padding:12px;color:#4b617a;font-size:14px}
.replay-credit{display:block;margin:6px 1px 0;color:#4b617a;font-size:12px}
@media(max-width:420px){.panel .replay-toggle{gap:9px;padding:11px 9px}.replay-icon{flex-basis:32px;height:32px}.replay-copy strong{font-size:14px}.replay-body{padding:0 7px 8px}}

.note{margin:5px 0 12px}
.fullResultScroll{max-height:62vh;overflow:auto;overscroll-behavior:contain}
table{width:100%;border-collapse:collapse;font-variant-numeric:tabular-nums}
th,td{text-align:left;border-bottom:1px solid #dae3ec;padding:7px 10px}
th{position:sticky;top:0;background:#0b2949;color:white;font-size:14px;z-index:1}
td:last-child:not(:nth-child(3)),th:last-child:not(:nth-child(3)){text-align:right}
td img,td svg{width:22px;height:15px;object-fit:contain;vertical-align:middle;margin-right:5px}
td button,.panel button{color:var(--blue);text-align:left;font-weight:bold}
td button:hover,#back:hover,#more:hover{text-decoration:underline}
td:nth-child(3){min-width:84px}
td:has(button){text-align:left!important}
.hero img{opacity:.94}
#feature .caption{display:block}
#feature{min-height:110px}
.panel .note{overflow-wrap:anywhere}
.panel td{overflow-wrap:normal}
.panel th{white-space:nowrap}
td{font-size:15px}
summary{cursor:pointer;font-weight:600;color:#435b74;padding:12px 0}
#more{margin:18px auto;display:block;border:1px solid #b4c6da;border-radius:5px;padding:0 24px}
#back{margin-top:18px}
@media(max-width:820px){
.filters{grid-template-columns:1fr 1fr;gap:12px}
.open{grid-template-columns:1fr 1.3fr auto 24px;gap:6px 12px}
.open .champ{grid-column:2;grid-row:2}
.open .place{grid-row:1/3}
.open .time,.open .plus{grid-row:1/3}
.open .time{grid-column:3}.open .plus{grid-column:4}
}
@media(max-width:600px){
.hero{padding-block:24px 18px}.hero img{object-position:68% center}
.hero:before{background:linear-gradient(90deg,#04172fdb,transparent),linear-gradient(0deg,#001227ed,transparent 90%)}
.tools{bottom:18px}.wrap{padding-top:16px}
#feature{max-width:calc(100% - 102px)}
.open{grid-template-columns:1fr auto 21px;gap:5px 7px;padding:14px 0}
.open .place{grid-column:1/4;grid-row:1;display:flex;gap:6px;align-items:center;flex-wrap:wrap}
.place strong,.place .meta{font-size:13px;margin:0;color:#44617e}
.place .meta:before{content:'·  '}
.open .champ{grid-row:3;grid-column:1/3;font-size:14px}
.open .time{grid-row:2;grid-column:2;font-size:15px}
.open .plus{grid-row:2;grid-column:3}
.open .event .meta{display:none}
#origin-back{margin:0 0 12px;color:#004cad;background:white;border:1px solid #d5deeb;font:700 14px/1.3 Arial,sans-serif;min-height:44px;padding:8px 14px;cursor:pointer}
#origin-back[hidden]{display:none}
.panel{padding-inline:0}td,th{padding:6px 4px;font-size:13px}
td:nth-child(3){min-width:55px}
td img,td svg{width:16px;margin-right:3px}
select{font-size:15px;padding-inline:5px}
.totals{gap:4px 10px;margin-top:16px}
}
/* Shared competition results presentation, including teams, individuals and profile results. */
.competition-result-table{width:100%;font-size:16px;table-layout:auto;border-collapse:separate;border-spacing:0}
.competition-result-table th{padding:10px 8px;white-space:normal}
.competition-result-table td{vertical-align:middle;padding:13px 8px;border-bottom:1px solid #dce5ef}
.competition-result-table tr:nth-child(even) td{background:#f7f9fc}
.competition-result-table .fullResultPlace{width:70px;min-width:60px;text-align:center;vertical-align:middle}
.team-rank{display:inline-grid;place-items:center;min-width:44px;height:44px;padding:0 6px;border-radius:12px;font-size:22px;line-height:1;font-weight:800;font-variant-numeric:tabular-nums;background:#eaf0f6;color:#233c55}
.team-rank.gold,.team-rank.silver,.team-rank.bronze{border:1px solid #0002;border-radius:50%;box-shadow:inset 0 1px 3px #fff9,0 2px 4px #17283a22}
.team-rank.gold{background:linear-gradient(145deg,#fff1ad,#e6b94a 60%,#c88a20);color:#614100}
.team-rank.silver{background:linear-gradient(145deg,#f3f6fa,#bac8d6 60%,#8c9fb4);color:#34485d}
.team-rank.bronze{background:linear-gradient(145deg,#ffe1c1,#d89a6d 60%,#b77a4a);color:#663812}
.team-status{font-size:12px;font-weight:650;white-space:normal;display:inline-block;max-width:100px}
.team-nation{display:flex;align-items:center;gap:6px;font-size:16px;font-weight:750;line-height:1.3}
.team-nation .flag{flex:none;display:inline-flex;align-items:center}
.team-nation .flag img{width:24px;height:17px;object-fit:contain;display:block;margin:0}
.team-nation>span:last-child{min-width:0;overflow-wrap:anywhere}
.team-subtitle{display:block;margin-top:5px;font-size:12px;color:#526174;line-height:1.4;overflow-wrap:anywhere}
.team-roster-list{display:grid;gap:8px;min-width:0}
.team-member{display:flex;gap:6px;align-items:baseline;line-height:1.35;font-size:15px;overflow-wrap:anywhere}
.team-member>span:last-child{min-width:0}
.team-member .drill{font-size:inherit;text-align:left;white-space:normal;line-height:inherit;min-height:0;padding:4px 0}
.team-member-detail,.team-member-noc{display:block;font-size:12px;color:#526174}
.team-order{color:#63768a;font-size:13px;flex:none}
.team-roster{border:1px solid #cbd9e8;border-radius:10px;background:#f7f9fc;min-width:0}
.team-roster summary{cursor:pointer;list-style:none;padding:10px 9px;font-size:14px;font-weight:700;display:flex;gap:5px;align-items:center;justify-content:space-between;color:#23486e;min-height:44px}
.team-roster summary::-webkit-details-marker{display:none}
.team-roster summary::marker{content:''}
.team-roster-action{flex:none;display:grid;place-items:center;width:22px;height:22px;border-radius:50%;background:#e5edf6;color:#365b83}
.team-roster-action:after{content:'';width:7px;height:7px;transform:rotate(45deg);border-right:2px solid currentColor;border-bottom:2px solid currentColor;margin-top:-3px}
.team-roster[open] .team-roster-action:after{transform:rotate(225deg);margin-top:3px}
.team-roster .team-roster-list{border-top:1px solid #d6e0e9;padding:10px;max-height:250px;overflow:auto;overscroll-behavior:contain}
@media(max-width:600px){
.competition-result-table{font-size:14px;min-width:0}
.competition-result-table th,.competition-result-table td{padding:9px 5px}
.competition-result-table .fullResultPlace{width:55px;min-width:50px}
.team-rank{min-width:39px;height:39px;font-size:20px}
.team-nation{font-size:14px;gap:5px}
.team-nation .flag img{width:20px;height:14px}
.team-roster summary{font-size:12px;padding:8px 6px;gap:4px}
.team-roster-action{width:18px;height:18px}
.team-roster .team-roster-list{padding:8px}
.team-member{font-size:13px}
}

.competition-result-table.result-grid{min-width:0;font-size:16px}
.competition-result-table .fullResultPlace{position:static;background:#fff}
.competition-result-table tr:nth-child(even) .fullResultPlace{background:#f7f9fc}
.competition-result-table th:first-child{text-align:center}
.profile-result-table th:first-child{text-align:left}
.profile-result-table th:nth-child(3){text-align:center}
.result-athlete{font-size:16px;font-weight:750;line-height:1.35;overflow-wrap:anywhere}
.result-athlete .drill{font:inherit;color:#004ead;text-align:left;white-space:normal;overflow-wrap:anywhere;min-height:0;padding:4px 0}
.result-nation-cell{white-space:nowrap;font-weight:650}
.fullResultNation{display:inline-flex;align-items:center;gap:5px}
.fullResultNation .flag{display:inline-flex;align-items:center;flex:none}
.fullResultNation .flag img{width:24px;height:17px;object-fit:contain;display:block;margin:0}
.competition-result-table .fullResultTime{white-space:nowrap;font-variant-numeric:tabular-nums}
.competition-result-table .team-status{overflow-wrap:anywhere;line-height:1.2}
.sportMedalLine>.team-rank:first-child{font-size:22px;line-height:1;align-self:start;justify-self:start}
@media(max-width:600px){
.competition-result-table.result-grid{min-width:0;font-size:14px}
.competition-result-table.individual-result-table td,.competition-result-table.individual-result-table th{padding:9px 4px}
.result-athlete{font-size:14px}
.result-nation-cell{font-size:12px}
.fullResultNation{gap:4px}
.fullResultNation .flag img{width:20px;height:14px}
.competition-result-table .fullResultTime{font-size:12px}
.sportMedalLine>.team-rank:first-child{font-size:20px}
}


/* Approved Glory art, matching the light-DOM result components. */
.team-rank.gold{--glory-medal:url('./medals/glory-gold.webp')}
.team-rank.silver{--glory-medal:url('./medals/glory-silver.webp')}
.team-rank.bronze{--glory-medal:url('./medals/glory-bronze.webp')}
.team-rank[data-medal-rank]{position:relative;display:inline-flex;flex-direction:column;justify-content:center;align-items:center;width:42px;min-width:42px;height:53px;padding:0;border:none;border-radius:0;box-shadow:none;background:var(--glory-medal) center/contain no-repeat}
.team-rank[data-medal-rank="same"]{font-size:0;color:transparent}
.team-rank[data-medal-rank="same"][data-inferred="true"]:after{content:'*';position:absolute;right:0;top:0;font:700 14px/1 Arial,sans-serif;color:#142d46}
.team-rank[data-medal-rank="different"]{height:auto;min-height:70px;padding-top:51px;justify-content:flex-end;gap:0;background-size:42px 53px;background-position:center top;color:#233c55;font:700 12px/1 Arial,sans-serif}
.team-rank[data-medal-rank="different"]:before{content:'Plats';font:600 10px/1 Arial,sans-serif;color:#526579}
:host(:lang(en)) .team-rank[data-medal-rank="different"]:before{content:'Place'}
@media(max-width:760px){
 .team-rank[data-medal-rank]{width:36px;min-width:36px;height:45px}
 .team-rank[data-medal-rank="different"]{height:auto;min-height:63px;padding-top:44px;background-size:36px 45px}
}

/* Compact result catalogue, same certified tables and original clips. */
:host{color:#12233e;--pad:max(3vw,(100vw - 1300px)/2)}
.wrap{padding:clamp(20px,3vw,36px) var(--pad) 34px}
.result-title{font:750 clamp(28px,4.2vw,40px)/1.08 Arial,sans-serif;transform:none;text-transform:none;letter-spacing:-.045em;margin:0 0 20px;width:auto}
.filters{grid-template-columns:repeat(3,minmax(0,1fr));gap:12px;margin-bottom:16px}
.filters label{font:650 13px/1.3 Arial,sans-serif;color:#657a91;min-width:0}
.filters select,.result-inline select,.result-inline input{box-sizing:border-box;appearance:none;-webkit-appearance:none;margin:6px 0 0;width:100%;height:46px;min-height:46px;border:1px solid #cbd6e3;border-radius:5px;background-color:white;color:#12233e;font:600 16px/1.2 Arial,sans-serif;padding:0 12px}
.filters select,.result-inline select{padding-right:29px;background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 16 16'%3E%3Cpath d='m4 6 4 4 4-4' fill='none' stroke='%2312233e' stroke-width='1.5' stroke-linecap='round' stroke-linejoin='round'/%3E%3C/svg%3E");background-repeat:no-repeat;background-position:right 10px center;background-size:14px}
.result-inline{display:flex;align-items:center;justify-content:space-between;gap:12px;margin-bottom:14px}
.result-inline label{display:flex;align-items:center;font-size:13px;font-weight:600;gap:6px;color:#60758c}
.result-inline select{height:44px;min-height:44px;width:auto;margin:0;font:600 14px/1.2 Arial,sans-serif}
.result-inline .result-search{position:relative;display:flex;align-items:center;width:min(45%,450px)}
.result-search svg{position:absolute;left:13px;width:19px;height:19px;color:#76879b;pointer-events:none}
.result-inline input{padding-left:40px;margin:0;font-weight:500}
#reset{color:#536d8b;font-size:14px;min-height:44px;white-space:nowrap;padding:0 4px}
#reset:disabled{visibility:hidden}
.totals{display:none;margin:0}
.totals.is-message{display:block;color:#64788f;font-size:15px;margin:12px 0}
#total{font:600 15px/1.35 Arial,sans-serif;letter-spacing:0}
#counts{display:none}
#list{border:0}
.result-group{padding:16px 0 10px;border-bottom:1px solid #dfe5ec;display:flex;align-items:flex-end;justify-content:space-between;gap:12px}
.result-group h2{color:#12233e;font:750 clamp(19px,2.4vw,25px)/1.1 Arial,sans-serif;letter-spacing:-.035em;margin:0}
.result-group .group-edition{display:block;color:#73859a;font:500 13px/1.35 Arial,sans-serif;margin-top:3px}
.result-group .group-count{font:500 13px/1.3 Arial,sans-serif;color:#74869b;white-space:nowrap}
.entry{border-bottom:1px solid #e0e6ef}
.open{display:grid;grid-template-columns:minmax(0,1.7fr) minmax(0,1fr) minmax(55px,.45fr) 18px;gap:12px;align-items:center;padding:15px 10px;width:100%;min-height:59px;text-align:left;background:white;font-size:15px}
.open:hover{background:#f7f9fc}
.open[aria-expanded=true]{background:#edf2f8;border-left:3px solid #be9850;padding-left:7px}
.open strong{font:700 clamp(15px,1.7vw,18px)/1.25 Arial,sans-serif;letter-spacing:0}
.open .event{grid-column:1;grid-row:auto;min-width:0;overflow-wrap:anywhere}
.open .event .meta{font-size:12px;color:#71849a;margin-top:3px;display:block}
.open .champ{grid-column:2;grid-row:auto;min-width:0;overflow-wrap:anywhere;display:flex;align-items:center;gap:7px;color:#4e647d;font:500 14px/1.25 Arial,sans-serif;margin:0}
.open .champ:before{display:none}
.open .champ .flag{display:inline-flex;flex:none;align-items:center;margin:0}
.open .champ .flag img{width:24px;height:17px}
.open .time{grid-column:3;grid-row:auto;font:650 15px/1.2 Arial,sans-serif;color:#243b58;text-align:right}
.open .plus{grid-column:4;grid-row:auto;font:700 19px/1 Arial,sans-serif;color:#58708c;text-align:right}
.panel:not([hidden]){background:#edf2f8;border-left:3px solid #be9850;padding:0 12px 12px;overflow-wrap:anywhere}
.panel .fullResultScroll{border:1px solid #dce5ef;border-radius:5px;background:white}
.panel .competition-result-table th{background:#142c4d}
.panel .competition-result-table td{background:white;padding:8px 7px}
.panel .competition-result-table .fullResultPlace{width:46px;min-width:38px}
.panel .team-rank[data-medal-rank]{width:28px;min-width:28px;height:35px}
.panel .team-rank[data-medal-rank="different"]{height:auto;min-height:58px;padding-top:35px;background-size:28px 35px}
.panel h3{margin:10px 0 7px;font-size:18px}
.panel details:not(.team-roster) summary{font-size:13px}
#more{margin:18px 0 0 auto;min-height:44px;padding:8px 16px;font-size:14px;color:#1b3d63;background:white;border-color:#cbd6e3}
#featured{margin-top:24px;border-top:1px solid #e1e7ef}
#featured>summary{font-size:14px;color:#5a718c;min-height:44px}
#featured .hero{border-radius:5px;padding:18px 16px;min-height:164px}
#featured .hero img{opacity:.94}
#featured #feature{margin:0;min-height:0;max-width:70%}
#featured .tools{right:12px;bottom:12px}
#featured .mark{font-size:clamp(28px,4vw,50px)}
@media(max-width:680px){
 .filters{grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}
 .filters label:last-child{grid-column:1/-1}
 .result-inline{flex-wrap:wrap;gap:7px}
 .result-inline .result-search{width:100%}
 .result-inline label{margin-left:auto}
 .result-inline label span{display:none}
 .open{grid-template-columns:minmax(0,1fr) minmax(60px,.45fr) 18px;gap:5px 8px;padding:12px 5px}
 .open .event{grid-column:1/3;grid-row:1}
 .open .champ{grid-column:1;grid-row:2;font-size:13px}
 .open .time{grid-column:2;grid-row:2;font-size:14px}
 .open .plus{grid-column:3;grid-row:1/3}
 .open .event .meta{font-size:11px}
 .panel:not([hidden]){padding:0 5px 8px}
 .result-group h2{font-size:20px}
 .result-group .group-count{font-size:12px}
}
`

export function mountResults(host,home,onNavigation=null){
 let currentRoute=null,openingLinked=false;const recordScope=scope=>{if(openingLinked)return;currentRoute=scope;if(onNavigation)onNavigation(scope);else history.replaceState(history.state,'',resultURL(scope))};
 const root=host.attachShadow({mode:'open'})
 root.innerHTML=`<style>${css}</style>
 <div class="wrap"><button id="origin-back" hidden>${lt("← Tillbaka","← Back")}</button>
 <h1 class="result-title">${lt("Tävlingsresultat","Competition results")}</h1>
 <div class="filters">
 <label>${lt("Säsong","Season")}<select id="season"><option value="">${lt("Alla OS","All Games")}</option><option value="Summer">${lt("Sommar-OS","Summer Olympics")}</option><option value="Winter">${lt("Vinter-OS","Winter Olympics")}</option></select></label>
 <label>${lt("Olympiska spel","Olympic Games")}<select id="games"></select></label>
 <label>${lt("Sport","Sport")}<select id="discipline"></select></label></div>
 <div class="result-inline"><div class="result-search"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5"/><path d="m15.4 15.4 5 5"/></svg><input id="event-search" type="search" autocomplete="off" placeholder="${lt("Sök gren","Search events")}" aria-label="${lt("Sök gren","Search events")}"></div>
 <label><span>${lt("Sortering","Sort")}</span><select id="sort" aria-label="${lt("Sortera efter","Sort by")}"><option value="recent">${lt("Nyaste OS","Latest Games")}</option><option value="old">${lt("Äldsta OS","Earliest Games")}</option><option value="sport">${lt("Sport A–Ö","Sport A–Z")}</option></select></label>
 <button id="reset" type="button">${lt("Rensa filter","Clear filters")}</button></div>
 <div class="totals is-message" aria-live="polite"><h2 id="total">${lt("Hämtar resultat…","Loading results…")}</h2><span id="counts"></span></div>
 <div id="list"></div><button id="more" hidden>${lt("Visa fler grenar","Show more events")}</button>
 <details id="featured" hidden><summary>${lt("Utvalt resultat","Featured result")}</summary><div class="hero"><img alt="" hidden><button id="feature" hidden></button><div class="tools" hidden><small>${lt("AI-illustration","AI illustration")}</small><button aria-label="${lt("Föregående prestation","Previous performance")}">‹</button><button aria-label="${lt("Nästa prestation","Next performance")}">›</button></div></div></details>
 <button id="back" hidden>${lt("← Tillbaka","← Back")}</button></div>`
 const silk=document.createElement('link');silk.rel='stylesheet';silk.href='./flag-silk.css';root.append(silk)
 const q=s=>root.querySelector(s),sport=q('#discipline'),games=q('#games'),season=q('#season'),search=q('#event-search'),sort=q('#sort'),list=q('#list'),feature=q('#feature'),featured=q('#featured')
 const text=(tag,cls,value)=>{const el=document.createElement(tag);el.className=cls;el.textContent=value;return el}
 const city=id=>editionCity(heroGames.find(g=>g.id===id)?.city||id.split('-')[1])
 const label=id=>scopedYear(id)?scopedYear(id)+' · '+lt('Alla spel','All Games'):city(id)+' '+id.split('-')[0]
 const normalized=v=>String(v||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
 const actualEventLabel=r=>eventLabel(r.event,r.title,r.sport);
 const filterEditionLabel=id=>scopedYear(id)?label(id):id.split('-')[0]+' · '+city(id);
 const matchesSeason=r=>!season.value||r.season===season.value;
 const currentFilter=()=>({...(season.value?{season:season.value}:{}),...(games.value?{edition:games.value}:{explicitAll:true}),...(sport.value?{sport:sport.value}:{}),...(search.value?{query:search.value}:{}),...(sort.value!=='recent'?{sort:sort.value}:{}),...(limit>20?{limit}:{})});
 const groupKey=r=>JSON.stringify([r.id,r.sport]);
 const entries=()=>list.querySelectorAll('.entry');
 const localizedSport=raw=>sportLabel(raw,t(raw))
 let all=[],visible=[],highlights=[],pos=0,limit=20,pending
 let stopVideo=null
 new MutationObserver(()=>{if(host.hidden)stopVideo?.()}).observe(host,{attributes:true,attributeFilter:['hidden']})
 function replayCard(panel,clip){
   const el=text('section','replay',''),toggle=text('button','replay-toggle',''),body=text('div','replay-body','')
   const glyph=text('span','replay-icon',''),copy=text('span','replay-copy','')
   glyph.setAttribute('aria-hidden','true')
   const translated=replayCaption(clip),displayTitle=translated?.title??originalSwedish(clip.title),displayDescription=translated?.description??originalSwedish(clip.description)
   copy.append(text('span','replay-kicker',lt("OS-klipp","Olympic clip")),text('strong','',displayTitle),text('span','replay-caption',displayDescription+' · '+clip.edition.replace(/^(.+)( \d{4})$/,(_,city,year)=>editionCity(city)+year)))
   toggle.type='button';body.hidden=true;body.id=panel.id+'-video'
   toggle.setAttribute('aria-expanded','false');toggle.setAttribute('aria-controls',body.id)
   const playLabel=lt("Spela OS-klipp: ","Play Olympic clip: ")+displayTitle
   toggle.setAttribute('aria-label',playLabel)
   toggle.append(glyph,copy);el.append(toggle,body)
   let player=null,generation=0
   function stop(){
     generation++;player?.destroy();player=null
     body.hidden=true;body.replaceChildren()
     toggle.setAttribute('aria-expanded','false');toggle.setAttribute('aria-label',playLabel)
     if(stopVideo===stop)stopVideo=null
   }
   toggle.onclick=async()=>{
     if(!body.hidden){stop();return}
     stopVideo?.();stopVideo=stop
     const ticket=++generation
     const status=text('p','replay-status',lt("Laddar OS-klippet…","Loading Olympic clip…"))
     status.setAttribute('role','status')
     body.hidden=false;toggle.setAttribute('aria-expanded','true');toggle.setAttribute('aria-label',lt("Stäng OS-klippet","Close Olympic clip"))
     function unavailable(){
       if(ticket!==generation)return
       generation++;player?.destroy();player=null
       status.textContent=lt("Klippet går inte att spela här just nu. Resultatet finns kvar nedanför.","This clip cannot play here right now. The result remains below.")
       body.replaceChildren(status)
     }
     try{
       const frame=document.createElement('iframe')
       frame.title=displayTitle+lt(" – officiellt OS-klipp"," – official Olympic clip")
       frame.referrerPolicy='strict-origin-when-cross-origin'
       frame.allow='autoplay; encrypted-media; picture-in-picture; fullscreen'
       frame.allowFullscreen=true
       const playback=new URLSearchParams({playsinline:'1',autoplay:'1',rel:'0',enablejsapi:'1',origin:location.origin})
       if(clip.start>0)playback.set('start',String(clip.start))
       if(clip.end>0)playback.set('end',String(clip.end))
       frame.src='https://www.youtube-nocookie.com/embed/'+clip.id+'?'+playback
       body.replaceChildren(frame,text('small','replay-credit',clip.source+' · YouTube'))
       // Insert the inline player on the tap itself; only then load its controller.
       const yt=await loadPlayerAPI()
       if(ticket!==generation)return
       let retriedMuted=false
       player=new yt.Player(frame,{events:{
         onReady:({target})=>{if(ticket===generation)target.playVideo()},
         onAutoplayBlocked:({target})=>{
           if(ticket!==generation||retriedMuted)return
           retriedMuted=true;target.mute();target.playVideo()
         },
         onError:unavailable
       }})
     }catch{unavailable()}
   }
   panel.addEventListener('os-close-replay',stop)
   return el
 }

 const sortDate=(a,b)=>b.year-a.year||b.date.localeCompare(a.date)||a.title.localeCompare(b.title,getFormatLocale())
 function options(select,values,first,format){
   const old=select.value
   select.replaceChildren(new Option(first,''),...values.map(v=>new Option(format(v),v)))
   select.value=values.includes(old)?old:''
 }
 function banner(){
   const row=highlights[pos]
   featured.hidden=!row;feature.hidden=!row;q('.tools').hidden=!row;q('.hero img').hidden=!row||!featured.open
   if(!row||!featured.open)return
   q('.hero img').src=sportPhoto(row.sport)
   feature.replaceChildren(text('span','caption',label(row.id)+' · '+localizedSport(row.sport)),text('span','mark',row.mark),text('span','winner',row.winner+' →'),text('span','caption',eventLabel(row.event,row.title,row.sport)))
   q('.tools').querySelectorAll('button').forEach((btn,i)=>{
     btn.hidden=highlights.length<2
     btn.onclick=()=>{pos=(pos+(i?1:-1)+highlights.length)%highlights.length;banner()}
   })
 }
 async function expand(row,panel){
   panel.textContent=lt("Hämtar resultat…","Loading results…")
   try{
     const [data]=await Promise.all([loadResults(row.year,row.season,row.sport),prepareResultNoteLocale()])
     const e=data.events.find(x=>x.event===row.event)
     if(!e)throw Error('Gren saknas')
     const content=document.createElement('div')
     content.innerHTML=fullResultsHTML({...data,events:[e],source:e.source||data.source})
     const duplicateTitle=content.querySelector(':scope > h3');if(duplicateTitle)duplicateTitle.remove();
     const credits=document.createElement('details')
     credits.append(text('summary','',lt("Källa och underlag","Source and evidence")))
     for(const p of content.querySelectorAll(':scope > .note'))if(p.textContent.trim())credits.append(p);else p.remove()
     const clip=getReplay(row)
     if(clip)content.prepend(replayCard(panel,clip))
     content.append(credits)
     bindResultPeople(content)
     if(!panel.isConnected)return;panel.replaceChildren(content)
     panel.dataset.ready='1'
   }catch{
     const retry=text('button','',lt("Försök igen","Try again"))
     retry.onclick=()=>expand(row,panel)
     panel.replaceChildren(lt("Kunde inte hämta resultatet. ","Could not load the result. "),retry)
   }
 }
 function more(){
   const start=entries().length;
   for(const [i,r] of visible.slice(start,limit).entries()){
     const index=i+start;
     if(index===0||groupKey(visible[index-1])!==groupKey(r)){
       const group=text('section','result-group',''),copy=text('div','','');
       copy.append(text('h2','',localizedSport(r.sport)),text('span','group-edition',label(r.id)));
       const count=visible.filter(x=>groupKey(x)===groupKey(r)).length;
       group.append(copy,text('span','group-count',count+' '+(count===1?lt('gren','event'):lt('grenar','events'))));list.append(group)
     }
     const box=document.createElement('div'),b=document.createElement('button'),panel=document.createElement('div');
     box.className='entry';b.className='open';panel.className='panel';panel.hidden=true;panel.id='race-'+index;
     b.setAttribute('aria-controls',panel.id);b.setAttribute('aria-expanded','false');
     const event=text('span','event','');event.append(text('strong','',actualEventLabel(r)));if(r.date)event.append(text('span','meta',r.date));
     const winner=text('span','champ','');if(/^[A-Z]{3}$/.test(r.winnerNoc||'')&&typeof flagHTML==='function')winner.innerHTML=flagHTML(r.winnerNoc,false,r.year);
     winner.append(text('span','',r.winner));
     const plus=text('span','plus','›');plus.setAttribute('aria-hidden','true');
     b.append(event,winner,text('span','time',r.mark),plus);
     b.onclick=()=>{
       const opening=panel.hidden;
       // Only the chosen race is open. Do not leave an invisible player running.
       if(opening)for(const other of entries()){const op=other.querySelector('.open'),p=other.querySelector('.panel');if(p!==panel&&!p.hidden){p.hidden=true;op.setAttribute('aria-expanded','false');op.querySelector('.plus').textContent='›';p.dispatchEvent(new Event('os-close-replay'))}}
       panel.hidden=!opening;b.setAttribute('aria-expanded',String(opening));plus.textContent=opening?'⌃':'›';
       if(!opening)panel.dispatchEvent(new Event('os-close-replay'));
       if(opening&&!panel.dataset.ready)expand(r,panel);
       recordScope(opening?{...currentFilter(),edition:r.id,sport:r.sport,event:r.event}:currentFilter())
     };
     box.append(b,panel);list.append(box)
   }
   q('#more').hidden=limit>=visible.length;
 }
 function render(keepLimit=false){
   stopVideo?.();
   const terms=normalized(search.value.trim()).split(/\s+/).filter(Boolean);
   const rows=all.filter(x=>matchesSeason(x)&&(!sport.value||x.sport===sport.value)&&editionMatches(x,games.value)&&terms.every(term=>normalized(actualEventLabel(x)+' '+x.event+' '+localizedSport(x.sport)).includes(term)));
   const editionOrder=(a,b)=>Number(b.year)-Number(a.year)||String(a.season).localeCompare(String(b.season));
   const sportOrder=(a,b)=>localizedSport(a.sport).localeCompare(localizedSport(b.sport),getFormatLocale());
   const eventOrder=(a,b)=>actualEventLabel(a).localeCompare(actualEventLabel(b),getFormatLocale(),{numeric:true,sensitivity:'base'})||a.event.localeCompare(b.event,getFormatLocale());
   visible=rows.sort((a,b)=>sort.value==='sport'?sportOrder(a,b)||editionOrder(a,b)||eventOrder(a,b):sort.value==='old'?-editionOrder(a,b)||sportOrder(a,b)||eventOrder(a,b):sort.value==='event'?eventOrder(a,b)||editionOrder(a,b)||sportOrder(a,b):editionOrder(a,b)||sportOrder(a,b)||eventOrder(a,b));
   q('#total').textContent=rows.length?'':lt('Inga grenar i det valda urvalet.','No events in this selection.');q('.totals').classList.toggle('is-message',!rows.length);
   q('#reset').disabled=!season.value&&!sport.value&&!games.value&&!search.value&&sort.value==='recent';
   if(!keepLimit)limit=20;
   list.replaceChildren();more();
   highlights=visible.filter(x=>x.mark&&x.winner&&sportPhoto(x.sport));
   pos=Math.floor(Math.random()*highlights.length)||0;banner();
 }
 function refresh(keepLimit=false){
   const sports=[...new Set(all.filter(r=>matchesSeason(r)&&editionMatches(r,games.value)).map(r=>r.sport))].sort((a,b)=>localizedSport(a).localeCompare(localizedSport(b),getFormatLocale()));
   options(sport,sports,lt("Alla sporter","All sports"),localizedSport);
   const ids=[...new Set(all.filter(r=>matchesSeason(r)&&(!sport.value||r.sport===sport.value)).sort(sortDate).map(r=>r.id))];
   options(games,addCombinedYears(ids),lt("Alla OS","All Games"),filterEditionLabel);
   render(keepLimit)
 }
 const rememberScope=()=>recordScope(currentFilter());
 sport.onchange=games.onchange=()=>{refresh();rememberScope()};
 season.onchange=()=>{const old=games.value;if(old&&!all.some(r=>matchesSeason(r)&&editionMatches(r,old)))games.value='';refresh();rememberScope()};
 search.oninput=()=>{render();rememberScope()};
 sort.onchange=()=>{render();rememberScope()};
 q('#reset').onclick=()=>{season.value=games.value=sport.value=search.value='';sort.value='recent';refresh();rememberScope()};
 q('#back').onclick=home;
 q('#more').onclick=()=>{limit+=20;more();rememberScope()};
 featured.addEventListener('toggle',()=>{if(featured.open)banner()});
 feature.onclick=()=>{
   const i=visible.indexOf(highlights[pos]);if(i<0)return;
   if(i>=limit){limit=i+1;more()}
   const b=entries()[i]?.querySelector('button');if(!b)return;
   if(b.getAttribute('aria-expanded')==='false')b.click();
   b.focus({preventScroll:true});b.scrollIntoView({block:'start'})
 };
 function openLinkedReplay(route=currentRoute||resultScope(new URL(location.href).searchParams)){
   let exact=null,edition=route.edition,sportName=route.sport;
   if(edition==='1956-Equestrian'){edition='1956-Summer';sportName=sportName||'Equestrianism'}
   if(route.lopp){
     exact=all.find(row=>getReplay(row)?.key===route.lopp);
     const replayEdition=/^langdskidor-(\d{4})$/.exec(route.lopp)?.[1];
     const target=exact||(editionsWithReplay[replayEdition]?all.find(row=>isCrossCountry(row)&&String(row.year)===replayEdition):null);
     if(target){edition=target.id;sportName=target.sport}
   }else if(route.event&&edition&&sportName){exact=all.find(row=>row.id===edition&&row.sport===sportName&&row.event===route.event)}
   season.value=['Summer','Winter'].includes(route.season)?route.season:(/-(Summer|Winter)$/.exec(edition||'')?.[1]||'');
   if(exact)season.value=exact.season;
   sort.value=['recent','old','sport'].includes(route.sort)?route.sort:'recent';
   search.value=typeof route.query==='string'?route.query.slice(0,160):'';
   sport.value='';games.value='';refresh();
   if(!edition&&!route.lopp&&!route.event&&!route.explicitAll)edition=preferredEdition(readDefaultYear(),all.filter(r=>matchesSeason(r)&&(!sportName||r.sport===sportName)).map(r=>r.id));
   if(scopedYear(edition))edition=preferredEdition(scopedYear(edition),all.filter(r=>matchesSeason(r)&&(!sportName||r.sport===sportName)).map(r=>r.id));
   if(edition&&all.some(row=>matchesSeason(row)&&editionMatches(row,edition)))games.value=edition;
   if(sportName&&all.some(row=>matchesSeason(row)&&row.sport===sportName&&editionMatches(row,edition)))sport.value=sportName;
   if(exact&&search.value&&!normalized(actualEventLabel(exact)+' '+exact.event+' '+localizedSport(exact.sport)).includes(normalized(search.value.trim())))search.value='';
   limit=Number.isSafeInteger(route.limit)&&route.limit>20?Math.min(route.limit,all.length):20;
   refresh(true);
   const ix=exact?visible.indexOf(exact):-1;
   if(ix>=0){if(ix>=limit){limit=ix+1;more()}const button=entries()[ix]?.querySelector('.open');if(button?.getAttribute('aria-expanded')==='false'){openingLinked=true;try{button.click()}finally{openingLinked=false}}}
   // Preserve the original replay URL and exact event identity, and remember
   // all filters on the logical route without opening a second history entry.
   recordScope({...currentFilter(),explicitAll:!games.value,...(route.lopp?{lopp:route.lopp}:exact?{edition:exact.id,sport:exact.sport,event:exact.event}:{})})
 }
 async function init(){
   try{
     const response=await fetch('./result-index.json',{cache:'no-store'})
     if(!response.ok)throw Error()
     all=await response.json()
     for(const r of all){if(r.winnerTeam&&r.winnerNoc===r.winner)r.winner=countryName(r.winnerNoc,r.year,r.winner);else if(country[r.winner])r.winner=countryName(r.winner,r.year,country[r.winner],({NOR:'NO',SWE:'SE',GER:'DE',FIN:'FI'})[r.winner])}
     if(!Array.isArray(all)||!all.length)throw Error()
     refresh()
     openLinkedReplay()
   }catch{
     pending=null;all=[];q('.totals').classList.add('is-message');q('#total').textContent=lt("Resultaten kunde inte hämtas","Results could not be loaded")
     const retry=text('button','',lt("Försök igen","Try again"))
     retry.onclick=()=>{list.replaceChildren();pending=init()}
     list.replaceChildren(retry)
   }
 }
 return (origin,scope)=>{currentRoute=scope??resultScope(new URL(location.href).searchParams);const footerBack=q('#back');footerBack.hidden=!origin;footerBack.textContent=origin?.label||lt("← Tillbaka","← Back");footerBack.onclick=origin?.back||home;const back=q('#origin-back');back.hidden=!origin;back.textContent=origin?.label||lt("← Tillbaka","← Back");back.onclick=origin?.back||home;if(!pending)pending=init();else if(all.length){openLinkedReplay()}}
}

