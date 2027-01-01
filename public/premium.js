import {getLocale,t as tr,getFormatLocale,setLocale,initLocale} from './i18n.mjs'
import {readDefaultYear,storePreferences,preferredEdition,addCombinedYears,scopedYear,yearScope} from './preferences.mjs'
import {localizeArchiveControls,observeArchivePresentation} from './archive-static-i18n.mjs'
import * as localeLabels from './locale-labels.mjs'
import {primaryLinks as links,sections,sectionOf,activeTab,routeKey,resultScope,initialNavigation,isStatisticsKey,statisticRouteKey} from './navigation.mjs'
import {createBrowserHistory,routeIdentity,routeURL} from './browser-history.mjs'
import {attachMedalHeadings} from './medal-headings.mjs'
import {mountEditionFilms} from './edition-films.mjs'
import {mountGameDirectory} from './game-cards.mjs'
import {verifiedTopProfile} from './top-profiles.mjs'
import {attachResults} from './results-view.mjs'
import {mountInsights} from './insights.mjs'
import {countryStars,attachCountries,historyRows} from './countries.mjs'
import {countryOverview} from './country-portrait.mjs'
import {attachDossiers} from './dossiers.mjs?v=profile-event-popup-1'
import {searchIndex,rankPeople,shareUrl,readShareTarget} from './discover.mjs'
import * as heroGallery from './hero-games.mjs'
import {decorateSport,sportVisual,sportPhoto} from './sport-cards.mjs'
import {createSportPremium,premiumSportEnabled,canonicalSportEvent,scopedSportRows} from './sport-premium.mjs'
setHistoryEventNormalizer(canonicalSportEvent)
// An older cached gallery remains a valid static fallback if its motion manifest is absent.
const {heroGames,heroMotionScenes={},stepHero,lookupHero,editionKey}=heroGallery
initLocale()
const displayCountry=(code,year)=>localeLabels.countryName(code,year,countryName(code,year),iso[code])
const displaySport=raw=>localeLabels.sportLabel(raw,t(raw))
const displayCity=game=>localeLabels.editionCity(gameCity(game))
const displaySeason=raw=>localeLabels.seasonLabel(raw,t(raw))
const displayLabel=raw=>['Summer','Winter','Equestrian'].includes(raw)?displaySeason(raw):['Gold','Silver','Bronze'].includes(raw)?localeLabels.medalLabel(raw,t(raw)):displaySport(raw)
const displayEdition=e=>getLocale()==='sv'?editionName(e):e.year+' '+displaySeason(e.season)+(editions.find(r=>r.year===e.year&&r.season===e.season)?.city?' · '+localeLabels.editionCity(editions.find(r=>r.year===e.year&&r.season===e.season).city):'')
const localeCode=label=>countryCodes.get(label)||(getLocale()==='en'?Array.from($('favorite').options).find(o=>o.value&&displayCountry(o.value)===label)?.value:undefined)
window.osLocaleUi={...localeLabels,t:tr,getLocale,getFormatLocale,country:displayCountry,sport:displaySport,city:displayCity,season:displaySeason}
const root=document.createElement('div')
document.body.prepend(root)
const ui=root.attachShadow({mode:'open'})
document.title='MedalScope'
const sheet=document.createElement('style')
sheet.textContent='@font-face{font-family:OSDisplay;src:url(./os.ttf)}body{background:white}main .archiveHero{display:none}main .panel,main button{border-radius:4px}main #status{font-size:14px}'
document.head.append(sheet)
const slides=heroGames
ui.innerHTML=`
<style>
#ask-os{margin-block:clamp(14px,2vw,28px) 0}
#ask-os .ask-panel{background:#f5f7fa;border:1px solid #dfe6ee;border-radius:12px;padding:clamp(13px,2vw,22px);color:#112c46}
#ask-os label{display:block;font:700 clamp(17px,2vw,23px)/1.2 Arial,sans-serif;letter-spacing:-.03em;margin-bottom:10px}
#ask-os form{display:flex;gap:8px;align-items:center;margin:0}
#ask-os input{width:auto;flex:1;min-width:0;margin:0;background:white;min-height:44px;border:1px solid #b5c3d1;border-radius:7px;padding:10px 12px}
#ask-os button{background:#113a60;color:white;border:1px solid #113a60;border-radius:7px;min-height:44px;padding:8px 15px;flex:none;font-size:15px}
#ask-os button:disabled{opacity:.55}
#ask-os [data-ask-cancel]{background:white;color:#113a60}
#ask-os [data-ask-output]{margin-top:12px;line-height:1.55;border-top:1px solid #dfe6ee;padding-top:10px;overflow-wrap:anywhere}
#ask-os .ask-answer-text{margin:0 0 8px;white-space:pre-line}
#ask-os .ask-person-choice{display:block;width:100%;margin:6px 0;background:white;color:#113a60;border-color:#ccd8e2;text-align:left;font-weight:600;white-space:normal;overflow-wrap:anywhere;line-height:1.35}
#ask-os .ask-person-choice:hover,#ask-os .ask-person-choice:focus-visible{border-color:#113a60;background:#e9f0f7}
#ask-os a{display:inline-flex;align-items:center;margin-right:14px;color:#0c4e86;font-size:14px}
@media(max-width:500px){#ask-os form{flex-wrap:wrap}#ask-os input{flex:1 1 160px}#ask-os button{padding-inline:13px}}
:host{display:block;color:#090d14;font:17px Arial,sans-serif;--pad:max(3vw,(100vw - 1300px)/2)}
*{box-sizing:border-box}button,a,input{font:inherit;color:inherit}button,a{cursor:pointer;background:none;border:0;padding:0;text-decoration:none;font-weight:700;min-height:44px}
button:hover,a:hover{text-decoration:underline;text-underline-offset:5px}
header,nav,section{padding:0 var(--pad)}
header,nav,.row,.arrows{display:flex;align-items:center;justify-content:space-between}
header{height:clamp(62px,8vw,95px);border-bottom:1px solid #ddd}
/* MedalScope B4: fixed-sized home logo lockup, original video over its own first-frame poster. */
#logo{display:inline-flex;align-items:center;gap:clamp(8px,1.3vw,16px);min-width:0;white-space:nowrap;line-height:1;text-align:left;color:#0b1828;font:750 clamp(22px,3.8vw,46px)/1 Arial,sans-serif;letter-spacing:-.045em;transform:none;text-transform:none;text-decoration:none;-webkit-text-stroke:0}
#logo:hover{text-decoration:none}#logo:focus-visible{outline:2px solid #a87c36;outline-offset:4px;border-radius:4px}
#logo .brand-mark{--brand-size:clamp(54px,6.4vw,82px);position:relative;display:block;width:var(--brand-size);height:calc(var(--brand-size)*.85);flex:none;overflow:hidden;border-radius:8px;background:#0a1525;isolation:isolate}
#logo .brand-mark img,#logo .brand-mark video{position:absolute;inset:0 auto auto 0;width:100%;height:auto;aspect-ratio:1/1;object-fit:contain;display:block;pointer-events:none;user-select:none}
#logo .brand-mark video{transition:opacity .22s ease;z-index:1}
@media(prefers-reduced-motion:reduce){#logo .brand-mark video{display:none!important}}
@media(max-width:400px){#logo{font-size:clamp(18px,5.6vw,23px);gap:6px}#logo .brand-mark{--brand-size:46px}}

h1{font:clamp(36px,6vw,78px)/.89 OSDisplay,Impact,sans-serif;letter-spacing:-.03em;text-transform:uppercase;-webkit-text-stroke:.025em;transform:skew(-4deg)}
#settings-button{display:inline-flex;align-items:center;justify-content:center;gap:8px;min-width:44px;min-height:44px;padding:0 12px;color:#18324b;flex:none;margin-left:auto;border:1px solid #d6dfe7;border-radius:8px;font:650 13px/1 Arial,sans-serif;background:#fff}
#settings-button svg{width:24px;height:24px;margin:0;color:currentColor;flex:none}
#settings-button:hover,#settings-button:focus-visible{background:#edf3f7;text-decoration:none;border-color:#a2b3c4}
#settings-button:active{background:#e2ebf1}
#settings-button[hidden]{display:none!important}
#settings-dialog{box-sizing:border-box;width:min(440px,calc(100vw - 28px));max-width:none;max-height:calc(100dvh - 28px);overflow:auto;border:1px solid #d5dfe8;border-radius:16px;padding:0;background:#fff;color:#10243a;box-shadow:0 24px 80px #06192f47;font:15px/1.35 Arial,sans-serif}
#settings-dialog::backdrop{background:#07192d80}
#settings-dialog form{padding:24px;margin:0;display:grid;gap:18px}
#settings-dialog h2{font:700 25px/1.1 Arial,sans-serif;letter-spacing:-.035em;margin:0}
#settings-dialog .settings-head{display:flex;align-items:center;justify-content:space-between;border-bottom:1px solid #e4e9ef;padding-bottom:15px;gap:16px}
#settings-dialog .settings-close{display:grid;place-items:center;width:44px;min-height:44px;color:#52677b;border-radius:7px;flex:none}
#settings-dialog .settings-close:hover{background:#edf2f7;text-decoration:none}
#settings-dialog .settings-close svg{width:19px;height:19px;color:currentColor;margin:0}
#settings-dialog label{display:grid;gap:7px;min-width:0;font:650 13px/1.3 Arial,sans-serif;color:#31485e}
#settings-dialog select{width:100%;min-height:46px;font:500 16px/1.1 Arial,sans-serif;border:1px solid #c9d5e0;border-radius:8px;background:#fff;color:#10243a;padding:9px 13px}
#settings-dialog .settings-save{background:#0c1c30;color:#fff;border:1px solid #0c1c30;min-height:46px;border-radius:8px;font:700 15px Arial,sans-serif;margin-top:3px;padding:10px 16px}
#settings-dialog .settings-save:hover{background:#193651;text-decoration:none}
#settings-dialog [role=alert]{color:#a7242c;font-size:13px;margin:0}
@media(max-width:650px){#settings-button{padding:0;width:44px;margin-right:8px}#settings-button span{display:none}#logo{font-size:clamp(22px,6.3vw,34px)}}
@media(max-width:355px){#logo{font-size:clamp(18px,5.9vw,22px)}#settings-button{margin-right:5px}}
.ask-language-note{font:13px/1.35 Arial,sans-serif;margin:8px 0 0;color:#516278}
#menu{background:#004cad;color:white;width:48px;font-size:25px;border-radius:3px}
nav{gap:3vw;min-height:55px}input{min-width:0;width:33%;margin-left:auto;border:1px solid #bbc1ca;padding:9px;border-radius:5px;font-size:16px}
#drawer{padding:12px var(--pad);background:#eff5fc}#drawer button{margin-right:24px}
article{background:#061a30 center 32%/cover;color:white;position:relative;padding:0 calc(var(--pad) + 2vw) 44px;height:clamp(350px,57vw,740px);display:flex;justify-content:center;flex-direction:column;align-items:start;touch-action:pan-y;isolation:isolate}article:before{content:'';position:absolute;inset:0;z-index:-1;background:linear-gradient(90deg,#06162ccc,transparent 76%),linear-gradient(0deg,#06162cb3,transparent 26%);pointer-events:none}
h1{font-size:clamp(42px,10.5vw,145px);margin:0 0 3vw;line-height:.88;max-width:90%;overflow-wrap:normal;text-shadow:0 2px 12px #0006}h1[data-long=true]{font-size:clamp(34px,7vw,100px)}.hero-year{display:block}
#cta{background:white;color:black;border-radius:60px;padding:12px 22px;font-size:clamp(16px,2vw,24px)}
.arrows{position:absolute;bottom:1%;left:var(--pad);right:var(--pad);gap:10px}
 .arrows button{font-size:32px;width:46px;flex:none;color:white;background:#09192e88;border:1px solid #ffffff55;border-radius:4px;line-height:1}.arrows button:disabled{opacity:.35;cursor:default}.hero-picker{display:flex;align-items:center;gap:8px;min-width:0;flex:1}.hero-picker select{font:700 14px Arial,sans-serif;max-width:100%;min-width:0;width:min(100%,240px);height:40px;padding:4px 8px;color:white;background:#06172dcc;border:1px solid #ffffff66;border-radius:4px}.hero-picker select option{background:#102641;color:#fff}
small{margin-left:auto;font-size:12px;text-shadow:0 1px 4px #000;background:#0006;padding:3px;white-space:nowrap}
h2{font-size:clamp(27px,4.4vw,55px);letter-spacing:-.045em;margin:2.5vw 0 1.6vw}
.row{gap:1.6vw}.row button{flex:1;min-width:0;font-size:clamp(14px,2.4vw,29px)}
.portrait-caption{position:absolute;bottom:0;left:0;right:0;background:#081d37d9;color:white;font:600 10px/1.6 system-ui;text-align:center;padding:1px 3px;z-index:2}.portrait{aspect-ratio:1;border-radius:50%;background:#06366b;color:white;display:grid;place-items:center;position:relative;overflow:hidden;font:clamp(25px,6vw,78px) OSDisplay;margin-bottom:8px}
/* Only image layers that actually overlay a positioned box are absolute. */
.portrait img,.features img,#matches .hit-art img{position:absolute;width:100%;height:100%;object-fit:cover;object-position:center 25%}
svg{display:block;width:clamp(35px,5vw,68px);margin:0 auto 10px;color:#004cad}
.features{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:clamp(14px,2vw,28px);margin:clamp(18px,3vw,40px) 0}
.features>*{position:relative;isolation:isolate;overflow:hidden;background:#081d37;color:white;text-align:left;display:flex;align-items:end;justify-content:space-between;padding:clamp(18px,2.4vw,36px);min-height:clamp(180px,23vw,320px);font:clamp(30px,3.8vw,54px)/1 OSDisplay,Impact,sans-serif;text-transform:uppercase}
.features img{inset:0;object-position:center 37%;z-index:-2}
.features .results-card-loop,.features .media-card-loop{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;object-position:center 37%;z-index:-2;pointer-events:none;transition:opacity .2s ease}
.features .media-card-loop{object-position:center top}
@media(prefers-reduced-motion:reduce){.features .results-card-loop,.features .media-card-loop{display:none!important}}

.features>*:before{content:'';position:absolute;inset:0;background:linear-gradient(transparent 25%,#031329ed);z-index:-1}
.features>*:after{content:'→';font:normal .85em/1 Arial}
.features>*:focus-visible{outline:3px solid #004cad;outline-offset:3px}
.features small{position:absolute;top:12px;right:12px;font:11px Arial;text-transform:none}
@media(max-width:680px){.features{grid-template-columns:1fr}}
#notice{padding:0 var(--pad)}[hidden]{display:none!important}
@media(max-width:720px){nav{flex-wrap:wrap;gap:0;font-size:14px;padding-bottom:10px}input{width:100%}article{background-position:62% center;box-shadow:inset 140px 0 110px -70px #00132acc}h1{font-size:14vw}h1[data-long=true]{font-size:10vw}.hero-picker select{font-size:13px}.arrows small{font-size:10px}.profiles{overflow:auto}.profiles button{flex:none;width:22vw}h2{margin:22px 0 14px}.arrows{gap:2px}}
nav{position:relative}
nav input[type=search]{border:1px solid #ccd6e2;border-radius:7px;background:#f4f7fa;color:#081d37;min-height:44px;padding:10px 14px}
nav input[type=search]:focus{background:white;outline:2px solid #0052ae;outline-offset:1px}
#matches{position:absolute;right:var(--pad);top:100%;width:min(540px,94vw);max-height:min(62dvh,580px);overflow:auto;overscroll-behavior:contain;background:white;color:#0a1e39;z-index:110;box-shadow:0 12px 30px #001c4626;border:1px solid #d6e0ea;border-top:3px solid #0052ae;border-radius:0 0 10px 10px;padding:0 14px 9px;font:16px/1.35 Arial,sans-serif}
#matches .hit-group{padding:14px 6px 6px;color:#51667e;font:700 12px/1.3 Arial,sans-serif;text-transform:uppercase;letter-spacing:.08em;border-bottom:1px solid #dce5ef}
#matches button{display:grid;grid-template-columns:58px minmax(0,1fr) 15px;align-items:center;gap:12px;text-align:left;width:100%;padding:10px 5px;border-bottom:1px solid #e6ebf0;color:#091f3d;white-space:normal;overflow-wrap:anywhere}
#matches button:last-child{border:0}
#matches button:after{content:'›';font:23px Arial;color:#416388}
#matches button:hover,#matches [aria-selected=true]{background:#eaf3ff;text-decoration:none}
#matches .hit-art{position:relative;display:grid;place-items:center;overflow:hidden;width:58px;height:42px;border-radius:4px;background:#e6eff9;color:#164470;font:bold 14px Arial}
#matches .hit-art img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}
#matches .hit-person{border-radius:50%;width:46px;height:46px;justify-self:center}
#matches .hit-flag{background:white}
#matches .hit-flag img{object-fit:contain;padding:2px}
#matches .hit-copy{display:grid;gap:3px}
#matches .hit-copy strong{font:700 16px/1.23 Arial,sans-serif}
#matches .hit-copy span{font:400 13px/1.35 Arial,sans-serif;color:#4a6179}
#matches .hit-status{padding:18px 6px 10px}
@media(max-width:720px){#matches{max-height:min(48dvh,430px);padding-inline:9px}#matches button{gap:9px}}
nav [aria-current=page]{color:#004cad;box-shadow:inset 0 -3px #004cad}
#drawer{display:flex;align-items:center;flex-wrap:wrap;gap:5px 16px}
#drawer a{display:inline-flex;align-items:center}
#drawer button{margin:0}
#notice:not(:empty){padding-block:12px;border-top:2px solid #004cad;background:#edf5ff}
:focus-visible{outline:3px solid #1687ff;outline-offset:2px}
@media(max-width:720px){#matches{right:3vw}nav{gap:0}}
.profile-header{display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;margin:2.5vw 0 12px}.profile-header h2{margin:0}.profile-nav{display:flex;gap:6px;align-items:center}.profile-nav button{width:44px;border:1px solid #d5deeb;border-radius:50%;font-size:26px;color:#004cad;line-height:1}.profile-nav button:disabled{opacity:.35;cursor:default}.profiles{display:flex;align-items:start;justify-content:flex-start;overflow-x:auto;scroll-snap-type:x mandatory;scroll-padding-inline:2px;overscroll-behavior-x:contain;scrollbar-width:none;padding:4px 2px 12px;gap:clamp(10px,1.6vw,22px)}.profiles::-webkit-scrollbar{display:none}.profiles button{flex:0 0 calc((100% - 5 * clamp(10px,1.6vw,22px))/6);max-width:180px;min-width:0;scroll-snap-align:start;text-align:center;line-height:1.15;font-size:clamp(13px,1.7vw,21px);white-space:normal;overflow-wrap:anywhere}.profiles .profile-name{display:block;min-height:2.3em;font-weight:700}.profiles .profile-medals{display:block;font-size:12px;font-weight:500;line-height:1.5;color:#516278;margin-top:3px}.profiles .profile-medals b{font-weight:700;color:#0c1c32}.profiles .portrait{margin:0 0 9px;background:linear-gradient(135deg,#10294a,#376c9c)}.profiles .portrait img{inset:0}.profile-count{font-size:12px;color:#5a6b80;font-variant-numeric:tabular-nums;white-space:nowrap}.profile-status{color:#516278;font-size:14px;padding:10px 0}.profiles{align-items:stretch}.profiles button{display:flex;flex-direction:column;align-items:stretch}.profiles .portrait{width:100%;flex:none}.profiles .profile-name{flex:1;text-wrap:balance}.profiles[hidden]{display:none!important}@media(max-width:720px){.profiles button{flex:0 0 calc((100% - 3 * 10px)/4);max-width:none;width:auto;font-size:13px}.profiles{gap:10px}.profile-header{margin:22px 0 12px}.profile-header h2{font-size:clamp(23px,6.6vw,32px)}.profile-nav button{width:40px;min-height:40px}.profile-count{display:none}}
#profile-seasons{display:flex;align-items:center;gap:8px;margin:0 0 12px;min-width:0;flex-wrap:wrap}
.profile-season-buttons{display:flex;gap:6px;flex:0 0 auto;align-items:center}
.profile-filter-selects{display:flex;align-items:center;gap:8px;min-width:0;flex:1 1 390px;max-width:620px}
#profile-seasons button,.profile-filter-selects select{box-sizing:border-box;height:44px;min-height:44px;max-height:44px;border:1px solid #d5deeb;border-radius:22px;color:#334660;background-color:#fff;font:650 13px/1 Arial,sans-serif}
#profile-seasons button{padding:0 12px;white-space:nowrap;flex:none}
.profile-filter-selects select{appearance:none;-webkit-appearance:none;-moz-appearance:none;display:block;padding:0 32px 0 12px;min-width:0;width:0;flex:1 1 0;background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 16 16'%3E%3Cpath d='M4 6l4 4 4-4' fill='none' stroke='%23334660' stroke-width='1.5' stroke-linecap='round' stroke-linejoin='round'/%3E%3C/svg%3E");background-repeat:no-repeat;background-position:right 10px center;background-size:14px;cursor:pointer}
#profile-edition{flex:.75 1 0}
#profile-edition[data-wide=true]{flex:1.55 1 0}
.profile-filter-selects select:focus-visible{outline:3px solid #1687ff;outline-offset:2px}
.profiles .profile-flags{display:flex;align-items:center;justify-content:center;flex-wrap:wrap;gap:5px;min-height:19px;margin:3px auto 0;max-width:100%}
.profiles .profile-noc{display:inline-flex;align-items:center;justify-content:center;gap:2px;max-width:100%;line-height:1}
.profiles .profile-noc .flag{display:inline-flex;align-items:center;justify-content:center;min-width:0;margin:0;vertical-align:middle}
/* Flags must move with their flex card, including during partial touch scrolling. */
.profiles .profile-noc img{position:static;flex:0 0 auto;display:block;width:24px;height:18px;object-fit:contain;object-position:center;filter:drop-shadow(0 1px 1px #0002);border-radius:2px}
.profiles .profile-noc-code{font-size:9px;font-weight:650;color:#516278;line-height:1;letter-spacing:.01em}
.profiles .profile-sport{display:block;color:#516278;font-size:clamp(11px,1.35vw,15px);font-weight:500;line-height:1.3;margin-top:3px;text-wrap:balance}
#profile-seasons[hidden]{display:none}
#profile-seasons button[aria-pressed=true]{border-color:#004cad;background:#eaf3ff;color:#003e8e}
@media(max-width:720px){#profile-seasons{gap:6px}.profile-season-buttons{gap:4px}#profile-seasons button{font-size:12px;padding:0 9px}.profile-filter-selects{gap:6px;flex-basis:330px;max-width:none}.profile-filter-selects select{font-size:16px;padding-left:9px;padding-right:25px;background-position:right 7px center;background-size:12px}.profiles .profile-noc img{width:20px;height:15px}.profiles .profile-flags{min-height:17px;gap:4px}}
@media(max-width:590px){.profile-filter-selects{flex-basis:100%}}


nav{gap:clamp(8px,2vw,30px)}nav input{width:30%}
@media(max-width:850px){nav{flex-wrap:wrap;gap:0;padding-bottom:9px;font-size:clamp(12px,3.55vw,16px)}nav input{width:100%}}
@media(max-width:355px){nav{display:grid;grid-template-columns:repeat(3,1fr);font-size:14px}nav input{grid-column:1/-1}}

/* OS-kollen 3: a common primary navigation and one contextual strip. */
.main-links{display:flex;align-items:center;justify-content:space-between;gap:clamp(8px,1.35vw,22px);flex:1;min-width:0}
.main-links button{white-space:nowrap;font-size:clamp(12px,1.5vw,17px)}
nav:not(#section-nav){gap:clamp(12px,2vw,24px)}
nav input[type=search]{width:clamp(190px,27%,360px);flex:none}
#menu{display:none}
#drawer [aria-current=page]{color:#004cad;text-decoration:underline;text-underline-offset:5px}
#section-nav{display:flex;justify-content:flex-start;align-items:center;gap:clamp(8px,2vw,24px);min-height:44px;background:#f1f5fa;border-top:1px solid #dce5ef;border-bottom:1px solid #dce5ef;overflow:auto;scrollbar-width:none;overscroll-behavior-x:contain}
#section-nav::-webkit-scrollbar{display:none}
#section-nav button,#section-nav a{flex:none;font:700 14px/1.2 Arial,sans-serif;white-space:nowrap;padding:0 3px;display:inline-flex;align-items:center}
#section-nav [aria-current=page]{color:#004cad}
#drawer{border-bottom:1px solid #dce5ef}
@media (min-width:651px) and (max-width:850px){header{height:clamp(72px,10vw,90px)}nav:not(#section-nav){flex-wrap:wrap;gap:4px;padding-block:4px 10px}.main-links{flex-basis:100%}.main-links button{font-size:clamp(13px,1.8vw,16px)}nav input[type=search]{width:100%;margin:0}}
@media (max-width:650px){header{height:clamp(66px,10vw,90px)}#menu{display:block}.main-links{display:none}nav:not(#section-nav){display:flex;padding-top:8px;padding-bottom:10px}nav input[type=search]{width:100%;margin:0}#drawer:not([hidden]){display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:4px 12px}#drawer button{text-align:left;overflow-wrap:anywhere;font-size:15px}#section-nav{gap:12px}#section-nav button,#section-nav a{font-size:13px}}
@media (min-width:651px){#drawer{display:none!important}}
/* Shared navigation selection: precisely the dark navy used by Sport Premium.
   Replace the previous blue underline while preserving focus and mobile layout. */
.main-links{gap:clamp(4px,.75vw,12px)}
.main-links button,#drawer button,#section-nav :is(button,a){border-radius:4px;padding-inline:clamp(5px,.7vw,10px);text-decoration:none;box-shadow:none}
.main-links button:hover,#drawer button:hover,#section-nav :is(button,a):hover{text-decoration:none;background:#eef2f6}
.main-links button[aria-current=page],#drawer button[aria-current=page],#section-nav :is(button,a)[aria-current=page]{background:#0c1c30;color:#fff;text-decoration:none;box-shadow:none}
.main-links button[aria-current=page]:hover,#drawer button[aria-current=page]:hover,#section-nav :is(button,a)[aria-current=page]:hover{background:#0c1c30}
#section-nav{gap:clamp(5px,1vw,12px);padding-block:3px}
#section-nav :is(button,a){min-height:44px;padding-inline:10px}
#section-nav[data-section=results]{background:#102441;border:0;padding-block:9px;gap:7px;overflow:visible}
#section-nav[data-section=results] button{flex:1;min-width:0;justify-content:center;text-align:center;white-space:normal;color:#e3eaf3;background:transparent;padding:10px 8px;line-height:1.15;min-height:46px;font-weight:650;font-size:clamp(12px,1.55vw,16px)}
#section-nav[data-section=results] button[aria-current=page]{background:white;color:#142c4d}
#section-nav[data-section=results] button:hover{background:#263e5a;color:white}
#section-nav[data-section=results] button[aria-current=page]:hover{background:white;color:#142c4d}
@media(max-width:420px){#section-nav[data-section=results]{gap:3px;padding-inline:10px}#section-nav[data-section=results] button{font-size:12px;padding:8px 3px;min-height:48px}}
#drawer button{padding-inline:10px}
#profile-seasons button[aria-pressed=true]{color:#fff;background:#0c1c30;border-color:#0c1c30;text-decoration:none;box-shadow:none;border-radius:4px}
#profile-seasons button:hover{text-decoration:none}
/* Lightweight Milano Cortina illustration pilot: stationary copy, decorative layers only. */
article.milano-motion{overflow:hidden}
.milano-motion-layer{position:absolute;background-position:0 0;background-size:100% 100%;background-repeat:no-repeat;transform-origin:0 0;pointer-events:none}
.milano-motion-toggle{position:absolute;top:12px;right:var(--pad);width:44px;height:44px;border:1px solid #ffffff66;border-radius:4px;color:#fff;background:#09192eaa;font:700 21px/1 Arial;z-index:1}
@media(prefers-reduced-motion:reduce){.milano-motion-layer,.milano-motion-toggle{display:none!important}}
</style>
<header><button id="logo" aria-label="${tr("MedalScope – Start","MedalScope – Home")}"><span class="brand-mark" aria-hidden="true"><img src="./medalscope-animation-poster.webp" width="256" height="256" decoding="async" alt=""></span><span class="brand-wordmark">MedalScope</span></button><button id="settings-button" type="button" aria-label="${tr("Inställningar","Settings")}" aria-haspopup="dialog" title="${tr("Inställningar","Settings")}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10.4 3h3.2l.6 2.5a7 7 0 0 1 1.8 1.05l2.5-.73 1.6 2.77-1.88 1.8a7 7 0 0 1 0 2.12l1.88 1.8-1.6 2.77-2.5-.73a7 7 0 0 1-1.8 1.05l-.6 2.6h-3.2l-.6-2.6a7 7 0 0 1-1.8-1.05l-2.5.73-1.6-2.77 1.88-1.8a7 7 0 0 1 0-2.12L3.9 8.59l1.6-2.77 2.5.73A7 7 0 0 1 9.8 5.5z" transform="translate(0 .5)"/><circle cx="12" cy="12" r="3.1"/></svg><span>${tr("Inställningar","Settings")}</span></button><button id="menu" aria-label="${tr("Meny","Menu")}" aria-controls="drawer" aria-expanded="false">☰</button></header>
<div style="position:relative"><nav aria-label="${tr("Huvudnavigation","Main navigation")}"><div class="main-links">${Object.entries(links).map(([k,v])=>'<button data-go="'+k+'">'+v+'</button>').join('')}</div><input type="search" placeholder="${tr("Sök i hela arkivet","Search the entire archive")}" aria-label="${tr("Sök spel, sport, land eller idrottare","Search Games, sport, country or athlete")}" role="combobox" aria-controls="matches" aria-expanded="false" aria-autocomplete="list" autocomplete="off"></nav><div id="matches" role="listbox" aria-label="${tr("Sökresultat","Search results")}" hidden></div></div>
<div id="drawer" role="navigation" aria-label="${tr("Huvudmeny","Main menu")}" hidden>${Object.entries(links).map(([k,v])=>'<button data-go="'+k+'">'+v+'</button>').join('')}</div>
<nav id="section-nav" aria-label="${tr("Inom vald avdelning","Within selected section")}" hidden></nav>
<div id="notice" role="status"></div>
<div id="home">
<article aria-roledescription="${tr("bildkarusell","image carousel")}" aria-label="${tr("Olympiska spel","Olympic Games")}"><h1 aria-live="polite"></h1><button id="cta"></button><div class="arrows"><button aria-label="${tr("Föregående","Previous")}" data-step="-1">‹</button><div class="hero-picker"><select id="hero-select" aria-label="${tr("Välj OS i bildkarusellen","Choose Games in image carousel")}"></select></div><small id="hero-credit">${tr("AI-illustration","AI illustration")}</small><button aria-label="${tr("Nästa","Next")}" data-step="1">›</button></div></article>
<section id="ask-os" aria-label="${tr("Fråga MedalScope","Ask MedalScope")}">
 <div class="ask-panel"><label for="ask-question">${tr("Fråga MedalScope","Ask MedalScope")}</label><form><input id="ask-question" name="question" type="text" maxlength="220" required autocomplete="off" placeholder="${tr("Vem vann herrarnas femmil 1988?","Who won the men’s 100 m in 2024?")}"><button type="submit">${tr("Sök","Search")} <span aria-hidden="true">→</span></button><button type="button" data-ask-cancel hidden>${tr("Avbryt","Cancel")}</button></form>${getLocale()==="en"?`<p class="ask-language-note">Ask about results, medals, athletes and Olympic editions. Specify the year and event where needed.</p>`:""}<div data-ask-output role="status" aria-live="polite" hidden></div></div>
</section>
<section><div class="profile-header"><h2>${tr("Olympiska profiler","Olympic profiles")}</h2><div class="profile-nav"><span class="profile-count" id="profile-count"></span><button id="profile-prev" aria-label="${tr("Föregående profiler","Previous profiles")}">‹</button><button id="profile-next" aria-label="${tr("Nästa profiler","Next profiles")}">›</button></div></div><div id="profile-seasons" role="group" aria-label="${tr("Filtrera medaljligan","Filter medal rankings")}"><div class="profile-season-buttons"><button type="button" data-profile-season="all" aria-pressed="true" aria-controls="top-profiles">${tr("Totalt","Overall")}</button><button type="button" data-profile-season="Summer" aria-pressed="false" aria-controls="top-profiles">${tr("Sommar-OS","Summer Olympics")}</button><button type="button" data-profile-season="Winter" aria-pressed="false" aria-controls="top-profiles">${tr("Vinter-OS","Winter Olympics")}</button></div><div class="profile-filter-selects"><select id="profile-edition" aria-label="${tr("Välj OS-år","Choose Olympic edition")}" aria-controls="top-profiles"><option value="">${tr("Alla år","All years")}</option></select><select id="profile-sport" aria-label="${tr("Välj sport","Choose sport")}" aria-controls="top-profiles"><option value="">${tr("Alla sporter","All sports")}</option></select><select id="profile-country" aria-label="${tr("Välj land","Choose country")}" aria-controls="top-profiles"><option value="">${tr("Alla länder","All countries")}</option></select></div></div><div id="profile-status" class="profile-status" role="status">${tr("Läser in medaljligan…","Loading medal rankings…")}</div><div class="row profiles" id="top-profiles" aria-label="${tr("Flest OS-medaljer","Most Olympic medals")}"></div>
<div class="features">
<button data-go="results"><img src="./sport-motion/posters/os-kollen-results-loop.webp" alt="" loading="lazy" decoding="async">${tr("Tävlingsresultat","Competition results")}</button>
<button data-go="media"><img src="./media-banner.webp" alt="" loading="lazy">${tr("Senaste media","Latest media")}</button>
</div></section>
<section><details><summary>${tr("Bildkällor","Image sources")}</summary>${tr("OS-bilderna är AI-genererade illustrationer av olika upplagor, inte autentiska fotografier eller avbildningar av namngivna idrottare.","The Games images are AI-generated illustrations of editions, not authentic photographs or depictions of named athletes.")} <div id="credits"></div></details></section>
</div>
<dialog id="settings-dialog" aria-labelledby="settings-title">
 <form>
  <div class="settings-head"><h2 id="settings-title">${tr("Inställningar","Settings")}</h2><button class="settings-close" type="button" aria-label="${tr("Stäng","Close")}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="m6 6 12 12M18 6 6 18"/></svg></button></div>
  <label for="settings-language">${tr("Språk","Language")}<select id="settings-language"><option value="sv" lang="sv">Svenska</option><option value="en" lang="en">English</option></select></label>
  <label for="settings-nation">${tr("Favoritland","Favourite country")}<select id="settings-nation"></select></label>
  <label for="settings-year">${tr("Förvalt OS-år","Default Olympic year")}<select id="settings-year"><option value="">${tr("Alla OS","All Games")}</option>${[...new Set([...heroGames.map(g=>g.year),'1906'])].sort((a,b)=>Number(b)-Number(a)).map(year=>'<option value="'+year+'">'+year+'</option>').join('')}</select></label>
  <p role="alert" hidden></p><button class="settings-save" type="submit">${tr("Spara","Save settings")}</button>
 </form>
</dialog>`
const get=s=>ui.querySelector(s), main=document.querySelector('main')
localizeArchiveControls(document)
observeArchivePresentation(document)

