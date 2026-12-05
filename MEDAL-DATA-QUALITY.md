# Medal patches v0.4.14

Public patch generation: original dataset pinned to a Git commit. All editions are compared using paired recipient sources (separate Olympedia scrape and OlympAnalyt to 2022; Paris list and OlympAnalyt in 2024; two 2026 lists). Only exact normalized full-name identity, same edition/country and unique existing participant row with compatible discipline and event in both lists is eligible. No automatic additions to missing participation rows or country-based team inference. Export only factual medal changes and upstream fields, no republishing reference tables. Reference redistribution rights have not been comprehensively verified; source files are temporary, sources are attributed in documentation. Cross-source corroboration is not an official audit. The release gate rejects ambiguous/conflicting/unapplied patches and tests idempotence plus Klæbo's full career. National medal tables unchanged. Other differences and unmatched athletes remain unresolved. Sources: data-validation/sources.json and https://github.com/sainsdataid/olympics-medalist-dataset (OlympAnalyt.com compilation, educational/research use).

Tokyo 2020 secondary reference: EDJNet, Olympics2020nuts (CC BY 4.0), Wikipedia/Wikidata extraction, https://github.com/EDJNet/olympics2020nuts. Source snapshot 6a3abd673737fe3ffdf30ac5580be670b68fe039.


v0.4.16: restoration of missing event rows is limited to already identified athletes with an existing same-sport/edition/country anchor, two explicitly named medalist sources agreeing on the exact normalized event and award, and one existing event label in the original dataset. No new athlete IDs or inferred team eligibility. All restored rows are marked action=add; the app rejects missing rows for ordinary updates and deployment asserts exact counts and idempotence. Source reuse terms remain under review.


v0.4.17: add strict tournament label equivalence for team-only sports. Individual recipients must be explicitly present in both reference lists, unique identity and one matching original row; variants such as beach/indoor volleyball and 3x3/5x5 basketball are kept separate. No inferred medal recipients. Deployment checks existing correction-count floor (491) and known career totals for Klæbo, Phelps and Lewis. This is a count guard, not a row-by-row historical patch preservation guarantee.


v0.4.18: explicit crosswalk for the 116 events of Milano-Cortina 2026, keyed by exact source event labels and original event name. The Wikipedia/Wikidata event title is used rather than the sometimes missing/misclassified sport field. Both individual recipient lists must agree; missing identities, one-source results and conflicts remain in the audit report. Existing patches take precedence and conflicting additions fail the build. Crosswalk based on the three pinned source files and event naming checked against https://www.olympedia.org/editions/72/result. This is not a full official roster audit. No changes to national medal tables.


v0.4.19: a missing country may be restored for a 2026 medal row only when both pinned individual-recipient sources agree on the exact normalized full name, country, medal and crosswalk event, the original athlete ID is unique by name in that edition, and all original rows for that edition have no country. No alias-based recovery or new rows under this rule. Other rows with unknown country are not inferred. The deploy gate compares each previous live correction by identity, event, country, medal and add/update action against the newly generated patch file, in addition to the count floor and career checks. Unverified source reuse terms and remaining discrepancies still require review.


v0.4.20: explicit 2026 country aliases (South Korea/KOR, United Kingdom/GBR, Czech Republic/CZE) are valid only when the NOC exists in the original medal table; ambiguity remains unresolved. Secondary full-name transliteration (ue/u, aa/a) is restricted to unique same-country identities with one exact crosswalk event row. No blank-country recovery via this new alias rule. Both references must agree on the individual award. Previous live correction rows are protected by the deployment gate.


v0.4.21: Korean delegation names can be matched with or without hyphens and given/family name ordering, provided the complete normalized characters match, the identity is unique within KOR, and the original event row is unique. Both reference medal lists must still agree. No blank-country recovery based on compacted names. The previous 683 corrections are protected by the live patch gate. Distinct team recipient lists and unsupported name changes are left unresolved.


v0.4.22: Paris 2024 explicit crosswalk, first pass prioritizing team and relay events. Only existing unique original event rows are updated; two named recipient sources and exact normalized full names must agree. Blank-country recovery is allowed with the same strict criteria as 2026. Missing original events are not invented. Earlier corrections remain protected by live row-level regression.


v0.4.23: manually verified the six 2026 cross-country 4 × 7.5 km podium rosters against official FIS races 49730 and 49731; exact original athlete IDs, event rows and country anchors required. Regression checks require four unique medalists per podium team. No raw FIS result tables republished; only factual medal corrections.


v0.4.24: explicit role exclusions for two original 2026 Swedish curling coach rows (Andreas Prytz, Kristian Heldin Lindström), verified by World Curling gold reports and Swedish Olympic Committee. Remove only the exact non-athlete event rows, not their historical athlete careers; Johanna Heldin is a medal-winning alternate and retained. Regression tests assert exact 2- and 5-member Swedish gold rosters; corrected audit export includes exclusions. National medal tables unchanged. Other nations' coach rows require separate review.


v0.4.25: audited all nine 2026 curling medal rosters against official Olympic Medallists reports (World Curling/Omega, CURXTEAM2/CURMTEAM4/CURWTEAM4 92B v2.0). Exactly 36 athlete medal rows, including six team alternates. Nine original coach rows excluded only for the specified edition/event; historical athlete records preserved. Exact roster and total regression tests cover all three events. No changes to national medal counts.


v0.5.0: dedicated sport directory and medal result explorer, plus sport-filtered national medal leagues and historical charts. Unfiltered national totals still use the published medal_table_summary.csv. Sport-specific totals are derived from corrected individual participant data. Identified teams count once per edition, country, event and medal; identified individual events preserve distinct medal-winning athletes (including ties); uncertain historical events are grouped conservatively. Multiple same-country team awards or incomplete participation data can understate sport totals, so the UI labels them as archive-derived and provisional. Tests cover six official relay teams, curling, same-country individual ties, missing medal years and country filters. No additional downloads at startup.
