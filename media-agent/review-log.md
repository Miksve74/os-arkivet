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

**Production check, Guldhjältarna commit 9400ad1a95e2a80b23df8f8e9477f2af8366a5d7:** 82 items / 12 podcasts live. Media playback progressed Norberg 00:02→00:08, Frölander 00:03→00:08, Jönsson 00:02→00:07, Forsberg 00:02→00:07. All correct athlete profile links and names, medals 2/3/2/2; Norberg profile played 00:02→00:07. The three Olympic edition filters each correctly showed its linked podcast. 7,021 event lists and 310,343 rows intact.

## 2026-12-24, owner-assisted iPhone playback validation (00:11–00:14 CET)
The archive owner confirmed both original QA links played with sound, then confirmed the three additional QA links also worked. The QA links use the same OS-kollen origin and YouTube no-cookie embed with start 0. This resolves the actual playback gate on a normal iPhone despite the cloud test player's currentTime=0/readyState=0. Prior cloud playback stalls remain environment observations, not broken links. Official sources and exact source IDs verified; no claim that cloud playback independently succeeded. Profile interviews are English-language international broadcaster/federation material, without manual confirmation of spoken language separate from the owner's general playback confirmation.

| Type and athlete | Official upload | Exact nominal duration | Scope |
| --- | --- | --- | --- |
| Interview Marit Bjørgen / Q216256 / 11943 | [FIS Cross Country](https://www.fis-ski.com/cross-country/news/2018-19/marit-bjoergen-inside-the-fence-fis-cross-country-g8euvjcgqag) g8EuVJCGQag | 3:11 | Holmenkollen interview |
| Olympic race Ole Einar Bjørndalen / Q189408 / 11951 | [Olympic Games](https://www.youtube.com/watch?v=bN7l1ztW-wI) | 3:14 | 2014 Winter, Biathlon Men's 10 kilometres Sprint, 87 official result rows, [Olympedia](https://www.olympedia.org/results/350022) |
| Interview Ole Einar Bjørndalen | [International Biathlon Union](https://www.youtube.com/watch?v=C3zBMRdbFVQ) | 7:18 | A Few Minutes with Ole Einar Björndalen |
| Profile interview Ryan Lochte / Q201517 / 70965 | [USA Swimming](https://www.youtube.com/watch?v=aTsXdA2g36M) | 1:25 | USA Olympic Swimming Team 2016, verified Rio athlete |
| Interview Johannes Klæbo / Q19376368 / 136452 | [NBC Sports](https://www.youtube.com/watch?v=HxiBy506h5k) | 18:41 | Finding success with life balance in 2026 |

Generalized race registry to exact year, season, sport, event, retaining all original 63 XC keys and source IDs without change. New sprint clip is searchable by exact sport, year and athlete, and directs to the sprint's actual result list. All 64 replay keys matched exactly one live result-index row; mismatched season/sport correctly returned nothing. Profile QID links verified. Total 87 pending deployment, no duplicate clip IDs introduced.

**Production check, commit 73f82101a8c87c58cc6a52f6176ab96915578d44 (24 Dec 00:23 CET):** 87 items, 64 race clips, 12 podcasts and 11 video interviews. The four new profile links opened the exact athlete, and the 2014 sprint result link opened the correct 87-row result list and official replay. Production media files matched after identity commit 37ab11ce3036763f13f9e77e44c2115f9ff2367c and 951a890d50fd691fcc17ab9ec1785d32887ba823. 7,021 event lists and 310,343 rows remained intact.

## 2026-12-24, hourly run 01:30 CET
Four original English-language historical audio documentaries from Eurosport, *The Essential Olympic Stories*, not athlete interviews or race video. Publisher source and exact official Acast embed inspected; actual player times progressed and Pause worked. Official RSS https://feeds.acast.com/public/shows/the-essential-olympic-stories confirms English and runtimes. No claim to have listened to the entirety. Historical subject and identity confirmed with Olympic/federation records and the exact archive rows.

| Subject / archive ID / QID | Publisher episode | Exact runtime | Playback test |
|---|---|---|---|
| Dawn Fraser / 36840 / Q229040 | [Eternal glory and sorrow](https://shows.acast.com/the-essential-olympic-stories/episodes/dawn-fraser-eternal-glory-and-sorrow) | 41:09 | 00:01→00:04 |
| Greg Louganis / 71665 / Q311332 | [A leap of faith](https://shows.acast.com/the-essential-olympic-stories/episodes/greg-louganis-a-leap-of-faith) | 37:37 | 00:01→00:04 |
| Bob Beamon / 9026 / Q52604 | [The leap of the century](https://shows.acast.com/the-essential-olympic-stories/episodes/bob-beamon-the-leap-of-the-century) | 31:56 | 00:01→00:04 |
| Muhammad Ali / 21948 / Q36107 | [From the Clay of Rome to the Ali of Atlanta](https://shows.acast.com/the-essential-olympic-stories/episodes/muhammad-ali-from-the-clay-of-rome-to-the-ali-of-atlanta) | 29:58 | 00:02→00:06 |

Identity corroboration: [Fraser NOC](https://www.olympics.com.au/olympians/dawn-fraser/), [Louganis NOC](https://www.teamusa.com/hall-of-fame/hall-of-fame-members/greg-louganis), [Beamon USATF](https://www.usatf.org/athlete-bios/bob-beamon), [Ali US Olympic Hall of Fame](https://usopm.org/muhammad-ali/), plus Olympedia 45044/51468/78091/8643. Four verified non-front-page profile entries and exact source-name aliases; no changed Olympic results. Ali's Rome 1960 gold and Beamon's Mexico City 1968 long jump tagged to the exact summer Games. Fraser and Louganis cover multiple Games and are not restricted to a misleading single edition. Media OS filters now use edition labels, preventing collisions between summer and winter in the same year, verified Rome vs Squaw Valley 1960. Existing replay segments preserved, 91 items/16 podcasts pending live verification. Next: continue original historical series (Akii-Bua, Geesink, Bailey, Strug) and direct athlete interviews; periodically retest cloud YouTube.
**Production check, commit d90ae7866218e5fda6e90a008a5f586d7f7233f7 at 01:36 CET:** 91 items, 16 podcasts, three edited modules byte-matched. Media player progress: Fraser 00:02→00:05, Louganis 00:01→00:04, Beamon 00:01→00:04, Ali 00:02→00:04. All exact profile routes worked (8/5/1/1 medals); Fraser profile also played 00:01→00:04. Explicit filters: Rome 1960 only Ali, Squaw Valley 1960 only men's 50 km clip, Mexico City 1968 only Beamon. Results coverage 7,021 event lists and 310,343 rows unchanged.

## 2026-12-24, hourly run 02:30 CET
Four more original English historical documentaries from Eurosport (not interviews or race video), publisher Acast iframe and RSS confirmed. Each played with increasing elapsed time and functional Pause, no login. Exact edition tags refer to the highlighted event. Profile identities matched pinned archive rows, exact Olympedia identifiers, independent national/federation records and Wikidata entity claims (P8286 and birth date).

| Subject / archive ID / QID | Publisher episode | Exact runtime | Playback test |
|---|---|---|---|
| John Akii-Bua / 1673 / Q372259 | [A life of glory and tragedy](https://shows.acast.com/the-essential-olympic-stories/episodes/john-akii-bua-a-life-of-glory-and-tragedy) | 43:25 | 00:01→00:04 |
| Anton Geesink / 39332 / Q536992 | [Japan's tears of silence](https://shows.acast.com/the-essential-olympic-stories/episodes/anton-geesink-and-japans-tears-of-silence) | 25:45 | 00:01→00:04 |
| Donovan Bailey / 6890 / Q311048 | [Bailey's golden glory](https://shows.acast.com/the-essential-olympic-stories/episodes/baileys-golden-glory-on-the-night-of-christies-meltdown) | 35:48 | 00:01→00:04 |
| Kerri Strug / 115870 / Q465671 | [Atlanta team gold](https://shows.acast.com/the-essential-olympic-stories/episodes/suffering-like-never-before-how-kerri-strug-won-unprecedente) | 32:58 | 00:01→00:04 |

Independent source identities: [Akii-Bua World Athletics](https://worldathletics.org/athletes/_/14359082), [Geesink Dutch NOC](https://www.nocnsf.nl/over-nocnsf/sporterfgoed/anton-geesink), [Bailey Team Canada](https://olympic.ca/team-canada/donovan-bailey/), [Strug USA Gymnastics](https://usagym.org/halloffame/inductee/strug-kerri/); Olympedia 77062/33766/65955/29291. Four name-verified, non-front-page profile links, no medal changes. Unique media keys, 95 total and 20 podcasts, exact edition filters: Munich 1972 one, Tokyo 1964 one, Atlanta 1996 two. Previous version's 91 posts untouched. Production verification pending. Next: return to original athlete interviews and approved historical videos; remaining series episode about Nadia Comaneci duplicates existing subject coverage, consider only when multi-item profiles are supported. 
**Production check, commit a3f33a1b0cf386ba7facf46ba8f80cf126231f8e at 02:37 CET:** 95 media items / 20 podcasts; all three live modules byte-identical. Media playback progressed Akii-Bua 00:01→00:06, Geesink 00:02→00:06, Bailey 00:02→00:06, Strug 00:02→00:06. All correct profiles with 1/1/2/2 medals, respectively. Strug profile also played 00:02→00:05. Munich and Tokyo filters showed exactly one each, Atlanta two. Coverage unchanged: 7,021 event lists and 310,343 rows.

**Next video candidates (metadata only, NOT playback-verified, do not publish yet):** official Olympic Games uploads [Bob Beamon Mexico 1968 long jump](https://www.youtube.com/watch?v=tnXjdv_GM9g), [Kerri Strug Atlanta 1996 team event vault](https://www.youtube.com/watch?v=Bwa5Bf656As), [Anton Geesink Tokyo 1964 judo open](https://www.youtube.com/watch?v=vhUBGcf1XII), [Muhammad Ali Rome 1960 light-heavyweight](https://www.youtube.com/watch?v=-DkLQiijQos). These race/event moment videos complement the podcasts and are not duplicate content. Verify actual playback, duration, language, exact event scope and rights-holder before adding, optionally ask Mikael for iPhone testing when he offers and is awake. For Kerri Strug, use team competition, NOT the individual vault final which she did not compete in. 

### 2026-12-24 03:35 CET — four original athlete interviews (99 media total)
Publisher: Richard Parr, Best in the World; English RSS: https://feeds.acast.com/public/shows/best. Each actual publisher iframe was opened and played, then paused. Exact RSS durations and observed player clock:
| Athlete / archive ID / QID | Publisher episode | Duration | Playback |
|---|---|---|---|
| Natalie Coughlin / 23426 / Q229937 | [Olympic Swimming Champion](https://shows.acast.com/best/episodes/42-natalie-coughlin--olympic-swimming-champion) | 45:27 | 00:03→00:05 |
| Hayley Wickenheiser / 130148 / Q235029 | [Ice Hockey Olympic Champion](https://shows.acast.com/best/episodes/93hayleywickenheiser-icehockeyolympicchampion) | 25:44 | 00:03→00:06 |
| Veronica Campbell-Brown / 17755 / Q5796 | [Athletics Olympic Champion](https://shows.acast.com/best/episodes/40-veronica-campbell-brown--athletics-olympic-champion) | 34:24 | 00:01→00:04 |
| Shannon Miller / 79937 / Q257672 | [Gymnastics Olympic Champion](https://shows.acast.com/best/episodes/20-shannon-miller---gymnastics-olympic-champion) | 36:30 | 00:01→00:03 |

Identities verified from [Team USA Coughlin](https://www.teamusa.com/profiles/natalie-coughlin), [Canada NOC](https://olympic.ca/team-canada/hayley-wickenheiser/), [World Athletics](https://worldathletics.org/athletes/jamaica/veronica-campbell-brown-14285598), [USA Gymnastics](https://members.usagym.org/pages/athletes/archivedbios/m/smiller.html), Olympedia 103301/100370/87116/29266 and exact QID claims. Wickenheiser's single archive ID covers both hockey and softball, primary sport hockey verified, five medals. Coughlin existing homepage ID retained, name normalized with aliases. Other three new linked profiles outside homepage. All 99 unique media keys; 24 podcasts. No supplementary result modifications. Further shortlist from same publisher RSS: Nathan Adrian, Fabian Cancellara, Julia Mancuso, Tianna Bartoletta, Brooke Bennett, Rebecca Soni, Stephanie Rice, Eve Muirhead, Gregor Schlierenzauer, Kelly Clark. Verify exact current profile ID/career before linking and actual playback. Production check pending.
Video QA at 03:36 CET: Bob Beamon tnXjdv_GM9g explicitly blocked by IOC for embedded website/app display, reject permanently unless rights holder changes embedding policy. Strug Bwa5Bf656As official Olympic Games, 73 s, correct title and team-vault subject; clicked Play but actual time 0, readyState 0; hold (same cloud playback limitation as working control previously), request specific iPhone check only when Mikael is awake. Not published. Geesink and Ali still untested.
**Production check, commit 75ac003843f2607c937e5f89d3e3e33b54960b00 at 03:42 CET:** 99 media entries, 24 podcasts; both changed published modules byte-identical. All four Media players advanced Coughlin 00:01→00:04, Wickenheiser 00:01→00:04, Campbell-Brown 00:01→00:04, Miller 00:01→00:05. Profile routes show exact 12/5/8/7 career medals and Wickenheiser's Sydney 2000 softball result. Miller's profile player advances 00:02→00:06. Atlanta 1996 podcast filter shows three correct entries (Miller, Bailey, Strug). Results coverage exact: 7,021 event lists, 310,343 rows.

### 2026-12-24 04:32 CET – Four original Richard Parr interviews
All English, public Acast player from creator's episode page; official RSS supplies duration. Start 0. No repeated QID or episode. Source playback verified using increasing player times:
- Fabian Cancellara (17857/Q188197), cycling SUI, 23:33, [publisher](https://shows.acast.com/best/episodes/114fabiancancellara-cyclingolympicchampion), 153d24ea-07c1-4d84-93e7-06c7e4c50b75, 00:03 → 00:07. Olympedia 103662, Swiss Olympic official medal table verifies three medals; interview about entire career.
- Julia Mancuso (74318/Q10089), alpine skiing USA, 35:34, [publisher](https://shows.acast.com/best/episodes/82juliamancuso-skiingolympicchampion), 56771e74-9de3-4638-9012-dc7eb6774656, 00:03 → 00:05. Olympedia 101440 and US NOC verify four Olympic medals; producer explicitly discusses 2006 Turin giant slalom gold.
- Kelly Clark (21814/Q270331), snowboarding USA, 43:34, [publisher](https://shows.acast.com/best/episodes/65kellyclark-snowboardingolympicchampion), 9091d0c4-e2b7-451d-9a95-c487cabf6667, 00:01 → 00:04. Olympedia 101100 and US Ski & Snowboard retirement announcement verify five Olympics and three medals. Career profile.
- Nathan Adrian (1017/Q285240), swimming USA, 33:53, [publisher](https://shows.acast.com/best/episodes/31-nathan-adrian---swimming-olympic-champion), c11dc9ba-c06f-4401-9752-4c6b538d576a from actual iframe (RSS GUID differs), 00:03 → 00:06. Olympedia 115617 and US NOC verify eight medals; producer specifically discusses Rio 2016.
Video QA (04:32 CET): Official Olympic Games Tokyo 1964 Anton Geesink judo open vhUBGcf1XII, duration 191s, correct title/channel, Play clicked: currentTime 0, readyState 0; hold for real playback verification, not classified as broken. Muhammad Ali Rome 1960 -DkLQiijQos: player explicitly states IOC blocks embedding; reject, never publish or ask user to test. Kerri Strug Bwa5Bf656As remains held from previous run.
