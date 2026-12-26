# OS-kollen 3.0 – navigering

Baseline: `backup-os-kollen-2.0-20261226` (`93902a24c1c9e61621b8e683c416fd6d03cfe8cc`). Independent UI patch only; never reset or replace current identity, name, biography, media or result data. Keep the backup branch. Reapply these source hunks onto the latest reviewed staging commit, run Pages build and QA, and publish only after approval.

## Navigation map

| 2.0 | 3.0 |
| --- | --- |
| Logo | Start (same home and 55-slide hero) |
| Spel | Spel → Alla spel, Världskartan, Stockholm 1912; timeline and future games remain in the edition directory |
| Sporter, Glömda grenar | Sporter → Alla sporter, Glömda OS-grenar |
| Länder, Mitt OS-land | Länder → alphabetical country directory (all NOCs including countries without medals), Mitt OS-land (same local favourite) |
| Idrottare, Medaljörer | Idrottare → Alla idrottare, Medaljörer (same participant/medalist registry) |
| Resultat, Statistik, Topplistor, national medal tables | Resultat & statistik → Resultat, Medaljtabeller, Topplistor, Jämförelser. OS-historik from Medaljtabeller; country and Games comparisons from Jämförelser; top-10 country and individual views from Topplistor. Existing sortable Glory tables preserved. |
| Media | Media (existing filters, players and related links) |

Large tablet and desktop show the six main destinations directly; phone menu has the exact same six, no duplicate shortcut menu. Search stays visible independently of the menu. Main sections use active current-page state. Existing nested athlete and edition views are retained. The home keeps the hero, 55 edition selector, medalist rail with sport/season/country filters, and quick buttons for results and media.

Result permalink: `?view=results&edition=1984-Winter&sport=Cross+Country+Skiing&event=Cross+Country+Skiing+Men%27s+15+kilometres`. Only exact indexed scope tuples can select event data. The game detail and sport detail link to the same results module. Opening from a sport offers a return action restoring its year, season, sport, event, country and result mode. The profile event popup keeps its existing return-to-profile behavior and shares the same underlying `loadResults` / `fullResultsHTML` functions. Stockholm's separate 1956 equestrian edition maps to its exact 1956 Summer equestrian result scope.

Legacy `?view=stats`, `?view=media`, `?view=results&lopp=...`, `?world=1`, `?country=...`, `?person=id:...` and `?edition=...` are retained; recognized old `?model`, `?game` and `?athlete` forms map to their canonical sections. Unknown route input is ignored, not interpreted as an athlete ID or event. Existing deep links and the standalone forgotten events URL remain. No data joins, source names, medal figures or result files are changed by this patch. The new service-worker shell caches the small navigation module and CSS.

## Validation

`node data-validation/navigation.test.mjs`; after an authorized full `bash cloudflare/build-pages.sh`, run `python data-validation/navigation-browser.py` using Chromium (`OS_TEST_BROWSER_PATH` optional). Browser script exercises the actual compiled entry point with outside requests blocked: all six sections via keyboard, 320/390/768/1024/1440 layouts, home filters, exact same 91-row Sarajevo XC race from three paths, filtered back, all-country list, favourite, Glory sort, comparisons, media list, profile event return, legacy direct routes. Native Safari and actual third-party media playback are not simulated by Chromium; this is a navigation-only change.
