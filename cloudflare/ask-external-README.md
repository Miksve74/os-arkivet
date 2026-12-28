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

Endast GET till fasta svenska/engelska Wikipedia Action API-origin. Inget användarstyrt URL-fält, inga omdirigeringar, ingen cookie, ingen referer, ingen proxy, inga betaltjänster. Max två sekventiella GET (svenska först), tre träffar per titelsökning, max 64 KiB svar och 1 200 tecken råextrakt; 4 s totalbudget inkl läsning, 40 poster lokal minnescache i 15 min. Högst en pågående sökning per klient. Vid 403, 429 eller 503 avbryts hela sökningen och temporär spärr respekterar serverns Retry-After (minst fem minuter); inget automatiskt omförsök eller annat nätalias. Om källan inte räcker visar appen det. Ingen scraping av externa IOC-förbundssidor.

Exakt sidtitel, QID när känt, huvudnamnrymd, ej förgreningssida, samma positiva revision och uttrycklig CC BY-SA4.0-licens krävs. En kort sammanhängande citerad text, högst 25 ord, återges ordagrant och på originalspråk; eventuell avkortning märks med ellips. Längre artikel kan läsas via revisionslänken. Källtext behandlas alltid som data, aldrig som instruktioner.

Källor: [MediaWiki Search API](https://www.mediawiki.org/wiki/API:Search), [CORS](https://www.mediawiki.org/wiki/API:Cross-site_requests), [TextExtracts](https://www.mediawiki.org/wiki/Extension:TextExtracts), [API Usage Guidelines](https://foundation.wikimedia.org/wiki/Policy:Wikimedia_Foundation_API_Usage_Guidelines/en).

Verifiering: `node data-validation/ask-external.test.mjs` (offline fixtures). Ett normalt direkt API-anrop till 1912 års svenskspråkiga artikel returnerade HTTP 200 exakt Q8118/revision59392502 och CC BY-SA4.0 deed.sv; ändrade exchars enligt API:s högsta gräns. Separat CORS-förfrågan från produktions-origin returnerade HTTP200, Api-User-Agent tillåten, credentials false. Faktiska UI-integrations- och releasekontroller återstår.