const askHost=get('#ask-os'),askForm=askHost.querySelector('form')
let askMounting=false
async function startAsk(e){
 e.preventDefault();if(askMounting)return
 askMounting=true
 const output=askHost.querySelector('[data-ask-output]');output.hidden=false;output.textContent=tr("Söker i MedalScope…","Searching MedalScope…")
 try{
  const {mountAsk}=await import('./ask-ui.mjs?v=8')
  mountAsk(askHost,{aiEnabled:true,countryLabel:displayCountry,preferredName:(r,d)=>{
   const hits=verifiedResultNames.filter(p=>p.id&&String(p.id)===String(r.id)&&p.noc===r.noc&&p.season===d.season&&p.sport===d.sport&&p.original===r.name&&!p.verifiedScopes)
   return hits.length===1?hits[0].name:r.name
  },results:async(q,signal)=>{
   const scopes=Object.entries(resultFiles).filter(([key])=>{const [year,season,sport]=key.split('|');return year===q.year&&(!q.season||season===q.season)&&sport===q.sport})
   return Promise.all(scopes.map(async([key,path])=>{if(!/^\.\/results\/[A-Za-z0-9._-]+\.json$/.test(path))throw Error('Ogiltig resultatsökväg');const response=await fetch(path+'?askFresh=1',{cache:'no-store',signal});if(!response.ok)throw Error('Resultat saknas');const d=await response.json();if([d.year,d.season,d.sport].join('|')!==key)throw Error('Fel resultatomfång');return d}))
  },archive:async()=>{
   await archiveLoadPromise()
   return {people:personList,editions,medals,groupCountry:groupNoc,countryLabel:displayCountry,forms:indexedNameForms,matchesCountry:(r,c)=>matchesNoc(r,c,true),complete:!!preparedArchive&&!preparedFallback&&athletes.length===preparedArchive.rows&&Array.isArray(personList)&&personList.length>0}
  }})
  askForm.removeEventListener('submit',startAsk)
  askForm.requestSubmit()
 }catch{output.textContent=tr("Sökningen kunde inte starta. Försök igen.","Search could not start. Please try again.")}
 finally{askMounting=false}
}
askForm.addEventListener('submit',startAsk)

