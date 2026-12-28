# Fråga OS-kollen: kostnadsfria externa källor

Separat läsmodul `public/ask-external.mjs`, utan AI, konto eller API-nyckel. Inga anrop vid start, ingen ändring av arkivets resultat. Anrop sker bara efter aktiv fråga och när arkivet inte innehåller den efterfrågade historiska/biografiska informationen.

## API till frågemotorn

```js
const { lookupExternal } = await import('./ask-external.mjs?v=1')
const answer = await lookupExternal({
  question, // behandlas enbart lokalt; skickas aldrig som frågetext
  entity: {name: verifiedName, qid: verifiedQid, wiki: reviewedTitles},
  language: 'sv'
}, {signal})
```

Ämnet måste vara exakt ett av:

- `entity`: från arkivets verifierade profil, inte en QID från fri användartext. `wiki` är granskade `{lang,title}`-poster; saknas titel används namn som begränsad titel-sökning, men endast rätt Wikidata-QID godkänns.
- `edition`: `{year:1912,season:'Summer'}` eller Winter. Validera mot arkivets spel; Stockholm 1956:s specialspel får inte förväxlas med Melbourne.
- `topic`: den lokala, fasta listan olympic-games, ancient-games, olympic-flag, olympic-flame, olympic-motto, ioc, winter-games, olympic-truce, olympic-medals.

`status:'ok'` ger ett kort relevant **källutdrag**, inte en AI-sammanfattning eller en verifiering av arkivets medalj-/resultatdata. `related` betyder att artikeln är relevant men inte styrker ett direkt svar. Märk tydligt i UI med ”Extern källa · Wikipedia”, språk och revisionslänk, författarhistorik, licens. Använd textContent; inga råa HTML-utdrag. Visa relaterade källutdrag separat från osäkra svar. `not-found`, `unsupported`, `unavailable`, `rate-limited`, `cancelled`, `busy` betyder att tillräcklig källa inte kunde hämtas; inget konstruerat svar. Länk och upphovsinformation ska förbli synliga. Inget känt resultatdatum, resultat, rankning eller medalj ska någonsin ändras med denna modul.

## Begränsningar och drift

Endast GET till fasta svenska/engelska Wikipedia Action API-origin och Wikidata Action API för nedan avgränsade strukturerade personuppgifter. Inget användarstyrt URL-fält, inga omdirigeringar, ingen cookie, ingen referer, ingen proxy, inga betaltjänster. Max två sekventiella GET (svenska först; en riktad Wikidata-begäran får ersätta ett av anropen), tre träffar per titelsökning, max 64 KiB svar och 1 200 tecken råextrakt; 4 s totalbudget inkl läsning, 40 poster lokal minnescache i 15 min. Högst en pågående sökning per klient. Vid 403, 429 eller 503 avbryts hela sökningen och temporär spärr respekterar serverns Retry-After (minst fem minuter); inget automatiskt omförsök eller annat nätalias. Om källan inte räcker visar appen det. Ingen scraping av externa IOC-förbundssidor.

Exakt sidtitel, QID när känt, huvudnamnrymd, ej förgreningssida, samma positiva revision och uttrycklig CC BY-SA4.0-licens krävs. En kort sammanhängande citerad text, högst 25 ord, återges ordagrant och på originalspråk; eventuell avkortning märks med ellips. Längre artikel kan läsas via revisionslänken. Källtext behandlas alltid som data, aldrig som instruktioner.

