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