const settingsDialog=get('#settings-dialog'),settingsButton=get('#settings-button'),settingsNation=get('#settings-nation'),settingsYear=get('#settings-year'),settingsLanguage=get('#settings-language');
function syncSettingsCountries(codes){
 const valid=[...new Set(codes.map(groupNoc).filter(c=>c&&c!=='UNK'))];
 if(favorite&&!valid.includes(favorite))valid.push(favorite)
 valid.sort((a,b)=>displayCountry(a).localeCompare(displayCountry(b),getFormatLocale()))
 const selected=settingsDialog.open?settingsNation.value:favorite
 settingsNation.replaceChildren(...valid.map(c=>new Option(displayCountry(c),c)))
 settingsNation.value=valid.includes(selected)?selected:favorite||'SWE'
}
syncSettingsCountries([...Object.keys(iso),'AHO','AIN','ANZ','BOH','COR','CRT','EOR','EUA','EUN','FRG','GDR','IOA','IOP','MAL','MIX','NBO','NFL','OAR','RHO','ROC','RU1','SAA','SCG','TCH','TPE','UAR','URS','VNM','WIF','YAR','YMD','YUG'])
archiveReady.then(()=>syncSettingsCountries(Array.from($('favorite').options).map(o=>o.value))).catch(()=>{})
settingsButton.onclick=()=>{settingsLanguage.value=getLocale();settingsNation.value=favorite||'SWE';settingsYear.value=readDefaultYear();settingsDialog.querySelector('[role=alert]').hidden=true;settingsDialog.showModal();archiveLoadPromise().catch(()=>{})};
settingsDialog.querySelector('.settings-close').onclick=()=>settingsDialog.close();
settingsDialog.addEventListener('click',event=>{if(event.target===settingsDialog){const r=settingsDialog.getBoundingClientRect();if(event.clientX<r.left||event.clientX>r.right||event.clientY<r.top||event.clientY>r.bottom)settingsDialog.close()}});
settingsDialog.addEventListener('close',()=>settingsButton.focus({preventScroll:true}));
settingsDialog.querySelector('form').onsubmit=event=>{
 event.preventDefault();
 const nation=groupNoc(settingsNation.value),year=settingsYear.value,language=settingsLanguage.value;
 if(nation===favorite&&year===readDefaultYear()&&language===getLocale()){settingsDialog.close();return}
 if(!storePreferences({year,nation})){const alert=settingsDialog.querySelector('[role=alert]');alert.textContent=tr("Inställningarna kunde inte sparas.","Settings could not be saved.");alert.hidden=false;return}
 // Applying one atomic set of display defaults also refreshes all language labels.
 setLocale(language);
};

// Use the very same silk presentation in the main archive and this shadow UI.
for(const host of [document.head,ui]){const style=document.createElement('link');style.rel='stylesheet';style.href='./flag-silk.css';host.append(style)}
// Artwork is decorative; a network or decode failure leaves the labelled, dark card usable.
for(const image of ui.querySelectorAll('.features img')){
 image.addEventListener('error',()=>image.remove(),{once:true})
 if(image.complete&&!image.naturalWidth)image.remove()
}
// The classic archive opens world=1 on load; reveal its containing view in V2 too.
const directWorld=new URLSearchParams(location.search).get('world')==='1'
main.hidden=!directWorld
get('#home').hidden=directWorld
document.body.classList.add('v2')
attachDossiers($('detailBody'))
window.osDossiersReady=true
const theme=document.createElement('link')
theme.rel='stylesheet'
theme.href='./olympic.css?v=nav3-chart-1'
document.head.append(theme)
const countryPortraitStyle=document.createElement('link');countryPortraitStyle.rel='stylesheet';countryPortraitStyle.href='./country-portrait.css';document.head.append(countryPortraitStyle)
const topbar=document.createElement('div')
topbar.id='sectionTop'
topbar.append($('heading'))
main.prepend(topbar)
get('#credits').style.overflowWrap='anywhere'
main.querySelector('footer').before($('coveragePanel'),$('status'))
// Technical coverage and validation remain available internally; omit the obsolete public panel.
$('coveragePanel').hidden=true
const archiveStatus=$('status')
function showArchiveStatus(){
 // Retain genuine loading and incomplete/error messages; omit the redundant successful-import line.
 archiveStatus.hidden=/^\d[\d\s,.]* (?:unika idrottare|unique athletes) · /i.test(archiveStatus.textContent)
}
new MutationObserver(showArchiveStatus).observe(archiveStatus,{childList:true,characterData:true,subtree:true})
showArchiveStatus()
const editionResultCount=$('count')
const updateTechnicalCount=()=>editionResultCount.classList.toggle('os-technical-count',/^\s*[\d\s,.]+ (?:poster|resultatposter|resultatpost|records|result records|result record)\s*$/i.test(editionResultCount.textContent))
new MutationObserver(updateTechnicalCount).observe(editionResultCount,{childList:true,characterData:true,subtree:true})
updateTechnicalCount()
for(const item of $('gameTools').querySelectorAll('details.gameSection')){
 const summary=item.querySelector('summary')
 if(item.querySelector('#futureGames'))summary.textContent=tr("Kommande olympiska spel","Upcoming Olympic Games")
 const sync=()=>summary.setAttribute('aria-expanded',String(item.open))
 item.addEventListener('toggle',sync);sync()
}
const resultPage=document.createElement('div')
resultPage.hidden=true;resultPage.id='result-page';resultPage.setAttribute('role','main')
const mediaPage=document.createElement('div')
mediaPage.hidden=true;mediaPage.id='media-page';mediaPage.setAttribute('role','main')
const statisticsPage=document.createElement('section');statisticsPage.hidden=true;statisticsPage.id='statistics-page';statisticsPage.setAttribute('role','main');
root.after(resultPage,mediaPage,statisticsPage)
let startResults,startMedia,resultOrigin,startStatistics
let navKey='games',lastContext='',lastCountrySignature='',detailContext=''
let browserHistory=null,browserModal=null,resultNavScope={},statisticsAwardScope=null,historyQueued=false,initialHistoryPending=false,initialHistoryTarget=null,closingHistory=false
const originalArchiveSearch=tr('Sök namn, sport, land eller år','Search name, sport, country or year')
const countrySearchLabel=tr('Sök land','Search countries')
const athleteSearchLabel=tr('Sök idrottare','Search athletes')
const archiveSearchLabel=tr('Sök','Search')
const countryDirectory=document.createElement('section');countryDirectory.id='country-directory';countryDirectory.hidden=true
$('results').before(countryDirectory)
const sectionActions=document.createElement('div');sectionActions.className='nav3-actions';sectionActions.hidden=true
main.querySelector('#sectionTop').after(sectionActions)
const nav3Style=document.createElement('link');nav3Style.rel='stylesheet';nav3Style.href='./navigation.css';document.head.append(nav3Style)
function hideStatistics(){statisticsPage.hidden=true;startStatistics?.close()}
function hideMedia(){
 mediaPage.hidden=true;startMedia?.close()
}
function hideResults(){
 resultPage.querySelectorAll('.panel').forEach(panel=>panel.dispatchEvent(new Event('os-close-replay')))
 resultPage.hidden=true
}
function actualKey(){
 if(!mediaPage.hidden)return 'media'
 if(!resultPage.hidden)return 'results'
 if(!statisticsPage.hidden)return startStatistics?.view()||'medals'
 if(worldMapActive)return 'world'
 if(mode==='nations')return ['medals','sweden'].includes(navKey)?navKey:'nations'
 if(mode==='stats')return ['comparisons','board','history'].includes(navKey)?navKey:'history'
 return mode
}
function countryDirectoryView(on){
 const input=$('q');countryDirectory.hidden=!on;main.classList.toggle('nav3-country-directory',on)
 if(!on){
  if(input.dataset.searchScope==='country'){
   delete input.dataset.searchScope;lastCountrySignature='';input.setAttribute('role','combobox');input.setAttribute('aria-autocomplete','list');input.setAttribute('aria-controls','suggestions');closeSuggestions()
  }
  if(input.placeholder===countrySearchLabel)input.placeholder=originalArchiveSearch;if(input.getAttribute('aria-label')===countrySearchLabel)input.setAttribute('aria-label',archiveSearchLabel);return
 }
 if(input.dataset.searchScope!=='country'){
  input.dataset.searchScope='country';closeSuggestions();$('suggestions').replaceChildren();input.setAttribute('role','searchbox');input.removeAttribute('aria-autocomplete');input.setAttribute('aria-controls','country-directory');input.removeAttribute('aria-expanded')
 }
 $('heading').textContent=tr('Länder','Countries');input.placeholder=countrySearchLabel;input.setAttribute('aria-label',countrySearchLabel)
 const signature=JSON.stringify([$('year').value,$('season').value,$('sport').value,input.value,Array.from($('country').options).map(o=>o.value)])
 if(signature===lastCountrySignature)return
 lastCountrySignature=signature
 const query=norm(input.value.trim()),options=Array.from($('country').options).filter(o=>o.value).map(o=>({code:o.value,label:displayCountry(o.value),terms:norm(o.textContent+' '+displayCountry(o.value)+' '+osDelegations.alias(o.value))})).filter(o=>!query||o.terms.includes(query))
 // The visible country names, rather than the source language, set alphabetical
 // order. Prefix matches are first (Sweden and Switzerland for "Sw").
 const priority=o=>!query?0:norm(o.label)===query?0:norm(o.label).startsWith(query)?1:2
 options.sort((a,b)=>priority(a)-priority(b)||a.label.localeCompare(b.label,getFormatLocale()))
 const heading=document.createElement('h2');heading.textContent=tr("Alla länder (","All countries (")+options.length+')'
 const grid=document.createElement('div');grid.className='nav3-country-grid'
 for(const o of options){const b=document.createElement('button');b.type='button';b.innerHTML=flagHTML(o.code,true);b.append(document.createTextNode(o.label));b.onclick=()=>selectCountryPortrait(o.code,{year:$('year').value,season:$('season').value,sport:$('sport').value});grid.append(b)}
 countryDirectory.replaceChildren(heading,grid)
}
// Filter only the country grid, synchronously even on its first character.
// The separate header search and athlete-directory suggestions are unchanged.
$('q').addEventListener('input',()=>{if($('q').dataset.searchScope==='country'){countryDirectoryView(true);queueHistory()}})
// Give the person directories their own concise, localized label while
// preserving their existing autocomplete and filter behaviour.
function athleteDirectorySearchView(on){
 const input=$('q')
 if(on){input.placeholder=athleteSearchLabel;input.setAttribute('aria-label',athleteSearchLabel);return}
 if(input.placeholder===athleteSearchLabel)input.placeholder=originalArchiveSearch
 if(input.getAttribute('aria-label')===athleteSearchLabel)input.setAttribute('aria-label',archiveSearchLabel)
}
function updateSection(){
 const onHome=!get('#home').hidden, current=detailContext||actualKey(), section=onHome&&!detailContext?'':sectionOf(current), contextual=get('#section-nav')
 settingsButton.hidden=!onHome||!!detailContext
 topbar.hidden=worldMapActive
 $('favbox').hidden=true
 ui.querySelectorAll('.main-links button,#drawer button').forEach(b=>{
  if(b.dataset.go===section)b.setAttribute('aria-current','page');else b.removeAttribute('aria-current')
 })
 contextual.dataset.section=section;
 if(lastContext!==section){
  lastContext=section;contextual.replaceChildren()
  for(const [key,label] of sections[section]||[]){
   const b=document.createElement(key==='forgotten'?'a':'button');b.textContent=label
   if(key==='forgotten')b.href='./udda-os-grenar.html?lang='+getLocale();else {b.type='button';b.dataset.go=key}
   contextual.append(b)
  }
 }
 contextual.hidden=!contextual.childElementCount
 for(const b of contextual.querySelectorAll('button')){if(b.dataset.go===activeTab(current))b.setAttribute('aria-current','page');else b.removeAttribute('aria-current')}
 const showCountries=!main.hidden&&current==='nations'&&!$('country').value
 countryDirectoryView(showCountries)
 athleteDirectorySearchView(!main.hidden&&!showCountries&&['people','winners'].includes(actualKey()))
 main.dataset.nav3View=current
 sectionActions.hidden=true
}
new MutationObserver(updateSection).observe($('nav'),{attributes:true,subtree:true,attributeFilter:['class']})
document.body.addEventListener('os-reset',()=>{queueMicrotask(updateSection);queueHistory()})
$('detailBody').addEventListener('os-profile',({detail:{records}})=>{detailContext='people';const ids=[...new Set(records.map(athleteKey))];browserModal=ids.length===1&&personIndex.has(ids[0])?{type:'person',id:ids[0]}:null;updateSection();queueHistory()})
$('detailBody').addEventListener('os-edition',({detail:{game}})=>{detailContext='games';browserModal={type:'edition',id:editionKey(game)};updateSection();queueHistory()})
$('detailBody').addEventListener('os-awards',({detail})=>{browserModal={type:'awards',...detail,...(!statisticsPage.hidden&&statisticsAwardScope?{statisticsScope:{...statisticsAwardScope}}:{})};queueHistory()})
$('details').addEventListener('close',()=>{if($('details').open)return;detailContext='';browserModal=null;updateSection();if(browserHistory?.current?.route.modal&&!browserHistory.restoring){const r=captureNavigation();if(routeIdentity(r)===routeIdentity({...browserHistory.current.route,modal:null})){closingHistory=browserHistory.current.previousKey===routeIdentity(r);browserHistory.closeTo(r)}else queueHistory()}else queueHistory()})
updateSection()