Källor: [MediaWiki Search API](https://www.mediawiki.org/wiki/API:Search), [CORS](https://www.mediawiki.org/wiki/API:Cross-site_requests), [TextExtracts](https://www.mediawiki.org/wiki/Extension:TextExtracts), [API Usage Guidelines](https://foundation.wikimedia.org/wiki/Policy:Wikimedia_Foundation_API_Usage_Guidelines/en).

Verifiering: `node data-validation/ask-external.test.mjs` (offline fixtures). Ett normalt direkt API-anrop till 1912 års svenskspråkiga artikel returnerade HTTP 200 exakt Q8118/revision59392502 och CC BY-SA4.0 deed.sv; ändrade exchars enligt API:s högsta gräns. Separat CORS-förfrågan från produktions-origin returnerade HTTP200, Api-User-Agent tillåten, credentials false. Faktiska UI-integrations- och releasekontroller återstår.

## Ask 2.1: exakta strukturerade personuppgifter och officiella hänvisningar

Vid explicita frågor om födelsedatum (P569), dödsdatum (P570) eller registrerad längd (P2048) för en exakt QID och granskad Olympedia-identitetskälla används ett enda begränsat Wikidata `wbgetclaims`-anrop. Frågetext skickas aldrig; endast ett redan granskat offentligt QID och en av tre fasta properties. Ingen generell sökning av personer eller SPARQL. Samma samtidighets-, byte-, tids-, cache- och anropsbudget som Wikipedia, totalt högst två nätanrop. Ett rent misslyckat källmatchningsresultat kan göra ett återstående Wikipedia-anrop; konflikt, åtkomstförbud, kvotfel och timeout leder inte till alternativt anrop.

Bara exakt aktiv, okvalificerad och entydig claim, känd Gregoriansk precision/datum och enhet, samt claim-specifik källhänvisning till granskad IOC/NOC/IF-domän eller exakt Olympedia-identitetslänk, alternativt födelsedatum som överensstämmer med en sedan tidigare minst lika precis källgranskad profil. Deprecated claims räknas inte. Konflikt ger status `conflict`, ingen gissning och ingen ändring av profil/medaljer. Längd märks som registrerad längd, aldrig som ett verifierat aktuellt mått. Strukturerat resultat märks ”Wikidata – strukturerad uppgift (CC0)”, med QID/egenskapslänk, inte Wikipedia-citat eller officiellt verifierad realtidsdata. Ingen revisionsidentifierare uppges för wbgetclaims när API:t inte returnerar en sådan. Källhänvisningar till IOC/NOC/IF och Olympedia från exakt granskad profil kan visas som separata relaterade länkar; ingen av dessa sidor hämtas automatiskt. Domän, HTTPS, port, path och query kontrolleras; inga generella URL:er eller redirect-parametrar.

Officiell källtillgång undersökt 28 december 2026:
- IOC anger sin publika resultatsida och Olympic World Library. Den här undersökningen fann inget dokumenterat, kostnadsfritt offentligt IOC-API med full historik; ODF är ett avtalat kundflöde, inte en allmän anonym sök-API. IOC-sidan robotbegränsade sökverktyget. Inga försök att kringgå.
- FIS har dokumenterat offentligt API för utvalda kalender-/deltagar-/poänglistor i ZIP samt homologering, sanktioner och status, inte historiska olympiska resultat eller liveflöden. Public OpenAPI-dokumentation laddades normalt HTTP200; 10 anrop/minut som standard, använd publika dataflöden, ingen scraping eller kommersiell vidareanvändning/redistribution. Begränsningarna gör en generell direkt användarsökning olämplig, och appen skickar därför inga FIS-API-anrop i denna förändring.
- World Athletics WebCIS kräver konto för sin professionella tjänst. Ingen registrering eller betaltjänst används.
- Wikidata:s strukturdata licensieras CC0. Ett normalt direkt `wbgetclaims`-anrop för Lydia Ko Q6707639/P569 fick timeout efter 8 s, inte ett verifierat live-svar; inget nytt försök. Strukturerade egenskaper är verifierade med offline-fixtures, inte produktionstrafik.

Dokumentation: [FIS Data Access for Developers](https://www.fis-ski.com/inside-fis/document-library/fis-data-access-for-developers), [FIS Public API](https://api.fis-ski.com/documentation/public), [FIS Terms](https://www.fis-ski.com/terms-and-conditions), [IOC Olympic results FAQ](https://www.olympics.com/ioc/faq/sports-programme-and-results/where-can-i-find-the-medallists-and-results-of-the-olympic-games), [IOC Olympic World Library media kit](https://www.olympics.com/ioc/milano-cortina-2026-media-kit), [World Athletics WebCIS](https://cis.worldathletics.org/about), [Wikidata data access](https://www.wikidata.org/wiki/Wikidata:Data_access), [Wikidata CC0 licensing](https://www.wikidata.org/wiki/Wikidata:Licensing).

Regression: `node data-validation/ask-external.test.mjs`, `node data-validation/ask-structured.test.mjs`. Zero paid/model calls.
