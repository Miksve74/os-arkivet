# OS-kollens identitetsagent
Separat från namnagenten. Den söker dubbletter bland arkivets person-ID:n,
prioriterar medaljörer och producerar en granskningskö var sjätte timme.
Kandidater är inte bekräftade dubbletter. Namn, uppskattade födelseår,
nationalitet, sport, OS och externa ID-ankare är signaler, inte bevis.
Hela kön finns i Actions-artefakten; progress.json innehåller aggregat och
nästa starka medaljörspar (ID:n). Konflikter lämnas för utredning.

## Verifiering innan publicering
1. Kontrollera båda ID:n mot faktiska arkivrader och en unik extern profil.
2. Kräv två oberoende källor inklusive förbund/NOC eller officiella resultat,
   exakt födelsedatum och belägg för båda ID:ns OS/land/idrott.
3. Lägg endast bekräftade grupper i verified-merges.json med exakta medlems-
   namn och OS-omfattning; en blank landskod accepteras endast om samma ID, OS och sport har en entydig verifierad landsankare. Den lämnas blank; avfärdade par kan registreras i reviewed-pairs.json.
   Sammanslagningar med eventkollisioner eller ändrad omfattning stoppas.
4. Kör test.cjs med full korrigerad databas. Publiceringen applicerar enbart
   verifierat register, aldrig kön. Gamla ID:n och resultatrader bevaras,
   medan sökning, profil och ranking använder det kanoniska ID:t.
   Återställning: ta bort verifierad gruppering och bygg om.
5. Resultat- eller medaljfel hanteras separat, med verifierad exakt källrad.
   verified-result-repairs.json innehåller endast återställda medaljer
   som redan verifierats i resultattabellerna, inklusive saknade medaljrader med entydig lokal ID- och eventankare.

Agentens schemalagda skanning ändrar aldrig idrottarnas profiler direkt.
En separat verifieringsprocess går igenom kön och publicerar endast
granskade sammanslagningar. Ingen automatisk sammanslagning på enbart poäng.