let index=0, start, request=0
const picker=get('#hero-select')
for(const [i,s] of slides.entries()){
 const option=document.createElement('option')
 option.value=String(i)
 option.textContent=s.year+' · '+localeLabels.editionCity(s.city)+' · '+(s.season==='Winter'?tr("Vinter","Winter"):tr("Sommar","Summer"))
 picker.append(option)
}
picker.onchange=()=>slide(Number(picker.value))
let imageToken=0
const preloaded=new Set()
function warmImage(s){
 if(!s||preloaded.has(s.image))return
 preloaded.add(s.image)
 const img=new Image()
 img.src=s.image
}
// A completed edition opts in only once all three local scenes are configured.
const heroMotionDuration=5000
function motionScenesFor(id,first){
 const scenes=heroMotionScenes[id]
 if(!Array.isArray(scenes)||scenes.length!==3||!first)return null
 const path=s=>String(s).replace(/^\.\//,'')
 if(path(scenes[0]?.src)!==path(first)||new Set(scenes.map(s=>s?.src)).size!==3)return null
 return scenes.every(s=>typeof s?.src==='string'&&/^\.\/(?:ski\.webp|olympic-heroes\/[\w-]+\.webp)$/.test(s.src)&&Number.isSafeInteger(s.width)&&s.width>0&&Number.isSafeInteger(s.height)&&s.height>0&&Array.isArray(s.focus)&&s.focus.length===2&&s.focus.every(v=>Number.isFinite(v)&&v>=0&&v<=1))?scenes:null
}
const clampMotion=(value,min,max)=>Math.min(max,Math.max(min,value))
let stopHeroMotion=()=>{}
// Start at the first decoded artwork, with no artificial delay or dependency on later scenes.
function whenHeroDecoded(img,ready){if(typeof img.decode==='function')img.decode().then(ready,()=>{});else ready()}
function startHeroMotion(article,scenes,{detail=false}={}){
 if(!scenes)return ()=>{}
 const artPaths=scenes.map(s=>s.src)
 if(!('IntersectionObserver' in window)||!Element.prototype.animate)return ()=>{}
 const reduced=matchMedia('(prefers-reduced-motion: reduce)'),home=get('#home'),dialog=$('details')
 const surfaceActive=()=>article.isConnected&&(detail?dialog.open:!home.hidden&&!dialog.open)
 let visible=false,started=false,manualPause=false,failed=false,dead=false
 let timer=0,deadline=0,remaining=0,active=0,scene=0,request=null,control=null,layers=[]
 const loaded=new Map([[0,artPaths[0]]]),animations=new Set(),motion=new WeakMap()
 const live=()=>!dead&&!manualPause&&!reduced.matches&&visible&&surfaceActive()&&!document.hidden
 const cancelTimer=()=>{if(timer){remaining=Math.max(0,deadline-performance.now());clearTimeout(timer);timer=0}}
 function schedule(ms){
  cancelTimer();remaining=ms
  if(!live())return
  deadline=performance.now()+ms;timer=setTimeout(()=>{timer=0;remaining=0;tick()},ms)
 }
 function track(anim){animations.add(anim);anim.finished.then(()=>animations.delete(anim),()=>animations.delete(anim));return anim}
 // Keep the entire cover-fitted image in the layer, rather than clipping the background
 // before it is enlarged. On narrow screens the subject may initially be just outside
 // the original crop; the affine motion brings it into view without changing frame one.
 function geometry(layer,number){
  const art=scenes[number],w=article.clientWidth,h=article.clientHeight
  const cover=detail?article.querySelector('.edition-cover'):article
  const pos=(detail?getComputedStyle(cover).objectPosition:getComputedStyle(cover).backgroundPosition).split(' ').map(v=>parseFloat(v)/100)
  const ratio=Math.max(w/art.width,h/art.height),iw=art.width*ratio,ih=art.height*ratio
  const fx=art.focus[0]*iw,fy=art.focus[1]*ih
  let x=(w-iw)*pos[0],y=(h-ih)*pos[1]
  // The initial first frame matches its existing stationary crop. Other scenes retain
  // the existing crop wherever the focal point is comfortably visible.
  if(number!==0){
   x=clampMotion(clampMotion(fx+x,w*.55,w*.87)-fx,w-iw,0)
   y=clampMotion(clampMotion(fy+y,h*.15,h*.85)-fy,h-ih,0)
  }
  const endX=clampMotion(clampMotion(fx+x,w*.66,w*.78)-2*fx,w-2*iw,0)
  const endY=clampMotion(clampMotion(fy+y,h*.20,h*.76)-2*fy,h-2*ih,0)
  Object.assign(layer.style,{width:iw+'px',height:ih+'px',left:x+'px',top:y+'px'})
  return [{transform:'translate(0px,0px) scale(1)'},{transform:`translate(${endX-x}px,${endY-y}px) scale(2)`}]
 }
 function zoom(layer,number){
  layer.dataset.motionScene=String(number)
  const anim=track(layer.animate(geometry(layer,number),{duration:heroMotionDuration,easing:'linear',fill:'forwards'}))
  motion.set(layer,{number,anim})
 }
 function resize(){
  for(const layer of layers){const state=motion.get(layer);if(state)state.anim.effect.setKeyframes(geometry(layer,state.number))}
 }
 function stopRequest(){if(request){request.abort();request=null}}
 function removeLayers(){
  stopRequest();cancelTimer()
  for(const a of animations)a.cancel();animations.clear()
  layers.forEach(l=>{l.getAnimations().forEach(a=>a.cancel());l.remove()});layers=[]
  control?.remove();control=null;article.classList.remove('milano-motion')
  for(const [i,url] of loaded){if(i)URL.revokeObjectURL(url)}loaded.clear();loaded.set(0,artPaths[0])
  active=scene=0;started=false;remaining=0
 }
 function prepare(i){
  if(failed||loaded.has(i)||request||!live())return
  const controller=new AbortController();request=controller
  let blobUrl=''
  fetch(artPaths[i],{signal:controller.signal,priority:'low'}).then(r=>{
   if(!r.ok)throw Error('Illustration unavailable');return r.blob()
  }).then(async blob=>{
   if(controller.signal.aborted||dead)return
   if(!blob.type.startsWith('image/'))throw Error('Invalid image')
   blobUrl=URL.createObjectURL(blob)
   const image=new Image();image.src=blobUrl;await image.decode()
   if(controller.signal.aborted||dead){URL.revokeObjectURL(blobUrl);blobUrl='';return}
   loaded.set(i,blobUrl);blobUrl=''
  }).catch(e=>{if(blobUrl)URL.revokeObjectURL(blobUrl);if(!controller.signal.aborted&&!dead){failed=true;cancelTimer()}})
    .finally(()=>{if(request===controller)request=null})
 }
 function mount(){
  started=true;article.classList.add('milano-motion')
  for(let i=0;i<2;i++){
   const l=document.createElement('div');l.className='milano-motion-layer';l.setAttribute('aria-hidden','true')
   l.style.zIndex=String(i?-3:-2);l.style.opacity=i?'0':'1';article.prepend(l);layers.push(l)
  }
  layers[0].style.backgroundImage='url("'+loaded.get(0)+'")';zoom(layers[0],0)
  control=document.createElement('button');control.type='button';control.className='milano-motion-toggle'
  function label(){control.textContent=manualPause?'▶':'Ⅱ';control.setAttribute('aria-label',manualPause?tr("Starta bildanimation","Start image animation"):tr("Pausa bildanimation","Pause image animation"));control.setAttribute('aria-pressed',String(manualPause))}
  label();control.onclick=()=>{manualPause=!manualPause;label();sync()};article.append(control)
  prepare(1);schedule(heroMotionDuration)
 }
 function tick(){
  if(failed||!live())return
  if(!started){mount();return}
  const next=(scene+1)%artPaths.length
  if(!loaded.has(next)){prepare(next);schedule(500);return}
  const old=layers[active],incoming=layers[1-active]
  incoming.getAnimations().forEach(a=>a.cancel())
  motion.get(old)?.anim.finish()
  old.style.zIndex='-3';incoming.style.zIndex='-2'
  incoming.style.backgroundImage='url("'+loaded.get(next)+'")'
  incoming.style.opacity='1';zoom(incoming,next)
  track(incoming.animate([{opacity:0},{opacity:1}],{duration:180,easing:'ease-in-out',fill:'forwards'}))
  active=1-active;scene=next
  prepare((scene+1)%artPaths.length);schedule(heroMotionDuration)
 }
 function sync(){
  if(dead)return
  if(reduced.matches||!surfaceActive()){manualPause=false;removeLayers();return}
  if(!live()){cancelTimer();stopRequest();for(const a of animations)a.pause();return}
  for(const a of animations)if(a.playState==='paused')a.play()
  // Failed subsequent art never displaces the already visible scene. Keep pause/resume and cleanup working.
  if(failed)return
  if(started)prepare((scene+1)%artPaths.length)
  if(!timer)schedule(remaining)
 }
 const observer=new IntersectionObserver(entries=>{visible=entries[entries.length-1].isIntersecting&&entries[entries.length-1].intersectionRatio>=.2;sync()},{threshold:[0,.2]})
 observer.observe(article)
 const resizeObserver=typeof ResizeObserver==='function'?new ResizeObserver(resize):null
 resizeObserver?.observe(article)
 const homeObserver=new MutationObserver(sync);homeObserver.observe(home,{attributes:true,attributeFilter:['hidden']});homeObserver.observe(dialog,{attributes:true,attributeFilter:['open']})
 document.addEventListener('visibilitychange',sync);reduced.addEventListener?.('change',sync)
 return ()=>{dead=true;observer.disconnect();resizeObserver?.disconnect();homeObserver.disconnect();document.removeEventListener('visibilitychange',sync);reduced.removeEventListener?.('change',sync);removeLayers()}
}
function slide(n){
 stopHeroMotion();stopHeroMotion=()=>{}
 index=stepHero(n,0)
 const s=slides[index],article=get('article'),title=get('h1'),token=++imageToken
 title.replaceChildren()
 const city=localeLabels.editionCity(s.id==='2026-Winter'?'Milano Cortina':s.city)
 for(const [i,word] of city.split(' ').entries()){
  if(i)title.append(document.createElement('br'))
  title.append(document.createTextNode(word))
 }
 const year=document.createElement('span')
 year.className='hero-year'
 year.textContent=s.year
 title.append(year)
 title.dataset.long=String(city.split(/[- ]/).some(w=>w.length>12)||city.length>18)
 get('#cta').textContent=tr("Utforska spelen →","Explore the Games →")
 get('#cta').dataset.go=s.id
 picker.value=String(index)
 get('[data-step="-1"]').disabled=index===0
 get('[data-step="1"]').disabled=index===slides.length-1
 article.dataset.edition=s.id
 get('#hero-credit').textContent=tr("Illustration laddas","Loading illustration")
 article.style.backgroundImage='linear-gradient(125deg,#06182e,#163e64)'
 const img=new Image()
 img.onload=()=>{
  if(token!==imageToken)return
  article.style.backgroundImage='url("'+s.image+'")'
  get('#hero-credit').textContent=tr("AI-illustration","AI illustration")
  article.dataset.imageReady='true'
  const scenes=motionScenesFor(s.id,s.image)
  if(scenes)whenHeroDecoded(img,()=>{if(token===imageToken)stopHeroMotion=startHeroMotion(article,scenes)})
 }
 img.onerror=()=>{
  if(token!==imageToken)return
  get('#hero-credit').textContent=tr("Bild saknas","Image unavailable")
  article.dataset.imageReady='false'
 }
 article.dataset.imageReady='false'
 img.fetchPriority='high';img.src=s.image
 // Do not download the next hero until the visitor actually uses the carousel.
 if(token>1){warmImage(slides[index+1]);warmImage(slides[index-1])}
}
// Explicit language-only URLs are still home. No data/detail query or hash may start brand video.
const brandHomeRoute=(search,hash)=>!hash&&[...new URLSearchParams(search)].every(([key,value])=>key==='lang'&&['sv','en'].includes(value))
// Decorative result-card video: its source is assigned only after visibility, hero readiness and idle.
function mountHomeCardLoop({card,home,hero,dialog,src,className,poster="",allowed=()=>true,unmountOnLeave=false,doc=document,win=window}){
 if(!card||!home||!hero||!dialog||!win.IntersectionObserver||!win.MutationObserver||!win.matchMedia)return ()=>{}
 const reduced=win.matchMedia('(prefers-reduced-motion: reduce)')
 let visible=false,failed=false,dead=false,video=null,idle=null,pending=false,token=0
 const active=()=>!dead&&!failed&&visible&&allowed()&&!home.hidden&&!dialog.open&&!doc.hidden&&!reduced.matches&&hero.dataset.imageReady==='true'
 const cancelIdle=()=>{if(idle!==null){if(win.cancelIdleCallback)win.cancelIdleCallback(idle);else win.clearTimeout(idle);idle=null}}
 function pause(){cancelIdle();token++;pending=false;if(video){video.pause();video.style.opacity='0'}}
 function remove(){pause();if(video){video.removeAttribute('src');video.load();video.remove();video=null}}
 function fail(){failed=true;remove()}
 function start(){
  idle=null;if(!active()||pending)return
  if(!video){
   video=doc.createElement('video');video.muted=true;video.defaultMuted=true;video.playsInline=true;video.loop=true;video.preload='none'
   video.setAttribute('muted','');video.setAttribute('playsinline','');video.setAttribute('aria-hidden','true');if(poster)video.poster=poster
   video.tabIndex=-1;video.disablePictureInPicture=true;video.className=className
   video.style.opacity='0';video.addEventListener('error',fail);card.append(video)
   video.src=src
  }
  if(!video.paused&&!video.ended)return
  const current=++token;pending=true
  Promise.resolve(video.play()).then(()=>{
   if(current!==token)return
   pending=false
   if(active())video.style.opacity='1';else pause()
  },()=>{if(current===token){pending=false;fail()}})
 }
 function sync(){
  if(!active()){if(reduced.matches||(unmountOnLeave&&(home.hidden||!allowed())))remove();else pause();return}
  if((video&&!video.paused)||pending||idle!==null)return
  idle=win.requestIdleCallback?win.requestIdleCallback(start):win.setTimeout(start,250)
 }
 const observer=new win.IntersectionObserver(entries=>{const entry=entries[entries.length-1];visible=entry.isIntersecting&&entry.intersectionRatio>=.2;sync()},{threshold:[0,.2]})
 observer.observe(card)
 const mutation=new win.MutationObserver(sync);mutation.observe(home,{attributes:true,attributeFilter:['hidden']});mutation.observe(dialog,{attributes:true,attributeFilter:['open']});mutation.observe(hero,{attributes:true,attributeFilter:['data-image-ready']})
 doc.addEventListener('visibilitychange',sync);reduced.addEventListener?.('change',sync);if(!reduced.addEventListener)reduced.addListener?.(sync)
 return ()=>{dead=true;observer.disconnect();mutation.disconnect();doc.removeEventListener('visibilitychange',sync);reduced.removeEventListener?.('change',sync);if(!reduced.removeEventListener)reduced.removeListener?.(sync);remove()}
}
slide(Math.max(0,slides.findIndex(s=>s.year===readDefaultYear())))
mountHomeCardLoop({card:get('.features [data-go="results"]'),home:get('#home'),hero:get('article'),dialog:$('details'),src:'./os-kollen-results-loop.mp4',className:'results-card-loop',poster:'./sport-motion/posters/os-kollen-results-loop.webp'})
mountHomeCardLoop({card:get('.features [data-go="media"]'),home:get('#home'),hero:get('article'),dialog:$('details'),src:'./os-kollen-media-rewind.mp4',className:'media-card-loop'})
mountHomeCardLoop({card:get('#logo .brand-mark'),home:get('#home'),hero:get('article'),dialog:$('details'),src:'./medalscope-animation.mp4',poster:'./medalscope-animation-poster.webp',className:'medalscope-brand-loop',allowed:()=>brandHomeRoute(location.search,location.hash),unmountOnLeave:true})
get('article').ontouchstart=e=>{
 if(e.target.closest('button,select')){start=undefined;return}
 start=e.touches[0].clientX
}
get('article').ontouchend=e=>{
 if(start===undefined)return
 const delta=start-e.changedTouches[0].clientX
 start=undefined
 if(Math.abs(delta)>50)slide(stepHero(index,Math.sign(delta)))
}
get('article').addEventListener('keydown',e=>{
 if(e.target===picker||!['ArrowLeft','ArrowRight'].includes(e.key))return
 e.preventDefault();slide(stepHero(index,e.key==='ArrowRight'?1:-1))
})
function drawer(open){get('#drawer').hidden=!open;get('#menu').setAttribute('aria-expanded',String(open))}
ui.addEventListener('keydown',e=>{if(e.key==='Escape'&&!get('#drawer').hidden){drawer(false);get('#menu').focus()}})
function showArchive(){
 hideResults();hideMedia();hideStatistics()
 get('#home').hidden=true
 main.hidden=false
 updateSection()
}
// Classic sport-page links still open the same new statistics views, keeping
// their sport scope. Modern sport tabs remain independent and unchanged.
document.addEventListener('click',e=>{
 const b=e.target.closest?.('[data-sport-target]');if(!b||mode!=='sports')return;
 const view=({nations:'medals',stats:'history',rankings:'rankings'})[b.dataset.sportTarget];if(!view)return;
 e.preventDefault();e.stopImmediatePropagation();
 go(view,'',{statistics:{sport:$('sport').value,year:view==='medals'?$('year').value:'',season:view==='medals'?$('season').value:'',nation:$('country').value}})
},true);
document.getElementById('detailBody').addEventListener('click',e=>{
 if(e.target.closest('[data-game-target]'))showArchive()
},true)
async function go(key,term='',scope=null){
 const previousKey=actualKey(),previousStatistics=!statisticsPage.hidden?startStatistics?.current():null,previousResult=!resultPage.hidden?{...resultNavScope}:null
 key=routeKey(key);if(key==='board')key='medals';navKey=key;detailContext=''
 if(key!=='results')resultOrigin=null
 if($('details').open)$('details').close()
 let resultRoute=scope||resultScope(new URL(location.href).searchParams);
 if(key==='results'&&previousStatistics&&!Object.keys(resultRoute||{}).length){const f=previousStatistics;resultRoute={...(f.year?{edition:f.season?f.year+'-'+f.season:yearScope(f.year)}:{explicitAll:true}),...(f.season?{season:f.season}:{}),...(f.sport?{sport:f.sport}:{})}}
 const id=++request
 drawer(false)
 closeList()
 const notice=get('#notice')
 notice.textContent=tr("Läser in arkivet…","Loading archive…")
 try{
 if(!['media','results'].includes(key))await archiveLoadPromise()
 if(id!==request)return
 notice.textContent=''
 if(worldMapActive)closeWorldMap()
 if(key==='media'){
   hideResults();hideStatistics()
   const existingMedia=!!startMedia;
   if(!startMedia){
     const {mountMedia}=await import('./media-page.mjs')
     if(id!==request)return
     startMedia=mountMedia(mediaPage,{onNavigation:mediaHistory,home:()=>get('#logo').click(),sportLabel:displaySport,game:async id=>{const pending=++request,notice=get('#notice');notice.textContent=tr("Läser in spelen…","Loading the Games…");try{await archiveLoadPromise();if(pending!==request)return;notice.textContent='';const edition=lookupHero(id,editions);if(edition)openGame(edition)}catch{if(pending===request)notice.textContent=tr("Arkivet kunde inte läsas in.","Archive could not be loaded.")}},profile:id=>openRankedProfile('id:'+id),event:key=>{resultOrigin={label:tr("← Tillbaka till Media","← Back to Media"),back(){go('media')}};go('results','',{lopp:key})}})
   }
   main.hidden=true;get('#home').hidden=true;mediaPage.hidden=false
   if(existingMedia)startMedia.applyDefaultYear?.()
   updateSection();window.scrollTo(0,0);commitHistory({force:true})
   return
 }
 hideMedia()
 if(key==='results'){
   hideStatistics();
   if(!startResults){
     const {mountResults}=await import('./result-page.mjs')
     if(id!==request)return
     startResults=mountResults(resultPage,()=>get('#logo').click(),scope=>{resultNavScope=scope;queueHistory()})
   }
   main.hidden=true;get('#home').hidden=true;resultPage.hidden=false
   resultNavScope=resultRoute;updateSection();window.scrollTo(0,0);commitHistory({force:true});startResults(resultOrigin,resultRoute)
   return
 }
 if(isStatisticsKey(key)){
   hideResults();hideMedia();
   if(!startStatistics){const {mountStatistics}=await import('./statistics-premium.mjs');if(id!==request)return;startStatistics=mountStatistics(statisticsPage,statisticsAPI(),()=>{updateSection();queueHistory()})}
   const fromResult=previousResult?{season:previousResult.season||(/-(Summer|Winter)$/.exec(previousResult.edition||'')?.[1]||''),year:(/\d{4}/.exec(previousResult.edition||'')?.[0]||''),sport:previousResult.sport||''}:null;
   const scoped=scope?.statistics||null,shared=previousStatistics?{season:previousStatistics.season,year:previousStatistics.year,sport:previousStatistics.sport,nation:previousStatistics.nation,countryA:previousStatistics.countryA,countryB:previousStatistics.countryB}:fromResult;
   main.hidden=true;get('#home').hidden=true;statisticsPage.hidden=false;
   startStatistics.open(statisticRouteKey(key),scoped,shared);
   updateSection();window.scrollTo(0,0);commitHistory({force:true});return
 }
 if(/^\d{4}-(Summer|Winter|Equestrian)$/.test(key)){
 const game=lookupHero(key,editions)
 if(game)openGame(game)
 else notice.textContent=tr("Hittade inga spel för det året.","No Games found for that year.")
 return
 }
 if(/^\d{4}$/.test(key)){
 const game=editions.find(r=>String(r.year)===key&&r.season===(key==='2026'?'Winter':'Summer'))||editions.find(r=>String(r.year)===key)
 if(game)openGame(game)
 else notice.textContent=tr("Hittade inga spel för det året.","No Games found for that year.")
 return
 }
 if(term){
 const matches=profileMatches(term)
 const exact=matches.filter(p=>searchForms(p).includes(nameQueryTerms(term).join(' ')))
 if(exact.length===1){openPersonById(exact[0].id);return}
 if(matches.length===1){openPersonById(matches[0].id);return}
 }
 showArchive()
 if(key==='world'){openWorldMap();updateSection()}
 else if(key==='sweden'){selectCountryPortrait(favorite||'SWE',{},'sweden')}
 else {
 const legacy={medals:'nations',history:'stats',comparisons:'stats',board:'stats'}[key]||key
 const resetScope=['games','sports','nations','people','winners'].includes(key)||(sectionOf(key)==='results'&&(previousKey==='results'||sectionOf(previousKey)!=='results'))
 if(resetScope){$('q').value='';$('sport').value='';$('season').value='';syncYears(readDefaultYear());syncCountryOptions();setCountrySelection('');sportEditionChoice='';sportEventChoice=''}
 const target=document.querySelector('#nav [data-mode="'+legacy+'"]')
 if(!target)throw Error('Unknown archive view')
 target.click()
 if(key==='nations'||key==='medals'){setCountrySelection('');show()}
 if(legacy==='stats')document.body.dispatchEvent(new CustomEvent('os-stat-view',{detail:({comparisons:'duel',board:'board'})[key]||'overview'}))
 if(term){$('q').value=term;show()}
 if(key==='sports'&&scope?.sport&&sportsData().has(scope.sport)){
  const [year,season]=(scope.edition||'').split('-');$('sport').value=scope.sport;$('season').value=season==='Summer'||season==='Winter'?season:'';syncYears(year||readDefaultYear());sportEditionChoice=year?year+'|'+season:'';sportEventChoice=scope.event||'';show()
 }
 updateSection()
 }
 window.scrollTo(0,0);commitHistory({force:true})
 }catch(err){console.error(err);notice.textContent=tr("Arkivet kunde inte öppnas. Ladda om sidan och försök igen.","Archive could not open. Reload the page and try again.")}
}
ui.addEventListener('click',e=>{
 const b=e.target.closest('button')
 if(!b)return
 const d=b.dataset
 if(b.id==='logo')openHome()
 else if(b.id==='menu')drawer(get('#drawer').hidden)
 else if(d.go){if(d.go==='results')resultOrigin=null;go(d.go,'',d.go==='results'?{}:null).then(()=>{if(e.detail===0&&!$('details').open&&b.closest('#drawer')){(get('#section-nav [aria-current=page]')||get('#menu')).focus()}})}
 else if(d.profileId)openRankedProfile(d.profileId)
 else if(d.step)slide(stepHero(index,Number(d.step)))
 else if(d.slide)slide(Number(d.slide))
})
const field=get('input[type=search]'), list=get('#matches')
let search, rows=[], active=-1,archiveSearchFailed=false
let quickSearch,quickMetaPromise,quickPrefix=null,quickPeople=[],quickPeopleById=new Map(),quickPending=null,quickToken=0,quickFailed=false
const quickShardCache=new Map()
function queryTerms(value){return nameQueryTerms(value.replace(/kläbo/gi,'klaebo'))}
function queryPrefix(value){return queryTerms(value)[0]?.slice(0,2)||''}
function searchForms(p){return p.forms||indexedNameForms(p)}
function profileMatches(value){
 const terms=queryTerms(value)
 if(!terms.length||terms[0].length<2)return []
 buildSuggestionIndex()
 return rankPeople(prefixIndex.get(terms[0]?.slice(0,2))||[],terms,searchForms)
}
function makeSearchIndex(gameRows,countries,sports){
 return searchIndex({
  games:[...gameRows,...upcomingGames.filter(g=>!gameRows.some(e=>String(e.year)===String(g.year)&&e.season===g.season))].map(game=>({game,kind:'Spel',label:displayCity(game)+' '+game.year+' · '+displaySeason(game.season),alias:game.city_english,extra:[gameCity(game)+' '+game.year,displayCity(game)+' '+game.year,heroGames.find(x=>x.id===editionKey(game))?.city,[game.country,game.year].filter(Boolean).join(' ')]})),
  countries,sports
 })
}
function readQuickMeta(){
 if(!quickMetaPromise)quickMetaPromise=readArchivePart(preparedArchive.search).then(meta=>{
  if(meta.schema!==1||!Array.isArray(meta.editions)||!Array.isArray(meta.countries)||!Array.isArray(meta.sports)||!meta.prefixes||!Number.isSafeInteger(meta.persons))throw Error('Ogiltigt sökregister')
  for(const [code,name] of meta.countries)if(!nationNames.has(code))nationNames.set(code,name)
  const countries=[...new Set(meta.countries.map(([code])=>groupNoc(code)))].filter(code=>code&&code!=='UNK').map(code=>({country:code,kind:'Land',label:displayCountry(code),alias:osDelegations.alias(code)+' '+countryName(code)})).sort((a,b)=>a.label.localeCompare(b.label,getFormatLocale()))
  const sports=meta.sports.map(sport=>({sport,kind:'Sport',label:displaySport(sport),alias:sport+' '+t(sport)})).sort((a,b)=>a.label.localeCompare(b.label,getFormatLocale()))
  quickSearch=makeSearchIndex(meta.editions,countries,sports)
  return meta
 })
 return quickMetaPromise
}
function quickBucket(prefix){
 if(!quickShardCache.has(prefix)){
  const load=readQuickMeta().then(async meta=>{
   if(!Object.hasOwn(meta.prefixes,prefix))return []
   const entry=meta.prefixes[prefix],shard=await readArchivePart(entry.url)
   if(shard.schema!==1||shard.prefix!==prefix||!Array.isArray(shard.people)||shard.people.length!==entry.count||!shard.people.every(p=>typeof p.id==='string'&&typeof p.name==='string'&&Array.isArray(p.forms)&&Array.isArray(p.tokens)&&Array.isArray(p.summary?.nocs)&&Array.isArray(p.sports)&&Array.isArray(p.records)))throw Error('Ofullständigt sökregister')
   return shard.people
  })
  quickShardCache.set(prefix,load)
  if(quickShardCache.size>6)quickShardCache.delete(quickShardCache.keys().next().value)
 }
 return quickShardCache.get(prefix)
}
function requestQuick(prefix){
 if(quickPending===prefix||quickPrefix===prefix)return
 const token=++quickToken;quickPending=prefix
 quickBucket(prefix).then(people=>{
  if(token!==quickToken)return
  quickPending=null
  if(queryPrefix(field.value)!==prefix)return
  quickPrefix=prefix;quickPeople=people;quickPeopleById=new Map(people.map(p=>[p.id,p]));refresh()
 }).catch(()=>{if(token!==quickToken)return;quickFailed=true;quickPending=null;if(!search)archiveLoadPromise().catch(()=>{});refresh()})
}
function useQuickSearch(){return !!preparedArchive?.search&&typeof DecompressionStream==='function'&&!quickFailed&&!suggestionsReady}
function quickMatches(value){return rankPeople(quickPeople,queryTerms(value),searchForms)}
function closeList(){
 list.hidden=true
 active=-1
 field.setAttribute('aria-expanded','false')
 field.removeAttribute('aria-activedescendant')
}
function searchArt(row){
 const box=document.createElement('span')
 box.className='hit-art'
 box.setAttribute('aria-hidden','true')
 let src
 if(row.person){
  box.classList.add('hit-person')
  const person=personIndex.get(row.person)||quickPeopleById.get(row.person)
  const photo=person&&verifiedTopProfile(person.records)?.photo
  if(photo&&!photo.illustration)src=photo.src
  const parts=(row.label.replace(/\([^)]*\)/g,'').trim()||row.label||'–').split(/\s+/)
  box.textContent=(parts[0][0]+(parts.length>1?parts.at(-1)[0]:'')).toUpperCase()
 }else if(row.country){
  box.classList.add('hit-flag')
  box.innerHTML=flagHTML(row.country,true)
  return box
 }else if(row.sport){
  src=sportPhoto(row.sport)
  box.textContent=row.label.slice(0,2).toUpperCase()
 }else if(row.game){
  src=heroGames.find(g=>g.id===editionKey(row.game))?.image
  box.textContent=row.game.year
 }
 if(src){
  const img=new Image()
  img.alt='';img.onerror=()=>img.remove();img.src=src;box.append(img)
 }
 return box
}
function refresh(){
 const value=field.value.trim()
 if(value.length<2||ui.activeElement!==field)return closeList()
 const quick=useQuickSearch(),prefix=queryPrefix(value)
 if(quick){if(quickPrefix!==prefix)requestQuick(prefix)}else if(!search&&!archiveSearchFailed)archiveLoadPromise().catch(()=>{})
 const indexer=quick?(quickPrefix===prefix?quickSearch:null):search
 active=-1
 field.removeAttribute('aria-activedescendant')
 list.replaceChildren()
 rows=indexer?indexer(value,(quick?quickMatches(value):profileMatches(value)).map(p=>({
   kind:'Idrottare',label:p.name,alias:[p.summary.nocs.map(n=>displayCountry(n)).join('/'),...new Set((p.sports||p.records.map(r=>r.sport)).map(displaySport))].filter(Boolean).join(' · '),person:p.id,
   exact:searchForms(p).includes(nameQueryTerms(value).join(' '))
 }))):[]
 if(!rows.length){
  const status=document.createElement('div')
  status.className='hit-status';status.setAttribute('role','status')
  status.textContent=indexer?tr("Inga träffar. Prova ett annat namn eller år.","No matches. Try another name or year."):archiveSearchFailed?tr("Arkivet kunde inte läsas in. Ladda om sidan.","Archive could not be loaded. Reload the page."):tr("Söker i hela arkivet…","Searching the entire archive…")
  list.append(status)
 }
 const titles={Spel:tr('Olympiska spel','Olympic Games'),Idrottare:tr('Idrottare','Athletes'),Land:tr('Länder','Countries'),Sport:tr('Sporter','Sports')}
 let group
 rows.forEach((row,i)=>{
  const b=document.createElement('button')
  b.type='button'
  if(!i||row.kind!==rows[i-1].kind){
   group=document.createElement('div')
   group.setAttribute('role','group');group.setAttribute('aria-label',titles[row.kind])
   const heading=document.createElement('div')
   heading.className='hit-group';heading.setAttribute('aria-hidden','true');heading.textContent=titles[row.kind]
   group.append(heading);list.append(group)
  }
  b.id='hit'+i
  b.setAttribute('role','option')
  b.setAttribute('aria-selected','false')
  b.tabIndex=-1
  const copy=document.createElement('span')
  copy.className='hit-copy'
  const label=document.createElement('strong')
  label.textContent=row.label
  copy.append(label)
  const person=row.person&&(personIndex.get(row.person)||quickPeopleById.get(row.person))
  const info=person?[row.alias,person.summary.total?person.summary.total+(person.summary.total===1?tr(" medalj"," medal"):tr(" medaljer"," medals")):''].filter(Boolean).join(' · '):row.game?[row.game.country,row.game.future?tr("Kommande","Upcoming"):isCancelled(row.game)?tr("Inställt","Cancelled"):''].filter(Boolean).join(' · '):row.country||''
  if(info){
   const tag=document.createElement('span')
   tag.textContent=info
   copy.append(tag)
  }
  b.append(searchArt(row),copy)
  b.onclick=()=>selectRow(row)
  group.append(b)
 })
 list.hidden=false
 list.scrollTop=0
 field.setAttribute('aria-expanded','true')
}
async function selectRow(row){
 closeList()
 field.value=''
 field.blur()
 drawer(false)
 if(worldMapActive)closeWorldMap()
 if(row.game){
  const pending=++request,notice=get('#notice');notice.textContent=tr("Läser in spelen…","Loading the Games…")
  try{await archiveLoadPromise();if(pending!==request)return;notice.textContent='';openGame(row.game)}catch{if(pending===request)notice.textContent=tr("Arkivet kunde inte läsas in.","Archive could not be loaded.")}
  return
 }
 if(row.person!=null){openRankedProfile(row.person);return}
 const pending=++request;try{await archiveLoadPromise()}catch{return}
 if(pending!==request||!profilesReady)return
 if($('details').open)$('details').close();navKey=row.sport?'sports':'nations';mode=navKey;showArchive()
 $('year').value=''
 $('season').value=''
 $('sport').value=''
 $('contextCountryQuery').value=''
 setCountrySelection(row.country||'')
 if(row.sport)chooseSport(row.sport)
 else selectCountryPortrait(row.country||'');queueHistory()
}
field.oninput=refresh
field.onclick=()=>{if(list.hidden)refresh()}
field.onfocus=refresh
field.onkeydown=e=>{
 if(e.key==='Escape'){e.preventDefault();closeList();return}
 if(e.key==='Tab'){closeList();return}
 if(e.key==='Enter'){
  e.preventDefault()
  if(!list.hidden&&active>=0)selectRow(rows[active])
  else if(!list.hidden&&(rows.length===1||(rows[0]?.exact&&rows.filter(r=>r.exact).length===1)))selectRow(rows[0])
  else refresh()
  return
 }
 if(!['ArrowDown','ArrowUp'].includes(e.key))return
 e.preventDefault()
 if(list.hidden)refresh()
 if(!rows.length||list.hidden)return
 active=active<0?(e.key==='ArrowDown'?0:rows.length-1):(active+(e.key==='ArrowDown'?1:-1)+rows.length)%rows.length
 const options=list.querySelectorAll('[role=option]')
 options.forEach((el,i)=>el.setAttribute('aria-selected',String(i===active)))
 field.setAttribute('aria-activedescendant','hit'+active)
 options[active].scrollIntoView({block:'nearest'})
}
document.addEventListener('pointerdown',e=>{
 const path=e.composedPath()
 if(!path.includes(list)&&!path.includes(field))closeList()
 if(!path.includes(get('#menu'))&&!path.includes(get('#drawer')))drawer(false)
})
archiveReady.then(()=>{
 search=makeSearchIndex(editions,
  Array.from($('favorite').options).filter(o=>o.value).map(o=>({country:o.value,kind:'Land',label:displayCountry(o.value),alias:osDelegations.alias(o.value)+' '+countryName(o.value)})),
  Array.from($('sport').options).filter(o=>o.value).map(o=>({sport:o.value,kind:'Sport',label:displaySport(o.value),alias:o.value+' '+t(o.value)})))
 refresh()
 if(request===0&&new URL(location.href).searchParams.get('view')==='media')return go('media')
 if(request===0&&new URL(location.href).searchParams.get('view')==='results')return go('results')
 if(request===0&&new URL(location.href).searchParams.get('view')==='stats')return go('history')
 const params=new URL(location.href).searchParams
 const directCountry=groupNoc(params.get('country')?.trim().toUpperCase())
 if(request===0&&directCountry==='UNK'){
  const notice=get('#notice');notice.replaceChildren(document.createTextNode(tr("Nation ej belagd: de två arkitekturbidragen vid Stockholm 1912 har inte kunnat knytas till någon nation i IOK:s historiska arkiv. ","Nation not established: the two architecture entries at Stockholm 1912 could not be linked to a nation in the IOC historical archive. ")));
  for(const p of personIndex.values())if(p.records.some(r=>r.noc==='UNK')){const b=document.createElement('button');b.type='button';b.textContent=p.name;b.onclick=()=>openPersonById(p.id);notice.append(b)}
  return
 }
 if(request===0&&directCountry&&Array.from($('favorite').options).some(o=>o.value===directCountry)){
  return selectRow({country:directCountry})
 }
 const target=readShareTarget(location.href)
 if(!target&&request===0&&['country','person','edition'].some(k=>params.has(k))){
  get('#notice').textContent=tr("Länken kunde inte öppnas. Sök i arkivet för att hitta rätt land, profil eller spel.","The link could not be opened. Search the archive for the correct country, profile or Games.")
  return
 }
 if(target&&request===0){
  if(target.person){
   const id=target.person.startsWith('id:')?'id:'+(verifiedProfileIds.get(target.person.slice(3))||target.person.slice(3)):target.person
   if(personIndex.has(id)){openPersonById(id);return}
   if(showPortelaChoice(id))return;
  }else if(target.edition){
   const game=lookupHero(target.edition,[...editions,...upcomingGames])
   if(game){openGame(game);return}
  }
  get('#notice').textContent=tr("Länken kunde inte öppnas. Sök i arkivet för att hitta rätt profil eller spel.","The link could not be opened. Search the archive for the correct profile or Games.")
 }
}).catch(()=>{archiveSearchFailed=true;get('#notice').textContent=tr("Det gick inte att läsa in arkivet.","The archive could not be loaded.");refresh()})
const topRail=get('#top-profiles'),editionSelect=get('#profile-edition'),sportSelect=get('#profile-sport'),countrySelect=get('#profile-country')
let profileSeason='all',profileEdition=preferredEdition(readDefaultYear(),profileEditionOptions(heroGames).map(x=>x.id)),profileSport='',profileCountry='',profileSports=[],profileCountries=[],profileCards=[],profileObserver,profilesReady=false,quickProfilesReady=false
const profileRankings=new Map(), portraitCredits=new Set()
let listPortraitLoader=null;
// Closing a profile rechecks already mounted, visible lists from the same licensed thumbnail cache. No new search or network budget.
$('details').addEventListener('close',()=>{listPortraitLoader?.then(mount=>mount.refresh()).catch(()=>{})});
document.addEventListener('visibilitychange',()=>{if(!document.hidden)listPortraitLoader?.then(mount=>mount.refresh()).catch(()=>{})});
async function mountRankPortraits(panel,credit){
 if(!panel.isConnected)return;
 if(!listPortraitLoader)listPortraitLoader=Promise.all([import('./list-portraits.mjs?v=3'),import('./athlete-profile.js')]).then(([{createListPortraitLoader},{homePortrait,peekPortrait,subscribePortrait}])=>createListPortraitLoader({lookup:id=>personIndex.get(id),peek:peekPortrait,subscribe:subscribePortrait,resolve:(person,signal)=>homePortrait(person,signal,{list:true})}));
 try{const mount=await listPortraitLoader;if(panel.isConnected)mount(panel,credit)}catch{}
}
function mountEditionRankPortraits(panel){
 if(!panel.querySelector('[data-portrait-id]'))return;
 let list=panel.querySelector('.edition-portrait-sources ul');
 mountRankPortraits(panel,(frame,photo)=>{
  if(!panel.isConnected)return;
  if(!list){const details=document.createElement('details');details.className='edition-portrait-sources';const heading=document.createElement('summary');heading.textContent=tr("Bildkällor","Image sources");list=document.createElement('ul');details.append(heading,list);panel.append(details)}
  const key=[frame.dataset.portraitName,photo.author,photo.short,photo.source,photo.url,photo.edit].filter(Boolean).join(' · ');
  if(!Array.from(list.children).some(li=>li.textContent===key)){const li=document.createElement('li');li.textContent=key;list.append(li)}
 });
}
$('detailBody').addEventListener('os-edition-portraits',e=>mountEditionRankPortraits(e.target));

