# Media review log

## 2026-12-23, second run (CET)
Original Acast publisher's embedded player played and time progressed (no login or paywall). English confirmed by publisher RSS language; exact nominal runtime below is from the RSS episode duration. No claim to have listened to the entire episode. Live OS-kollen playback remains to be tested after delivery.

| Athlete / profile | Source episode | Exact runtime | Playback observation |
| --- | --- | --- | --- |
| Allyson Felix / Q5799 / 34551 | [To Dine For](https://shows.acast.com/to-dine-for/episodes/allyson-felix) | 27:20 | 00:04 to 00:10, Pause control worked. |
| Leisel Jones / Q270686 / 55692 | [Shaped](https://shows.acast.com/shaped-by-trent-cotchin/episodes/leisel-jones-the-pressure-the-medals-the-truth-behind-olympi) | 1:02:34 | 00:10 to 00:15, Pause control worked. |
| Gary Hall Jr. / Q353966 / 45039 | [D-Talk](https://shows.acast.com/d-talk/episodes/doing-well-with-diabetes-gary-hall-jrs-journey-with-diabetes) | 52:47 | 00:03 to 00:07, Pause control worked. |

The approved three are podcasts, not race clips. Existing registry unchanged except three new QIDs. Publisher RSS sources: https://feeds.acast.com/public/shows/to-dine-for, https://feeds.acast.com/public/shows/shaped-by-trent-cotchin, https://feeds.acast.com/public/shows/d-talk.

YouTube: FIS Marit Bjørgen g8EuVJCGQag second test on app QA still returned currentTime=0, readyState=0; hold. First run IBU Bjørndalen C3zBMRdbFVQ and Allyson Felix NRfIGY4AVho similarly stalled; existing Phelps player also stalled. Do not mark links broken based on cloud player. Prioritize podcasts pending YouTube recovery. Next: find authorized English/Swedish podcast for Lochte, Natalie Coughlin, Mark Spitz, Bjørndalen or Bjørgen. No Norwegian-language podcast additions under current language selection.

**Production playback check:** commit 9535f8c77517055e64416867c8ad79ff4f714d49, 23 Dec 2026. All three played INSIDE the OS-kollen Media dialog (Felix 00:01→00:04, Jones 00:02→00:06, Hall 00:03→00:07); 75 items, five podcast items, proper athlete filters. Existing media-to-profile link used raw ID rather than archive's canonical prefixed ID; fix applied separately. Coverage 7,021 event lists and 310,343 result rows.

## 2026-12-23, hourly run 22:30 CET
Three Swedish publisher-operated Acast episodes tested with actual time progression; RSS languages sv and nominal runtimes confirmed.

| Athlete / verified archive ID / QID | Publisher episode | Nominal runtime | Embed playback test |
| --- | --- | --- | --- |
| Anja Pärson / 91797 / Q1933 | [Framgångspodden](https://shows.acast.com/framgangspodden/episodes/61d557e62994e50012e159e9) | 1:25:32 | 00:08→00:20 |
| Carolina Klüft / 61371 / Q223672 | [Vintersportpodden](https://shows.acast.com/vintersportpodden/episodes/carolina-kluft-varldens-basta-7-kampare-om-karriaren-personl) | 1:07:54 | 00:10→00:15 |
| Johan Olsson / 88969 / Q460392 | [Vintersportpodden](https://shows.acast.com/vintersportpodden/episodes/johan-olsson-vilja-mental-styrka-och-formagan-att-toppa-form) | 1:17:24 | 00:04→00:08 |

RSS: https://feeds.acast.com/public/shows/framgangspodden and https://feeds.acast.com/public/shows/vintersportpodden. Identity exact date of birth / SWE / sport / edition against Olympedia and [SOK Pärson](https://sok.se/idrottare/idrottare/a/anja-parson.html), [SOK Klüft](https://sok.se/idrottare/idrottare/c/carolina-kluft.html), [SOK Olsson](https://sok.se/idrottare/idrottare/j/johan-olsson.html). Added three verified non-front-page profile entries to connect the media to the exact athlete, without changing medal results or the curated home selection. Test confirmed all three filter and match. Production verification pending.

Ryan Lochte USA Swimming 2016, aTsXdA2g36M (85 seconds): same-origin QA player showed correct title and source, but actual time 0 and readyState 0; hold (not classified as broken).

**Production check, commit 8a10da208cc10af4838e906f08828a7fa8c9786f:** both live modules byte-matched; 78 media items, eight podcasts. In Media, Anja 00:01→00:05, Carolina 00:01→00:05, Johan 00:02→00:05. Profile navigation matched six/one/six Olympic medals, and Anja played in her actual profile 00:02→00:05. Corrected legacy display spellings of these three verified profiles via explicit name-only opt-in (not the home selection), preserving source-name aliases; build confirmed exact name patches and 60 home profiles in each season. 7,021 event lists and 310,343 result rows unchanged.

## 2026-12-23, hourly run 23:30 CET
Guldhjältarna, original producers Philip De Giorgio and Isak Wahlberg, four athlete interviews. Tested the publisher's actual Acast iframe and observed elapsed time progressing with Pause functional. Nominal exact runtime from https://feeds.acast.com/public/shows/guldhjaltarna. Publisher's original descriptions and titles are Swedish; RSS channel language is incorrectly generic en (not treated as proof of spoken language). The three specifically Olympic stories are indexed by their actual edition; Forsberg's world championship interview is correctly marked as an athlete podcast rather than an Olympic event. Existing material preserved.

| Athlete / verified archive ID / QID | Publisher episode | Nominal runtime | Embed playback test |
| --- | --- | --- | --- |
| Anette Norberg / 86841 / Q241722 | [Vancouver 2010 curling gold](https://shows.acast.com/guldhjaltarna/episodes/anettenorberg) | 1:16:39 | 00:03→00:07 |
| Lars Frölander / 37301 / Q532204 | [Sydney 2000 butterfly gold](https://shows.acast.com/guldhjaltarna/episodes/larsfrolander) | 1:35:34 | 00:02→00:08 |
| Jörgen Jönsson / 55827 / Q1342524 | [Turin 2006 hockey gold](https://shows.acast.com/guldhjaltarna/episodes/jorgenjonsson) | 2:00:14 | 00:03→00:08 |
| Magdalena Forsberg / 128223 / Q240731 | [Biathlon career and world titles](https://shows.acast.com/guldhjaltarna/episodes/magdalenaforsberg) | 1:28:52 | 00:03→00:08 |

All four exact archive IDs matched sport, SWE, DOB and editions against Olympedia 110184/50387/87707/82982 and SOK [Norberg](https://sok.se/idrottare/idrottare/a/anette-norberg.html), [Frölander](https://sok.se/idrottare/idrottare/l/lars-frolander.html), [Jönsson](https://sok.se/idrottare/idrottare/j/jorgen-jonsson.html), [Forsberg](https://sok.se/idrottare/idrottare/m/magdalena-forsberg.html). Forsberg's same ID includes cross-country and biathlon, with two medals in biathlon. No additional home selection changes. The legacy UUID Acast embed uses the official $ path and two hex color parameters; shared validation accepts exactly the existing ObjectId or UUID formats and permitted color parameters, rejects arbitrary host/scheme/query. Existing audio links pass. Production verification pending. Next priorities: additional athlete profiles, English interviews and official narrative episodes; continue controlled YouTube playback retests at reasonable intervals.
