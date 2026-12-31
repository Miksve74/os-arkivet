/* Presentation only; retain the article nodes and their event listeners. */
(() => {
  const illustrations={
  "Amerikansk fotboll – Los Angeles 1932": {
    "file": "american-football-1932.webp",
    "alt": "Historisk tolkning av amerikansk collegefotboll på en stadion på 1930-talet."
  },
  "Roque": {
    "file": "roque-1904.webp",
    "alt": "Historisk tolkning av roque på en hård spelplan vid sekelskiftet 1900."
  },
  "Repklättring": {
    "file": "rope-climbing-1896.webp",
    "alt": "Historisk tolkning av gymnastisk repklättring i Aten omkring 1896."
  },
  "Militärpatrull": {
    "file": "military-patrol-1924.webp",
    "alt": "Historisk tolkning av fyra skidåkare i en militärpatrull i Alperna på 1920-talet."
  },
  "Skidbalett": {
    "file": "ski-ballet-1988.webp",
    "alt": "Historisk tolkning av en koreograferad skidbalettuppvisning i slutet av 1980-talet."
  },
  "Dragkamp": {
    "file": "tug-of-war-1912.webp",
    "alt": "Historisk tolkning av olympisk dragkamp på en sandbana omkring 1912.",
    "width": 1200,
    "height": 800
  },
  "Krocket": {
    "file": "croquet-1900.webp",
    "alt": "Historisk tolkning av krocket på en gräsbana omkring år 1900.",
    "width": 1200,
    "height": 800
  },
  "Längddykning": {
    "file": "plunge-for-distance-1904.webp",
    "alt": "Historisk tolkning av längddykning, där simmaren glider stilla fram efter dyket.",
    "width": 1200,
    "height": 800
  },
  "Polo": {
    "file": "polo-1936.webp",
    "alt": "Historisk tolkning av hästpolo med tidstypisk utrustning omkring 1936.",
    "width": 1200,
    "height": 800
  },
  "Hindersimning": {
    "file": "obstacle-swimming-1900.webp",
    "alt": "Historisk tolkning av hindersimning på Seine omkring år 1900, där en simmare passerar en båt.",
    "width": 1200,
    "height": 800
  },
  "Stående höjdhopp": {
    "file": "standing-high-jump-1908.webp",
    "alt": "Historisk tolkning av stående höjdhopp vid sekelskiftet 1900.",
    "width": 1200,
    "height": 800
  },
  "Jeu de paume": {
    "file": "jeu-de-paume-1908.webp",
    "alt": "Historisk tolkning av jeu de paume på en inomhusbana omkring 1908.",
    "width": 1200,
    "height": 800
  },
  "Undervattenssimning": {
    "file": "underwater-swimming-1900.webp",
    "alt": "Historisk tolkning av undervattenssimning omkring 1900, sedd genom en genomskärning av vattenytan.",
    "width": 1200,
    "height": 800
  },
  "Motorbåtsracing": {
    "file": "motorboat-racing-1908.webp",
    "alt": "Historisk tolkning av en tidig motorbåt under ett lopp omkring 1908.",
    "width": 1200,
    "height": 800
  },
  "Racquets (rackets)": {
    "file": "racquets-1908.webp",
    "alt": "Historisk tolkning av racquets på en stor inomhusbana omkring 1908.",
    "width": 1200,
    "height": 800
  },
  "Baskisk pelota": {
    "file": "basque-pelota-1900.webp",
    "alt": "Historisk tolkning av baskisk pelota med cesta omkring år 1900, som visar sporten snarare än en OS-match.",
    "width": 1200,
    "height": 800
  },
  "Stående längdhopp": {
    "file": "standing-long-jump-1904.webp",
    "alt": "Historisk tolkning av ett stående längdhopp omkring 1904.",
    "width": 1200,
    "height": 800
  },
  "Stående tresteg": {
    "file": "standing-triple-jump-1904.webp",
    "alt": "Historisk tolkning av ett av de stående hoppen i trestegsgrenen omkring 1904.",
    "width": 1200,
    "height": 800
  },
  "Spjutkastning med båda händerna": {
    "file": "spjutkastning-bada-hander.webp",
    "alt": "En friidrottare förbereder ett spjutkast med vänster hand på en tidstypisk tävlingsarena.",
    "width": 1200,
    "height": 800
  },
  "Diskuskastning med båda händerna": {
    "file": "diskuskastning-bada-hander.webp",
    "alt": "En diskuskastare med diskusen i vänster hand i en kastcirkel omkring 1912.",
    "width": 1200,
    "height": 800
  },
  "Kulstötning med båda händerna": {
    "file": "kulstotning-bada-hander.webp",
    "alt": "En kulstötare håller kulan vid vänster sida av halsen inför en stöt omkring 1912.",
    "width": 1200,
    "height": 800
  },
  "Klubbsvingning": {
    "file": "klubbsvingning.webp",
    "alt": "En gymnast utför en övning med två träklubbor i en äldre gymnastiksal.",
    "width": 1200,
    "height": 800
  },
  "Tandemsprint": {
    "file": "tandemsprint.webp",
    "alt": "Två cyklister trampar gemensamt på en tandemcykel på en äldre velodrom.",
    "width": 1200,
    "height": 800
  },
  "Höjdhopp till häst": {
    "file": "hojdhopp-till-hast.webp",
    "alt": "En häst och ryttare hoppar över ett högt hinder på en ridbana omkring 1900.",
    "width": 1200,
    "height": 800
  },
  "Längdhopp till häst": {
    "file": "langdhopp-till-hast.webp",
    "alt": "En häst och ryttare hoppar över ett brett vattenhinder omkring 1900.",
    "width": 1200,
    "height": 800
  },
  "Specialfigurer på skridskor": {
    "file": "specialfigurer-skridskor.webp",
    "alt": "En konståkare tecknar kurvor i isen med skridskoskäret i en ishall omkring 1908.",
    "width": 1200,
    "height": 800
  },
  "Konstsim – solo": {
    "file": "konstsim-solo.webp",
    "alt": "En ensam konstsimmare utför en armrörelse i en bassäng i 1980-talsstil.",
    "width": 1200,
    "height": 800
  },
  "Olympiska konsttävlingar": {
    "file": "olympiska-konsttavlingar.webp",
    "alt": "En jury bedömer idrottsmåleri och en modell av en idrottsarena i ett 1930-talsgalleri.",
    "width": 1200,
    "height": 800
  },
  "Speedskiing": {
    "file": "speedskiing.webp",
    "alt": "En skidåkare i aerodynamisk dräkt och hjälm åker rakt nedför en brant snösluttning.",
    "width": 1200,
    "height": 800
  },
  "400 meter bröstsim": {
    "file": "400-meter-brostsim.webp",
    "alt": "Bröstsimmare tävlar i en utomhusbassäng i början av 1900-talet.",
    "width": 1200,
    "height": 800
  },
  "200 meter lagsimning": {
    "file": "200-meter-lagsimning.webp",
    "alt": "Simmare tävlar individuellt i en vattenbana i Seine omkring 1900.",
    "width": 1200,
    "height": 800
  },
  "Cykling i tolv timmar": {
    "file": "cykling-tolv-timmar.webp",
    "alt": "Två uthållighetscyklister kämpar i regnet på en äldre velodrom.",
    "width": 1200,
    "height": 800
  },
  "100 kilometer bancykling": {
    "file": "100-km-bancykling.webp",
    "alt": "En rad bancyklister håller tempo på en velodrom i tidig 1900-talsstil.",
    "width": 1200,
    "height": 800
  },
  "50 kilometer bancykling": {
    "file": "50-km-bancykling.webp",
    "alt": "Bancyklister spurtar mot mållinjen på en velodrom i 1920-talsstil.",
    "width": 1200,
    "height": 800
  },
  "Gymnastik enligt svenska systemet": {
    "file": "gymnastik-svenska-systemet.webp",
    "alt": "En gymnastiktrupp utför koordinerade armövningar på en gräsplan.",
    "width": 1200,
    "height": 800
  },
  "Gymnastik enligt fria systemet": {
    "file": "gymnastik-fria-systemet.webp",
    "alt": "En gymnastiktrupp utför en gemensam utfallsrörelse med armarna utsträckta.",
    "width": 1200,
    "height": 800
  },
  "Gymnastik enligt europeiska systemet": {
    "file": "gymnastik-europeiska-systemet.webp",
    "alt": "Gymnaster övar på barr och häst enligt äldre redskapsgymnastik.",
    "width": 1200,
    "height": 800
  },
  "Terränglöpning – individuellt och lag": {
    "file": "terranglopning.webp",
    "alt": "Löpare springer i grupp längs en ojämn stig i 1920-talsstil.",
    "width": 1200,
    "height": 800
  },
  "60 meter löpning utomhus": {
    "file": "60-meter-lopning.webp",
    "alt": "Sprinters accelererar från start på en äldre utomhusbana.",
    "width": 1200,
    "height": 800
  },
  "Sjömanssimning – 100 meter": {
    "file": "sjoemanssimning-100-meter.webp",
    "alt": "En simmare i tidstypisk baddräkt simmar i öppet hav, med en roddbåt i bakgrunden.",
    "width": 1200,
    "height": 800
  },
  "200 meter häck": {
    "file": "200-meter-hack.webp",
    "alt": "En löpare passerar en låg trähäck på en grusbana omkring 1904.",
    "width": 1200,
    "height": 800
  },
  "Fält­handboll (elvamannahandboll)": {
    "file": "falthandboll.webp",
    "alt": "Utespelare försöker stoppa ett kast mot målet på en stor gräsplan omkring 1936.",
    "width": 1200,
    "height": 800
  },
  "Stångbågskytte – fågelmål": {
    "file": "stangbagskytte.webp",
    "alt": "En bågskytt siktar uppåt mot små fågelformade mål på en hög stång.",
    "width": 1200,
    "height": 800
  },
  "Rodd med styrman – tvåa": {
    "file": "rodd-tvaa-styrman.webp",
    "alt": "Två roddare med varsin svepåra och en styrman i en smal tävlingsbåt sedda ovanifrån.",
    "width": 1200,
    "height": 800
  },
  "Rodd med styrman – fyra": {
    "file": "rodd-fyra-styrman.webp",
    "alt": "Fyra roddare med växelvis placerade svepåror och en styrman, sedda ovanifrån.",
    "width": 1200,
    "height": 800
  },
  "Bandy": {
    "file": "bandy.webp",
    "alt": "Tre bandyspelare med klubbor och en liten boll på en vidsträckt isplan.",
    "width": 1200,
    "height": 800
  },
  "Skidåkning efter häst (skijoring)": {
    "file": "skijoring.webp",
    "alt": "En skidåkare dras av en ryttarlös galopperande häst över en frusen sjö.",
    "width": 1200,
    "height": 800
  },
  "Hundspann": {
    "file": "hundspann.webp",
    "alt": "En hundspannsförare står på en äldre träsläde som dras av sju hundar.",
    "width": 1200,
    "height": 800
  },
  "Vinterfemkamp": {
    "file": "vinterfemkamp.webp",
    "alt": "En deltagare åker längdskidor i en alpmiljö med ryttare i bakgrunden.",
    "width": 1200,
    "height": 800
  },
  "Tyngdlyftning med en hand": {
    "file": "tyngdlyftning-en-hand.webp",
    "alt": "En tyngdlyftare håller en äldre klotformad hantel ovanför huvudet med en hand.",
    "width": 1200,
    "height": 800
  },
  "Tyngdlyftning – fri viktklass med två händer": {
    "file": "tyngdlyftning-tva-hander.webp",
    "alt": "En tyngdlyftare lyfter en äldre skivstång med två händer ovanför huvudet.",
    "width": 1200,
    "height": 800
  },
  "Friidrottens femkamp för herrar": {
    "file": "friidrott-femkamp-herrar.webp",
    "alt": "En mångkampare står i diskusringen med spjut och längdhoppsgrop i omgivningen.",
    "width": 1200,
    "height": 800
  },
  "Gång 3 500 meter": {
    "file": "gang-3500-meter.webp",
    "alt": "Tre gångare tävlar på en grusbana i tidig 1900-talsstil.",
    "width": 1200,
    "height": 800
  },
  "Gång 10 engelska mil": {
    "file": "gang-10-engelska-mil.webp",
    "alt": "Ett utdraget fält av tävlingsgångare passerar tidtagare på en äldre arena.",
    "width": 1200,
    "height": 800
  },
  "Gång 3 000 meter": {
    "file": "gang-3000-meter.webp",
    "alt": "Två gångare tävlar på en grusbana omkring 1920.",
    "width": 1200,
    "height": 800
  },
  "Gång 10 kilometer": {
    "file": "gang-10-km.webp",
    "alt": "Två gångare med utsträckta steg på en friidrottsbana i 1950-talsstil.",
    "width": 1200,
    "height": 800
  },
  "Individuell förföljelse – herrar": {
    "file": "individuell-forfoljelse-herrar.webp",
    "alt": "En bancyklist tävlar i individuell förföljelse på en velodrom i 1960-talsstil.",
    "width": 1200,
    "height": 800
  },
  "Individuell förföljelse – damer": {
    "file": "individuell-forfoljelse-damer.webp",
    "alt": "En kvinnlig bancyklist i aerodynamisk position på en velodrom i 1990-talsstil.",
    "width": 1200,
    "height": 800
  },
  "Rugby med 15 spelare": {
    "file": "rugby-15.webp",
    "alt": "En rugbyspelare med oval boll tacklas av en motståndare på en gräsplan omkring 1924.",
    "width": 1200,
    "height": 800
  },
  "Löpande hjort – enkelskott": {
    "file": "lopande-hjort-enkelskott.webp",
    "alt": "En sportskytt på en skjutbana siktar mot en hjortformad tavla på en räls.",
    "width": 1200,
    "height": 800
  },
  "Löpande hjort – kombinerad enkel- och dubbelskottstävling": {
    "file": "lopande-hjort-kombinerad.webp",
    "alt": "En sportskytt i 1950-talskläder siktar mot en rörlig hjortformad måltavla.",
    "width": 1200,
    "height": 800
  },
  "Segling – 12-metersklassen": {
    "file": "segling-12-meter.webp",
    "alt": "En stor tidig mätregelbåt med gaffelsegel och besättning under kappsegling.",
    "width": 1200,
    "height": 800
  },
  "Segling – 8-metersklassen": {
    "file": "segling-8-meter.webp",
    "alt": "En klassisk smäcker kölbåt under segel med besättningen längs relingen.",
    "width": 1200,
    "height": 800
  },
  "Segling – 6-metersklassen": {
    "file": "segling-6-meter.webp",
    "alt": "En klassisk träbyggd kölbåt seglar med besättningen ombord i 1950-talsstil.",
    "width": 1200,
    "height": 800
  },
  "Segling – 5,5-metersklassen": {
    "file": "segling-55-meter.webp",
    "alt": "En tremannabesättning kappseglar i en smäcker 5,5-metersbåt.",
    "width": 1200,
    "height": 800
  },
  "Segling – Drake": {
    "file": "segling-drake.webp",
    "alt": "Tre seglare kappseglar i en klassisk träbyggd Drake.",
    "width": 1200,
    "height": 800
  },
  "Segling – Flying Dutchman": {
    "file": "segling-flying-dutchman.webp",
    "alt": "Två seglare kappseglar i en snabb Flying Dutchman-jolle.",
    "width": 1200,
    "height": 800
  },
  "Segling – Soling": {
    "file": "segling-soling.webp",
    "alt": "Tre seglare i en Soling på öppet vatten i 1980-talsstil.",
    "width": 1200,
    "height": 800
  },
  "Segling – Yngling": {
    "file": "segling-yngling.webp",
    "alt": "Tre kvinnliga seglare kappseglar i en mindre Yngling-kölbåt.",
    "width": 1200,
    "height": 800
  },
  "Segling – Europejolle": {
    "file": "segling-europejolle.webp",
    "alt": "Seglare i en Europejolle på öppet vatten.",
    "width": 1200,
    "height": 800
  },
  "Segling – Finnjolle": {
    "file": "segling-finnjolle.webp",
    "alt": "Seglare i en äldre Finnjolle av trä under segling.",
    "width": 1200,
    "height": 800
  },
  "Rullskridskohockey": {
    "file": "rullskridskohockey.webp",
    "alt": "Två rullskridskoåkare kämpar om bollen på en inomhusrink.",
    "width": 1200,
    "height": 800
  },
  "Pesäpallo – finsk boboll": {
    "file": "pesapallo.webp",
    "alt": "En slagman förbereder sig att slå en boll som kastas lodrätt uppåt.",
    "width": 1200,
    "height": 800
  },
  "Bowling": {
    "file": "bowling.webp",
    "alt": "Bowlare släpper klotet mot käglorna på en inomhusbana.",
    "width": 1200,
    "height": 800
  },
  "Glima – isländsk brottning": {
    "file": "glima.webp",
    "alt": "Två brottare i glímabälten försöker fälla varandra på en gräsplan.",
    "width": 1200,
    "height": 800
  },
  "Savate – fransk boxning": {
    "file": "savate.webp",
    "alt": "Två savateboxare i en ring, där den ene utför en låg spark.",
    "width": 1200,
    "height": 800
  },
  "Canne de combat": {
    "file": "canne-de-combat.webp",
    "alt": "Två maskerade utövare fäktas med käppar i en gymnastiksal.",
    "width": 1200,
    "height": 800
  },
  "Isstock (Eisstockschießen)": {
    "file": "isstock.webp",
    "alt": "En spelare skjuter en isstock mot målet på en frusen bana.",
    "width": 1200,
    "height": 800
  },
  "Korfball": {
    "file": "korfball.webp",
    "alt": "En korfballspelare skjuter mot en hög flätad korg utan planka.",
    "width": 1200,
    "height": 800
  },
  "Australisk fotboll": {
    "file": "australisk-fotboll.webp",
    "alt": "Spelare hoppar för att fånga den ovala bollen i australisk fotboll.",
    "width": 1200,
    "height": 800
  },
  "Vattenskidor": {
    "file": "vattenskidor.webp",
    "alt": "Vattenskidåkare på en slalomskida rundar en boj efter en motorbåt.",
    "width": 1200,
    "height": 800
  },
  "Pärkspel": {
    "file": "parkspel.webp",
    "alt": "Pärkspelare på en gräsplan spelar bollen med handen.",
    "width": 1200,
    "height": 800
  },
  "Varpa": {
    "file": "varpa.webp",
    "alt": "En utövare kastar en flat varpa mot en målpinna.",
    "width": 1200,
    "height": 800
  },
  "Stångstörtning": {
    "file": "stangstortning.webp",
    "alt": "En utövare balanserar en lång trästång med den grova änden uppåt före kastet.",
    "width": 1200,
    "height": 800
  },
  "Voltige – akrobatik till häst": {
    "file": "voltige.webp",
    "alt": "En voltigeutövare knästår med utsträckta armar på en häst i rörelse.",
    "width": 1200,
    "height": 800
  },
  "Florett för fäktmästare": {
    "file": "florett-faktmastare.webp",
    "alt": "Två fäktmästare möts med florett inför åskådare i en äldre fäktsal.",
    "width": 1200,
    "height": 800
  },
  "Sabel för fäktmästare": {
    "file": "sabel-faktmastare.webp",
    "alt": "Två fäktmästare möts i en sabelduell i en historisk fäktsal.",
    "width": 1200,
    "height": 800
  },
  "500 meter frisim": {
    "file": "frisim-500m.webp",
    "alt": "Tre simmare i tidstypiska dräkter simmar i öppet hav utanför en kust.",
    "width": 1200,
    "height": 800
  },
  "1 200 meter frisim": {
    "file": "frisim-1200m.webp",
    "alt": "En långdistanssimmare i öppet hav med en ångbåt i bakgrunden.",
    "width": 1200,
    "height": 800
  },
  "1 000 meter frisim": {
    "file": "frisim-1000m.webp",
    "alt": "Två simmare tävlar i en flod med åskådare längs stranden.",
    "width": 1200,
    "height": 800
  },
  "4 000 meter frisim": {
    "file": "frisim-4000m.webp",
    "alt": "Långdistanssimmare i Seine med en följebåt och bro i bakgrunden.",
    "width": 1200,
    "height": 800
  },
  "Raka höga hopp – herrar": {
    "file": "raka-hoga-hopp-herrar.webp",
    "alt": "En manlig simhoppare gör ett rakt huvudhopp från ett högt trätorn.",
    "width": 1200,
    "height": 800
  },
  "Raka höga hopp – damer": {
    "file": "raka-hoga-hopp-damer.webp",
    "alt": "En simhoppare gör ett rakt huvudhopp från ett högt hopptorn.",
    "width": 1200,
    "height": 800
  },
  "Hinderlöpning 4 000 meter": {
    "file": "hinderlopning-4000m.webp",
    "alt": "Löpare tar sig över ett stadigt trähinder på en tidig löparbana.",
    "width": 1200,
    "height": 800
  },
  "Hinderlöpning 2 590 meter": {
    "file": "hinderlopning-2590m.webp",
    "alt": "En löpare passerar ett träbomshinder medan övriga tävlande följer efter.",
    "width": 1200,
    "height": 800
  },
  "Hinderlöpning 3 200 meter": {
    "file": "hinderlopning-3200m.webp",
    "alt": "Hinderlöpare passerar ett träbomshinder och landar i en vattengrav.",
    "width": 1200,
    "height": 800
  },
  "Viktkastning – 56 pund": {
    "file": "viktkastning-56-pund.webp",
    "alt": "En viktkastare med båda händerna på handtaget till en tung järnvikt i kastcirkeln.",
    "width": 1200,
    "height": 800
  },
  "Diskuskastning i grekisk stil": {
    "file": "diskus-grekisk-stil.webp",
    "alt": "Diskuskastare på ett sluttande underlag med diskusen i höger hand.",
    "width": 1200,
    "height": 800
  },
  "Vikbar kajak – enmansbåt, 10 km": {
    "file": "vikbar-kajak-k1.webp",
    "alt": "En paddlare i en vikbar dukklädd kajak med dubbelbladig paddel.",
    "width": 1200,
    "height": 800
  },
  "Vikbar kajak – tvåmansbåt, 10 km": {
    "file": "vikbar-kajak-k2.webp",
    "alt": "Två paddlare i en dukklädd tvåmanskajak med varsin dubbelbladig paddel.",
    "width": 1200,
    "height": 800
  },
  "Kajak K1 – 10 000 meter": {
    "file": "kajak-k1-10000m.webp",
    "alt": "En ensam tävlingspaddlare i en smal kajak på en långdistansbana.",
    "width": 1200,
    "height": 800
  },
  "Kajak K2 – 10 000 meter": {
    "file": "kajak-k2-10000m.webp",
    "alt": "Två tävlingspaddlare i en lång smal kajak med dubbelbladiga paddlar.",
    "width": 1200,
    "height": 800
  },
  "Kanadensare C2 – 10 000 meter": {
    "file": "kanadensare-c2-10000m.webp",
    "alt": "Två knästående kanotister paddlar med enkelbladiga paddlar i en öppen kanot.",
    "width": 1200,
    "height": 800
  },
  "Segling – O-jolle": {
    "file": "segling-o-jolle.webp",
    "alt": "En ensam seglare i en träbyggd O-jolle med ett trekantigt storsegel.",
    "width": 1200,
    "height": 800
  },
  "Segling – Firefly": {
    "file": "segling-firefly.webp",
    "alt": "En ensam seglare kappseglar i en Fireflyjolle med storsegel och fock.",
    "width": 1200,
    "height": 800
  },
  "Segling – Starbåt": {
    "file": "segling-starbat.webp",
    "alt": "Två seglare kappseglar i en Starbåt med storsegel och fock.",
    "width": 1200,
    "height": 800
  },
  "Segling – Tempest": {
    "file": "segling-tempest.webp",
    "alt": "Två seglare i en Tempestkölbåt, en utanför relingen i trapets.",
    "width": 1200,
    "height": 800
  },
  "Segling – Tornado": {
    "file": "segling-tornado.webp",
    "alt": "Två seglare på en Tornadokatamaran med två parallella skrov.",
    "width": 1200,
    "height": 800
  },
  "Alpinism – olympiskt hederspris": {
    "file": "alpinism-hederspris.webp",
    "alt": "Bergsbestigare med rep och isyxor på en snöklädd bergssluttning.",
    "width": 1200,
    "height": 800
  },
  "Aeronautik – olympiskt hederspris": {
    "file": "aeronautik-hederspris.webp",
    "alt": "Ett tidigt segelflygplan med långa vingar flyger över berg.",
    "width": 1200,
    "height": 800
  },
  "Singlestick – käppfäktning": {
    "file": "singlestick.webp",
    "alt": "Två utövare i historiska fäktmasker möts med träkäppar och handskydd.",
    "width": 1200,
    "height": 800
  },
  "Värja för fäktmästare": {
    "file": "varja-faktmastare.webp",
    "alt": "Två äldre tiders fäktmästare möts med värja utomhus.",
    "width": 1200,
    "height": 800
  },
  "Värja – mästare och amatörer": {
    "file": "varja-mastare-amatorer.webp",
    "alt": "Två värjfäktare möts med domare och åskådare i bakgrunden.",
    "width": 1200,
    "height": 800
  },
  "Tumbling": {
    "file": "tumbling.webp",
    "alt": "En gymnast mitt i en akrobatisk volt på ett golv utan handredskap.",
    "width": 1200,
    "height": 800
  },
  "Hopp över sidohäst": {
    "file": "hopp-sidohast.webp",
    "alt": "En gymnast gör ett hopp över en tvärställd gymnastikhäst utan byglar.",
    "width": 1200,
    "height": 800
  },
  "Gymnastisk mångkamp med friidrott": {
    "file": "gymnastik-friidrott.webp",
    "alt": "En gymnast utför en övning i barr, medan andra tävlingsredskap syns i bakgrunden.",
    "width": 1200,
    "height": 800
  },
  "Gymnastik – redskapsmångkamp i juli": {
    "file": "gymnastik-redskapsmangkamp-juli.webp",
    "alt": "En gymnast utför ett moment i räck på en utomhusplats för gymnastik.",
    "width": 1200,
    "height": 800
  },
  "Gymnastik – friidrottens tremångkamp": {
    "file": "gymnastik-friidrott-tremangkamp.webp",
    "alt": "En deltagare i friidrottens tremångkamp utför en kulstötning.",
    "width": 1200,
    "height": 800
  },
  "Gymnastik – fyrredskapsmångkamp i oktober": {
    "file": "gymnastik-fyrredskap-oktober.webp",
    "alt": "En gymnast arbetar på en historisk läderklädd häst med gymnastikredskap i bakgrunden.",
    "width": 1200,
    "height": 800
  },
  "Laggymnastik med friidrott": {
    "file": "laggymnastik-friidrott.webp",
    "alt": "Gymnaster från en förening förbereder sig för lagmångkamp med redskap och friidrott.",
    "width": 1200,
    "height": 800
  },
  "Hinderlöpning 2 500 meter": {
    "file": "hinderlopning-2500m.webp",
    "alt": "Löpare passerar ett lågt stenstaket i en tidig hinderlöpning.",
    "width": 1200,
    "height": 800
  },
  "Medleystafett 1 600 meter": {
    "file": "medleystafett-1600m.webp",
    "alt": "Två stafettlöpare växlar genom beröring utan stafettpinne.",
    "width": 1200,
    "height": 800
  },
  "Laglöpning på bana": {
    "file": "laglopning-bana.webp",
    "alt": "En grupp löpare tävlar på bana i en tidig lagtävling.",
    "width": 1200,
    "height": 800
  },
  "Spjutkastning – fri stil": {
    "file": "spjutkastning-fri-stil.webp",
    "alt": "En spjutkastare förbereder ett kast med historiskt spjut.",
    "width": 1200,
    "height": 800
  },
  "All-around championship – tiokampens föregångare": {
    "file": "all-around-championship.webp",
    "alt": "En mångkampare tävlar i stavhopp på en regnvåt idrottsplats.",
    "width": 1200,
    "height": 800
  },
  "Gång 10 kilometer – damer": {
    "file": "gang-10km-damer.webp",
    "alt": "Kvinnliga tävlingsgångare på en väg under tidigt 1990-tal.",
    "width": 1200,
    "height": 800
  },
  "Gång 50 kilometer – herrar": {
    "file": "gang-50km-herrar.webp",
    "alt": "Manliga tävlingsgångare under ett långt lopp på landsväg.",
    "width": 1200,
    "height": 800
  },
  "Individuellt tempolopp på cykelbana": {
    "file": "bancykel-tempolopp.webp",
    "alt": "En ensam bancyklist kör ett individuellt tempolopp på velodrom.",
    "width": 1200,
    "height": 800
  },
  "10 kilometer bancykling": {
    "file": "bancykel-10km.webp",
    "alt": "En grupp cyklister på en tidig utomhusvelodrom.",
    "width": 1200,
    "height": 800
  },
  "5 kilometer bancykling": {
    "file": "bancykel-5km.webp",
    "alt": "Cyklister tävlar i klunga på en lång tidig cykelbana.",
    "width": 1200,
    "height": 800
  },
  "20 kilometer bancykling med motorfarthållare": {
    "file": "bancykel-motorfarthallare-20km.webp",
    "alt": "En bancyklist följer efter en tidig motoriserad farthållare.",
    "width": 1200,
    "height": 800
  },
  "Bansprint 660 yards": {
    "file": "bansprint-660-yards.webp",
    "alt": "Två bancyklister spurtar sida vid sida på en utomhusbana.",
    "width": 1200,
    "height": 800
  },
  "Poänglopp i bancykling": {
    "file": "bancykel-poanglopp.webp",
    "alt": "En tävlingscyklist leder en klunga i ett poänglopp på velodrom.",
    "width": 1200,
    "height": 800
  },
  "Kajakstafett 4 × 500 meter": {
    "file": "kajakstafett-4x500.webp",
    "alt": "Två enmanskajaker vid en växling i en historisk kajakstafett.",
    "width": 1200,
    "height": 800
  },
  "Kanadensare C1 – 10 000 meter": {
    "file": "kanadensare-c1-10000m.webp",
    "alt": "En knästående ensam kanotist paddlar en öppen tävlingskanot.",
    "width": 1200,
    "height": 800
  },
  "Kanadensare C2 – 500 meter, herrar": {
    "file": "kanadensare-c2-500m-herrar.webp",
    "alt": "Två knästående kanotister tävlar i en öppen sprintkanot.",
    "width": 1200,
    "height": 800
  },
  "Kanadensare C1 – 500 meter, herrar": {
    "file": "kanadensare-c1-500m-herrar.webp",
    "alt": "En ensam kanotist i en öppen C1-sprintkanot med enkelbladig paddel.",
    "width": 1200,
    "height": 800
  },
  "Livräddning i vatten": {
    "file": "livraddning-vatten.webp",
    "alt": "En simmare bogserar en räddningsdocka mot en roddbåt.",
    "width": 1200,
    "height": 800
  },
  "Dubbelfyra med styrman – damer": {
    "file": "rodd-dubbelfyra-styrman-damer.webp",
    "alt": "Fyra kvinnliga roddare med två åror var och en styrman.",
    "width": 1200,
    "height": 800
  },
  "Lättviktsfyra utan styrman – herrar": {
    "file": "rodd-lattviktsfyra-herrar.webp",
    "alt": "Fyra roddare i en lättviktsfyra utan styrman.",
    "width": 1200,
    "height": 800
  },
  "Lättviktsdubbelsculler – damer och herrar": {
    "file": "rodd-lattviktsdubbelsculler.webp",
    "alt": "Två roddare i en dubbelsculler med två åror var.",
    "width": 1200,
    "height": 800
  },
  "Segling – 12-fotsjolle": {
    "file": "segling-12-fotsjolle.webp",
    "alt": "En ensam seglare i en traditionell klinkbyggd 12-fotsjolle.",
    "width": 1200,
    "height": 800
  },
  "Segling – olympisk entypsjolle 1924": {
    "file": "segling-entypsjolle-1924.webp",
    "alt": "En ensam seglare i en tidstypisk olympisk entypsjolle på en flod.",
    "width": 1200,
    "height": 800
  },
  "Segling – öppen klass i Paris": {
    "file": "segling-oppen-klass-paris.webp",
    "alt": "Segelbåtar i olika storlekar kappseglar på en flod.",
    "width": 1200,
    "height": 800
  },
  "Bågskytte – Double York Round": {
    "file": "bagskytte-double-york.webp",
    "alt": "Manliga bågskyttar använder traditionella långbågar mot tavlor på långt håll.",
    "width": 1200,
    "height": 800
  },
  "Bågskytte – Double National Round": {
    "file": "bagskytte-double-national.webp",
    "alt": "Kvinnliga bågskyttar i tidstypiska kläder skjuter med långbåge mot tavlor.",
    "width": 1200,
    "height": 800
  },
  "Bågskytte – kontinental stil": {
    "file": "bagskytte-kontinental-stil.webp",
    "alt": "En bågskytt skjuter en pil mot en rund tavla på en gräsplan.",
    "width": 1200,
    "height": 800
  },
  "Segelflyg": {
    "file": "segelflyg.webp",
    "alt": "Ett tidigt motorlöst segelflygplan på låg höjd vid ett flygfält.",
    "width": 1200,
    "height": 800
  },
  "Ballongflygning": {
    "file": "ballongflygning.webp",
    "alt": "En tidig gasballong med flätad korg stiger från ett öppet fält.",
    "width": 1200,
    "height": 800
  },
  "Boule – jeu lyonnais": {
    "file": "boule-jeu-lyonnais.webp",
    "alt": "En boule-spelare kastar klot mot en liten målkula på en grusbana.",
    "width": 1200,
    "height": 800
  },
  "Längdskidor – 18 kilometer, herrar": {
    "file": "langdskidor-18km-herrar.webp",
    "alt": "En längdskidåkare använder klassisk diagonalåkning i ett snöigt skogslandskap.",
    "width": 1200,
    "height": 800
  },
  "Längdskidor – 20 kilometer, damer": {
    "file": "langdskidor-20km-damer.webp",
    "alt": "En längdskidåkare använder fri stil på en preparerad snöbana.",
    "width": 1200,
    "height": 800
  },
  "Hastighetsåkning på skridskor – allround": {
    "file": "skridsko-allround.webp",
    "alt": "Två hastighetsåkare på en historisk utomhusbana, som illustration av en allrounddistans.",
    "width": 1200,
    "height": 800
  },
  "Friidrottens femkamp för damer": {
    "file": "friidrott-femkamp-damer.webp",
    "alt": "En kvinnlig mångkampare passerar höjdhoppsribban med en tidstypisk teknik.",
    "width": 1200,
    "height": 800
  },
  "3 000 meter löpning – damer": {
    "file": "lopning-3000m-damer.webp",
    "alt": "Kvinnliga löpare i ett slätt 3 000-meterslopp på bana.",
    "width": 1200,
    "height": 800
  },
  "Laggymnastik i barr och räck – Aten 1896": {
    "file": "laggymnastik-barr-rack-1896.webp",
    "alt": "Ett lag gymnaster utför samordnade övningar i barr på en utomhusplats.",
    "width": 1200,
    "height": 800
  },
  "Fyra med styrman – damer": {
    "file": "rodd-fyra-styrman-damer.webp",
    "alt": "Fyra kvinnliga roddare med en enda åra var och en styrman.",
    "width": 1200,
    "height": 800
  },
  "Laggymnastik med handredskap – damer": {
    "file": "laggymnastik-handredskap-damer.webp",
    "alt": "En grupp kvinnliga gymnaster utför samordnade övningar med handredskap.",
    "width": 1200,
    "height": 800
  },
  "Hantelmångkamp – St. Louis 1904": {
    "file": "hantelmangkamp-1904.webp",
    "alt": "En tyngdlyftare lyfter en tidstypisk hantel med fasta runda vikter.",
    "width": 1200,
    "height": 800
  },
  "Cricket – Paris 1900": {
    "file": "cricket-paris-1900.webp",
    "alt": "En slagman och en wicketkeeper i tidstypiska cricketkläder på en gräsplan.",
    "width": 1200,
    "height": 800
  },
  "Lacrosse – St. Louis och London": {
    "file": "lacrosse-1904-1908.webp",
    "alt": "Lacrossespelare springer med nätförsedda träklubbor mot ett mål.",
    "width": 1200,
    "height": 800
  },
  "4 × 50 yards frisim": {
    "file": "simstafett-4x50-yards.webp",
    "alt": "En simmare startar nästa etapp i en tidstypisk fristafett.",
    "width": 1200,
    "height": 800
  },
  "Modern femkamp – herrarnas lagtävling": {
    "file": "modern-femkamp-lag-herrar.webp",
    "alt": "En femkampare genomför hästhoppning under en historisk modern femkamp.",
    "width": 1200,
    "height": 800
  },
  "Bancykling i miles – St. Louis 1904": {
    "file": "bancykel-miles-1904.webp",
    "alt": "En grupp bancyklister i tidstypiska tävlingskläder tävlar på en oval bana.",
    "width": 1200,
    "height": 800
  },
  "Segling – 30 och 40 m² skärgårdskryssare": {
    "file": "segling-skargardskryssare-30-40.webp",
    "alt": "Två smala klassiska skärgårdskryssare med höga segel på öppet vatten.",
    "width": 1200,
    "height": 800
  },
  "Cykelpolo – London 1908": {
    "file": "cykelpolo-1908.webp",
    "alt": "Cykelpolospelare använder långa klubbor för att föra en boll över gräs.",
    "width": 1200,
    "height": 800
  },
  "Kaatsen – Amsterdam 1928": {
    "file": "kaatsen-1928.webp",
    "alt": "En kaatsenspelare slår en liten boll med handen på en gräsplan.",
    "width": 1200,
    "height": 800
  },
  "Sumo – Tokyo 1964": {
    "file": "sumo-1964.webp",
    "alt": "Två sumobrottare möts i en cirkelformad dohyō-ring.",
    "width": 1200,
    "height": 800
  },
  "Kyūdō – Tokyo 1964": {
    "file": "kyudo-1964.webp",
    "alt": "En kyūdō-utövare spänner en asymmetrisk japansk långbåge.",
    "width": 1200,
    "height": 800
  },
  "Kendō – Tokyo 1964": {
    "file": "kendo-1964.webp",
    "alt": "Två kendō-utövare i traditionella skydd tränar med shinai.",
    "width": 1200,
    "height": 800
  },
  "Automobil- och motorcykeltävlingar – Paris 1900": {
    "file": "automobil-motorcykeltavling-1900.webp",
    "alt": "En tidig automobil och en motorcykel färdas på en landsväg under en historisk utställningstävling.",
    "width": 1200,
    "height": 800
  },
  "Brandkårstävlingar – Paris 1900": {
    "file": "brandkarstavlingar-1900.webp",
    "alt": "Brandmän i tidstypiska uniformer visar en övning med slang och spruta.",
    "width": 1200,
    "height": 800
  },
  "Sportfiske – Paris 1900": {
    "file": "sportfiske-1900.webp",
    "alt": "Sportfiskare med långa spön längs en flodstrand.",
    "width": 1200,
    "height": 800
  }
};
  const viewLabels={oddBookView:'Uppslagsverk',oddTimelineView:'Historisk tidslinje',oddSwedenView:'Svenska medaljer'};
  for(const [id,label] of Object.entries(viewLabels)){
    const button=document.getElementById(id);
    if(button)button.textContent=label;
  }
  // The searchable sport selector remains visible; expand the duplicate browse index on demand.
  const sportIndex=document.getElementById('sportIndex');
  if(sportIndex)sportIndex.open=false;
  for(const article of document.querySelectorAll('#entries article')){
    if(article.querySelector('.heritage-article-head'))continue;
    const copy=article.querySelector('.copy');
    const originalFigure=article.querySelector(':scope > figure');
    if(!copy||!originalFigure)continue;
    const head=document.createElement('div');
    head.className='heritage-article-head';
    for(const selector of ['.meta','.sport-tag','h2','.history-save','.years','.quality-mark','.audit-mark']){
      const node=copy.querySelector(':scope > '+selector);
      if(node)head.append(node);
    }
    const media=document.createElement('div');
    media.className='heritage-media';
    const title=head.querySelector('h2')?.textContent.trim();
    const art=Object.prototype.hasOwnProperty.call(illustrations,title)?illustrations[title]:null;
    if(art){
      const fig=document.createElement('figure');
      fig.className='heritage-illustration';
      const img=document.createElement('img');
      img.alt=art.alt;
      img.loading='lazy';
      img.decoding='async';
      img.width=art.width||1200;
      img.height=art.height||750;
      img.src='./heritage-illustrations/'+art.file;
      const caption=document.createElement('figcaption');
      caption.textContent='AI-genererad historisk illustration · inte ett arkivfoto.';
      fig.append(img,caption);
      media.append(fig);
      // Keep genuine archive/context material, including period illustrations.
      // Schematic placeholders are superseded by the new individual illustrations.
      const archival=article.dataset.photo!=='pending';
      if(archival){
        const archive=document.createElement('div');
        archive.className='heritage-archive';
        const label=document.createElement('p');
        label.className='heritage-archive-heading';
        label.textContent='Ur det historiska arkivet';
        archive.append(label,originalFigure);
        media.append(archive);
      }else{
        originalFigure.remove();
      }
      img.addEventListener('error',()=>{
        const notice=document.createElement('p');
        notice.textContent='Illustrationen kunde inte hämtas. Ladda om sidan för att försöka igen.';
        fig.remove();
        if(!archival)media.prepend(notice);
      },{once:true});
    }else media.append(originalFigure);
    article.prepend(head,media);
    // Presentation only: the native detail elements and every result row are
    // retained. Move them below the editorial story into one full-width section.
    const resultDeck=document.createElement('div');
    resultDeck.className='heritage-result-deck';
    const sources=document.createElement('details');
    sources.className='heritage-sources';
    const sourceButton=document.createElement('summary');sourceButton.textContent='Källor';
    const sourceBody=document.createElement('div');sourceBody.className='heritage-source-content';
    sources.append(sourceButton,sourceBody);
    const notes=document.createElement('div');notes.className='heritage-source-group heritage-result-notes';
    const notesHeading=document.createElement('h4');notesHeading.textContent='Om resultatlistorna';notes.append(notesHeading);
    // Old pipeline status is internal. Keep the factual caveats and citations
    // available, but don't surface build-progress boilerplate on a sports page.
    for(const node of head.querySelectorAll('.quality-mark,.audit-mark'))node.hidden=true;
    const cleanHistoryNote=value=>String(value).replace(/^(?:Källa: historiska tävlingsregister(?: och Pekings officiella resultatbok)?|Historiskt kontrollerade medaljörer|Historiska medaljresultat enligt källan|Medaljresultat från historiska register)\.\s*/u,'').replace(/Fullständig verifierad resultatintegration(?: i OS-arkivet)? återstår\.\s*/gu,'').replace(/;\s*fullständig verifierad resultatintegration återstår\.\s*/gu,'. ').trim();
    for(const detail of copy.querySelectorAll(':scope > .historical-results')){
      const summary=detail.querySelector(':scope > summary');
      const labels={
       'Historiska medaljörer och resultat':'Medaljörer',
       'Historiska medaljörer':'Medaljörer',
       'Historiska uppvisningsresultat':'Uppvisningsresultat',
       'Historiska uppvisningsuppgifter':'Uppvisningsresultat',
       'Historiska hederspristagare':'Hederspristagare',
       'Historiskt program och dokumenterade resultat':'Program och resultat',
       'Historiska sidotävlingsresultat (urval)':'Sidotävlingar (urval)',
       'Historiska matchpar – urval, utan bevarade slutplaceringar':'Matchpar (urval)',
       'Historiska konstmedaljer – två svenska guldtävlingar i urval':'Konstmedaljer (urval)',
      };
      if(summary&&labels[summary.textContent.trim()])summary.textContent=labels[summary.textContent.trim()];
      for(const note of [...detail.querySelectorAll('.history-note')]){
       const original=note.textContent.trim(),clean=cleanHistoryNote(original);
       if(clean!==original||original.startsWith('Källa:')||original.startsWith('Referens:')){
        const citation=note.cloneNode(true);citation.classList.remove('history-note');
        citation.textContent=original.replace(/Fullständig verifierad resultatintegration(?: i OS-arkivet)? återstår\.\s*/gu,'').replace(/;\s*fullständig verifierad resultatintegration återstår\.\s*/gu,'. ').trim();
        // Keep the source and reservation accessible in the source panel.
        notes.append(citation);
        if(clean&&!clean.startsWith('Referens:')&&!clean.startsWith('Källa:'))note.textContent=clean;
        else note.remove();
       }
      }
      resultDeck.append(detail);
    }
    for(const archive of copy.querySelectorAll(':scope > .archive')){
      const summary=archive.querySelector(':scope > summary');if(summary)summary.textContent='Tävlingsresultat';
      resultDeck.append(archive);
    }
    // Move the existing source nodes, including image rights, rather than
    // deleting citations. The photo's caption/attribution still stays visible.
    for(const original of [...copy.querySelectorAll(':scope > .source,:scope > .event-sources'),...media.querySelectorAll('figure .source')]){
      const group=document.createElement('div');group.className='heritage-source-group';
      const h=document.createElement('h4');h.textContent=original.querySelector(':scope > summary')?.textContent.trim()||'Källor';
      group.append(h);
      for(const node of [...original.childNodes])if(node.nodeName!=='SUMMARY'){
        // Retain editorial/rights metadata internally without displaying the dated audit boilerplate.
        if(node.nodeType===1&&/^Faktagenomgång 2026-12-09\./u.test(node.textContent.trim()))node.hidden=true;
        group.append(node);
      }
      original.remove();sourceBody.append(group);
    }
    if(notes.childNodes.length>1)sourceBody.append(notes);
    // All articles have references; an archive-only card can later add live
    // result citations to this same panel.
    if(sourceBody.childNodes.length||resultDeck.querySelector('.archive')){
      sources.addEventListener('toggle',()=>{if(sources.open){const archive=resultDeck.querySelector('.archive');if(archive)archiveLoad(archive)}});
      resultDeck.append(sources);
    }
    if(resultDeck.childNodes.length)article.append(resultDeck);

  }
  document.documentElement.classList.add('heritage-edition');
})();