const profileLabels={all:tr("Flest OS-medaljer totalt","Most Olympic medals overall"),Summer:tr("Flest medaljer i sommar-OS","Most Summer Olympic medals"),Winter:tr("Flest medaljer i vinter-OS","Most Winter Olympic medals")}
const PROFILE_LIMIT=60
const portraitTasks=new Map(), portraitQueue=[]
let portraitsRunning=0
function pumpPortraits(){
 while(portraitsRunning<3&&portraitQueue.length){
  const {p,frame}=portraitQueue.shift();if(!frame.isConnected)continue;portraitsRunning++
  ;(async()=>{try{
   let photo=verifiedTopProfile(p.records)?.photo
   if(!photo){const {homePortrait}=await import('./athlete-profile.js');if(!frame.isConnected)return;photo=await homePortrait(personIndex.get(p.id)||p)}
   if(!photo||!frame.isConnected)return
   const img=new Image();img.alt=photo.caption||'';img.decoding='async'
   img.onload=()=>{
    if(!frame.isConnected)return
    frame.append(img)
    if(photo.illustration){const label=document.createElement('span');label.className='portrait-caption';label.textContent=tr("Sportbild","Sport illustration");label.title=photo.caption;frame.append(label)}
    const credit=document.createElement('span')
    credit.textContent=p.name+' · '+(photo.caption?photo.caption+' · ':'')+(photo.author||'Wikimedia Commons')+' · '+[photo.short,photo.source,photo.url,photo.edit].filter(Boolean).join(' · ')
    if(!portraitCredits.has(credit.textContent)){portraitCredits.add(credit.textContent);get('#credits').append(credit,document.createElement('br'))}
   }
   img.src=photo.src
  }catch{}finally{portraitsRunning--;pumpPortraits()}})()
 }
}
function queuePortrait(card){
 const item=portraitTasks.get(card)
 if(!item)return
 portraitTasks.delete(card);portraitQueue.push(item);pumpPortraits()
}
function showPortelaChoice(id){
 // The old mixed ID belongs to two distinct athletes; never silently redirect it.
 if(id!=='id:142053'||personIndex.has(id))return false;
 const choices=[['id:96293','ESP',8,1],['id:96292','POR',7,2]];
 if(!choices.every(([key,noc,count,moved])=>{const p=personIndex.get(key);return p?.name==='Teresa Portela'&&p.records.length===count&&p.records.every(r=>r.noc===noc&&r.sport==='Canoeing')&&p.records.filter(r=>r.sourceAthleteId==='142053').length===moved}))return false;
 const notice=get('#notice');notice.replaceChildren(document.createTextNode(tr("Två idrottare heter Teresa Portela. Välj profil: ","Two athletes are named Teresa Portela. Choose a profile: ")));
 for(const [key,noc] of choices){const b=document.createElement('button');b.type='button';b.textContent='Teresa Portela · '+displayCountry(noc);b.onclick=()=>{notice.textContent='';openPersonById(key)};notice.append(b)}
 return true;
}
async function openRankedProfile(id){
 closeList();drawer(false);if(worldMapActive)closeWorldMap()
 const canonical=()=>id.startsWith('id:')?'id:'+(verifiedProfileIds.get(id.slice(3))||id.slice(3)):id;
 if(profilesReady&&personIndex.has(canonical())){openPersonById(canonical());return}
 const pending=++request,notice=get('#notice')
 notice.textContent=tr("Läser in idrottarens resultat…","Loading athlete results…")
 try{
  await archiveLoadPromise()
  if(pending!==request)return
  if(personIndex.has(canonical())){notice.textContent='';openPersonById(canonical())}
  else if(!showPortelaChoice(id))notice.textContent=tr("Profilen kunde inte öppnas. Försök igen efter en omladdning.","Profile could not be opened. Reload and try again.")
 }catch{if(pending===request)notice.textContent=tr("Arkivet kunde inte läsas in. Försök igen efter en omladdning.","Archive could not be loaded. Reload and try again.")}
}
function profileRail(){return topRail}
function updateProfileArrows(){
 const rail=profileRail(),children=[...rail.children],max=Math.max(0,rail.scrollWidth-rail.clientWidth)
 get('#profile-prev').disabled=rail.scrollLeft<=3
 get('#profile-next').disabled=rail.scrollLeft>=max-3
 const bounds=rail.getBoundingClientRect()
 const shown=children.filter(el=>{const r=el.getBoundingClientRect();return r.right>bounds.left+2&&r.left<bounds.right-2})
 get('#profile-count').textContent=shown.length?(children.indexOf(shown[0])+1)+'–'+(children.indexOf(shown.at(-1))+1)+' / '+children.length:''
}
function stepProfiles(direction){
 const rail=profileRail(),cards=[...rail.children]
 if(cards.length<2)return
 const stride=cards[1].getBoundingClientRect().left-cards[0].getBoundingClientRect().left
 if(stride<=0)return
 const perPage=Math.max(1,Math.round(rail.clientWidth/stride))
 const first=Math.round(rail.scrollLeft/stride)
 const target=Math.max(0,Math.min(rail.scrollWidth-rail.clientWidth,(first+direction*perPage)*stride))
 // An instant, snap-aligned page change also makes rapid consecutive clicks deterministic.
 rail.scrollTo({left:target,behavior:'instant'})
 requestAnimationFrame(updateProfileArrows)
}
get('#profile-prev').onclick=()=>stepProfiles(-1)
get('#profile-next').onclick=()=>stepProfiles(1)
topRail.addEventListener('scroll',updateProfileArrows,{passive:true})
window.addEventListener('resize',updateProfileArrows)
function profileSportLabel(sport){return sport==='Military Ski Patrol'?tr("Militärpatrull","Military ski patrol"):displaySport(sport)}
function medalSportLabels(sports){return [...new Set(sports.map(profileSportLabel).filter(Boolean))].sort((a,b)=>a.localeCompare(b,getFormatLocale())).join(' · ')}
// All editions already available in the small hero manifest; no additional startup fetch.
// The two played archival editions intentionally absent from that gallery remain independently selectable.
function profileEditionOptions(games,season='all',locale='sv'){
 const english={Peking:'Beijing',Pyeongchang:'PyeongChang',Sotji:'Sochi',Turin:'Turin',Aten:'Athens',Moskva:'Moscow',München:'Munich',Rom:'Rome',Helsingfors:'Helsinki',Antwerpen:'Antwerp','St Louis':'St Louis'};
 const played=[...games,{id:'1956-Equestrian',year:'1956',season:'Summer',city:'Stockholm'},{id:'1906-Summer',year:'1906',season:'Summer',city:'Aten',intercalated:true}];
 const filtered=played.filter(g=>season==='all'||g.season===season).sort((a,b)=>Number(b.year)-Number(a.year));
 const counts=new Map();for(const g of filtered)counts.set(g.year,(counts.get(g.year)||0)+1);
 return filtered.map(g=>{const city=locale==='en'?(english[g.city]||g.city):g.city,kind=g.id==='1956-Equestrian'?(locale==='en'?'Equestrian Games':'Ryttar-OS'):g.intercalated?(locale==='en'?'Intercalated Games':'Extraspelen'):g.season==='Winter'?(locale==='en'?'Winter Olympics':'Vinter-OS'):(locale==='en'?'Summer Olympics':'Sommar-OS');const wide=counts.get(g.year)>1||!!g.intercalated;return {id:g.id,label:g.year+(counts.get(g.year)>1?' · '+city:g.intercalated?(locale==='en'?' · Intercalated':' · Extraspel'):''),fullLabel:g.year+' · '+city+' · '+kind,wide};});
}
function profileYearStrings(locale=document.documentElement.lang==='en'?'en':'sv'){
 return locale==='en'?{all:'All years',label:'Choose Olympic edition',empty:'No medallists found for this selection.',loading:'Loading medal rankings…',failed:'Could not load medal rankings. Reload the page.'}:{all:'Alla år',label:'Välj OS-år',empty:'Inga medaljörer hittades för det här urvalet.',loading:'Läser in medaljligan…',failed:'Medaljligan kunde inte läsas in. Ladda om sidan.'};
}
function setProfileEditions(){
 const locale=document.documentElement.lang==='en'?'en':'sv',copy=profileYearStrings(locale),options=profileEditionOptions(heroGames,profileSeason,locale);
 const byId=new Map(options.map(x=>[x.id,x]));
 const ids=addCombinedYears(options.map(x=>x.id));
 if(!ids.includes(profileEdition))profileEdition=scopedYear(profileEdition)?preferredEdition(scopedYear(profileEdition),options.map(x=>x.id)):'';
 editionSelect.replaceChildren(new Option(copy.all,''),...ids.map(id=>{const year=scopedYear(id),x=byId.get(id)||{id,label:year+' · '+tr('Alla spel','All Games'),fullLabel:year+' · '+tr('Alla spel','All Games'),wide:true};const option=new Option(x.label,x.id);option.title=x.fullLabel;option.setAttribute('aria-label',x.fullLabel);option.dataset.wide=String(x.wide);return option}));
 editionSelect.value=profileEdition;syncProfileEditionLabel(copy);
}
function syncProfileEditionLabel(copy=profileYearStrings()){
 const option=editionSelect.selectedOptions[0];editionSelect.dataset.wide=option?.dataset.wide||'false';editionSelect.title=option?.title||copy.all;editionSelect.setAttribute('aria-label',copy.label+(profileEdition?' · '+editionSelect.title:''));
}
function setProfileSports(){
 const selected=profileSport
 const options=profileSports.filter(x=>profileSeason==='all'||x.seasons.includes(profileSeason)).sort((a,b)=>profileSportLabel(a.sport).localeCompare(profileSportLabel(b.sport),getFormatLocale()))
 sportSelect.replaceChildren(new Option(tr("Alla sporter","All sports"),''),...options.map(x=>new Option(profileSportLabel(x.sport),x.sport)))
 profileSport=options.some(x=>x.sport===selected)?selected:''
 sportSelect.value=profileSport
}
// Keep historic Olympic teams separate from modern citizenship or territorial successors.
function profileNocLabel(code){return displayCountry(code)}
function rankedFlagRow(countries){
 const row=document.createElement('span');row.className='profile-flags'
 for(const code of [...new Set(countries||[])].filter(Boolean).sort((a,b)=>profileNocLabel(a).localeCompare(profileNocLabel(b),getFormatLocale()))){
  const flag=document.createElement('span');flag.className='profile-noc';flag.dataset.noc=code;flag.title=profileNocLabel(code)+' ('+code+')';flag.innerHTML=flagHTML(code);const image=flag.querySelector('img');if(image){image.loading='lazy';image.fetchPriority='low'}
  if(flag.querySelector('img')?.getAttribute('src')?.endsWith('/neutral.svg')){const label=document.createElement('small');label.className='profile-noc-code';label.textContent=code;flag.append(label)}
  row.append(flag)
 }
 row.setAttribute('aria-hidden','true');return row
}
function setProfileCountries(){
 // Preserve a selected country on season/sport switches, even for an empty combination.
 const options=[...new Set([...profileCountries.map(x=>groupNoc(x.noc)).filter(code=>code&&code!=='UNK'),'MIX'])].map(noc=>({noc})).sort((a,b)=>profileNocLabel(a.noc).localeCompare(profileNocLabel(b.noc),getFormatLocale())||a.noc.localeCompare(b.noc))
 countrySelect.replaceChildren(new Option(tr("Alla länder","All countries"),''),...options.map(x=>new Option(profileNocLabel(x.noc),x.noc)))
 if(!options.some(x=>x.noc===profileCountry))profileCountry=''
 countrySelect.value=profileCountry
}
function rankHomeScope(){
 const key=JSON.stringify([profileSeason,profileSport,profileCountry,profileEdition])
 if(profileRankings.has(key))return profileRankings.get(key)
 if(!profilesReady)return null
 const combinedYear=profileEdition.startsWith('year:')?profileEdition.slice(5):'', [year,editionSeason]=profileEdition.split('-');
 const ranked=personList.filter(p=>p.summary.total>0)
  .map(p=>{
   const scoped=p.records.filter(r=>(profileSeason==='all'||r.season===profileSeason)&&(!profileSport||r.sport===profileSport)&&matchesNoc(r,profileCountry,true)&&(!profileEdition||(combinedYear?r.year===combinedYear:r.year===year&&(editionSeason==='Equestrian'?r.season==='Summer'&&r.sport==='Equestrianism':r.season===editionSeason&&!(year==='1956'&&editionSeason==='Summer'&&r.sport==='Equestrianism')))))
   const summary=summarizePerson(p,scoped)
   const sports=[...new Set(scoped.filter(r=>['Gold','Silver','Bronze'].includes(r.medal)).map(r=>r.sport))]
   return {p,summary,sports,countries:summary.nocs}
  }).filter(({summary})=>summary.total>0)
  .sort((a,b)=>b.summary.total-a.summary.total||b.summary.g-a.summary.g||b.summary.s-a.summary.s||a.p.name.localeCompare(b.p.name,'sv'))
  .slice(0,PROFILE_LIMIT)
 profileRankings.set(key,ranked)
 return ranked
}
function renderRankedProfiles(){
 const ranked=rankHomeScope()
 if(!ranked){
  profileObserver?.disconnect()
  for(const card of profileCards)portraitTasks.delete(card)
  profileCards=[];topRail.replaceChildren();get('#profile-status').hidden=false
  get('#profile-status').textContent=tr("Läser in medaljligan…","Loading medal rankings…");requestAnimationFrame(updateProfileArrows)
  if(profileEdition||profileSport||profileCountry)archiveLoadPromise().catch(()=>{})
  return
 }
 profileObserver?.disconnect()
 for(const card of profileCards)portraitTasks.delete(card)
 topRail.setAttribute('aria-label',profileLabels[profileSeason]+(profileEdition?' · '+editionSelect.title:'')+(profileSport?' · '+profileSportLabel(profileSport):'')+(profileCountry?' · '+profileNocLabel(profileCountry):''))
 get('#profile-status').textContent=ranked.length?'':tr("Inga medaljörer hittades för det här urvalet.","No medallists found for this selection.")
 get('#profile-status').hidden=ranked.length>0
 profileCards=ranked.map(({p,summary,sports,countries})=>{
  const card=document.createElement('button');card.type='button';card.dataset.profileId=p.id;card.dataset.medals=summary.total
  const portrait=document.createElement('span');portrait.className='portrait';portrait.textContent=p.name.split(/\s+/).filter(Boolean).map(s=>s[0]).filter(Boolean).slice(0,2).join('')
  const name=document.createElement('span');name.className='profile-name';const title=verifiedTopProfile(p.records)?.curated?.title
   name.textContent=title?.replace(/ \(gymnast\)$/,'').replace('Alexei Nemov','Aleksej Nemov').replace('Johannes Høsflot Klæbo','Johannes Klæbo')||p.name
   const sport=document.createElement('span');sport.className='profile-sport';sport.textContent=medalSportLabels(sports||[])
   const flags=rankedFlagRow(countries);const represented=(countries||[]).map(profileNocLabel).join(', ')
   card.setAttribute('aria-label',[name.textContent,represented,sport.textContent,summary.total+(summary.total===1?tr(" medalj"," medal"):tr(" medaljer"," medals"))].filter(Boolean).join(', '))
  const medals=document.createElement('span');medals.className='profile-medals';const total=document.createElement('b');total.textContent=summary.total+(summary.total===1?tr(" medalj"," medal"):tr(" medaljer"," medals"));medals.append(total)
  card.append(portrait,name,flags,sport,medals);portraitTasks.set(card,{p,frame:portrait});return card
 })
 topRail.replaceChildren(...profileCards)
 topRail.scrollTo({left:0,behavior:'instant'})
 if('IntersectionObserver' in window){
  profileObserver=new IntersectionObserver(entries=>{for(const entry of entries){if(entry.isIntersecting){profileObserver.unobserve(entry.target);queuePortrait(entry.target)}}},{root:null,rootMargin:'120px',threshold:.05})
  profileCards.forEach(card=>profileObserver.observe(card))
 }else profileCards.forEach(queuePortrait)
 requestAnimationFrame(updateProfileArrows)
}
for(const button of get('#profile-seasons').querySelectorAll('button')){
 button.onclick=()=>{
  const season=button.dataset.profileSeason
  if(season===profileSeason)return
  profileSeason=season
  for(const other of get('#profile-seasons').querySelectorAll('button'))other.setAttribute('aria-pressed',String(other===button))
  setProfileEditions();setProfileSports();renderRankedProfiles()
 }
}
setProfileEditions()
editionSelect.onchange=()=>{profileEdition=editionSelect.value;syncProfileEditionLabel();renderRankedProfiles()}
sportSelect.onchange=()=>{profileSport=sportSelect.value;renderRankedProfiles()}
countrySelect.onchange=()=>{profileCountry=countrySelect.value;renderRankedProfiles()}
fetch('./home-profiles.json',{priority:'high'}).then(response=>{
 if(!response.ok)throw Error('Profile snapshot unavailable')
 return response.json()
}).then(data=>{
 if(profilesReady&&profileCards.length)return
 if(data?.schema!==3)throw Error('Profile snapshot schema')
 const lists=Object.keys(profileLabels)
 if(!lists.every(k=>Array.isArray(data.lists?.[k])&&data.lists[k].length===PROFILE_LIMIT&&data.lists[k].every(p=>typeof p?.id==='string'&&typeof p.name==='string'&&Number.isSafeInteger(p.total)&&p.total>0&&Array.isArray(p.records)&&Array.isArray(p.sports)&&Array.isArray(p.countries)&&p.countries.every(n=>typeof n==='string'))))throw Error('Profile snapshot records')
 if(!Array.isArray(data.sports)||!data.sports.every(x=>typeof x.sport==='string'&&Array.isArray(x.seasons)))throw Error('Profile snapshot filters')
 if(!Array.isArray(data.countries)||!data.countries.every(x=>typeof x.noc==='string'&&Array.isArray(x.seasons)))throw Error('Profile snapshot filters')
 for(const k of lists)profileRankings.set(JSON.stringify([k,'','','']),data.lists[k].map(p=>({p,summary:{total:p.total},sports:p.sports,countries:p.countries})))
 profileSports=data.sports;profileCountries=data.countries;setProfileSports();setProfileCountries()
 quickProfilesReady=true
 renderRankedProfiles()
}).catch(()=>{archiveLoadPromise().catch(()=>{})}) // Full archive is the fallback when the snapshot cannot be read.
archiveReady.then(()=>{
 profilesReady=true
 const bySport=new Map(),byCountry=new Map()
 for(const p of personList)for(const r of p.records){
  if(!['Gold','Silver','Bronze'].includes(r.medal)||!r.sport)continue
  if(!bySport.has(r.sport))bySport.set(r.sport,new Set())
  bySport.get(r.sport).add(r.season)
  if(r.noc){if(!byCountry.has(r.noc))byCountry.set(r.noc,new Set());byCountry.get(r.noc).add(r.season)}
 }
 profileSports=[...bySport].map(([sport,seasons])=>({sport,seasons:[...seasons]}))
 profileCountries=[...byCountry].map(([noc,seasons])=>({noc,seasons:[...seasons]}))
 setProfileSports();setProfileCountries()
 if(!quickProfilesReady||profileEdition||profileSport||profileCountry)renderRankedProfiles()
}).catch(()=>{if(!quickProfilesReady||profileEdition||profileSport||profileCountry){get('#profile-status').hidden=false;get('#profile-status').textContent=tr("Medaljligan kunde inte läsas in. Ladda om sidan.","Medal rankings could not be loaded. Reload the page.")}})


