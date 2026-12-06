# Resultatproduktion – arbetskö

Uppdaterad 2026-12-05. Baslinje: två längdgrenar 1924, 91 resultatposter i v0.8.2. Kontrollera alltid aktuell main och publicerad täckningsfil innan arbete. Uppdatera denna arbetskö med färdiga grenar, exakta källsidor, kvarstående problem och nästa konkreta steg. Ändra inte resultatstatus utan verifierade data.

## Maskinläsbar produktion – 2026-12-06

- Bekräftad Firebase-deploy 47614645749: 211 resultatposter i åtta grenar, inklusive damernas konståkning 1924 (10 nya). Importmotorns registrerade filer är facit, inte historisk baslinje nedan.
- Ny strukturerad källadapter: `results-sources/README.md`, `results-sources/registry.json`. Pilotkörning 47619711971 producerade 90 kandidater automatiskt. Arbetsfilerna finns i `results-drafts/wiki/1928-cross-country-18km.json` (49) och `results-drafts/wiki/1928-cross-country-50km.json` (41). Inga av dessa är publicerade.
- Nästa konkreta verifiering: 50 km 1928. Originalrapportens PDF-sida 8 har 30 fullföljande och 11 DNF. Kandidaternas antal stämmer, men plats 26 (JPN) har 6:05:50 i Wikipedia mot 6:08:50 i originalrapporten. Kontrollera visuell originaltabell inklusive namn/NOC, DNF och tid; dokumentera tillåten återgivning av självständigt verifierade historiska fakta. Använd aldrig Wikipedia-licensen som automatiskt besked om Sports Reference:s underliggande rättigheter. Lägg endast färdig, rättighetskontrollerad batch i results-inbox/ enligt pipeline.
- 18 km 1928: officiell rapport anger 44 i mål och 5 ej i mål; den digitala tabellen 45 respektive 4. Granska exakt vilken rad som avviker, samt rangordningen vid delad tid. Originalrapportens PDF-sida 10 måste verifieras visuellt; tidigare screenshot-försök misslyckades. Ingen import förrän skillnaden klarlagts.
- Herrarnas konståkning 1924 finns som tidigare OCR-utkast `results-drafts/1924-figure-skating-men.extracted.json` (11 av 13 kandidatrader); kvarstår som alternativ om en källa blockeras. Prioritera maskinläsbara, återanvändbara källor före nya OCR-profiler. Ingen dubbelimport av damkonståkningen.
- För nya källor: lägg endast in kontrollerade profiler med oberoende deltagarantal, proveniens och tydlig rättighetsstatus; skapa inte ny workflow per källa. Källadapter och importmotor har separata kvalitetsgrindar.

## Prioriterade leveranser
1. [ ] St. Moritz 1928, längdskidor 18 km och 50 km. Originalrapport: https://digital.la84.org/digital/api/collection/p17103coll8/id/18411/download . Sök i rapporten efter "Epreuve 6" / "Concurrents inscrits : 83" (18 km, 49 startande, 44 i mål) och "Concurrents inscrits : 72" (50 km, 41 startande, 30 i mål). OCR-texten är flerkolumnig och kan blanda placeringar; kontrollera originalsidans bild före transkribering. PDF-screenshotverktyget misslyckades vid första försöket; prova sidbilder i samlingsvyn, alternativ officiell kopia eller nästa uppgift. Förväntad målpopulation: 90 startposter; DNS endast om faktiskt dokumenterade. Rapportens moderna digitalisering har separat copyrightnotis; återge endast självständigt sammanställda tillåtna fakta, inte sidbilder eller text, och kontrollera villkor.
2. [x] Chamonix 1924, hastighetsåkning på skridskor, 500/1500/5000/10000 m och mångkamp. Originalrapport: https://digital.la84.org/digital/collection/p17103coll8/id/13498/ ; tryckta sidor 669–677, tävling 127–131 enligt innehållsförteckningen https://www.olympic-museum.de/o-reports/olympic-games-official-report-1924.php . Kontrollera exakt sida och tids-/poängenhet. Hantera delade placeringar och mångkamp separat.
3. [ ] Chamonix 1924, konståkning (tävlingsnummer 132–134, samma originalrapport, omkring s. 678–687). Kontrollera placeringar och poängformat.
4. [ ] Chamonix 1924, backhoppning (tävlingsnummer 137) och nordisk kombination (138), samma originalrapport, omkring s. 693–700. Skilj historiskt redovisade resultat från senare officiella korrigeringar; ändra inte medaljer utan dokumentation.
5. [ ] St. Moritz 1928, skridskor och övriga individuella grenar, samma 1928 års originalrapport.
6. [ ] Övriga historiska vinter-OS med tillgängliga och tillåtna originaltabeller.

## Arbetssätt
- Arbeta med en konkret gren först, inte allmän sökning. Vid blockerare efter ett rimligt försök, byt direkt till nästa punkt. En verifierad komplett gren är bättre än en stor ambition utan leverans.
- Matcha mot arkivets befintliga ID och råa grennamn. Om namn inte säkert kan matchas, behåll verifierade resultat med null-ID och markera detta; koppla aldrig fel person. Rätta arkivnamn endast med entydig identitet, bevara alias.
- Gör inte den pilotunika rank>6-markeringen generell; generalisera per gren vid första nya import. Hantera resultatformat och delade placeringar. Ange källor och kontrollera återanvändningsvillkor.
- Registrera filer i const resultFiles så att befintlig coverage-generator räknar dem. Kontrollera att resultatvyn, profiler, validering och publicering fungerar. Inga fabricerade data, inga onödiga deployer. Dokumentera delunderlag utanför public/ om en verifierad batch inte kan färdigställas.
- Den stora KeithGalli/Olympics-Dataset-importen är blockerad tills underliggande återpubliceringsrättigheter är klarlagda. Upprepa inte samma sökning varje timme. En MIT-licens på kod räcker inte för underliggande data.

## Extra körning 2026-12-05
- 1928-rapportens nedladdningslänk var otillgänglig. Alternativ: annan digitaliserad officiell rapport/sidbilder.
- Skridskor 1924: samtliga fem grenar, 110 startposter, alla matchade mot exakt rått ID, gren och medalj. Originalrapportens tryckta s. 670, 672, 674, 676 kontrollerade visuellt. Ny fil public/results/1924-winter-speed-skating-v1.json. Inga DNS-poster tillagda; originalrapportens mångkamp räknar 22 deltagare medan rådata och modern resultatlista har 23 (Tebbit). Nästa: konståkning s. 678–687 eller alternativ 1928-rapport.
