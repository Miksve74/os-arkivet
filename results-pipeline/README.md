# Resultatpipeline v1 – individuell gren, fail closed

Resultatagenten skriver EN komplett källverifierad fil i results-inbox/<år>-<sport>-<gren>-<unik>.json på main med compare-and-swap. Inga ändringar i public/, registry eller workflow. Push startar batchimporten. Spara ofullständigt material i results-drafts/ (ingen workflow). Bara fakta som får återpubliceras; källverifiering och rättigheter är agentens ansvar.

Exempel (syntetiskt, publicera inte):
```json
{
  "schema": 1,
  "year": "1924",
  "season": "Winter",
  "sport": "Figure Skating",
  "source": "Originalrapportens titel och sida",
  "sourceUrl": "https://example.org/original.pdf",
  "rights": "Dokumenterad grund för tillåten återgivning av fakta",
  "sourceVerified": true,
  "note": "Individuell gren",
  "events": [
    {
      "event": "EXAKT rådatagren",
      "title": "Svensk titel",
      "sourcePage": 680,
      "complete": true,
      "expectedRows": 1,
      "resultType": "score",
      "rows": [
        {
          "name": "Exempelnamn",
          "noc": "SWE",
          "rank": 1,
          "score": 10,
          "status": "OK",
          "medal": "Gold"
        }
      ]
    }
  ]
}
```
year, season, sport, event och NOC måste motsvara appens rådata. expectedRows räknas från originaltabellen; complete=true endast när hela grenen är verifierad. resultType time, score eller rank. time är källans tidssträng; score är tal. status OK/DNF/DNS/DSQ; rank null för ej fullföljande. medal "" eller Gold/Silver/Bronze. Delade placeringar är tillåtna. DNS utan rå-ID tillåts. Namnmatchning: exakt efter accent-/skiljeteckensnormalisering i samma OS, sport, gren, NOC. Inga fuzzyträffar. reviewedAlias {rawName,id,evidence} endast efter entydig källverifiering. Andra osäkra identiteter och medaljkonflikter stoppar hela filen och loggas i Actions-artifakten. Team-/kvalgrenar och särskilda resultatformat kräver separat utveckling. Ingen automatisk ändring av medaljkorrigeringar eller arkivnamn. Matchade source-namn sparas i supplementet; namnkorrektion i kärnarkivet är separat kvalitetsuppgift.

Kvalitetsagent: läs senaste OS Result Batch Import-run och artifakten result-batch-reports. Åtgärda dokumenterade avvikelser i inkorgsfil med CAS; verifiera originalkällan, aldrig gissa. Om en batch är redan importerad, kontrollera results-processed/ och publicerad täckning. Inga ändringar i pågående batch samtidigt som annan agent skriver. Workflow kan köras manuellt efter en legitim deployblockering; inga extra schemalagda körningar. Inga tomma commits. Om deploy-dispatch misslyckas är data endast committad, inte publicerad; använd befintlig deploy när det är säkert.

Workflow testar importern, matchar mot exakt samma pinnade rådata som appen, validerar alla supplement och app-JS, avstår vid ändrat main eller aktiv deploy, flyttar godkänd källfil till results-processed och startar befintlig deploy explicit (GITHUB_TOKEN-push triggar inte vanlig push-deploy). Befintliga filer och medaljpatchar bevaras. En batch kan inte ersätta en redan registrerad gren. Källattestering är inte oberoende källverifiering; kvalitetsagenten granskar källor och fullständighet. V1 är konservativ: medaljkonflikt mot rådata kräver manuell hantering även om en korrigering finns. Automatisering för korrigerade medaljer, lagtävlingar och komplexa format är inte införd.

## Individuella faser – gymnastikpilot
`phaseFormat: gymnastics-two-vault` lagrar en deltagarpost per person, med separat `qualification` och `stage` (final/kval). Kvalplacering är inte slutplacering; kval får aldrig medalj. Två hopp, poängavrundning, startstatus, deltagarantal, finalurval och NOC-gräns kontrolleras. Kval/final visas separat men coverage räknar unika deltagare. Paris 2024 och Rio 2016 damhopp har verifierade källprofiler; lag, övriga redskap och andra historiska regler kräver egna verifierade modeller. `node results-pipeline/phase-results.cjs` kör fixturetester. Full rådatamatchning, medaljkontroll och historisk replay kvarstår i ordinarie importworkflow. Inga automatiska fuzzyalias.

## Individuell mångkamp – Paris 2024
`gymnastics-all-around` supports four women's or six men's apparatus scores in official order. Incomplete all-around DNF retains partial scores but no rank or total; qualification and final remain separate. Only the two Paris all-around source reports have been checked for this profile. `node results-pipeline/all-around-test.cjs` validates counts, sums, final selection, medal ranks and negative cases. New events use separate inbox files in one commit so an alias conflict in one does not block the other. The actual pinned raw database identity match remains mandatory.