attachCountries(document.body)
attachResults({
 scope:()=>JSON.stringify([mode,$('year').value,$('season').value,$('country').value,$('sport').value,favorite]),
 history:()=>mode==='stats'||(mode==='sweden'&&favoriteView==='medals'),
 limit:()=>limit,code:localeCode,flag:code=>flagHTML(code),drills:attachDrills
})
function selectCountryPortrait(code,scope={},route='nations'){
 if(!code){go('medals');return}
 if(!statisticsPage.hidden||!resultPage.hidden||!mediaPage.hidden||main.hidden)showArchive();
 navKey=route;mode='nations';$('q').value='';$('contextCountryQuery').value=''
 $('season').value=scope.season||'';syncYears(scope.year??readDefaultYear());syncCountryOptions($('year').value,$('season').value);$('sport').value=scope.sport||'';setCountrySelection(code);limit=60;show()
 updateSection();window.scrollTo(0,0);commitHistory({force:true})
}
document.body.addEventListener('os-medals',({detail:rows})=>{
 const country=$('country').value,season=$('season').value,year=$('year').value,sport=$('sport').value
 if(country){if(navKey!=='sweden')navKey='nations';updateSection()}
 const portraitRoute=navKey==='sweden'?'sweden':'nations';
 const api={
  country,season,year,sport,rows,note:osDelegations.note(country),filtered:!!$('q').value.trim(),name:displayCountry,flag:flagHTML,edition:displayEdition,translate:displayLabel,
  code:localeCode,
  overview:()=>countryOverview({athletes,medals,editions,code:country,canonical:groupNoc,key:athleteKey,match:matchesNoc,extra:isExtra,cancelled:isCancelled}),
  countries:()=>Array.from($('favorite').options).filter(o=>o.value).map(o=>[o.value,displayCountry(o.value)]),
  medal:m=>gloryMedalHTML(m),
  stars:()=>countryStars(athletes,{country,season,year,sport},athleteKey,id=>personIndex.get(id),summarizePerson),
  mountRankPortraits:panel=>mountRankPortraits(panel,(frame,photo)=>api.photoCredit(frame.dataset.portraitName,photo)),
  photoCredit:(name,photo)=>{const list=document.querySelector('.country-portrait-hero .portrait-sources ul');if(!list)return;const key=[name,photo.author,photo.short,photo.source,photo.url,photo.edit].filter(Boolean).join(' · ');if(Array.from(list.children).some(li=>li.textContent===key))return;const li=document.createElement('li');li.textContent=key;list.append(li)},
  open:id=>openPersonById(id),
  openGame,gameLabel:g=>displayCity(g)+' '+g.year,
  history:()=>sport?aggregateSportAwards(sportData(sport)?.awards||[],{country,season,year}):historyRows(medals,country,season,year),
  choose:code=>selectCountryPortrait(code,{season,year,sport}),
  filter:(key,value)=>{
   const y=window.scrollY
   if(key==='reset'){$('sport').value='';$('season').value='';syncYears('')}
   else if(key==='season'){$('season').value=value;syncYears(year)}
   else if(key==='year')syncYears(value)
   else if(key==='sport')$('sport').value=value
   syncCountryOptions($('year').value,$('season').value);setCountrySelection(country);limit=60;show();updateSection();window.scrollTo(0,y)
  },
  results:()=>{
   resultOrigin={label:tr("← Tillbaka till ","← Back to ")+displayCountry(country),back(){resultOrigin=null;showArchive();selectCountryPortrait(country,{season,year,sport},portraitRoute)}}
   go('results','',{...(year?{edition:season?year+'-'+season:yearScope(year)}:{}),...(sport?{sport}:{})})
  },
  switchView:(target,edition)=>{
   if(edition){$('season').value=edition.season;syncYears(edition.year)}
   navKey=target;mode=target;$('q').value='';limit=60;show();updateSection();window.scrollTo(0,0)
  }
 }
 document.body.dispatchEvent(new CustomEvent('os-nations',{detail:api}))
})
const sportFilters=document.createElement('div')
sportFilters.className='os-seasons'
sportFilters.setAttribute('role','group')
sportFilters.setAttribute('aria-label',tr("Filtrera sporter efter OS-säsong","Filter sports by Olympic season"))
const sportNav=document.createElement('div')
sportNav.className='os-games'
const sportDetailVisual=document.createElement('div')
sportDetailVisual.className='os-sport-detail-visual'
$('sportSearch').before(sportFilters)
$('sportDirectoryTools').querySelector('.note')?.remove()
$('sportPeriod').before(sportDetailVisual)
$('sportPeriod').after(sportNav)

// Sport Premium pilot uses the same canonical data/results/portraits and leaves
// other sports untouched until the user approves the layout.
const pilotHost=document.createElement('section')
pilotHost.id='sport-premium'
pilotHost.hidden=true
$('sportTools').after(pilotHost)
function openPilotMedalists(rows,noc,medal,scope){
 const hits=rows.filter(r=>matchesNoc(r,noc,true)&&['Gold','Silver','Bronze'].includes(r.medal)&&(!medal||r.medal===medal))
 const groups=new Map()
 for(const r of hits){const key=[r.year,r.season,r.event,r.noc,r.medal].join('|');let g=groups.get(key);if(!g){g={r,people:new Map()};groups.set(key,g)}if(r.name)g.people.set(athleteKey(r),r.name)}
 const ranked=[...groups.values()].sort((a,b)=>Number(b.r.year)-Number(a.r.year)||collator.compare(osDisplayEvent(a.r),osDisplayEvent(b.r))||({Gold:0,Silver:1,Bronze:2})[a.r.medal]-({Gold:0,Silver:1,Bronze:2})[b.r.medal])
 $('detailBody').innerHTML='<h2>'+flagHTML(noc,true,scope.year)+esc(displayCountry(noc,scope.year))+' · '+esc(medal?displayLabel(medal):tr('Medaljer','Medals'))+'</h2><p class="sp-drill-scope">'+esc([displaySport(scope.sport),scope.year||tr('Alla OS','All Games'),scope.event?osDisplayEvent({sport:scope.sport,event:scope.event}):''].filter(Boolean).join(' · '))+'</p>'+ranked.map(g=>'<section class="sp-drill-section"><h3>'+gloryMedalHTML(g.r.medal)+esc(g.r.year+' · '+osDisplayEvent(g.r))+'</h3>'+[...g.people].map(([id,name])=>'<button type="button" class="drill" data-sp-person="'+esc(id)+'">'+esc(name)+'</button>').join('')+'</section>').join('')
 if(!hits.length)$('detailBody').insertAdjacentHTML('beforeend','<p>'+tr('Inga medaljörer i urvalet.','No medallists in this selection.')+'</p>')
 for(const b of $('detailBody').querySelectorAll('[data-sp-person]'))b.onclick=()=>openPersonById(b.dataset.spPerson)
 if(!$('details').open)$('details').showModal()
 $('details').scrollTop=0;browserModal={type:'sportAwards',code:noc,medal,sport:scope.sport,scope:{...scope}};queueHistory()
}
async function playPilotFilm(item){
 if(!/^[A-Za-z0-9_-]{11}$/.test(item.id)||item.kind!=='clip')return
 const {mediaTitle,mediaDuration,mediaEdition}=await import('./media-editorial-i18n.mjs')
 if(mode!=='sports'||!premiumSportEnabled($('sport').value))return
 const dialog=document.createElement('dialog');dialog.className='sp-film-dialog';dialog.setAttribute('aria-labelledby','sp-film-title')
 const close=document.createElement('button');close.type='button';close.className='sp-film-close';close.textContent=tr('Stäng ×','Close ×');close.onclick=()=>dialog.close()
 const title=document.createElement('h2');title.id='sp-film-title';title.textContent=mediaTitle(item)
 const frame=document.createElement('iframe');frame.title=mediaTitle(item);frame.allow='autoplay; encrypted-media; picture-in-picture; fullscreen';frame.allowFullscreen=true;frame.referrerPolicy='strict-origin-when-cross-origin'
 const params=new URLSearchParams({autoplay:'1',playsinline:'1',rel:'0',hl:getLocale()})
 if(item.start>0)params.set('start',String(item.start));if(item.end>0)params.set('end',String(item.end))
 frame.src='https://www.youtube-nocookie.com/embed/'+item.id+'?'+params
 const credit=document.createElement('p');credit.textContent=[item.source,mediaEdition(item.edition),mediaDuration(item.duration)].filter(Boolean).join(' · ')
 dialog.append(close,title,frame,credit);document.body.append(dialog)
 dialog.addEventListener('close',()=>dialog.remove(),{once:true});dialog.addEventListener('click',e=>{if(e.target===dialog)dialog.close()});dialog.showModal();close.focus()
}
const sportPilot=createSportPremium(pilotHost,{
 data:sportData,sport:displaySport,country:displayCountry,editionLabel:displayEdition,
 event:(sport,event,title)=>title?(window.osLocaleUi?.eventLabel(event,title,sport)??title):osDisplayEvent({sport,event}),photo:sportPhoto,
 flag:flagHTML,medal:gloryMedalHTML,group:groupNoc,matches:matchesNoc,identity:athleteKey,summarize:summarizePerson,aggregate:aggregateSportAwards,
 back:()=>chooseSport(''),openPerson:openPersonById,openMedalists:openPilotMedalists,
 hasResults:(year,season,sport)=>!!resultFile(year,season,sport),loadResults,prepareNotes:prepareResultNoteLocale,resultHTML:fullResultsHTML,
 bindResults:host=>bindResultPeople(host,()=>{$('details').close()}),
 historyHTML:sportHistoryCard,bindHistory:bindSportHistory,prepareHistoryLocale:prepareSportHistoryLocale,
 portraits:mountEditionRankPortraits,play:playPilotFilm,navigation:queueHistory,
 scope:(s,tab)=>{
  $('season').value=s.season||'';syncYears(s.year||'');syncCountryOptions(s.year,s.season);setCountrySelection(s.country)
  sportEditionChoice=s.year?s.year+'|'+s.season:'';sportEventChoice=s.event
  if(tab==='results')sportResultMode='all'
 },
 active:active=>{
  if(active){main.dataset.sportPremium='shared';main.dataset.sportView='detail';if(!document.getElementById('sport-premium-css')){const css=document.createElement('link');css.id='sport-premium-css';css.rel='stylesheet';css.href='./sport-premium.css';document.head.append(css)}}
  else delete main.dataset.sportPremium
 }
})
const legacySportLayout=new URLSearchParams(location.search).get('legacySports')==='1';
window.osSportPremiumPilot=sp=>!legacySportLayout&&premiumSportEnabled(sp)&&sportPilot.mount(sp,{year:$('year').value,season:$('season').value,country:$('country').value,event:sportEventChoice})
document.body.addEventListener('os-reset',()=>{if(mode!=='sports'||!premiumSportEnabled($('sport').value))sportPilot.leave()})

let sportSeason='',returnSport=''
function narrowSports(){
 const tiles=Array.from($('results').querySelectorAll('[data-sport]'))
 let count=0
 for(const tile of tiles){
  const editions=sportsData().get(tile.dataset.sport)?.editions
  if(!editions)continue
  const games=[...editions.values()]
  decorateSport(tile,games,archiveSportIcon)
  tile.hidden=!!sportSeason&&!games.some(e=>e.season===sportSeason)
  if(!tile.hidden)count++
  tile.onclick=()=>{
   returnSport=tile.dataset.sport
   chooseSport(tile.dataset.sport)
   window.scrollTo(0,0)
  }
 }
 $('count').textContent=count===1?tr("1 sport","1 sport"):count+tr(" sporter"," sports")
 if(!count&&tiles.length)$('count').textContent=tr("Ingen sport matchar urvalet.","No sport matches the selection.")
 for(const b of sportFilters.children)b.setAttribute('aria-pressed',String(b.value===sportSeason))
}
for(const [value,title] of [['',tr("Alla sporter","All sports")],['Summer',tr("Sommar-OS","Summer Olympics")],['Winter',tr("Vinter-OS","Winter Olympics")]]){
 const b=document.createElement('button')
 b.type='button'
 b.textContent=title
 b.value=value
 b.onclick=()=>{sportSeason=value;narrowSports();queueHistory()}
 sportFilters.append(b)
}
document.body.addEventListener('os-reset',()=>{
 delete main.dataset.sportView
 main.querySelector('.nav3-route-link')?.remove()
 if(mode!=='sports')returnSport=''
})
document.body.addEventListener('os-directory',()=>{
 main.dataset.sportView='directory'
 narrowSports()
 if(returnSport){
  const tile=Array.from($('results').querySelectorAll('[data-sport]')).find(el=>el.dataset.sport===returnSport)
  returnSport=''
  if(tile&&!tile.hidden)requestAnimationFrame(()=>{
    tile.scrollIntoView({block:'center'})
    tile.focus({preventScroll:true})
  })
 }
})
document.body.addEventListener('os-sport',()=>{
 main.dataset.sportView='detail'
 const sp=$('sport').value,d=sportsData().get(sp)
 $('heading').textContent=displaySport(sp)
 const resultLink=document.createElement('button');resultLink.type='button';resultLink.className='nav3-route-link';resultLink.textContent=tr("Öppna tävlingsresultat →","Open competition results →");resultLink.onclick=()=>{
  const year=$('year').value,season=$('season').value,event=sportEventChoice,country=$('country').value,kind=sportResultMode
  resultOrigin={label:tr("← Tillbaka till ","← Back to ")+displaySport(sp),back(){resultOrigin=null;navKey='sports';showArchive();mode='sports';$('sport').value=sp;$('season').value=season;syncYears(year);syncCountryOptions(year,season);setCountrySelection(country);sportEditionChoice=year+'|'+season;sportEventChoice=event;sportResultMode=kind;show();window.scrollTo(0,0);commitHistory()}}
  go('results','',{edition:year+'-'+season,sport:sp,event})
 };
 sportDetailVisual.replaceChildren()
 if(d)sportDetailVisual.append(sportVisual(sp,[...d.editions.values()],archiveSportIcon,{detail:true}))
 const select=$('sportEdition')
 sportNav.replaceChildren()
 const options=Array.from(select.options)
 const ordered=options.slice().reverse()
 for(const option of ordered){
  const b=document.createElement('button')
  b.type='button'
  b.textContent=option.value.split('|')[0]
  b.title=option.textContent
  b.setAttribute('aria-label',option.textContent)
  b.setAttribute('aria-pressed',String(option.selected))
  b.onclick=()=>{
   select.value=option.value
   select.dispatchEvent(new Event('change'))
   sportNav.querySelector('[aria-pressed=true]')?.focus({preventScroll:true})
  }
  sportNav.append(b)
 }
 const active=sportNav.querySelector('[aria-pressed=true]')
 sportNav.after(resultLink);sportNav.parentElement.querySelectorAll('.nav3-route-link').forEach(b=>{if(b!==resultLink)b.remove()});
 if(active)sportNav.scrollLeft=active.getBoundingClientRect().left-sportNav.getBoundingClientRect().left-sportNav.clientWidth/2+active.clientWidth/2
})