## Individuella redskap – Paris 2024
`gymnastics-single-apparatus` preserves D, E and penalty values; validates integer-thousandth sums, competition ranking with official score/E/D tie rules, final selection, distinct medal ranks, and DNS. Initially verified for women's uneven bars and balance beam only. Official shared qualification ranks (UB 13,20; BB 14) retained. No assumption of ties at medal positions, withdrawals or other disciplines. `node results-pipeline/apparatus-test.cjs` runs regression fixtures.

## Omega PDF text extraction pilot
Use `pdftotext -layout -f 8 -l 9 m_24olympics_eventqual.pdf /tmp/pb.txt` (HB pages 10–11), then `pdftotext -layout m_24olympics_pb.pdf /tmp/pbf.txt` and `node results-pipeline/extract-paris-apparatus.cjs PB /tmp/pb.txt /tmp/pbf.txt public/results/2024-summer-gymnastics-v1.json`. The CLI produces a draft with sourceVerified=false; source review and raw-ID/medal matching remain required. Tested on verified complete extracted result lines for PB/HB (134 participants), not direct PDF download in this session. Parser preserves bib joins, explicit Q status, penalties, rank ties, scores and DNS; fails on missing/unknown rows. Shared final bronze is restricted to the documented Paris HB profile and both medals must match raw data. No generic historical format assumption.

Paris 2024 women’s floor: source-backed joint eighth qualification rank yields nine finalists. Final is the FIG 11 Aug 2024 revision, with the ongoing CAS appeal explicitly displayed. No change to existing medal patches; raw medal conflicts stop the import.

## Whole-book source preparation
The read-only `OS Gymnastics Book Drafts` workflow downloads the official Tokyo 2020 book once, locates all eight supported non-vault apparatus result-report page sets by their 73I report identifiers, checks page sequence, scores, ranks and bib joins, and saves private factual candidates plus a rejection report. Candidate files are deliberately not import-schema batches and sourceVerified=false: compare independent results, review substitutions/NOC/identity and exact event mapping before promotion. Other profiles (vault, all-around, teams and earlier books) require their own parsers. No changes to published data or medal patches from this source-preparation workflow.

## Tokyo 2020 five men's apparatus: one-shot artifact promotion
The request marker triggers preparation in the existing serialized import job. `promote-tokyo-men.cjs` uses the reviewed artifact, exact official page/count/medal anchors and pinned raw CSV; it maps identities only by unambiguous exact tokens or documented aliases. All five batches are saved in one run, but only those passing the original import checks reach public data. Unresolved name conflicts remain in inbox and appear in a consolidated preflight report. The marker is moved to private drafts after successful preparation. No recurring schedule. No deployment for an inbox-only commit.

## Broad coverage first (2026-12-07)
See PRODUCTION-PLAN.md. New official overall rank-only individual events use `detailLevel: classification`, `classificationBasis: official-overall`, `resultType: rank`. Require full participant identity coverage, source counts, rank and medal checks; no invented rank for a qualification result. Published results may be upgraded to score/time when all existing ranks, statuses, IDs and medals agree. Shared reviewed aliases are checked against exact current event, NOC, pinned ID and raw name. All existing validation remains. Team and phase upgrades are separate work.


## Persistent queue (2026-12-08)
`node results-pipeline/queue.cjs select` lists ready batches, newest edition first. `results-queue/state.json` is written by the importer and records structured review issues; a reviewed batch is not retried until its bytes or identity/import inputs change. Unexpected errors remain eligible. The existing workflow also runs a lightweight queue preflight on identity/UI changes; no CSV download or deployment when no eligible work exists. Manual dispatch may set retry_blocked to recheck unchanged review issues. Queue-only commits do not deploy. The original source, raw identity, medal and replay checks remain mandatory. Agents use this state as the shared handoff, not as permission to guess a match.

## Cross-country ranked mass starts (2026)
`resultProfile: cross-country-ranked-lap` preserves official ranks for lapped athletes, without finish time or medals. Scope is restricted to individual winter cross-country mass-start distances. The validator rejects rank gaps, medals on LAP, invented times and cross-sport use. Full raw-participant coverage and existing identity/medal checks apply. The UI displays the official place and Varvad instead of a time. Same displayed finish times do not imply shared ranks in these source-backed mass starts. Do not apply this profile to interval-start or team events. Earlier historical ties require an independently verified profile.

## Cross-country Olympic team results (2026)
The `cross-country-team` profile is restricted to the verified 2026 relay/team sprint formats. Each athlete row retains its own raw ID and medal check, but rank and time belong to the team. `teamOrder` and `teamSize` validate complete rosters, `teamStage` separates non-finalists, and `teamQualification` preserves the separate rank/time and top-15 selection. The UI groups one row per NOC and links each member. Ranked LAP is allowed only for a valid relay roster. Relay leg times are not yet imported. No inferred medals, changed raw data or fictitious final times.