mountGameDirectory({
 main,search:$('q'),searchWrap:$('searchwrap'),season:$('season'),results:$('results'),future:$('futureGames'),count:$('count'),more:$('more'),
 getGames:()=>visibleGames(),upcoming:()=>upcomingGames,city:gameCity,isCancelled,open:openGame,getMode:()=>mode,render:()=>show(),ready:archiveReady
})
const gameTheme=document.createElement('link')
gameTheme.rel='stylesheet'
gameTheme.href='./game-cards.css'
document.head.append(gameTheme)
window.osCountriesReady=true

function statisticsCountryRows({season='',year='',sport=''}={}){
 if(sport)return aggregateSportAwards(sportData(sport)?.awards||[],{season,year,byNation:true}).map(r=>({...r,name:displayCountry(r.noc,year)}));
 const map=new Map();
 for(const r of medals){if(!r.noc||(season&&season!==r.season)||(year&&year!==r.year))continue;const noc=groupNoc(r.noc),x=map.get(noc)||{noc,g:0,s:0,b:0,total:0};x.g+=Number(r.gold)||0;x.s+=Number(r.silver)||0;x.b+=Number(r.bronze)||0;x.total+=Number(r.total)||0;map.set(noc,x)}
 return [...map.values()].map(r=>({...r,name:displayCountry(r.noc,year)}))
}
function setStatisticsAwardScope({year='',season='',sport='',country=''}={}){
 $('season').value=season;syncYears(year);$('sport').value=sport;syncCountryOptions(year,season);setCountrySelection(country);$('q').value='';
}
function statisticsAPI(){
 const fmtLocale=getFormatLocale();
 return {
  games:()=>editions.filter(g=>!isCancelled(g)).map(g=>({year:String(g.year),season:g.season,city:displayCity(g)})),
  sports:()=>[...sportsData().keys()].map(v=>[v,displaySport(v)]).sort((a,b)=>a[1].localeCompare(b[1],fmtLocale)),
  countries:()=>Array.from($('favorite').options).filter(o=>o.value&&o.value!=='UNK').map(o=>[o.value,displayCountry(o.value)]).sort((a,b)=>a[1].localeCompare(b[1],fmtLocale)),
  favorite:()=>favorite,
  sources:()=>main.querySelector('footer')?.cloneNode(true),
  countryName:displayCountry,season:displaySeason,sportLabels:medalSportLabels,flag:(code,year)=>flagHTML(code,false,year),
  countriesMedals:statisticsCountryRows,
  athletes:filters=>rankOlympians(personList,filters,'gold'),
  history:({country='',season='',year='',sport=''}={})=>sport?aggregateSportAwards(sportData(sport)?.awards||[],{country,season,year,editions:[...(sportData(sport)?.editions.values()||[])]}).slice().sort((a,b)=>Number(a.year)-Number(b.year)||a.season.localeCompare(b.season)):historyRows(medals,country,season,year),
  gameLabel:r=>{const g=editions.filter(e=>String(e.year)===String(r.year)&&e.season===r.season&&!isCancelled(e));return r.year+' '+displaySeason(r.season)+(g.length?' · '+[...new Set(g.map(displayCity))].join(' / '):'')},
  matchesPerson:(r,q)=>{const person=personIndex.get(r.id),terms=nameQueryTerms(q);return !!person&&terms.every(x=>indexedSearch(person).includes(x))},
  matchesCountry:(r,q)=>{const forms=norm([r.name,r.noc,countryName(r.noc),osDelegations.alias(r.noc)].join(' '));return norm(q.trim()).split(/\s+/).every(v=>forms.includes(v))},
  openAthlete:openRankedProfile,
  mountPortraits:mountRankPortraits,
  openCountry:(code,scope)=>selectCountryPortrait(code,scope),
  openGame:key=>{const game=lookupHero(key,editions);if(game)openGame(game)},
  openAwards:(code,k,scope)=>{statisticsAwardScope={...scope,country:code};setStatisticsAwardScope(statisticsAwardScope);const label=scope.year&&scope.season?scope.year+' '+t(scope.season):'';openAwards(label,code,({g:'Gold',s:'Silver',b:'Bronze',total:''})[k]||'',false,scope.sport)}
 };
}
mountInsights({
 countryName:displayCountry,year:()=>$('year').value,
 countryRows:()=>statisticsCountryRows({season:$('season').value,year:$('year').value,sport:$('sport').value}),
 olympians:order=>rankOlympians(personList,{year:$('year').value,season:$('season').value,sport:$('sport').value,country:$('country').value},order),
 openCountry:code=>{
  selectCountryPortrait(code)
 },
 state:()=>({view:mode,favorite,country:$('country').value,sport:$('sport').value,season:$('season').value}),
 choose:code=>{
  $('favorite').value=code
  $('favorite').dispatchEvent(new Event('change'))
 },
 rankCountry:code=>{go('rankings','',{statistics:{nation:code,year:readDefaultYear()}})
 },
 flag:(code,large=true)=>flagHTML(code,large),translate:displayLabel,open:id=>openPersonById(id)
})

function addShare(anchor,target){
 if(!anchor)return
 const group=document.createElement('div')
 group.className='os-share'
 const button=document.createElement('button')
 button.type='button'
 button.textContent=tr("Kopiera länk","Copy link")
 const status=document.createElement('span')
 status.setAttribute('role','status')
 const link=shareUrl(location.href,target)
 button.onclick=async()=>{
  try{
   await navigator.clipboard.writeText(link)
   status.textContent=tr("Länken kopierad","Link copied")
  }catch{
   let input=group.querySelector('input')
   if(!input){
    input=document.createElement('input')
    input.readOnly=true
    input.value=link
    input.setAttribute('aria-label',tr("Direktlänk att kopiera","Direct link to copy"))
    group.append(input)
   }
   input.focus();input.select()
   status.textContent=tr("Markera och kopiera länken.","Select and copy the link.")
  }
 }
 group.append(button,status)
 if(anchor.classList.contains('os-profile-actions'))anchor.append(group)
 else if(anchor.classList.contains('os-host'))anchor.before(group)
 else anchor.after(group)
}
$('detailBody').addEventListener('os-profile',({detail:{records}})=>{
 const ids=new Set(records.map(athleteKey))
 if(ids.size===1&&personIndex.has([...ids][0]))addShare($('athleteEnrichment').querySelector('.os-profile-actions')||$('athleteEnrichment'),{person:[...ids][0]})
})
// The edition detail uses the same pilot and illustrations, only while its dialog is open.
sheet.textContent+=`.v2 #detailBody .os-host.milano-motion .edition-cover{z-index:-4}
.v2 #detailBody .milano-motion-layer{position:absolute;background-size:100% 100%;background-repeat:no-repeat;background-position:0 0;transform-origin:0 0;pointer-events:none}
.v2 #detailBody .milano-motion-toggle{position:absolute;top:12px;right:12px;min-width:44px;width:44px;height:44px;padding:0;border:1px solid #ffffff66;border-radius:4px;color:#fff;background:#09192eaa;font:700 21px/1 Arial;z-index:1}
@media(prefers-reduced-motion:reduce){.v2 #detailBody .milano-motion-layer,.v2 #detailBody .milano-motion-toggle{display:none!important}.v2 #detailBody .os-host.milano-motion .edition-cover{z-index:-2}}`
let stopDetailMotion=()=>{}
function mountDetailMotion(game){
 stopDetailMotion();stopDetailMotion=()=>{}
 const hero=$('detailBody').querySelector('.os-host'),cover=hero?.querySelector('img.edition-cover')
 if(!hero||!cover)return
 const scenes=motionScenesFor(editionKey(game),cover.getAttribute('src'))
 if(!scenes)return
 let cancelled=false,stop=()=>{}
 function ready(){whenHeroDecoded(cover,()=>{if(!cancelled&&hero.isConnected&&cover.naturalWidth)stop=startHeroMotion(hero,scenes,{detail:true})})}
 if(cover.complete)ready();else cover.addEventListener('load',ready,{once:true})
 stopDetailMotion=()=>{cancelled=true;cover.removeEventListener('load',ready);stop()}
}
let editionFilmPlayer=null
$('details').addEventListener('close',()=>{stopDetailMotion();editionFilmPlayer?.close();editionFilmPlayer=null})
$('detailBody').addEventListener('os-edition',({detail:{game}})=>{
 mountDetailMotion(game)
 $('detailBody').querySelectorAll('[data-edition-athletes]').forEach(mountEditionRankPortraits)
 editionFilmPlayer?.close();editionFilmPlayer=null
 addShare($('detailBody').querySelector('.os-host'),{edition:editionKey(game)})
 if(!game.future&&!isCancelled(game)){
  const bar=$('detailBody').querySelector('.edition-nav');if(bar){const b=document.createElement('button');b.type='button';b.textContent=tr("Tävlingsresultat","Competition results");b.onclick=()=>{resultOrigin={label:tr("← Tillbaka till ","← Back to ")+displayCity(game)+' '+game.year,back(){resultOrigin=null;navKey='games';showArchive();mode='games';show();openGame(game)}};go('results','',{edition:editionKey(game)})};bar.append(b)}
 }
 if(!game.future&&!isCancelled(game))editionFilmPlayer=mountEditionFilms($('detailBody'),editionKey(game))
})
$('detailBody').addEventListener('os-profile',()=>{stopDetailMotion();editionFilmPlayer?.close();editionFilmPlayer=null})


// Save only logical navigation boundaries, not transient filter renders. History
// entries are plain, small snapshots; raw archive and player objects never enter them.
function captureNavigation(){
 let route;
 if(!mediaPage.hidden)route={page:'media',media:startMedia?.navigationState?.()||{}};
 else if(!resultPage.hidden)route={page:'results',result:{...resultNavScope}};
 else if(!statisticsPage.hidden)route={page:'statistics',statistics:startStatistics?.current()||{view:'medals'}};
 else if(!get('#home').hidden&&main.hidden)route={page:'home'};
 else route={page:'archive',key:actualKey(),filters:{year:$('year').value,season:$('season').value,sport:$('sport').value,country:$('country').value,q:$('q').value,sportEdition:sportEditionChoice,sportEvent:sportEventChoice,sportResult:sportResultMode,sportSeason,limit}};
 if(route.page==='archive'&&route.key==='sports'&&route.filters?.sport)route.sportView=sportPilot.navigationState?.()||null;
 if(route.page==='archive'&&route.key==='world'){const game=new URL(location.href).searchParams.get('game');if(game)route.worldGame=game}
 if($('details').open&&browserModal)route.modal={...browserModal};
 return route;
}
function readNavigationScroll(){return {page:window.scrollY,dialog:$('details').scrollTop,body:$('detailBody').scrollTop}}
function initialHistoryMatches(route){
 const t=initialHistoryTarget;if(!t)return true;
 if(t.person)return route.modal?.type==='person';
 if(t.edition)return route.modal?.type==='edition';
 if(t.country)return route.page==='archive'&&route.filters?.country;
 if(t.key==='world')return route.page==='archive'&&route.key==='world';
 if(t.key==='media'||t.key==='results')return route.page===t.key;
 if(isStatisticsKey(t.key))return route.page==='statistics';
 if(t.key&&/^\d{4}/.test(t.key))return route.modal?.type==='edition';
 return route.page==='archive'&&(route.key===t.key||sectionOf(route.key)===sectionOf(t.key));
}
function commitHistory({force=false}={}){
 if(!browserHistory||browserHistory.restoring||closingHistory)return;
 const route=captureNavigation();
 if(initialHistoryPending){if(!force&&!initialHistoryMatches(route))return;initialHistoryPending=false;browserHistory.commit(route,{replace:true});return}
 const old=browserHistory.current?.route;const closedMedia=old?.page==='media'&&old.media?.item!=null&&route.page==='media'&&route.media?.item==null&&!route.modal;
 const closedRace=old?.page==='results'&&(old.result?.event||old.result?.lopp)&&route.page==='results'&&!route.result?.event&&!route.result?.lopp;
 browserHistory.commit(route,{replace:!!(closedMedia||closedRace)});
}
function mediaHistory(event){
 if(event?.closed&&!event.related&&!mediaPage.hidden&&!browserHistory?.restoring&&browserHistory?.current?.route?.media?.item!=null){
  const route=captureNavigation();if(route.page==='media'&&route.media?.item==null&&!route.modal&&browserHistory.current.previousKey===routeIdentity(route)){closingHistory=true;browserHistory.closeTo(route);return}
 }
 queueHistory();
}
function queueHistory(){if(historyQueued)return;historyQueued=true;queueMicrotask(()=>{historyQueued=false;commitHistory()})}
function openHome(){
 resultOrigin=null;hideResults();hideMedia();hideStatistics();closeList();request++;if($('details').open)$('details').close();if(worldMapActive)closeWorldMap();main.hidden=true;get('#home').hidden=false;detailContext='';drawer(false);get('input[type=search]').value='';get('#notice').textContent='';updateSection();window.scrollTo(0,0);commitHistory({force:true})
}
async function restoreNavigation(route,scroll,isCurrent){
 if(!route){location.reload();return}
 request++;initialHistoryPending=false;browserModal=null;closeList();drawer(false);if(settingsDialog.open)settingsDialog.close();for(const d of document.querySelectorAll('dialog[open]:not(#details):not(.media-dialog)'))d.close();if($('details').open)$('details').close();
 if(route.page==='home')openHome();
 else if(route.page==='media'){
  await go('media');if(!isCurrent())return;startMedia?.restoreNavigation?.(route.media||{});
 }else if(route.page==='results'){
  await go('results','',route.result||{});if(!isCurrent())return;
 }else if(route.page==='statistics'){
  const f=route.statistics||{view:'medals'};await go(f.view||'medals','',{statistics:f});if(!isCurrent())return;
  setStatisticsAwardScope({season:f.season||'',year:f.year||'',sport:f.sport||'',country:f.nation||''});
 }else if(route.page==='archive'){
  const f=route.filters||{},key=route.key||'games';
  if(isStatisticsKey(key)){const view=key==='board'&&f.country?'rankings':statisticRouteKey(key);await go(view,'',{statistics:{view,year:f.year||'',season:f.season||'',sport:f.sport||'',nation:f.country||'',query:f.q||'',limit:f.limit||10}});if(!isCurrent())return;setStatisticsAwardScope({year:f.year||'',season:f.season||'',sport:f.sport||'',country:f.country||''});}
  else {await go(key,'',key==='sports'&&f.sport?{sport:f.sport,...(f.year&&f.season?{edition:f.year+'-'+f.season}:{}),event:f.sportEvent||''}:null);
  if(!isCurrent())return;
  if(key!=='world'){
   $('season').value=f.season||'';syncYears(f.year||'');$('sport').value=f.sport||'';syncCountryOptions($('year').value,$('season').value);setCountrySelection(f.country||'');$('q').value=f.q||'';
   sportEditionChoice=f.sportEdition||'';sportEventChoice=f.sportEvent||'';sportResultMode=f.sportResult||'medals';sportSeason=f.sportSeason||'';limit=Number.isSafeInteger(f.limit)?f.limit:60;show();if(key==='sports'&&route.sportView)sportPilot.restoreNavigation(route.sportView);updateSection();
  }}
 }
 if(!isCurrent())return;
 const modal=route.modal;if(modal){
  await archiveLoadPromise();if(!isCurrent())return;
  if(modal.type==='person')await openRankedProfile(modal.id);
  else if(modal.type==='edition'){const game=lookupHero(modal.id,[...editions,...upcomingGames]);if(game)openGame(game)}
  else if(modal.type==='awards'){if(modal.statisticsScope){statisticsAwardScope=modal.statisticsScope;setStatisticsAwardScope(statisticsAwardScope)}openAwards(modal.label,modal.code,modal.medal,false,modal.sport||'');}
  else if(modal.type==='sportAwards'){const d=sportData(modal.sport);if(d&&modal.scope)openPilotMedalists(scopedSportRows(d.rows,modal.scope,matchesNoc),modal.code,modal.medal,modal.scope)}
 }
 if(!isCurrent())return;
 updateSection();requestAnimationFrame(()=>{if(!isCurrent())return;window.scrollTo(0,scroll.page||0);if($('details').open){$('details').scrollTop=scroll.dialog||0;$('detailBody').scrollTop=scroll.body||0}})
}
const firstHistoryParams=new URL(location.href).searchParams;
const firstHistoryNav=initialNavigation(firstHistoryParams);
initialHistoryTarget=firstHistoryNav|| (firstHistoryParams.get('world')==='1'?{key:'world'}:firstHistoryParams.has('person')?{person:firstHistoryParams.get('person')}:firstHistoryParams.has('edition')?{edition:firstHistoryParams.get('edition')}:firstHistoryParams.has('country')?{country:firstHistoryParams.get('country')}:null);
initialHistoryPending=!!initialHistoryTarget;
// Preserve all normal browser Back/Forward behaviour, including leaving the app
// when the actual first page is reached; no artificial history sentinel.
if(window===window.top){
 browserHistory=createBrowserHistory({history,location,restore:restoreNavigation,readScroll:readNavigationScroll,urlFor:route=>routeURL(route,{locale:getLocale(),legacySports:legacySportLayout,path:location.pathname}),onError:error=>{console.error('Navigation history',error);location.reload()}});
 history.scrollRestoration='manual';
 window.addEventListener('popstate',e=>{closingHistory=false;browserHistory.pop(e.state)});
 let scrollTimer;const rememberScroll=()=>{clearTimeout(scrollTimer);const entry=browserHistory.current?.serial;scrollTimer=setTimeout(()=>{if(entry===browserHistory.current?.serial)browserHistory.rememberScroll()},500)};
 window.addEventListener('scroll',rememberScroll,{passive:true});$('details').addEventListener('scroll',rememberScroll,{passive:true});$('detailBody').addEventListener('scroll',rememberScroll,{passive:true});
 document.addEventListener('pointerdown',()=>browserHistory.rememberScroll(),true);
 if(!initialHistoryPending)commitHistory();
}

// The home is usable without the large participant archive. User intent or a deep link starts it once.
const initialRoute=firstHistoryParams;
const initialNav=firstHistoryNav
if(initialNav?.person)openRankedProfile(initialNav.person)
else if(initialNav?.key)go(initialNav.key,'',initialNav.scope)
else if(['country','person','edition','world'].some(k=>initialRoute.has(k)))archiveLoadPromise().catch(()=>{});

// Run after the existing results/dossier decorators, without touching sort callbacks.
attachMedalHeadings()
