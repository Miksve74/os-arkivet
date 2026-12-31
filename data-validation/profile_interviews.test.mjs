import assert from 'node:assert/strict';
import {verifiedTopProfile} from '../public/top-profiles.mjs';
import {mountProfileInterview,profileInterview} from '../public/profile-interviews.mjs';

class Element {
 constructor(tag){this.tagName=tag;this.children=[];this.attributes={};this.handlers={};this.isConnected=true;}
 append(...nodes){this.children.push(...nodes);}
 before(node){this.inserted=node;}
 replaceChildren(...nodes){this.children=nodes;}
 setAttribute(key,value){this.attributes[key]=value;}
 addEventListener(event,fn){this.handlers[event]=fn;}
 async click(){await this.handlers.click();}
}
const head=new Element('head');
globalThis.document={head,createElement:tag=>new Element(tag),getElementById:id=>head.children.find(n=>n.id===id)};
globalThis.location={origin:'https://os-arkivet.web.app'};
let lastPlayer;
globalThis.YT={Player:class {
 constructor(frame,options){lastPlayer=this;this.frame=frame;this.events=options.events;this.plays=0;this.mutes=0;}
 playVideo(){this.plays++;}
 mute(){this.mutes++;}
 destroy(){this.destroyed=true;}
}};
const fixtures=[
 ['136632','Cross Country Skiing','SWE','VdQtzfRVEcI','Svenska'],
 ['22570','Gymnastics','ROU','P4L1hLgJNIM','Engelska'],
 ['94406','Swimming','USA','9PWcKFUbefs','Engelska'],
 ['69210','Athletics','USA','39XnuKZQA70','Engelska'],
 ['13029','Athletics','JAM','vPEvXbD1Ncg','Engelska'],
 ['120087','Swimming','AUS','vFDNXpdV5-U','Engelska'],
 ['121258','Swimming','USA','oVBEMF_OHYI','Engelska'],
 ['77716','Swimming','AUS','Hq2HlbHwDlo','Engelska']
];
for(const [id,sport,noc,video,language] of fixtures){
 const verified=verifiedTopProfile([{id,sport,noc}]);assert(verified,id);
 const clip=profileInterview(verified.qid);assert.equal(clip.id,video);assert.equal(clip.language,language);
 const controller=new AbortController();const before=new Element('details');
 const card=mountProfileInterview(before,verified.qid,controller.signal);
 assert.equal(before.inserted,card);assert.equal(card.attributes['aria-label'],'Intervju');
 const [button,body]=card.children;
 assert.equal(button.attributes['aria-expanded'],'false');assert.equal(body.children.length,0);
 await button.click();
 assert.equal(button.attributes['aria-expanded'],'true');assert.equal(body.hidden,false);
 const [frame,credit]=body.children;const u=new URL(frame.src);
 assert.equal(u.origin,'https://www.youtube-nocookie.com');assert.equal(u.pathname,'/embed/'+video);
 assert.equal(u.searchParams.get('origin'),location.origin);assert.equal(u.searchParams.get('playsinline'),'1');
 assert.equal(frame.referrerPolicy,'strict-origin-when-cross-origin');assert.equal(frame.allowFullscreen,true);
 assert.match(credit.textContent,/YouTube/);
 lastPlayer.events.onReady({target:lastPlayer});
 lastPlayer.events.onAutoplayBlocked({target:lastPlayer});
 lastPlayer.events.onAutoplayBlocked({target:lastPlayer});
 assert.equal(lastPlayer.plays,2);assert.equal(lastPlayer.mutes,1);
 await button.click();
 assert.equal(body.children.length,0);assert(lastPlayer.destroyed);assert.equal(button.attributes['aria-expanded'],'false');
 await button.click();lastPlayer.events.onError();
 assert.match(body.children[0].textContent,/går inte att spela/);assert(lastPlayer.destroyed);
 await button.click();await button.click();
 controller.abort();assert.equal(body.children.length,0);assert(lastPlayer.destroyed);
}
assert.equal(head.children.length,1);
// Klæbo now has an existing verified NBC interview; the original negative
// fixture was stale after that catalog entry was added.
assert.equal(profileInterview('Q19376368')?.id,'HxiBy506h5k');
const klaeboController=new AbortController();
const klaeboCard=mountProfileInterview(new Element('details'),'Q19376368',klaeboController.signal);
assert(klaeboCard); assert.equal(klaeboCard.attributes['aria-label'],'Intervju');
await klaeboCard.children[0].click(); assert.equal(new URL(klaeboCard.children[1].children[0].src).pathname,'/embed/HxiBy506h5k');
klaeboController.abort(); assert.equal(klaeboCard.children[1].children.length,0);
assert.equal(mountProfileInterview(new Element('details'),'__not_in_catalog__',new AbortController().signal),null);
assert.equal(profileInterview('__proto__'),null);
console.log('PASS eight identity-bound profile interviews, lazy iframe, controls, retry and cleanup');

const audioProfile=verifiedTopProfile([{id:'140286',sport:'Swimming',noc:'SWE'}]);
assert.equal(audioProfile?.qid,'Q235315');
const audioController=new AbortController();
const audioCard=mountProfileInterview(new Element('details'),audioProfile.qid,audioController.signal);
assert.equal(audioCard.attributes['aria-label'],'Podd');
const [audioButton,audioBody]=audioCard.children;
assert.match(audioButton.attributes['aria-label'],/^Öppna podd:/);
assert.equal(audioBody.children.length,0);
const previousPlayer=lastPlayer;
await audioButton.click();
assert.equal(audioBody.children[0].src,'https://embed.acast.com/685c068de36cea9c16a2d516/6874b9dc132b0fdbd9aa4792');
assert.equal(audioBody.children[0].allow,'autoplay');
assert.equal(audioBody.children[1].textContent,'Simma Lugnt · Acast');
assert.equal(lastPlayer,previousPlayer);
await audioButton.click();assert.equal(audioBody.children.length,0);
await audioButton.click();audioController.abort();assert.equal(audioBody.children.length,0);
console.log('PASS optional Swedish podd, official Acast embed and close cleanup');

const newAudioFixtures=[
 ['136040','Biathlon','SWE','Q27999595','https://embed.acast.com/601da530e4726669fb0152b9/6184078ce09d400012f6f0a2'],
 ['136673','Cross Country Skiing','SWE','Q235055','https://embed.acast.com/601da530e4726669fb0152b9/63358428559a970014e20648'],
 ['24780','Ice Hockey','SWE','Q496746','https://embed.acast.com/9881476d-e25f-4b4f-8dfc-dfcc11d27de1/cdbf3efb-afb5-4e96-a9cd-777b276c17a1']
];
for(const [id,sport,noc,qid,embed] of newAudioFixtures){
 const profile=verifiedTopProfile([{id,sport,noc}]);assert.equal(profile?.qid,qid);
 assert.equal(verifiedTopProfile([{id,sport,noc:'BAD'}]),null);
 const controller=new AbortController();
 const card=mountProfileInterview(new Element('details'),qid,controller.signal);
 assert.equal(card.attributes['aria-label'],'Podd');
 const [button,body]=card.children;
 assert.equal(body.children.length,0);await button.click();
 assert.equal(body.children[0].src,embed);assert.equal(body.children[0].allow,'autoplay');
 await button.click();assert.equal(body.children.length,0);
 await button.click();controller.abort();assert.equal(body.children.length,0);
}
console.log('PASS three new Swedish athlete podcasts, exact scope and embed cleanup');

const media427Fixtures=[
 ['152316','Volleyball','CAN','Q21622707','https://embed.acast.com/5a8ca02d06c9cec7297078bc/5d6d977b99e763c9039fcbf8',2016],
 ['137719','Gymnastics','USA','Q107344278','https://embed.acast.com/67970dff64a671b4e166ef9b/68cb71d3cc8dc6f5bdfbadbc',2020],
 ['103279','Skeleton','GBR','Q10110','https://embed.acast.com/fa9a7361-9cc3-4435-b40a-b1bf5df1b9ee/b727f323-5665-452c-872a-b1c1e3987eb5',undefined],
 ["65472","Athletics","GBR","Q2442716","https://embed.acast.com/678108d72d4090d8af849871/6a72206967f03d99be1e49ac",undefined],
 ["4771","Judo","ISR","Q289453","https://embed.acast.com/6240e4c8a815db0012a1be74/6409ca0172ee790011784f3b",1992],
 ["102964","Judo","USA","Q242201","https://embed.acast.com/3d30295e-f7fb-5af1-b618-30a8763cc75a/664e4a4afeff1c0012e170ee",undefined]
];
for(const [id,sport,noc,qid,embed,year] of media427Fixtures){
 const profile=verifiedTopProfile([{id,sport,noc}]);assert.equal(profile?.qid,qid);
 assert.equal(verifiedTopProfile([{id,sport,noc:'BAD'}]),null);
 const item=profileInterview(qid);assert.equal(item?.embed,embed);assert.equal(item?.year,year);
 assert.equal(item?.language,'Engelska');assert.equal(item?.type,'audio');
 const controller=new AbortController();
 const card=mountProfileInterview(new Element('details'),qid,controller.signal);
 const [button,body]=card.children;
 assert.equal(card.attributes['aria-label'],'Podd');assert.equal(body.children.length,0);
 await button.click();assert.equal(body.children[0].src,embed);
 await button.click();assert.equal(body.children.length,0);
 await button.click();controller.abort();assert.equal(body.children.length,0);
}
console.log('PASS three newly verified original podcast identities, exact scope and embed cleanup');

const media433Fixtures=[
 ["151594","Handball",["SWE"],"Q581693","https://embed.acast.com/a73607b1-0e27-4bbc-9283-a5671eb566d9/87a12a37-2b7f-4b97-8133-8bd1e5d19e15",undefined,"Svenska"],
 ["47438","Handball",["SWE"],"Q5125005","https://embed.acast.com/a73607b1-0e27-4bbc-9283-a5671eb566d9/51c52fb9-e474-4d04-9e58-5c7dbeba0fc5",undefined,"Svenska"],
 ["56914","Handball",["SWE"],"Q580491","https://embed.acast.com/a73607b1-0e27-4bbc-9283-a5671eb566d9/8c7e24fb-cae0-4bf3-a2b6-7973bf9215c5",undefined,"Svenska"],
 ["127604","Handball",["SWE"],"Q1338811","https://embed.acast.com/a73607b1-0e27-4bbc-9283-a5671eb566d9/d774a088-e5d8-4e1d-9607-b6d5eb882f51",undefined,"Svenska"],
 ["121329","Handball",["SWE"],"Q456895","https://embed.acast.com/a73607b1-0e27-4bbc-9283-a5671eb566d9/4184ced3-3d9c-43b9-850b-fbc2afa1a41b",undefined,"Svenska"],
 ["57655","Handball",["SWE"],"Q579683","https://embed.acast.com/a73607b1-0e27-4bbc-9283-a5671eb566d9/1ba7fe65-5d89-4b4c-a945-ad2f73b17a5c",undefined,"Svenska"],
 ["141055","Tennis",["FRA"],"Q186429","https://embed.acast.com/656e0dd4f95cc600123fc74b/660d64e28063cc0016d07c3a?bgColor=213f06&accentColor=F0F2F5",undefined,"Engelska"],
 ["141033","Tennis",["ARG"],"Q5274812","https://embed.acast.com/656e0dd4f95cc600123fc74b/69f74f068dd960ac619a683d?bgColor=213f06&accentColor=F0F2F5",undefined,"Engelska"],
 ["38530","Tennis",["FRA"],"Q258877","https://embed.acast.com/656e0dd4f95cc600123fc74b/69ee4275abe143da5b24ff20?bgColor=213f06&accentColor=F0F2F5",undefined,"Engelska"],
 ["55269","Tennis",["SWE"],"Q277802","https://embed.acast.com/656e0dd4f95cc600123fc74b/68e0c43459fa988cc471e22f?bgColor=213f06&accentColor=F0F2F5",undefined,"Engelska"],
 ["47635","Tennis",["GBR"],"Q221737","https://embed.acast.com/656e0dd4f95cc600123fc74b/6a412a41cb67fc75ea826cfd?bgColor=213f06&accentColor=F0F2F5",undefined,"Engelska"],
 ["13924","Tennis",["CAN"],"Q439032","https://embed.acast.com/656e0dd4f95cc600123fc74b/6a1da251c1105f0d11f976b1?bgColor=213f06&accentColor=F0F2F5",undefined,"Engelska"],
 ["58994","Tennis",["USA"],"Q34403","https://embed.acast.com/656e0dd4f95cc600123fc74b/6a09c3bbbae3d7f66f666e6d?bgColor=213f06&accentColor=F0F2F5",undefined,"Engelska"],
 ["31847","Ice Hockey",["SWE"],"Q2069848","https://embed.acast.com/654e19c86b767e0012aba5b1/6a43ac883fa89e3338062437",undefined,"Svenska"],
 ["88040","Ice Hockey",["SWE"],"Q1702376","https://embed.acast.com/654e19c86b767e0012aba5b1/680135ffde8fc01dcf73fb29",undefined,"Svenska"],
 ["149886","Ice Hockey",["SWE"],"Q27839454","https://embed.acast.com/654e19c86b767e0012aba5b1/6a8216a103af5e222ad0e161",undefined,"Svenska"],
 ["155585","Ice Hockey",["SWE"],"Q30229860","https://embed.acast.com/654e19c86b767e0012aba5b1/66c4edf0b6f1efc262c63d39",undefined,"Svenska"],
 ["102026","Ice Hockey",["SWE"],"Q403372","https://embed.acast.com/9881476d-e25f-4b4f-8dfc-dfcc11d27de1/619eacaaa29d8f0012ee4049?bgColor=61486c&accentColor=F0F2F5",undefined,"Svenska"],
 ["64265","Ice Hockey",["SWE"],"Q722939","https://embed.acast.com/654e19c86b767e0012aba5b1/69275a75e85b4ee0f92fcb88",undefined,"Svenska"],
 ["105077","Ice Hockey",["SWE"],"Q707335","https://embed.acast.com/654e19c86b767e0012aba5b1/6718e6a630187dfb6cbca91d",undefined,"Svenska"],
 ["143774","Skeleton",["GBR"],"Q104290722","https://embed.acast.com/5e860ec9f861b1624fa74b40/68b2232a87128a41760900bc",undefined,"Engelska"],
 ["44674","Athletics",["ISL"],"Q2640825","https://embed.acast.com/64f5428d748a04001154cfaa/66bd85d0f499877c94ee02c8?bgColor=866f5a&accentColor=F0F2F5",undefined,"Engelska"],
 ["45031","Athletics",["USA"],"Q727961","https://embed.acast.com/637edd2f571c7c0011b83a32/64c2051c495c9f0011af58df?bgColor=986b53&accentColor=F0F2F5",undefined,"Engelska"],
 ["141278","Boxing",["GBR"],"Q51271212","https://embed.acast.com/63c12e4915a17f0011a9abf5/63da7446ad3be60010f68ee5",undefined,"Engelska"],
 ["55594","Boxing",["GBR"],"Q377449","https://embed.acast.com/609a67a320c12f6d1ac3abb7/60a274c3b7d032227d1bd85d?bgColor=424b5a&accentColor=F0F2F5",undefined,"Engelska"],
 ["141287","Boxing",["GBR"],"Q31207491","https://embed.acast.com/63c12e4915a17f0011a9abf5/63da74be31e79a0011c8ab07",undefined,"Engelska"],
 ["140163","Swimming",["AUS"],"Q33707439","https://embed.acast.com/656aff1e61088c00125c3851/656ba97a7f441e0012f554bd?bgColor=424b5a&accentColor=F0F2F5",undefined,"Engelska"],
 ["82545","Basketball",["AUS"],"Q15156917","https://embed.acast.com/657762d432da910012829a04/65fbf8828c676f00168200c5",undefined,"Engelska"],
 ["73069","Basketball",["AUS"],"Q3470513","https://embed.acast.com/657762d432da910012829a04/6a06b3aaefd1f558b06f59f4",undefined,"Engelska"],
 ["114733","Alpine Skiing",["AUS"],"Q145103","https://embed.acast.com/656aff1e61088c00125c3851/681c2aee5acb8b715ff3f7a8?bgColor=424b5a&accentColor=F0F2F5",undefined,"Engelska"],
 ["153816","Basketball",["AUS"],"Q124216554","https://embed.acast.com/657762d432da910012829a04/65f17ea397e38a001637a21b",undefined,"Engelska"],
 ["153813","Basketball",["AUS"],"Q110183553","https://embed.acast.com/657762d432da910012829a04/65e83a0bc5e7790016a756f7",undefined,"Engelska"],
 ["153817","Basketball",["AUS"],"Q270653","https://embed.acast.com/e19ddd59-6a7c-48ff-9422-4464825162c6/63339f50e42f280013b77ebc",undefined,"Engelska"],
 ["71228","Basketball",["AUS"],"Q705993","https://embed.acast.com/657762d432da910012829a04/65c4083a73ba2f001628dcbf",undefined,"Engelska"],
 ["3711","Basketball",["AUS"],"Q363409","https://embed.acast.com/657762d432da910012829a04/675aadf72c1cd897f6e4819c",undefined,"Engelska"],
 ["139304","Athletics",["AUS"],"Q51631394","https://embed.acast.com/69fe6bbf2ba0ef2cca063069/6add3ecf296f30f8e3588cbc?bgColor=424b5a&accentColor=F0F2F5",undefined,"Engelska"],
 ["4474","Basketball",["AUS"],"Q1076942","https://embed.acast.com/657762d432da910012829a04/66ecb452e72fd4be29c6c9e9",undefined,"Engelska"],
 ["12795","Basketball",["AUS"],"Q311546","https://embed.acast.com/657762d432da910012829a04/66f520c5ae48e0cfdb0a20ff",undefined,"Engelska"],
 ["85573","Basketball",["AUS"],"Q528585","https://embed.acast.com/657762d432da910012829a04/667d1db7c53804ed0e21a62e",undefined,"Engelska"],
 ["151278","Basketball",["AUS"],"Q952921","https://embed.acast.com/9a8be1e9-5139-454e-bca2-54d558c78381/611dfaf918e8a00012c7708f",undefined,"Engelska"],
 ["151288","Basketball",["AUS"],"Q36004715","https://embed.acast.com/657762d432da910012829a04/69ea88130b4baf3bf2cbca51",undefined,"Engelska"],
 ["39543","Basketball",["AUS"],"Q2943408","https://embed.acast.com/657762d432da910012829a04/6710ca3b1aff5e41d7161d7d",undefined,"Engelska"],
 ["155385","Rugby Sevens",["AUS"],"Q127789934","https://embed.acast.com/65fd58c7c33959001678669f/66e588d32dcefcfc931b72c4",undefined,"Engelska"],
 ["136271","Freestyle Skiing",["AUS"],"Q7409369","https://embed.acast.com/624a4a024a85240012f497d4/64095d3b72ee790011647d78",undefined,"Engelska"],
 ["135696","Alpine Skiing",["GBR"],"Q1176441","https://embed.acast.com/61544772c9076600111f522d/632d97b36f53290013a58df5",undefined,"Engelska"],
 ["136266","Alpine Skiing",["CAN"],"Q217532","https://embed.acast.com/61544772c9076600111f522d/617fafb076fb34001333ef89",undefined,"Engelska"],
 ["136266","Freestyle Skiing",["CAN"],"Q217532","https://embed.acast.com/61544772c9076600111f522d/617fafb076fb34001333ef89",undefined,"Engelska"],
 ["2414","Alpine Skiing",["GBR"],"Q272207","https://embed.acast.com/64ab9dc16359300011771d21/64db229173cfc0001148a999",undefined,"Engelska"],
 ["66234","Snowboarding",["CAN"],"Q3190466","https://embed.acast.com/5fa074683da27426ac26a8be/5fa074733da27426ac26a8c5",undefined,"Engelska"],
 ["148719","Alpine Skiing",["CAN"],"Q109672609","https://embed.acast.com/61544772c9076600111f522d/633e86ac20288b0012d3976f",undefined,"Engelska"],
 ["58869","Cross Country Skiing",["CAN"],"Q561775","https://embed.acast.com/61544772c9076600111f522d/63087be611fe640013892c91",undefined,"Engelska"],
 ["135726","Alpine Skiing",["CAN"],"Q18812028","https://embed.acast.com/61544772c9076600111f522d/61ee661967286e0012d893b5",undefined,"Engelska"],
 ["22862","Rowing",["AUS"],"Q7422210","https://embed.acast.com/609bb525842d91402c3e8a58/6682b0f6ce082b11853a8d1d",undefined,"Engelska"],
 ["88555","Rowing",["USA"],"Q26254392","https://embed.acast.com/609bb525842d91402c3e8a58/60fb42ab709b3700137285ad",undefined,"Engelska"],
 ["137563","Equestrianism",["GBR"],"Q272533","https://embed.acast.com/6841a0a84b4e4276295d6852/6841a0f966c266f49c0ece5c",undefined,"Engelska"],
 ["85824","Equestrianism",["NZL"],"Q506581","https://embed.acast.com/6841a0a84b4e4276295d6852/6841a0cf4b4e4276295d761b",undefined,"Engelska"],
 ["122924","Equestrianism",["IRL"],"Q863245","https://embed.acast.com/6841a0a84b4e4276295d6852/6841a0f89078137c8ac72aec",undefined,"Engelska"],
 ["59596","Equestrianism",["USA"],"Q24088542","https://embed.acast.com/6841a0a84b4e4276295d6852/6841a0e6425b86b2c8a3ba84",undefined,"Engelska"],
 ["130873","Equestrianism",["GBR"],"Q441340","https://embed.acast.com/6841a0a84b4e4276295d6852/6841a0e1332ac941355a412c",undefined,"Engelska"],
 ["22867","Equestrianism",["GBR"],"Q469709","https://embed.acast.com/6841a0a84b4e4276295d6852/6841a0e028f64e4b99252b5f",undefined,"Engelska"],
 ["87864","Equestrianism",["IRL"],"Q1091371","https://embed.acast.com/6841a0a84b4e4276295d6852/6841a0ec9ac76e89c4b95b96",undefined,"Engelska"],
 ["137561","Equestrianism",["GER"],"Q16752978","https://embed.acast.com/6841a0a84b4e4276295d6852/6841a0ebffd08c7919ab981c",undefined,"Engelska"],
 ["137860","Equestrianism",["GBR"],"Q107392183","https://embed.acast.com/6841a0a84b4e4276295d6852/6841a0d6c4b70577af3049c4",undefined,"Engelska"],
 ["60490","Equestrianism",["GBR"],"Q26789904","https://embed.acast.com/6841a0a84b4e4276295d6852/6841a0fbc4b70577af30536e",undefined,"Engelska"],
 ["145066","Equestrianism",["USA"],"Q6660165","https://embed.acast.com/6841a0a84b4e4276295d6852/6841a0f528f64e4b99252ea3",undefined,"Engelska"],
 ["129963","Equestrianism",["GBR"],"Q608440","https://embed.acast.com/6841a0a84b4e4276295d6852/6841a0ebc4b70577af30513a",undefined,"Engelska"],
 ["129965","Equestrianism",["GBR"],"Q488264","https://embed.acast.com/6841a0a84b4e4276295d6852/6841a0f3b059c9b97893b8db",undefined,"Engelska"],
 ["137946","Equestrianism",["GBR"],"Q107987213","https://embed.acast.com/6841a0a84b4e4276295d6852/6841a0f8ffd08c7919ab99e0",undefined,"Engelska"],
 ["97051","Equestrianism",["GBR"],"Q1873466","https://embed.acast.com/6841a0a84b4e4276295d6852/6841a0f728f64e4b99252efc",undefined,"Engelska"],
 ["14578","Equestrianism",["GBR"],"Q507518","https://embed.acast.com/6841a0a84b4e4276295d6852/6841a0c2f20c8d3bdbf77d5c",undefined,"Engelska"],
 ["34285","Equestrianism",["GBR"],"Q95697008","https://embed.acast.com/6841a0a84b4e4276295d6852/6841a0e6b059c9b97893b6e5",undefined,"Engelska"],
 ["137876","Equestrianism",["CHN"],"Q3377500","https://embed.acast.com/6841a0a84b4e4276295d6852/6841a0f885330fbf4be00ad5",undefined,"Engelska"],
 ["137925","Equestrianism",["GBR"],"Q816554","https://embed.acast.com/6841a0a84b4e4276295d6852/6841a0e9b059c9b97893b74b",undefined,"Engelska"],
 ["114420","Equestrianism",["GBR"],"Q3147326","https://embed.acast.com/6841a0a84b4e4276295d6852/6841a0f8332ac941355a4481",undefined,"Engelska"],
 ["49344","Equestrianism",["GBR"],"Q7934379","https://embed.acast.com/6841a0a84b4e4276295d6852/6841a0f4332ac941355a43f5",undefined,"Engelska"],
 ["111634","Equestrianism",["GBR"],"Q1985582","https://embed.acast.com/6841a0a84b4e4276295d6852/6841a0deb059c9b97893b5aa",undefined,"Engelska"],
 ["15399","Equestrianism",["GBR"],"Q34784","https://embed.acast.com/6841a0a84b4e4276295d6852/6841a0e8332ac941355a4246",undefined,"Engelska"],
 ["37646","Equestrianism",["GBR"],"Q186164","https://embed.acast.com/6841a0a84b4e4276295d6852/6841a0fabb963fd5cfca1b15",undefined,"Engelska"],
 ["11526","Equestrianism",["GBR"],"Q1502883","https://embed.acast.com/6841a0a84b4e4276295d6852/6841a0f766c266f49c0ece4f",undefined,"Engelska"],
 ["137571","Equestrianism",["GBR"],"Q107264573","https://embed.acast.com/6841a0a84b4e4276295d6852/6841a0d9332ac941355a4022",undefined,"Engelska"],
 ["130917","Equestrianism",["GBR"],"Q26232199","https://embed.acast.com/6841a0a84b4e4276295d6852/6841a0fa28f64e4b99252f48",undefined,"Engelska"],
 ["96616","Equestrianism",["NZL"],"Q441105","https://embed.acast.com/6841a0a84b4e4276295d6852/6841a0caf47b55b37adb5fe5",undefined,"Engelska"],
 ["75538","Equestrianism",["USA"],"Q4952363","https://embed.acast.com/6841a0a84b4e4276295d6852/6841a0eb425b86b2c8a3bb78",undefined,"Engelska"],
 ["137567","Equestrianism",["GBR"],"Q1038847","https://embed.acast.com/6841a0a84b4e4276295d6852/68d2a8b96f2bb8719f294b82",undefined,"Engelska"],
 ["137879","Equestrianism",["IRL"],"Q56733926","https://embed.acast.com/6841a0a84b4e4276295d6852/6841a0d3ffd08c7919ab9425",undefined,"Engelska"],
 ["96952","Equestrianism",["NZL"],"Q26229683","https://embed.acast.com/6841a0a84b4e4276295d6852/6a15955c8ff41815a86e63df",undefined,"Engelska"],
 ["118756","Equestrianism",["GBR"],"Q26789906","https://embed.acast.com/6841a0a84b4e4276295d6852/6ab3a20368ec5641e2750579",undefined,"Engelska"],
 ["25740","Equestrianism",["GBR"],"Q1331048","https://embed.acast.com/6841a0a84b4e4276295d6852/6841a0c7425b86b2c8a3b524",undefined,"Engelska"],
 ["9154","Equestrianism",["GBR"],"Q458399","https://embed.acast.com/6841a0a84b4e4276295d6852/6ae0bfa5e57912cf6f7a5db1",undefined,"Engelska"],
 ["144976","Equestrianism",["GBR"],"Q128008340","https://embed.acast.com/6841a0a84b4e4276295d6852/6a3ab567d1eb16a425b0fab7",undefined,"Engelska"],
 ["65536","Athletics",["IRL"],"Q6729406","https://embed.acast.com/61d5be008150ae0014bc3671/6a33cc1cf1ca90f587f7137b",undefined,"Engelska"],
 ["148182","Cycling",["NZL"],"Q17466052","https://embed.acast.com/62d68536e2086b00122dbea8/636e304ea25f4a0011c4b284",undefined,"Engelska"],
 ["65271","Sailing",["POL"],"Q845798","https://embed.acast.com/5e86f587e2f516862470ebb1/5f034a3a29eeba60fbbbcdbb",undefined,"Engelska"],
 ["9012","Sailing",["GBR"],"Q86718278","https://embed.acast.com/5e86f587e2f516862470ebb1/5ee9eb10f0b79c7d2b846ac5",undefined,"Engelska"],
 ["93111","Sailing",["NZL"],"Q5645393","https://embed.acast.com/5e86f587e2f516862470ebb1/5edcf3a2e154e8041e2d6644",undefined,"Engelska"],
 ["92037","Sailing",["GBR"],"Q3720117","https://embed.acast.com/5e86f587e2f516862470ebb1/5ea08455c8e414e94fcf141d",undefined,"Engelska"],
 ["142515","Cycling",["UKR"],"Q2423826","https://embed.acast.com/62d68536e2086b00122dbea8/62ff2beb554c65001399c971",undefined,"Engelska"],
 ["143101","Cycling",["CAN"],"Q66417339","https://embed.acast.com/62d68536e2086b00122dbea8/645531bbcfaa0e0012d29118",undefined,"Engelska"],
 ["143101","Bobsleigh",["CAN"],"Q66417339","https://embed.acast.com/62d68536e2086b00122dbea8/645531bbcfaa0e0012d29118",undefined,"Engelska"],
 ["142519","Cycling",["DEN"],"Q35830920","https://embed.acast.com/62d68536e2086b00122dbea8/635ae01a57d078001104d580",undefined,"Engelska"],
 ["148571","Cycling",["NZL"],"Q60535808","https://embed.acast.com/62d68536e2086b00122dbea8/644aaa9cadac0f001059a2aa",undefined,"Engelska"],
 ["142520","Cycling",["DEN"],"Q30558346","https://embed.acast.com/62d68536e2086b00122dbea8/6413587c5e27590011d46b86",undefined,"Engelska"],
 ["148206","Cycling",["USA"],"Q109424591","https://embed.acast.com/62d68536e2086b00122dbea8/63d15bd298c7ca0011b2ebd3",undefined,"Engelska"],
 ["148586","Cycling",["NZL"],"Q112174888","https://embed.acast.com/62d68536e2086b00122dbea8/645f5cf1c9b96200113c5357",undefined,"Engelska"],
 ["144384","Cycling",["CAN"],"Q59556651","https://embed.acast.com/62d68536e2086b00122dbea8/63654b0920b76a0011c84b15",undefined,"Engelska"],
 ["148203","Cycling",["SUI"],"Q21349329","https://embed.acast.com/62d68536e2086b00122dbea8/632cca85b58ea30011e1469a",undefined,"Engelska"],
 ["148187","Cycling",["LAT"],"Q32998828","https://embed.acast.com/62d68536e2086b00122dbea8/62d86ae39f30c40012a2d856",undefined,"Engelska"],
 ["142494","Cycling",["SUI"],"Q23679729","https://embed.acast.com/62d68536e2086b00122dbea8/62ec242a495cb40012a7f180",undefined,"Engelska"],
 ["148210","Cycling",["AUT"],"Q107242878","https://embed.acast.com/62d68536e2086b00122dbea8/63e620c416b6910010c8dbc4",undefined,"Engelska"],
 ["119291","Cycling",["NED"],"Q13429702","https://embed.acast.com/62d68536e2086b00122dbea8/633c104e37c97b00125eb91c",undefined,"Engelska"],
 ["148183","Cycling",["USA"],"Q76760402","https://embed.acast.com/62d68536e2086b00122dbea8/6337172d8fd5fe0012538fd1",undefined,"Engelska"],
 ["142489","Cycling",["NZL"],"Q4775714","https://embed.acast.com/62d68536e2086b00122dbea8/62e30cd51b5edc0014616166",undefined,"Engelska"],
 ["7985","Cycling",["GBR"],"Q18393870","https://embed.acast.com/64ef4b8cf714670011477528/69cfd284f44b357ce99dfb63",undefined,"Engelska"],
 ["46182","Cycling",["GBR"],"Q1317557","https://embed.acast.com/64ef4b8cf714670011477528/6763411ed1214edb57d77303",undefined,"Engelska"],
 ["144865","Gymnastics",["USA"],"Q107350990","https://embed.acast.com/67970dff64a671b4e166ef9b/6aecaac03a774bc7312c0e60",undefined,"Engelska"],
 ["153615","Curling",["AUS"],"Q57975863","https://embed.acast.com/683a559d5b56407fa42c0464/68e4c2a51300c48ae199720e",undefined,"Engelska"],
 ["11635","Volleyball",["CAN"],"Q6288664","https://embed.acast.com/5a8ca02d06c9cec7297078bc/5d49206e566b2fc0302e6b6d",undefined,"Engelska"],
 ["96488","Rugby Sevens",["USA"],"Q26240357","https://embed.acast.com/5e8d9aadccf1f1566ffdfa01/604f1d06df34557947a8cc05",undefined,"Engelska"],
 ["135604","Alpine Skiing",["CAN"],"Q45094745","https://embed.acast.com/61544772c9076600111f522d/63774bbc2a62650011db8c81",undefined,"Engelska"],
 ["135824","Figure Skating",["USA"],"Q350722","https://embed.acast.com/61de0665cc27c20014ea15cf/61de066e8657180013af3f23",undefined,"Engelska"],
 ["150281","Curling",["CAN"],"Q7279274","https://embed.acast.com/66a3e0096208aa89fe8ada98/68ea4408de9a2a62c4143ea5",undefined,"Engelska"],
 ["143315","Alpine Skiing",["CAN"],"Q263754","https://embed.acast.com/61544772c9076600111f522d/631af3f2e5ebe80014e99dd0",undefined,"Engelska"],
 ["34152","Athletics",["GBR"],"Q19691214","https://embed.acast.com/5e9862191e1c448465c49cdd/6109180ee94b4f0013d9fb6a",undefined,"Engelska"],
 ["153549","Curling",["CAN"],"Q896796","https://embed.acast.com/6a1b156aad55909da62740fb/6ae503d0e8cdbf26ddfbeb56",undefined,"Engelska"],
 ["139093","Athletics",["SWE"],"Q96657850","https://embed.acast.com/66c79ec00f3233b2d3a177e3/67a0efd7a78c5e07677d83f0",undefined,"Engelska"],
 ["53305","Athletics",["USA"],"Q973659","https://embed.acast.com/66c79ec00f3233b2d3a177e3/6a7260f328ead4902c035c66",undefined,"Engelska"],
 ["141925","Triathlon",["USA"],"Q99619738","https://embed.acast.com/66c79ec00f3233b2d3a177e3/67be2614c09a232bcc3931b6",undefined,"Engelska"],
 ["150893","Football",["SWE"],"Q16239695","https://embed.acast.com/64ef22bcf714670011400ef6/650dd5e73f9a4f00119bd58f",undefined,"Svenska"],
 ["148755","Alpine Skiing",["SWE"],"Q111386213","https://embed.acast.com/689efe1c436325e2787dd365/69aff710a94467652592277c",undefined,"Svenska"],
 ["113912","Swimming",["USA"],"Q180748","https://embed.acast.com/602e9c1efe05b17b92a087f7/6650a56af749480012c766a9",undefined,"Engelska"],
 ["65561","Equestrianism",["FIN"],"Q446308","https://embed.acast.com/62ffe81abdd8950013713e55/6769908b25a0b820a21a10b0",undefined,"Svenska"],
 ["3070","Swimming",["SWE"],"Q272910","https://embed.acast.com/64ef22bcf714670011400ef6/662007e8a0ce1e001280c077",undefined,"Svenska"],
 ["138246","Athletics",["SWE"],"Q26211849","https://embed.acast.com/4b5bf055-2cab-5ac9-9d9b-eaad573e1f34/0b55b295-ec81-41df-a9a4-396f003449d6",undefined,"Svenska"],
 ["42796","Equestrianism",["SWE"],"Q4950925","https://embed.acast.com/62ffe81abdd8950013713e55/632977ecfa317d001287e9d1",undefined,"Svenska"],
 ["55820","Equestrianism",["SWE"],"Q5895914","https://embed.acast.com/62ffe81abdd8950013713e55/638513943f9de20011926e91",undefined,"Svenska"],
 ["89715","Equestrianism",["SWE"],"Q94725851","https://embed.acast.com/62ffe81abdd8950013713e55/6a282e10ec7c103dcab97a62",undefined,"Svenska"],
 ["130440","Equestrianism",["SWE"],"Q4984643","https://embed.acast.com/62ffe81abdd8950013713e55/64d933b9bbfce1001132976f",undefined,"Svenska"],
 ["137926","Equestrianism",["SWE"],"Q5741679","https://embed.acast.com/61d557da47aaaf00131bbbb2/61d557e62994e50012e15c16",undefined,"Svenska"],
 ["137929","Equestrianism",["SWE"],"Q450220","https://embed.acast.com/62ffe81abdd8950013713e55/63a4baa640f40200113713b2",undefined,"Svenska"],
 ["137985","Equestrianism",["SWE"],"Q2094373","https://embed.acast.com/62ffe81abdd8950013713e55/64adb6102a8a0800114ae845",undefined,"Svenska"],
 ["84691","Equestrianism",["SWE"],"Q4968989","https://embed.acast.com/62ffe81abdd8950013713e55/63510e5bf4dd8500110ad94a",undefined,"Svenska"],
 ["15125","Equestrianism",["SWE"],"Q5586630","https://embed.acast.com/62ffe81abdd8950013713e55/64adb6725d1e2b00112b537e",undefined,"Svenska"],
 ["75170","Equestrianism",["SWE"],"Q93504980","https://embed.acast.com/62ffe81abdd8950013713e55/63eec2163ccc7500119e4ae4",undefined,"Svenska"],
 ["137572","Equestrianism",["SWE"],"Q104680950","https://embed.acast.com/62ffe81abdd8950013713e55/642a9e4913df9d0011c22ca4",undefined,"Svenska"],
 ["14737","Equestrianism",["SWE"],"Q4940479","https://embed.acast.com/61d557da47aaaf00131bbbb2/61d557e62994e50012e159c1",undefined,"Svenska"],
 ["5428","Tennis",["SWE"],"Q232586","https://embed.acast.com/69c4120a176efa52579b2e50/69c41217fe9984dbaea14351",undefined,"Svenska"],
 ["42653","Athletics",["SWE"],"Q232705","https://embed.acast.com/69c4120a176efa52579b2e50/69c41216938a3e0037468ea7",undefined,"Svenska"],
 ["3970","Football",["SWE"],"Q312089","https://embed.acast.com/69c4120a176efa52579b2e50/69c4121b938a3e0037469092",undefined,"Svenska"],
 ["141985","Canoeing",["SWE"],"Q14907455","https://embed.acast.com/69c4120a176efa52579b2e50/69c41213938a3e0037468dfa",undefined,"Svenska"],
 ["147737","Judo",["SWE"],"Q124719353","https://embed.acast.com/69c4120a176efa52579b2e50/69c41218fe9984dbaea1448b",undefined,"Svenska"],
 ["93650","Table Tennis",["SWE"],"Q447207","https://embed.acast.com/69c4120a176efa52579b2e50/69c41217fe9984dbaea141b8",undefined,"Svenska"],
 ["116566","Ice Hockey",["SWE"],"Q368528","https://embed.acast.com/69c4120a176efa52579b2e50/69c41219176efa52579b326b",undefined,"Svenska"],
 ["136520","Cross Country Skiing",["SWE"],"Q381058","https://embed.acast.com/601da530e4726669fb0152b9/6040b29fa220ed0de1ceb527",undefined,"Svenska"],
 ["141102","Tennis",["SWE"],"Q6451785","https://embed.acast.com/69c4120a176efa52579b2e50/69c41218938a3e0037468f13",undefined,"Svenska"],
 ["102096","Speed Skating",["SWE"],"Q1376650","https://embed.acast.com/69c4120a176efa52579b2e50/69c41216938a3e0037468ead",undefined,"Svenska"],
 ["135752","Alpine Skiing",["SWE"],"Q264566","https://embed.acast.com/601da530e4726669fb0152b9/6130dde552b4f60013d3de82",undefined,"Svenska"],
 ["135754","Alpine Skiing",["SWE"],"Q289740","https://embed.acast.com/601da530e4726669fb0152b9/60b93eef9f62fc0013857f65",undefined,"Svenska"],
 ["136267","Freestyle Skiing",["SWE"],"Q15931521","https://embed.acast.com/601da530e4726669fb0152b9/60379eea63530a769d31c3c6",undefined,"Svenska"],
 ["136637","Cross Country Skiing",["SWE"],"Q19516340","https://embed.acast.com/601da530e4726669fb0152b9/609d7dd3ad58e671f114cb07",undefined,"Svenska"],
 ["136027","Biathlon",["SWE"],"Q47125782","https://embed.acast.com/601da530e4726669fb0152b9/61eec1147943400017e0a71b",undefined,"Svenska"],
 ["104812","Ice Hockey",["SWE"],"Q739746","https://embed.acast.com/601da530e4726669fb0152b9/624571acfbfc8b0013efb708",undefined,"Svenska"],
 ["55281","Cross Country Skiing",["SWE"],"Q259744","https://embed.acast.com/601da530e4726669fb0152b9/6231da9ade7b6000135c51f4",undefined,"Svenska"],
 ["112704","Cross Country Skiing",["SWE"],"Q464222","https://embed.acast.com/601da530e4726669fb0152b9/6081c8e08763861f89ee7ea3",undefined,"Svenska"],
 ["114181","Athletics",["SWE"],"Q347514","https://embed.acast.com/e6ce1a9f-6e3d-4c7b-921b-4d1da8abeab6/a12e7c42-69a9-428e-90f8-b710c7c4045c",undefined,"Svenska"],
 ["117383","Athletics",["SWE"],"Q4753929","https://embed.acast.com/e6ce1a9f-6e3d-4c7b-921b-4d1da8abeab6/f749cfe2-b926-46a5-9ffa-84e07aaac077",undefined,"Svenska"],
 ["136462","Cross Country Skiing",["SWE"],"Q496179","https://embed.acast.com/e6ce1a9f-6e3d-4c7b-921b-4d1da8abeab6/6777a23ea1ad7348eb7546f9",undefined,"Svenska"],
 ["129842","Cross Country Skiing",["SWE"],"Q435443","https://embed.acast.com/601da530e4726669fb0152b9/61d73c214787d8001390fe14",undefined,"Svenska"],
 ["80866","Cross Country Skiing",["SWE"],"Q740601","https://embed.acast.com/601da530e4726669fb0152b9/6261a9f2201c9e001406afeb",undefined,"Svenska"],
 ["93663","Athletics",["SWE"],"Q6043851","https://embed.acast.com/e6ce1a9f-6e3d-4c7b-921b-4d1da8abeab6/69a1cdc41432e40603444eb7",undefined,"Svenska"],
 ["149294","Cross Country Skiing",["SWE"],"Q121888394","https://embed.acast.com/601da530e4726669fb0152b9/683f4e39c966cde7363a76d6",undefined,"Svenska"],
 ["94757","Alpine Skiing",["SWE"],"Q238201","https://embed.acast.com/601da530e4726669fb0152b9/631a087c6bf4ff00147e48f0",undefined,"Svenska"],
 ["49515","Freestyle Skiing",["SWE"],"Q456027","https://embed.acast.com/601da530e4726669fb0152b9/610a679d04e6bb001324eb03",undefined,"Svenska"],
 ["71265","Ice Hockey",["SWE"],"Q706958","https://embed.acast.com/601da530e4726669fb0152b9/6390e9ec64315400116157c6",undefined,"Svenska"],
 ["10543","Ice Hockey",["SWE"],"Q948276","https://embed.acast.com/601da530e4726669fb0152b9/617a92c598faef0012d32e6d",undefined,"Svenska"],
 ["69697","Wrestling",["SWE"],"Q1904448","https://embed.acast.com/601da530e4726669fb0152b9/61111aea0ad4df00141f1545",undefined,"Svenska"],
 ["36021","Alpine Skiing",["SWE"],"Q965511","https://embed.acast.com/601da530e4726669fb0152b9/60539a0c6954b217fd669981",undefined,"Svenska"],
 ["115637","Alpine Skiing",["SWE"],"Q686101","https://embed.acast.com/601da530e4726669fb0152b9/636d19b78483d20011daee82",undefined,"Svenska"],
 ["15127","Cross Country Skiing",["SWE"],"Q195591","https://embed.acast.com/601da530e4726669fb0152b9/635157c77d66e80011cc4525",undefined,"Svenska"],
 ["120572","Ice Hockey",["SWE"],"Q729413","https://embed.acast.com/601da530e4726669fb0152b9/6307d2608dedfe001210ed28",undefined,"Svenska"],
 ["135800","Alpine Skiing",["SWE"],"Q436093","https://embed.acast.com/601da530e4726669fb0152b9/6170297fd64a730013a89550",undefined,"Svenska"],
 ["143968","Cross Country Skiing",["SWE"],"Q24955841","https://embed.acast.com/601da530e4726669fb0152b9/637e7114a7092200116f3d45",undefined,"Svenska"],
 ["143361","Alpine Skiing",["SWE"],"Q81901160","https://embed.acast.com/601da530e4726669fb0152b9/63ad6c3742e6b900107c88e1",undefined,"Svenska"],
 ["149873","Ice Hockey",["SWE"],"Q979676","https://embed.acast.com/601da530e4726669fb0152b9/62fd4a963e14f5001219f7d4",undefined,"Svenska"],
 ["149891","Ice Hockey",["SWE"],"Q939710","https://embed.acast.com/601da530e4726669fb0152b9/6781718b2d4090d8afa6c4c6",undefined,"Svenska"],
 ["85205","Cross Country Skiing",["SWE"],"Q6005080","https://embed.acast.com/601da530e4726669fb0152b9/62cef90c52d1de0014fbbd39",undefined,"Svenska"],
 ["136057","Biathlon",["SWE"],"Q15613738","https://embed.acast.com/601da530e4726669fb0152b9/6363c07120b76a0011c6944a",undefined,"Svenska"],
 ["143866","Ski Jumping",["SWE"],"Q41733819","https://embed.acast.com/601da530e4726669fb0152b9/62c5b9fbde768900124fd098",undefined,"Svenska"],
 ["17056","Alpine Skiing",["SWE"],"Q463783","https://embed.acast.com/601da530e4726669fb0152b9/6387cdfc1f877f0010dcc228",undefined,"Svenska"],
 ["136526","Cross Country Skiing",["SWE"],"Q19946469","https://embed.acast.com/601da530e4726669fb0152b9/63bdc03565ae3d0011739ab3",undefined,"Svenska"],
 ["53886","Alpine Skiing",["SWE"],"Q725820","https://embed.acast.com/601da530e4726669fb0152b9/61b7a362df4a0500138683df",undefined,"Svenska"],
 ["55814","Biathlon",["SWE"],"Q235527","https://embed.acast.com/$/36c927cb-21fd-49aa-bfa0-573faf863d52/82f32764-3600-4295-8a7a-d3606d85fe47",undefined,"Svenska"],
 ["117198","Table Tennis",["GBR"],"Q3299808","https://embed.acast.com/6835e960944c948b9a623f10/69287b2668e85e97b6614091",undefined,"Engelska"],
 ["65953","Athletics",["SWE"],"Q22337960","https://embed.acast.com/e6ce1a9f-6e3d-4c7b-921b-4d1da8abeab6/6917217fe42e3466f22124c7",undefined,"Svenska"],
 ["143942","Cross Country Skiing",["SWE"],"Q102313189","https://embed.acast.com/601da530e4726669fb0152b9/616d3dcadd23cc001990c829",undefined,"Svenska"],
 ["144129","Snowboarding",["AUS"],"Q110884806","https://embed.acast.com/f3e7b3be-7600-55a2-ab13-90336700cf18/6aa7a807a6e9aef4cc9ddeb3",undefined,"Engelska"],
 ["56075","Boxing",["IRL"],"Q1700631","https://embed.acast.com/4e397f24-c7f2-47d0-85dc-6496e19775b6/691e12fa0c464c16bd3fb32b",undefined,"Engelska"],
 ["136772","Snowboarding",["USA"],"Q19244717","https://embed.acast.com/5e72d7528eac7d73471472cc/6000cda719576b4a5284c2c2",undefined,"Engelska"],
 ["22673","Boxing",["IRL"],"Q932285","https://embed.acast.com/4e397f24-c7f2-47d0-85dc-6496e19775b6/689328e9c952cf597893ae8e",undefined,"Engelska"],
 ["128718","Boxing",["IRL"],"Q1691643","https://embed.acast.com/4e397f24-c7f2-47d0-85dc-6496e19775b6/6a69fbeb501e9815143a00b0",undefined,"Engelska"],
 ["77428","Boxing",["IRL"],"Q1337729","https://embed.acast.com/6193b5a1fb725000132180fa/6393aaac00ddfd001135c5b2",undefined,"Engelska"],
 ["86772","Boxing",["IRL"],"Q2029311","https://embed.acast.com/$/4e397f24-c7f2-47d0-85dc-6496e19775b6/1e4dab19-5c75-4bf0-a9db-6eb2674af91f",undefined,"Engelska"],
 ["141267","Boxing",["IRL"],"Q107690145","https://embed.acast.com/$/4e397f24-c7f2-47d0-85dc-6496e19775b6/f4216fc1-bde3-4e0f-93e5-120849890e9c",undefined,"Engelska"],
 ["56078","Boxing",["IRL"],"Q60685808","https://embed.acast.com/$/4e397f24-c7f2-47d0-85dc-6496e19775b6/6920995c00a96fa12b23010b",undefined,"Engelska"],
 ["116697","Boxing",["IRL"],"Q28047988","https://embed.acast.com/$/4e397f24-c7f2-47d0-85dc-6496e19775b6/64c14a5f8e16bd001153bf72",undefined,"Engelska"],
 ["85538","Boxing",["IRL"],"Q571386","https://embed.acast.com/$/4e397f24-c7f2-47d0-85dc-6496e19775b6/6626c599b0984b001206bdec",undefined,"Engelska"],
 ["152876","Rugby Sevens",["IRL"],"Q42887458","https://embed.acast.com/6115aae553179600139389e1/6197cfadbe53fe0012700182",undefined,"Engelska"],
 ["76917","Rowing",["IRL"],"Q47437013","https://embed.acast.com/6659bafc16d2670012db75a2/66b376d08ad6ad827c6e5adf",undefined,"Engelska"],
 ["130647","Rugby Sevens",["NZL"],"Q26227899","https://embed.acast.com/6115aae553179600139389e1/61f44e0f876a7d0013f80dc6",undefined,"Engelska"],
 ["152690","Water Polo",["AUS"],"Q20873409","https://embed.acast.com/6696da4213ea555fe35cdace/66a186335658a7e31d765a67",undefined,"Engelska"],
 ["55404","Rowing",["USA"],"Q6375566","https://embed.acast.com/675727607205a5bc68e57057/69739e6935a98abf7c64fdae",undefined,"Engelska"],
 ["152875","Rugby Sevens",["IRL"],"Q62948670","https://embed.acast.com/6115aae553179600139389e1/651f95d50934650010591e3c",undefined,"Engelska"],
 ["155417","Rugby Sevens",["IRL"],"Q113945849","https://embed.acast.com/65b3c52dab2e630017064bae/66ed7031d4cef78b2b43ad63",undefined,"Engelska"],
 ["146369","Badminton",["EOR"],"Q125886646","https://embed.acast.com/677be9d1b2b69b369b557d7d/689b39fb2dbca7f669dc5bb2",undefined,"Engelska"],
 ["11218","Wrestling",["CAN"],"Q4791524","https://embed.acast.com/5b2eb35ddda624020c882674/5bcf31604e484fea2d91c771",undefined,"Engelska"],
 ["20520","Wrestling",["USA"],"Q6387440","https://embed.acast.com/5aec535fe48f8bda3d66626d/6a3b6225d1eb16a425e81314",undefined,"Engelska"],
 ["141151","Boxing",["AUS"],"Q107671152","https://embed.acast.com/$/5e0bec2d-12b3-4815-8725-33ac6619426d/40b20172-f135-46ad-98e2-e1746b48d2c0",undefined,"Engelska"],
 ["152004","Hockey",["NZL"],"Q66697183","https://embed.acast.com/672025929b2f915baecb63dc/692235b800a96fa12b86c146",undefined,"Engelska"],
 ["87958","Hockey",["IRL"],"Q27306760","https://embed.acast.com/65b3c52dab2e630017064bae/66f6a61b337e6a756f1b1c42",undefined,"Engelska"],
 ["152193","Hockey",["IRL"],"Q56033409","https://embed.acast.com/60613820e8c0a7409a31cd0b/60eacdd40284ab0013904af8",undefined,"Engelska"],
 ["148286","Rowing",["NZL"],"Q67000709","https://embed.acast.com/6a137ce042bb55037bdedd0a/6aa786cfa6e9aef4cc982358",undefined,"Engelska"],
 ["145913","Athletics",["NZL"],"Q35969719","https://embed.acast.com/66303fa6f1e606001362da6a/6643e92212f094001282a152",undefined,"Engelska"],
 ["132589","Water Polo",["AUS"],"Q21004989","https://embed.acast.com/5eb4d58a35a120ca4d66204c/5eb5fe78b758e7da613f5ba6",undefined,"Engelska"],
 ["83467","Curling",["GBR"],"Q1175788","https://embed.acast.com/5e42add2415a148755db5d3d/602ab92368293565d64e8061",undefined,"Engelska"],
 ["70953","Rowing",["AUS"],"Q7412027","https://embed.acast.com/$/2136979b-b979-5cce-b517-97d96a4b955a/64372b41-b1e4-48f8-817d-16cff99c8cb5",undefined,"Engelska"],
 ["142163","Swimming",["GBR"],"Q65557116","https://embed.acast.com/$/2c42c293-e9b8-4bf2-bff0-0364cbcc2a88/669e4363d81afc560a099797",undefined,"Engelska"],
 ["156899","Cycling",["NZL"],"Q78027095","https://embed.acast.com/66303fa6f1e606001362da6a/668db9c523ad154828209835",undefined,"Engelska"],
 ["36842","Athletics",["GBR"],"Q462041","https://embed.acast.com/5e42add2415a148755db5d3d/6009ccd1f6decb7cc4e37090",undefined,"Engelska"],
 ["141839","Karate",["AUS"],"Q107363261","https://embed.acast.com/60f2330c83c17a0015cfe903/612c16438da7c80012ac485b",undefined,"Engelska"],
 ["31545","Boxing",["IRL"],"Q964267","https://embed.acast.com/$/f0d0e955-d586-4daf-a1ca-b788905f4ca4/c958f3d0-f73f-440f-90cb-c0cb95667d52",undefined,"Engelska"],
 ["139294","Athletics",["CAN"],"Q65504809","https://embed.acast.com/6291308e8db25c0012dc4b27/62d3560fc5899000120aa750",undefined,"Engelska"],
 ["131204","Athletics",["CAN"],"Q11790062","https://embed.acast.com/604029f4fd15d91b5c21ad9e/63b3743f8677300011570e96",undefined,"Engelska"],
 ["144611","Diving",["GBR"],"Q113493029","https://embed.acast.com/69c11e2c1861d127d59d3284/6a0c1626f37ac16f7cec38f2",undefined,"Engelska"],
 ["146223","Athletics",["USA"],"Q64760079","https://embed.acast.com/6267f7c313981800145b06aa/6359a16c1fc1700013ae8d9c",undefined,"Engelska"],
 ["137812","Gymnastics",["GBR"],"Q24572807","https://embed.acast.com/69c11e2c1861d127d59d3284/69c3a8751d78c4aa57a3c50b",undefined,"Engelska"],
 ["76905","Athletics",["USA"],"Q13562576","https://embed.acast.com/6267f7c313981800145b06aa/631909c5a9013b00126077b6",undefined,"Engelska"],
 ["95921","Fencing",["CAN"],"Q3810264","https://embed.acast.com/6267f7c313981800145b06aa/630fdb0706a09d00145430b0",undefined,"Engelska"],
 ["39275","Gymnastics",["ARM"],"Q19878852","https://embed.acast.com/6267f7c313981800145b06aa/6308f99a93af2f0011c9eb57",undefined,"Engelska"],
 ["73992","Athletics",["GBR"],"Q561374","https://embed.acast.com/6267f7c313981800145b06aa/662ed27c437bd70012f2921f",undefined,"Engelska"],
 ["143708","Freestyle Skiing",["GBR"],"Q110856994","https://embed.acast.com/6267f7c313981800145b06aa/62f432f490c08300133caace",undefined,"Engelska"],
 ["139467","Athletics",["GBR"],"Q9339630","https://embed.acast.com/6267f7c313981800145b06aa/62e12d8f4f4d8b0012538ca1",undefined,"Engelska"],
 ["11564","Hockey",["GBR"],"Q6177947","https://embed.acast.com/6267f7c313981800145b06aa/64af08bef4070000118fbfa2",undefined,"Engelska"],
 ["54655","Athletics",["CAN"],"Q19631432","https://embed.acast.com/61b7bdf6661025001bf5cc97/664290851d878a0012cfa0f0",undefined,"Engelska"],
 ["101093","Canoeing",["CAN"],"Q16216038","https://embed.acast.com/65241be9cb3bd40012a0b95e/6612f30bda0a080016891b29",undefined,"Engelska"],
 ["129547","Athletics",["CAN"],"Q7422889","https://embed.acast.com/6267f7c313981800145b06aa/639104c996d1480011f1581d",undefined,"Engelska"],
 ["141901","Triathlon",["AUS"],"Q24951462","https://embed.acast.com/60a5b24d95de5100127cefbb/60ec389f4b601a001222015f",undefined,"Engelska"],
 ["155902","Bobsleigh",["AUS"],"Q93392246","https://embed.acast.com/683a559d5b56407fa42c0464/68e4c0a525822f0dae84df81",undefined,"Engelska"],
 ["148869","Freestyle Skiing",["AUS"],"Q88654994","https://embed.acast.com/683a559d5b56407fa42c0464/68da2d4a136216b12fc2cd18",undefined,"Engelska"],
 ["142440","Weightlifting",["AUS"],"Q26837740","https://embed.acast.com/683a559d5b56407fa42c0464/68bd3fa61af371182a4a4a40",undefined,"Engelska"],
 ["14319","Hockey",["AUS"],"Q5451024","https://embed.acast.com/670c97e24973799246a97357/6a28ff80427484b4a476680c",undefined,"Engelska"],
 ["16006","Cycling",["AUS"],"Q2939976","https://embed.acast.com/e19ddd59-6a7c-48ff-9422-4464825162c6/61fa0be788b0700013da55cb",undefined,"Engelska"],
 ["144126","Snowboarding",["AUS"],"Q111051125","https://embed.acast.com/f3e7b3be-7600-55a2-ab13-90336700cf18/62d022a19a5b2a0012673dd1",undefined,"Engelska"],
 ["5820","Triathlon",["AUS"],"Q141483","https://embed.acast.com/f3e7b3be-7600-55a2-ab13-90336700cf18/666aae7d38d6e40012d78c73",undefined,"Engelska"],
 ["4163","Hockey",["AUS"],"Q6836903","https://embed.acast.com/f3e7b3be-7600-55a2-ab13-90336700cf18/64759b49d63cd60012516db7",undefined,"Engelska"],
 ["143027","Cycling",["AUS"],"Q60457880","https://embed.acast.com/62d68536e2086b00122dbea8/6623a0e90b12320012dcaf1a",undefined,"Engelska"],
 ["156868","Cycling",["AUS"],"Q47413161","https://embed.acast.com/62d68536e2086b00122dbea8/649ea75009e8060011123ce3",undefined,"Engelska"],
 ["143050","Cycling",["CHI"],"Q86844126","https://embed.acast.com/62d68536e2086b00122dbea8/666ffbd19e45e1a31153f35c",undefined,"Engelska"],
 ["148565","Cycling",["SWE"],"Q105703170","https://embed.acast.com/62d68536e2086b00122dbea8/6677b9cd0d98a900125d04cf",undefined,"Engelska"],
 ["148599","Cycling",["BRA"],"Q112042770","https://embed.acast.com/62d68536e2086b00122dbea8/66890e87453c109b96da0375",undefined,"Engelska"],
 ["148572","Cycling",["GER"],"Q81905811","https://embed.acast.com/62d68536e2086b00122dbea8/665592b605d9ed0012f8e79d",undefined,"Engelska"],
 ["155355","Rugby Sevens",["NZL"],"Q38285427","https://embed.acast.com/666bc40694222800121daff2/667ca5302036786e193f8872",undefined,"Engelska"],
 ["146961","Swimming",["NZL"],"Q100323855","https://embed.acast.com/66303fa6f1e606001362da6a/6668ce133484e000122c9dd2",undefined,"Engelska"],
 ["144511","Sailing",["NZL"],"Q102419851","https://embed.acast.com/66303fa6f1e606001362da6a/667b7bf93b08446aac0f081e",undefined,"Engelska"],
 ["128138","Cycling",["NZL"],"Q2855120","https://embed.acast.com/e997b111-3e28-58b6-a115-ab29589c1a16/4486956b-9126-4453-b16a-68d5fbe4b495",undefined,"Engelska"],
 ["15236","Snowboarding",["AUS"],"Q9168509","https://embed.acast.com/f3e7b3be-7600-55a2-ab13-90336700cf18/68de19346d92c33f9c1bdb55",undefined,"Engelska"],
 ["119825","Athletics",["TTO"],"Q6849415","https://embed.acast.com/65df9c77542f2300162b34ed/6a2d94cc0592e82545f9b7e0",undefined,"Engelska"],
 ["147891","Triathlon",["RSA"],"Q123735040","https://embed.acast.com/665d8bb4bce4730012043c1d/66a387d9d34ffa9141ba3495",undefined,"Engelska"],
 ["36435","Swimming",["GBR"],"Q983156","https://embed.acast.com/6ab0fba6119942cbe118752f/6abbb38858bacc11cb2f9763",undefined,"Engelska"],
 ["152874","Rugby Sevens",["IRL"],"Q30234153","https://embed.acast.com/671b615b82583ca5c4736d43/674746e7c61106655d4ea078",undefined,"Engelska"],
 ["120272","Athletics",["AUS"],"Q7147735","https://embed.acast.com/620e05136bfa2900128291bd/65b5b70a2da55b0016123b66",undefined,"Engelska"],
 ["136370","Bobsleigh",["AUS","CAN"],"Q722175","https://embed.acast.com/61544772c9076600111f522d/6389b86219718c0011d866bb",undefined,"Engelska"],
 ["103769","Athletics",["IRL"],"Q518463","https://embed.acast.com/65ec6e75b071920017ca8cb6/6637ee0e21435d00129ca0d6",undefined,"Engelska"],
 ["87893","Rowing",["IRL"],"Q7823072","https://embed.acast.com/64f5428d748a04001154cfaa/66bc34368681753490f97170",undefined,"Engelska"],
 ["156100","Rowing",["IRL"],"Q67184118","https://embed.acast.com/65dfc9aad88a940015a09a29/6797c8bf673aa382e1f37a3a",undefined,"Engelska"],
 ["77280","Athletics",["IRL"],"Q16210935","https://embed.acast.com/627a4061fcc96b001545ab65/6648a1688318220012a3d0b1",undefined,"Engelska"],
 ["139584","Athletics",["IRL"],"Q105782960","https://embed.acast.com/0c370797-6ccc-4bf6-8b89-44691a8c4682/7c7ae3f3-66cb-4d41-b8c7-d8d1f0ddfb18",undefined,"Engelska"],
 ["149657","Skeleton",["ISR"],"Q111476520","https://embed.acast.com/65fb90054876ab0016b7cb76/67bf86a89f453431220f4fd0",undefined,"Engelska"],
 ["156210","Rowing",["IRL"],"Q61722216","https://embed.acast.com/639c3b8ebcab760012fb6a72/6aa169a3156a52f88076025f",undefined,"Engelska"],
 ["145743","Athletics",["USA"],"Q69523041","https://embed.acast.com/5e62956f2a3a569c7ad19425/6963a79b88da0c07c13aa187",undefined,"Engelska"],
 ["24251","Athletics",["AUS"],"Q5228613","https://embed.acast.com/70a844c1-bda2-56ad-af93-ee074f583253/6a6425ced198963142bf14a2",undefined,"Engelska"],
 ["25036","Rugby Sevens",["AUS"],"Q26209569","https://embed.acast.com/70a844c1-bda2-56ad-af93-ee074f583253/65e3dfdddd3dcf001682e11c",undefined,"Engelska"],
 ["3538","Tennis",["IND"],"Q2698644","https://embed.acast.com/5ebd4f3042ecff3e0017461b/64fc642e72248000115041a6",undefined,"Engelska"],
 ["97870","Tennis",["USA"],"Q54538","https://embed.acast.com/5ebd4f3042ecff3e0017461b/6857428e412e0f0fbf6985c4",undefined,"Engelska"],
 ["114209","Tennis",["UKR"],"Q211636","https://embed.acast.com/5ebd4f3042ecff3e0017461b/622586f6d454fd0012cae311",undefined,"Engelska"],

 ["105257","Tennis",["ESP"],"Q429013","https://embed.acast.com/5ebd4f3042ecff3e0017461b/5f87ce7e73174a1b3a21b5f2",undefined,"Engelska"],
 ["39133","Tennis",["MEX"],"Q2283377","https://embed.acast.com/5ebd4f3042ecff3e0017461b/66fb22f771888fe6b1ee613a",undefined,"Engelska"],
 ["26178","Tennis",["RSA"],"Q604387","https://embed.acast.com/5ebd4f3042ecff3e0017461b/679046e1455ab42f9d8e1c7c",undefined,"Engelska"],

 ["141118","Tennis",["COL"],"Q29052147","https://embed.acast.com/5ebd4f3042ecff3e0017461b/6821a51527cd622638b5a108",undefined,"Engelska"],
 ["147451","Tennis",["FRA"],"Q30078104","https://embed.acast.com/5ebd4f3042ecff3e0017461b/6543c3101ef90900125aec99",undefined,"Engelska"],
 ["147475","Tennis",["SRB"],"Q551295","https://embed.acast.com/5ebd4f3042ecff3e0017461b/6487caba1a323c0011b4062a",undefined,"Engelska"],

 ["12360","Tennis",["ISR"],"Q1523886","https://embed.acast.com/5ebd4f3042ecff3e0017461b/64f1d3875596bf0011bc0ebf",undefined,"Engelska"],
 ["133575","Tennis",["PER"],"Q731499","https://embed.acast.com/5ebd4f3042ecff3e0017461b/64e401793cabbc001167da6c",undefined,"Engelska"],
 ["124852","Tennis",["RSA"],"Q1084238","https://embed.acast.com/5ebd4f3042ecff3e0017461b/61530aadbe00b30012dab19c",undefined,"Engelska"],

 ["28587","Tennis",["BUL"],"Q337681","https://embed.acast.com/5ebd4f3042ecff3e0017461b/663e017a1e442e0012370ba5",undefined,"Engelska"],
 ["122829","Tennis",["RUS"],"Q310376","https://embed.acast.com/5ebd4f3042ecff3e0017461b/63e663d39ec00700109088e4",undefined,"Engelska"],
 ["74567","Tennis",["ISR"],"Q474279","https://embed.acast.com/5ebd4f3042ecff3e0017461b/65397e9e5e81730012d7f085",undefined,"Engelska"],
 ["29135","Tennis",["AUS"],"Q283958","https://embed.acast.com/5ebd4f3042ecff3e0017461b/5f971240855d7c6387d4b51f",undefined,"Engelska"],
 ["26910","Tennis",["FRA"],"Q229831","https://embed.acast.com/5ebd4f3042ecff3e0017461b/686cf05c594dfad1a2492d40",undefined,"Engelska"],
 ["93987","Tennis",["GER"],"Q57557","https://embed.acast.com/5ebd4f3042ecff3e0017461b/625983f8edb257001349bfa1",undefined,"Engelska"],
 ["76308","Tennis",["AUS"],"Q983436","https://embed.acast.com/5ebd4f3042ecff3e0017461b/63ce05096bb05b0010c72997",undefined,"Engelska"],
 ["55463","Tennis",["USA"],"Q53569","https://embed.acast.com/5ebd4f3042ecff3e0017461b/62fe3f58d76e270012bcae7e",undefined,"Engelska"],
 ["112612","Tennis",["BRA"],"Q286185","https://embed.acast.com/5ebd4f3042ecff3e0017461b/5ef122f267300b5a97abe565",undefined,"Engelska"],
 ["139570","Athletics",["GBR"],"Q3077997","https://embed.acast.com/60227bafe93d1d580176db8a/605b26941c9869028f17ceca",undefined,"Engelska"],
 ["99273","Tennis",["USA"],"Q10129","https://embed.acast.com/5ebd4f3042ecff3e0017461b/6365baad9d45fb0012ba0098",undefined,"Engelska"],
 ["115937","Tennis",["AUS"],"Q230815","https://embed.acast.com/5ebd4f3042ecff3e0017461b/5f73d51d439daa44a8689df8",undefined,"Engelska"],
 ["74096","Tennis",["BEL"],"Q312620","https://embed.acast.com/5ebd4f3042ecff3e0017461b/603eb2af3bdc54093b30ad97",undefined,"Engelska"],
 ["66605","Tennis",["ECU"],"Q346630","https://embed.acast.com/5ebd4f3042ecff3e0017461b/6384542af3bb1300109cd95a",undefined,"Engelska"],
 ["75639","Tennis",["USA"],"Q54536","https://embed.acast.com/5ebd4f3042ecff3e0017461b/61835b7da1c9b100149fb634",undefined,"Engelska"],
 ["141081","Tennis",["UKR"],"Q270249","https://embed.acast.com/656e0dd4f95cc600123fc74b/6aba8bc9f4720dfefb193e05",undefined,"Engelska"],
 ["141128","Tennis",["AUS"],"Q191766","https://embed.acast.com/5ebd4f3042ecff3e0017461b/6293ec8477aad300136a3946",undefined,"Engelska"],
 ["147458","Tennis",["GBR"],"Q4847264","https://embed.acast.com/5ebd4f3042ecff3e0017461b/68f0843c8548da7452572dec",undefined,"Engelska"],
 ["56621","Tennis",["RUS"],"Q207705","https://embed.acast.com/5ebd4f3042ecff3e0017461b/5ebd5ea91333974653b3ab42",undefined,"Engelska"],
 ["110022","Tennis",["USA"],"Q54654","https://embed.acast.com/5ebd4f3042ecff3e0017461b/64c1167d0e1a7c0011fa2f09",undefined,"Engelska"],
 ["74013","Tennis",["BUL","SUI"],"Q259343","https://embed.acast.com/5ebd4f3042ecff3e0017461b/5ff869399111a73320678b12",undefined,"Engelska"],
 ["35008","Tennis",["RSA"],"Q369228","https://embed.acast.com/5ebd4f3042ecff3e0017461b/5f3f2f8fb6ebd266c1c7fb48",undefined,"Engelska"],
 ["77042","Tennis",["USA"],"Q961974","https://embed.acast.com/5ebd4f3042ecff3e0017461b/5f27fc1d45f108484a693ff7",undefined,"Engelska"],
 ["38883","Tennis",["USA"],"Q53546","https://embed.acast.com/5ebd4f3042ecff3e0017461b/60969f5c6ab73d739a9b37a0",undefined,"Engelska"],
 ["52882","Tennis",["SRB"],"Q30758","https://embed.acast.com/656e0dd4f95cc600123fc74b/683b2fe5ca68c1d5d0a018fe",undefined,"Engelska"],
 ["148364","Wrestling",["USA"],"Q50809067","https://embed.acast.com/5aec535fe48f8bda3d66626d/5e893c25498811c656eb5838",undefined,"Engelska"],
 ["81315","Wrestling",["USA"],"Q714007","https://embed.acast.com/5aec535fe48f8bda3d66626d/6645cab5254df10012e0c85e",undefined,"Engelska"],
 ["46219","Tennis",["USA"],"Q53563","https://embed.acast.com/656e0dd4f95cc600123fc74b/6a789a8172138046c650d452",undefined,"Engelska"],
 ["61576","Tennis",["BAH"],"Q335333","https://embed.acast.com/656e0dd4f95cc600123fc74b/6a8b0e6c49367c27e2971612",undefined,"Engelska"],
 ["40259","Tennis",["USA"],"Q715134","https://embed.acast.com/656e0dd4f95cc600123fc74b/68613c74f1f2337369e504fc",undefined,"Engelska"],
 ["62572","Tennis",["GBR"],"Q770789","https://embed.acast.com/3d30295e-f7fb-5af1-b618-30a8763cc75a/025c952b-6e2d-4eb6-93dd-e9d35c23dc6c",undefined,"Engelska"],
 ["98289","Tennis",["AUS"],"Q204068","https://embed.acast.com/67e903f2fb25a5be59102cb4/688c0d2e10d9919845e42463",undefined,"Engelska"],
 ["47622","Tennis",["BEL"],"Q11682","https://embed.acast.com/656e0dd4f95cc600123fc74b/68cc1b8959fdf3f531d42eeb",undefined,"Engelska"],
 ["52760","Tennis",["YUG","CRO"],"Q204279","https://embed.acast.com/5ebd4f3042ecff3e0017461b/5ebd52c0d39bf150ba20094e",undefined,"Engelska"],
 ["94442","Tennis",["AUS"],"Q310949","https://embed.acast.com/5ebd4f3042ecff3e0017461b/5fb155f785c5c7291d002e6a",undefined,"Engelska"],
 ["70772","Tennis",["CRO"],"Q261095","https://embed.acast.com/5ebd4f3042ecff3e0017461b/6a47509a8890f0eef3ebec14",undefined,"Engelska"],
 ["135043","Tennis",["SCG","SRB"],"Q310419","https://embed.acast.com/5ebd4f3042ecff3e0017461b/687e456bffe3b22d13e01247",undefined,"Engelska"],
 ["18598","Boxing",["IRL"],"Q936726","https://embed.acast.com/f0d0e955-d586-4daf-a1ca-b788905f4ca4/677be9e2bc1fb61202f744d3",undefined,"Engelska"],
 ["109724","Boxing",["USA"],"Q452598","https://embed.acast.com/5f8c6c72e2e6c303ad6fc33d/6250062f8bd0c20012ec1143",undefined,"Engelska"],
 ["137873","Equestrianism",["AUS","USA"],"Q364494","https://embed.acast.com/7b53a94e-0d15-4ffe-92bd-93bab69a181a/5826866e-3acf-4c42-abf4-1edeae808609",undefined,"Engelska"],
 ["145128","Sport Climbing",["GBR"],"Q102347211","https://embed.acast.com/66742ffe6a132c0011c1108a/668e9fd892536da325b5310b",undefined,"Engelska"],
 ["143006","Cycling",["GBR"],"Q254811","https://embed.acast.com/66742ffe6a132c0011c1108a/667430047cd9830012e2c477",undefined,"Engelska"],
 ["832","Boxing",["GBR"],"Q441314","https://embed.acast.com/67976e65ec3194f0e081e34e/67bc92ccb63437eabc3b4486",undefined,"Engelska"],
 ["119898","Athletics",["GBR"],"Q312655","https://embed.acast.com/67976e65ec3194f0e081e34e/68f7ce346dd48455cceff125",undefined,"Engelska"],
 ["70791","Athletics",["SWE"],"Q4794620","https://embed.acast.com/601da530e4726669fb0152b9/619fe3cd5bf7e90013539f08",undefined,"Svenska"],
 ["78966","Athletics",["GBR"],"Q450931","https://embed.acast.com/1628f2b2-c3cb-46f1-a785-d57f6222289e/5cb273ca-2c41-40e0-a587-c300f1ee5ebe",undefined,"Engelska"],
 ["55392","Athletics",["GBR"],"Q434044","https://embed.acast.com/62af6db6d5563f00129899ad/6554891911165300124e02e3",undefined,"Engelska"],
 ["137770","Gymnastics",["IRL"],"Q24006126","https://embed.acast.com/627a2e8f84f3d50012cf11fb/66afa3771f6556b4b6723fae",undefined,"Engelska"],
 ["128267","Rowing",["USA"],"Q1757832","https://embed.acast.com/5a481aca95dfbf9d13d4dc6f/649266a7a7d917001135c18a",2008,"Engelska"],
 ["141346","Boxing",["IRL"],"Q58494903","https://embed.acast.com/4e397f24-c7f2-47d0-85dc-6496e19775b6/66b38d5c8ad6ad827c74a63d",2024,"Engelska"],
 ["115112","Taekwondo",["GBR"],"Q260653","https://embed.acast.com/629dc8cb6501a70012390831/6338d0a426666100129e2e5a",undefined,"Engelska"],
 ["3123","Football",["GBR"],"Q10905","https://embed.acast.com/1628f2b2-c3cb-46f1-a785-d57f6222289e/4f7dbeef-1f29-45e3-a713-dd04cf77e226",undefined,"Engelska"],
 ["21311","Short Track Speed Skating",["GBR"],"Q1330625","https://embed.acast.com/1628f2b2-c3cb-46f1-a785-d57f6222289e/37f0f032-13b4-44ed-9ac4-0bee9732ba4f",undefined,"Engelska"],
 ["103686","Athletics",["GBR"],"Q1745","https://embed.acast.com/62667299e6524b00147bddbc/631f9c3960a8830013f46e31",undefined,"Engelska"],
 ["141940","Triathlon",["GBR"],"Q30329032","https://embed.acast.com/62667299e6524b00147bddbc/628bd29b8109c10016abf90b",2020,"Engelska"],
 ["129969","Athletics",["GBR"],"Q262068","https://embed.acast.com/6267f7c313981800145b06aa/67646fe6b49c6255e80d319a",undefined,"Engelska"],
 ["34012","Athletics",["GBR"],"Q1671","https://embed.acast.com/6777ae1cd83630b6e3d897f0/679d17791a9314ad31a653c3",undefined,"Engelska"],
 ["128361","Football",["USA"],"Q233112","https://embed.acast.com/8f0c46c7-6885-449a-a913-a7fa66f03028/e59c0298-3e25-4635-ba5c-a37564f2b86b",undefined,"Engelska"],
 ["138377","Athletics",["IRL"],"Q69360122","https://embed.acast.com/6777ae1cd83630b6e3d897f0/69bd596177793230b66d1aba",2020,"Engelska"],
 ["106256","Athletics",["AUS"],"Q451065","https://embed.acast.com/5d77004c9cd382d739e22391/5fd0548f68e83f6f827a3b60",2000,"Engelska"],
 ["98116","Athletics",["GBR"],"Q233672","https://embed.acast.com/60ded8bef4b4e00013461f4f/60ede2ecb5c326001372c6dd",2004,"Engelska"],
 ["36975","Athletics",["AUS"],"Q234762","https://embed.acast.com/60de27e6-b679-4a3b-a9aa-53fa8e6d0313/ee09add7-379c-4dba-a25f-79c1410718b8",2000,"Engelska"],
 ["135713","Alpine Skiing",["USA"],"Q10068","https://embed.acast.com/663126743a18a60012390c91/6678f741d61010001286b6e8",undefined,"Engelska"],
 ["138901","Athletics",["USA"],"Q107355157","https://embed.acast.com/663126743a18a60012390c91/66825a5eb4551f12f4920d0c",undefined,"Engelska"],
 ["138959","Athletics",["USA"],"Q61874466","https://embed.acast.com/663126743a18a60012390c91/6686f0cff5f883ab761d67c8",2020,"Engelska"],
 ["90226","Athletics",["USA"],"Q52651","https://embed.acast.com/c939f8d1-c4bc-478e-8bb9-e5343f9a7ab5/66e2c3bb91930cce755652f4",1936,"Engelska"],
 ["28396","Athletics",["USA"],"Q231983","https://embed.acast.com/5d77004c9cd382d739e22391/609b9ffc44309640075c15ed",1932,"Engelska"],
 ["86955","Athletics",["AUS"],"Q352101","https://embed.acast.com/5d77004c9cd382d739e22391/5fec28ad1e8f556119600a0e",1968,"Engelska"],
 ["56258","Figure Skating",["SWE"],"Q267498","https://embed.acast.com/65fd8190c3395900167ee953/66c9f4301e45124aef6c7051",1920,"Svenska"],
 ["149752","Bobsleigh",["USA"],"Q23035817","https://embed.acast.com/5e8d9aadccf1f1566ffdfa01/607400b0c75f97174f5e0bbc",2018,"Engelska"],
 ["70844","Volleyball",["USA"],"Q2011185","https://embed.acast.com/636ca7b04d562500127239c9/693f2fb79bb376c45dfbcf76",2016,"Engelska"],
 ["116592","Athletics",["SWE"],"Q547877","https://embed.acast.com/68d2f0d36f2bb8719f4928e7/69a6c8833c5d8886ec716b34",1996,"Engelska"],
 ["138265","Athletics",["GBR"],"Q26276688","https://embed.acast.com/69937398989966fe08ad110d/6a0f2b7dd7997e788c60c499",undefined,"Engelska"],
 ["49532","Ice Hockey",["SWE"],"Q1344532","https://embed.acast.com/683ec039a14b2948246ea34d/699d60fadc0d51c3f168139a",2006,"Svenska"],
 ["88316","Athletics",["GBR"],"Q5805","https://embed.acast.com/6317526f2e926e0013f6c304/67c9cf2422c74795c306e418",2012,"Engelska"],
 ["138344","Athletics",["GBR"],"Q541186","https://embed.acast.com/634dbce802fb89001231045a/691a49247a0043834aef26b8",undefined,"Engelska"],
 ["156489","Rowing",["NZL"],"Q41494791","https://embed.acast.com/637edd2f571c7c0011b83a32/671ab900f27beaa7698bc07a",2024,"Engelska"],
 ["43823","Handball",["SWE"],"Q157813","https://embed.acast.com/605598da1c9869028f17ca33/6098edf6d51c0442f6298c93",undefined,"Svenska"],
 ["11916","Tennis",["SWE"],"Q310380","https://embed.acast.com/61d557da47aaaf00131bbbb2/61d557e52994e50012e1598a",undefined,"Svenska"],
 ["146994","Table Tennis",["SWE"],"Q83699517","https://embed.acast.com/651a7761ebbe5d00111d5805/66d8ac04202da66c8dac2139",2024,"Svenska"],
 ["142473","Weightlifting",["GBR"],"Q51782259","https://embed.acast.com/65d737dfdc02e00016c413b2/66ab9a8b1f6556b4b69e622e",undefined,"Engelska"],
 ["80920","Athletics",["SWE"],"Q1397014","https://embed.acast.com/69823bafa4fd9ee51346d860/6a43450a6c42755eb6cf2f86",undefined,"Svenska"],
 ["139005","Athletics",["USA"],"Q19968838","https://embed.acast.com/651b15ac3793ee0011bc1c0d/65f5d4a28c140200186f782b",undefined,"Engelska"],
 ["153578","Curling",["GBR"],"Q50808000","https://embed.acast.com/5ed7a96c8547631771776ec8/5f0dea99880f946b4439c7a1",undefined,"Engelska"],
 ["97809","Swimming",["SGP"],"Q7268466","https://embed.acast.com/6a31164c2603763bbffb56e3/6b03b42f21392cd8ff7c190f",undefined,"Engelska"],
 ["37688","Hockey",["GER"],"Q65873","https://embed.acast.com/6ad61f219c48ea3eb213a753/6ad9247c7ad6f3812777bae8",undefined,"Engelska"],
 ["9292","Athletics",["GBR"],"Q710339","https://embed.acast.com/603e835b66cd2075beb5ff38/60a4335ba4973a001a3055f1",undefined,"Engelska"],
 ["109155","Athletics",["GBR"],"Q441119","https://embed.acast.com/603e835b66cd2075beb5ff38/6085df5b6aa7ef4bc716905d",undefined,"Engelska"],
 ["138189","Athletics",["GBR"],"Q58008203","https://embed.acast.com/603e835b66cd2075beb5ff38/606e203542bd18093449c01e",2020,"Engelska"],
 ["19631","Athletics",["GBR"],"Q357493","https://embed.acast.com/6357c60168aea000124cedac/639876c46cdcb100119b1529",undefined,"Engelska"],
 ["112180","Diving",["AUS"],"Q483267","https://embed.acast.com/670c97e24973799246a97357/68c797fe24c6e67e68a25575",undefined,"Engelska"],
 ["139409","Athletics",["GBR"],"Q11723553","https://embed.acast.com/ae55d091-9e9b-4d7c-a324-d4d9ef516794/bb9739f8-302c-4f3f-a264-11b6dd30696b",undefined,"Engelska"],
 ["151492","Basketball",["AUS"],"Q27922414","https://embed.acast.com/657762d432da910012829a04/680a2f7cfb0ce1f7b17d61e9",2024,"Engelska"],
 ["12925","Athletics",["AUS"],"Q26787425","https://embed.acast.com/64e7e1ab41e6ea0011d91292/6ad98da36f291179a57543fc",undefined,"Engelska"],
 ["140494","Swimming",["AUS"],"Q240668","https://embed.acast.com/617f51bcbe2ac40012ea64a8/62307cdfef1f4a0013033ab7",undefined,"Engelska"],
 ["80424","Athletics",["AUS"],"Q20993651","https://embed.acast.com/19f53aac-47e8-4800-bb6f-f19dd6182097/63c4ea4a14fbe60011f45515",undefined,"Engelska"],
 ["138028","Sport Climbing",["GBR"],"Q3481586","https://embed.acast.com/69937398989966fe08ad110d/6a331ae15926b9ca34c33fcd",2020,"Engelska"],
 ["141181","Boxing",["AUS"],"Q58977072","https://embed.acast.com/f3e7b3be-7600-55a2-ab13-90336700cf18/68cb6db5dc62f0e1d6665e00",undefined,"Engelska"],
 ["151287","Basketball",["AUS"],"Q55956317","https://embed.acast.com/5e0bec2d-12b3-4815-8725-33ac6619426d/691598b3-de1e-49a2-991f-8ec13e04355b",2020,"Engelska"],
 ['140987','Volleyball',['AUS'],'Q13560482','https://embed.acast.com/670c97e24973799246a97357/6b161bf74ffd8682d0b411f5',undefined,'Engelska'],
 ['130128','Canoeing',['SWE'],'Q605490','https://embed.acast.com/e6ce1a9f-6e3d-4c7b-921b-4d1da8abeab6/ca32a7ac-98ff-4855-b0b5-1384f95244db',undefined,'Svenska'],
 ['84563','Athletics',['URS','EUN','SWE'],'Q240424','https://embed.acast.com/61d557da47aaaf00131bbbb2/68ae566873bf5b62988af0c6',1996,'Svenska'],
 ["90809","Athletics",["SWE"],"Q4989436","https://embed.acast.com/e6ce1a9f-6e3d-4c7b-921b-4d1da8abeab6/6b1171cf56671461a190e12e",undefined,"Svenska"],
 ["131131","Athletics",["SWE"],"Q720154","https://embed.acast.com/e6ce1a9f-6e3d-4c7b-921b-4d1da8abeab6/644a9d41a94a1e001164427d",2008,"Svenska"],
 ["155354","Rugby Sevens",["NZL"],"Q113996481","https://embed.acast.com/66303fa6f1e606001362da6a/665669cf1eb8ac00111de900",2024,"Engelska"],
 ["70782","Wrestling",["SWE"],"Q1933004","https://embed.acast.com/651a7761ebbe5d00111d5805/65c95ddb94623a001639d7f5",2000,"Svenska"],
 ["38737","Athletics",["SWE"],"Q491023","https://embed.acast.com/651a7761ebbe5d00111d5805/6763478bd9cd65ec1ed3d7c3",1976,"Svenska"],
 ["151600","Handball",["SWE"],"Q27654695","https://embed.acast.com/6626634e7fb19e0012648747/67b4b884d24f7fcce813724c",2024,"Svenska"],
 ["3954","Handball",["SWE"],"Q1374909","https://embed.acast.com/60b0ccb7b9a91a001326c205/63e109f70091af00112931b1",undefined,"Svenska"],
 ["88986","Handball",["SWE"],"Q658122","https://embed.acast.com/69476301-e2e6-4b66-a605-20882e6e854d/f86d3312-94e7-4e48-91f1-f23d5326a4a9",undefined,"Svenska"],
 ["142177","Cycling",["GBR"],"Q76760865","https://embed.acast.com/618e52740da782001471efbe/6387aa939966aa00100d8180",2020,"Engelska"],
 ["96089","Cycling",["GBR"],"Q239853","https://embed.acast.com/677be9d1b2b69b369b557d7d/6964f023d87c2ca34894bad3",undefined,"Engelska"],
 ["131119","Handball",["SWE"],"Q312403","https://embed.acast.com/651a7761ebbe5d00111d5805/678d9533fc105e4d361da631",undefined,"Svenska"],
 ["92991","Cycling",["GBR"],"Q230999","https://embed.acast.com/6310cebaae5d1300124c3544/6a1eb781b11ee18ce557f7d8",undefined,"Engelska"],
 ["130311","Cycling",["GBR"],"Q193876","https://embed.acast.com/3d30295e-f7fb-5af1-b618-30a8763cc75a/674c2f473bd1d4df28dfccbc",undefined,"Engelska"],
 ["137866","Equestrianism",["GBR"],"Q107571009","https://embed.acast.com/69891c3d45f62cfe94aae0d7/6b15f525211ae0db46eb4da6",undefined,"Engelska"],
 ["152801","Rugby Sevens",["GBR"],"Q5214106","https://embed.acast.com/64be83386e75b600105ce645/65356b779bf3570012cdd531",undefined,"Engelska"],
 ["133118","Curling",["JPN"],"Q15725707","https://embed.acast.com/66a3e0096208aa89fe8ada98/68d6411b2552b72c20d35a33",undefined,"Engelska"],
 ["58723","Curling",["CAN"],"Q1892701","https://embed.acast.com/64f6263ffbbc5e0011a3af01/67d03e9e77c96703a65878c9",undefined,"Engelska"],
 ["1498","Sailing",["GBR"],"Q449073","https://embed.acast.com/086814e6-7cfb-4110-a5d0-d4db3bab3204/c0b49ba4-203a-4fb1-9776-9d12916c798a",undefined,"Engelska"],
 ["139397","Athletics",["AUS"],"Q11792291","https://embed.acast.com/f3e7b3be-7600-55a2-ab13-90336700cf18/642ea06ffe706300116debb1",2020,"Engelska"],
 ["67309","Basketball",["GBR"],"Q2846658","https://embed.acast.com/64c8e04973c6c20011a5209f/675719f0880b7a870d8e739a",2012,"Engelska"],
];
for(const [id,sport,nocs,qid,embed,year,language] of media433Fixtures){
 for(const noc of nocs)assert.equal(verifiedTopProfile([{id,sport,noc}])?.qid,qid);
 assert.equal(verifiedTopProfile([{id,sport,noc:'BAD'}]),null);
 const item=profileInterview(qid);assert.equal(item?.embed,embed);assert.equal(item?.year,year);
 assert.equal(item?.language,language);assert.equal(item?.type,'audio');
 const controller=new AbortController();
 const card=mountProfileInterview(new Element('details'),qid,controller.signal);
 const [button,body]=card.children;
 assert.equal(card.attributes['aria-label'],'Podd');assert.equal(body.children.length,0);
 await button.click();assert.equal(body.children[0].src,embed);
 await button.click();assert.equal(body.children.length,0);
 await button.click();controller.abort();assert.equal(body.children.length,0);
}
assert.equal(verifiedTopProfile([{id:'5348',canonicalAthleteId:'140987',sport:'Volleyball',noc:'AUS'}])?.qid,'Q13560482');
console.log('PASS three newly verified personal podcasts including released Mariafe alias and Swedish multi-country scope');

assert.equal(verifiedTopProfile([{id:"87011",canonicalAthleteId:"152801",sport:"Rugby Sevens",noc:"GBR"}])?.qid,"Q5214106");
assert.equal(verifiedTopProfile([{id:"87011",canonicalAthleteId:"152801",sport:"Rugby Sevens",noc:"ENG"}]),null);

assert.equal(verifiedTopProfile([{id:"121925",sport:"Canoeing",noc:"AUS"}])?.qid==="Q2846658",false);

assert.equal(verifiedTopProfile([{id:"151287",sport:"Basketball",noc:"SSD"}]),null);

assert.equal(verifiedTopProfile([{id:"108198",canonicalAthleteId:"140494",sport:"Swimming",noc:"AUS"}])?.qid,"Q240668");
assert.equal(verifiedTopProfile([{id:"108198",canonicalAthleteId:"140494",sport:"Swimming",noc:"GBR"}]),null);

assert.equal(verifiedTopProfile([{id:"106354",canonicalAthleteId:"139409",sport:"Athletics",noc:"GBR"}])?.qid,"Q11723553");
assert.equal(verifiedTopProfile([{id:"106354",canonicalAthleteId:"139409",sport:"Bobsleigh",noc:"GBR"}]),null);

assert.equal(verifiedTopProfile([{id:"paris24-div-aus-anabellesmith",canonicalAthleteId:"112180",sport:"Diving",noc:"AUS"}])?.qid,"Q483267");

assert.equal(verifiedTopProfile([{id:"37688",sport:"Ice Hockey",noc:"GER"}]),null);

assert.notEqual(verifiedTopProfile([{id:"153617",sport:"Curling",noc:"GBR"}])?.qid,"Q50808000");

assert.equal(verifiedTopProfile([{id:"119893",canonicalAthleteId:"138344",sport:"Athletics",noc:"GBR"}])?.qid,"Q541186");
assert.notEqual(verifiedTopProfile([{id:"119894",sport:"Swimming",noc:"USA"}])?.qid,"Q541186");
assert.equal(verifiedTopProfile([{id:"156238",canonicalAthleteId:"156489",sport:"Rowing",noc:"NZL"}])?.qid,"Q41494791");
assert.notEqual(verifiedTopProfile([{id:"156328",sport:"Rowing",noc:"NZL"}])?.qid,"Q41494791");

assert.equal(verifiedTopProfile([{id:"16887",canonicalAthleteId:"138265",sport:"Athletics",noc:"GBR"}])?.qid,"Q26276688");
assert.notEqual(verifiedTopProfile([{id:"16888",sport:"Athletics",noc:"AUS"}])?.qid,"Q26276688");

assert.notEqual(verifiedTopProfile([{id:"70843",canonicalAthleteId:"150904",sport:"Football",noc:"USA"}])?.qid,"Q2011185");
assert.notEqual(verifiedTopProfile([{id:"150904",sport:"Football",noc:"USA"}])?.qid,"Q2011185");
assert.equal(verifiedTopProfile([{id:"70844",sport:"Football",noc:"USA"}]),null);

assert.notEqual(verifiedTopProfile([{id:"61577",sport:"Hockey",noc:"AUS"}])?.qid,"Q335333");
assert.equal(verifiedTopProfile([{id:"61576",sport:"Hockey",noc:"BAH"}]),null);

const {validAcastEmbed,validPodbeanEmbed,validAudioEmbed,SKANAKER_PODBEAN_EMBED,listProfileInterviews}=await import('../public/profile-interviews.mjs');
const podbeanExpected='https://www.podbean.com/player-v2/?from=embed&i=q4v4m-95e5e5-pb&square=1&share=1&download=1&fonts=Arial&skin=1&font-color=auto&rtl=0&logo_link=episode_page&btn-skin=7&size=300';
assert.equal(SKANAKER_PODBEAN_EMBED,podbeanExpected);assert(validPodbeanEmbed(podbeanExpected));assert(validAudioEmbed(podbeanExpected));assert(!validAcastEmbed(podbeanExpected));
for(const invalid of [podbeanExpected.replace('www.podbean.com','evil.example'),podbeanExpected.replace('https:','http:'),podbeanExpected.replace('player-v2/','embed/'),podbeanExpected.replace('q4v4m-95e5e5-pb','other'),podbeanExpected.replace('share=1','share=0'),podbeanExpected.replace('download=1','download=0'),podbeanExpected.replace('size=300','size=400'),podbeanExpected+'&x=1',podbeanExpected+'#x',podbeanExpected.replace('www.podbean.com','user@www.podbean.com'),podbeanExpected.replace('from=embed&i=q4v4m-95e5e5-pb','i=q4v4m-95e5e5-pb&from=embed'),'javascript:alert(1)',null]){assert(!validPodbeanEmbed(invalid));assert(!validAudioEmbed(invalid))}
assert.equal(listProfileInterviews().filter(p=>validPodbeanEmbed(p.embed)).length,19);
assert.equal(verifiedTopProfile([{id:'111582',sport:'Shooting',noc:'SWE'}]).qid,'Q1335226');
assert.equal(verifiedTopProfile([{id:'111582',sport:'Shooting',noc:'NOR'}]),null);
const pbController=new AbortController(), pbCard=mountProfileInterview(new Element('details'),'Q1335226',pbController.signal);
const [pbButton,pbBody]=pbCard.children;assert(pbBody.hidden);assert.equal(pbBody.children.length,0);
await pbButton.click();assert.equal(pbBody.children[0].src,podbeanExpected);assert.equal(pbBody.children[0].className,'os-interview-podbean');assert.equal(pbBody.children[1].textContent,'Mentala Mästare · Podbean');
await pbButton.click();assert(pbBody.hidden);assert.equal(pbBody.children.length,0);
await pbButton.click();pbController.abort();assert(pbBody.hidden);assert.equal(pbBody.children.length,0);
console.log('PASS exact publisher Podbean URL allowlist, wrong URL rejection, identity, lazy mount and cleanup');

// Gagnon interview can only bind to the independently merged canonical profile.
assert.equal(verifiedTopProfile([{id:"37899",canonicalAthleteId:"143315",sport:"Alpine Skiing",noc:"CAN"}]).qid,"Q263754");
assert.equal(verifiedTopProfile([{id:"37899",sport:"Alpine Skiing",noc:"CAN"}]),null);
assert.equal(verifiedTopProfile([{id:"143315",sport:"Alpine Skiing",noc:"USA"}]),null);
assert.equal(listProfileInterviews().filter(p=>p.qid==="Q263754").length,1);

// Yana's actual original player is bound only to the independently verified canonical group.
assert.equal(verifiedTopProfile([{id:"9763",canonicalAthleteId:"142515",sport:"Cycling",noc:"UKR"}]).qid,"Q2423826");
assert.equal(verifiedTopProfile([{id:"9763",sport:"Cycling",noc:"UKR"}]),null);
assert.equal(verifiedTopProfile([{id:"142515",sport:"Cycling",noc:"POL"}]),null);
assert.equal(listProfileInterviews().filter(p=>p.qid==="Q2423826").length,1);
assert.equal(listProfileInterviews().filter(p=>p.embed==="https://embed.acast.com/62d68536e2086b00122dbea8/62ff2beb554c65001399c971").length,1);

// Sam Gaze canonical guard: prior separate raw ID cannot mount an interview without the exact identity merge.
assert.equal(verifiedTopProfile([{id:"39220",canonicalAthleteId:"148182",sport:"Cycling",noc:"NZL"}]).qid,"Q17466052");
assert.equal(verifiedTopProfile([{id:"39220",sport:"Cycling",noc:"NZL"}]),null);
assert.equal(verifiedTopProfile([{id:"148182",sport:"Cycling",noc:"AUS"}]),null);
assert.equal(listProfileInterviews().filter(p=>p.qid==="Q17466052").length,1);
assert.equal(listProfileInterviews().filter(p=>p.embed==="https://embed.acast.com/62d68536e2086b00122dbea8/636e304ea25f4a0011c4b284").length,1);

// The two Sam Watsons have distinct exact profile identities; only the Irish rider has this original podcast.
assert.equal(verifiedTopProfile([{id:"137879",sport:"Equestrianism",noc:"IRL"}]).qid,"Q56733926");assert.equal(verifiedTopProfile([{id:"137879",sport:"Sport Climbing",noc:"USA"}]),null);assert.equal(verifiedTopProfile([{id:"local-climbing-151370",sport:"Sport Climbing",noc:"USA"}]).qid,"Q114693326");assert.equal(verifiedTopProfile([{id:"local-climbing-151370",sport:"Equestrianism",noc:"IRL"}]),null);assert(!profileInterview("Q114693326"));assert.equal(listProfileInterviews().filter(p=>p.qid==="Q56733926").length,1);assert.equal(verifiedTopProfile([{id:"48283",canonicalAthleteId:"137567",sport:"Equestrianism",noc:"GBR"}]).qid,"Q1038847");assert.equal(verifiedTopProfile([{id:"48283",sport:"Equestrianism",noc:"GBR"}]),null);assert.equal(listProfileInterviews().filter(p=>p.qid==="Q1038847").length,1);

assert(!profileInterview("Q1337633"));assert(!verifiedTopProfile([{id:"14706",sport:"Equestrianism",noc:"GBR"}]));

assert(!profileInterview("Q107725385"));assert(!verifiedTopProfile([{id:"137991",sport:"Equestrianism",noc:"GBR"}]));

// 2026-12-29 pooled queue: exact profile ID, sport/NOC, actual original embed, unique GUID, and cleanup.
const pooled895Fixtures=[["77423","Cycling","AUS","Q441157","kaarle-mcculloch-where-do-we-begin","https://embed.acast.com/5e8ed4ef7c5d68f3598f51bc/613d9c95bfc51e0012a93ae7","Engelska"],["27168","Golf","CAN","Q5592769","graham-delaet-oh-come-on","https://embed.acast.com/60f9fbdd20875200143fbeff/624cc1d8a259030012cf4aca","Engelska"],["141083","Tennis","ESP","Q19560013","paula-badosa-tennis-insider","https://embed.acast.com/656e0dd4f95cc600123fc74b/69e4e3400b4baf3bf2e44a29","Engelska"],["141121","Tennis","USA","Q24159","jessica-pegula-tennis-insider","https://embed.acast.com/656e0dd4f95cc600123fc74b/6898a476c6d7c56cda1e99f3","Engelska"],["114406","Athletics","AUS","Q9178965","brandon-starc-where-do-we-begin","https://embed.acast.com/5e8ed4ef7c5d68f3598f51bc/6224af3cf51ea90015c9ea67","Engelska"],["27260","Canoeing","AUS","Q26217968","lucien-delfour-where-do-we-begin","https://embed.acast.com/5e8ed4ef7c5d68f3598f51bc/60c5d017b199bc00155c7c04","Engelska"],["152695","Water Polo","AUS","Q96392953","lena-mihailovic-where-do-we-begin","https://embed.acast.com/5e8ed4ef7c5d68f3598f51bc/60f4176a93fea40013092e7b","Engelska"],["143701","Freestyle Skiing","AUS","Q110847098","sophie-ash-where-do-we-begin","https://embed.acast.com/5e8ed4ef7c5d68f3598f51bc/620ba405e16d1c00153d7d81","Engelska"],["72634","Hockey","AUS","Q7279082","rachael-lynch-where-do-we-begin","https://embed.acast.com/5e8ed4ef7c5d68f3598f51bc/60f41be20a3e0600127ced4c","Engelska"],["143717","Freestyle Skiing","AUS","Q117403959","gabi-ash-where-do-we-begin","https://embed.acast.com/5e8ed4ef7c5d68f3598f51bc/622ddcfe9cb0720012fd4c43","Engelska"],["138238","Athletics","AUS","Q107378490","jye-edwards-where-do-we-begin","https://embed.acast.com/5e8ed4ef7c5d68f3598f51bc/615ff229fabcb80012c0f130","Engelska"],["140911","Taekwondo","AUS","Q62005183","stacey-hymer-where-do-we-begin","https://embed.acast.com/5e8ed4ef7c5d68f3598f51bc/60b3b0827f43d000125e2907","Engelska"],["141030","Tennis","ESP","Q33084529","alejandro-davidovich-fokina-tennis-insider","https://embed.acast.com/656e0dd4f95cc600123fc74b/6ad4e0a8a2384a5721908f24","Engelska"],["42867","Athletics","GBR","Q16209679","michelle-griffith-robinson-notanothermummy","https://embed.acast.com/7b4acef7-3bd0-4e25-ab0a-76963f47bb11/69b068fb57aaa944a99b59d5","Engelska"],["73453","Swimming","AUS","Q281468","james-magnussen-hellosport","https://embed.acast.com/64e7e1ab41e6ea0011d91292/64e7e1b18a0844001252462b","Engelska"],["128924","Rugby Sevens","GBR","Q3015054","danielle-waterman-fromthevaults","https://embed.acast.com/12201a4d-b14b-4f53-8234-8f00e5ad5299/623b4996f0f2d40013f792b5","Engelska"],["155268","Rugby Sevens","AUS","Q81209102","mark-nawaqanitawase-what-a-lad","https://embed.acast.com/672025929b2f915baecb63dc/6749748fd67d53d9b37ee8cc","Engelska"],["137212","Shooting","AUS","Q107745609","sergei-evglevski-where-do-we-begin","https://embed.acast.com/5e8ed4ef7c5d68f3598f51bc/60d59e68f623e8001966f836","Engelska"],["87651","Athletics","USA","Q5821","dan-obrien-3things","https://embed.acast.com/0e0833b9-53ef-4550-9f27-946b69cfb6a9/7cf480d0-efaa-4729-afb9-0cf63c71c6ca","Engelska"],["122914","Gymnastics","GBR","Q259259","beth-tweddle-natwestwib","https://embed.acast.com/2c42c293-e9b8-4bf2-bff0-0364cbcc2a88/66ab4c5e1f6556b4b68892b6","Engelska"],["4418","Hockey","AUS","Q275287","alyson-annan-where-do-we-begin","https://embed.acast.com/5e8ed4ef7c5d68f3598f51bc/5fdfd3b5c0684016d648d86d","Engelska"],["127830","Football","AUS","Q2056384","paul-wade-where-do-we-begin","https://embed.acast.com/5e8ed4ef7c5d68f3598f51bc/5fd5ca79dbc03112c2aa7bc1","Engelska"],["86998","Football","AUS","Q496065","jade-north-where-do-we-begin","https://embed.acast.com/5e8ed4ef7c5d68f3598f51bc/607c453ce5bdf35cea0c5849","Engelska"],["128920","Sailing","AUS","Q26261202","jason-waterhouse-where-do-we-begin","https://embed.acast.com/5e8ed4ef7c5d68f3598f51bc/60c5d2e9fb7db0001564f93c","Engelska"],["143781","Skeleton","AUS","Q104542184","nick-timmings-where-do-we-begin","https://embed.acast.com/5e8ed4ef7c5d68f3598f51bc/61f141091a448400129917fa","Engelska"],["136615","Cross Country Skiing","AUS","Q24955386","jessica-yeaton-where-do-we-begin","https://embed.acast.com/5e8ed4ef7c5d68f3598f51bc/61f6ae0a7ebece0013100919","Engelska"],["15292","Basketball","AUS","Q7383906","ryan-broekhoff-where-do-we-begin","https://embed.acast.com/5e8ed4ef7c5d68f3598f51bc/5fa7e2105e28e80392862ee7","Engelska"],["143814","Bobsleigh","AUS","Q86997637","bree-walker-where-do-we-begin","https://embed.acast.com/5e8ed4ef7c5d68f3598f51bc/626ca155681c980013bf130c","Engelska"],["115690","Athletics","AUS","Q20973067","brooke-buschkuehl-where-do-we-begin","https://embed.acast.com/5e8ed4ef7c5d68f3598f51bc/60daad43eda52a0014d7a05c","Engelska"],["70126","Ice Hockey","CAN","Q739351","trevor-linden-sekeres-price","https://embed.acast.com/65f66b2f78cf7300176a34af/6996328d4c238f5dca15b53e","Engelska"],["84605","Ice Hockey","CAN","Q456741","rick-nash-the-daily-faceoff-show-with-frank-seravalli","https://embed.acast.com/62965f7370338500121e40c8/69861b91d4e01f1069d85155","Engelska"],["80781","Ice Hockey","USA","Q368568","mike-modano-leafs-morning-take","https://embed.acast.com/633dd1a7c875840012363e24/699c8aba483a121592afb7cd","Engelska"],["153397","Ice Hockey","USA","Q108331022","caroline-harvey-sekeres-price","https://embed.acast.com/65f66b2f78cf7300176a34af/6a399ea230d5ebf3c9370891","Engelska"],["149362","Cross Country Skiing","RSA","Q138081538","matthew-smith-impressions-1","https://embed.acast.com/659e5afbff049800151961fb/67ed0dd802e789100ffd5968","Engelska"],["101594","Athletics","NOR","Q354317","vebjorn-rodal-fra-frste-skritt","https://embed.acast.com/69c3cd75217ea6ceb7bbf9c0/6a451b4de80d75fcb87291b4","Norska"],["147892","Triathlon","NOR","Q113568703","solveig-lovseth-fra-frste-skritt","https://embed.acast.com/69c3cd75217ea6ceb7bbf9c0/6aec78ff0bf1ec6d9e54926b","Norska"],["49106","Rowing","NOR","Q3357673","nils-jakob-hoff-gukild-johaug","https://embed.acast.com/68d6ddef60e4b2ea7d46017f/6a292ba474e72c6295da1c6f","Norska"],["146197","Athletics","NOR","Q58881830","marie-therese-obst-sarbar-styrke","https://embed.acast.com/65a59072dcfb0000167edb44/66f174addf5b4a5829bb76d7","Norska"]];
assert.equal(pooled895Fixtures.length,38);
for(const [id,sport,noc,qid,slug,embed,language] of pooled895Fixtures){
 const profile=verifiedTopProfile([{id,sport,noc}]);assert.equal(profile?.qid,qid,id);
 assert.equal(verifiedTopProfile([{id,sport,noc:'ZZZ'}]),null,id);
 assert.equal(verifiedTopProfile([{id,sport:'Wrong sport',noc}]),null,id);
 assert.equal(profileInterview(qid)?.id,slug,id);assert.equal(profileInterview(qid)?.embed,embed,id);assert.equal(profileInterview(qid)?.language,language,id);assert(validAcastEmbed(embed));
 assert.equal(listProfileInterviews().filter(p=>p.qid===qid||p.id===slug||p.embed===embed).length,1,id);
 const controller=new AbortController();const card=mountProfileInterview(new Element('details'),qid,controller.signal);const [button,body]=card.children;
 assert(body.hidden);await button.click();assert.equal(body.children[0].src,embed,id);await button.click();assert(body.hidden);assert.equal(body.children.length,0);await button.click();controller.abort();assert(body.hidden);assert.equal(body.children.length,0);
}
const pooled906Fixtures=[["150227","Curling","CAN","Q783747","ben-hebert-oh-come-on","https://embed.acast.com/60f9fbdd20875200143fbeff/622029f157a04a0014e58921","Engelska"],["138697","Athletics","NZL","Q15906944","tom-walsh-what-a-lad","https://embed.acast.com/672025929b2f915baecb63dc/675dd40664b31a647916ba4a","Engelska"],["155362","Rugby Sevens","NZL","Q19877046","portia-woodman-wickliffe-stronger-than-you-think","https://embed.acast.com/68b1c3f735734dc719f23990/68b1c5b235734dc719f2ac78","Engelska"],["135967","Biathlon","NOR","Q120479","tarjei-bo-gukild-johaug","https://embed.acast.com/68d6ddef60e4b2ea7d46017f/69bd37451a160b44db9e798a","Norska"],["88570","Snowboarding","NOR","Q446315","helene-olafsen-gukild-johaug","https://embed.acast.com/68d6ddef60e4b2ea7d46017f/69c5576326c1fb9c07716202","Norska"],["7069","Athletics","NOR","Q4129854","marius-bakken-gukild-johaug","https://embed.acast.com/68d6ddef60e4b2ea7d46017f/69e23aacabe143da5b3df28f","Norska"],["23","Wrestling","NOR","Q1801930","fritz-aanes-gukild-johaug","https://embed.acast.com/68d6ddef60e4b2ea7d46017f/69849eba0ee6c7cf9bf629af","Norska"],["140841","Taekwondo","IRL","Q83809953","jack-woolley-dublin-sport-today","https://embed.acast.com/4b7c6173-3773-4995-aa75-d6ca68e21926/66c98ea51e45124aef5914d0","Engelska"],["145359","Athletics","USA","Q123383395","clayton-young-jake-dearden","https://embed.acast.com/69937398989966fe08ad110d/699f1da9d15b2c2a124500d7","Engelska"],["147510","Tennis","GBR","Q16979848","katie-boulter-off-the-bench","https://embed.acast.com/66742ffe6a132c0011c1108a/667b05293b08446aacf1d3e7","Engelska"],["150210","Curling","USA","Q7860010","tyler-george-inside-curling","https://embed.acast.com/66a3e0096208aa89fe8ada98/67dacad2d79e9e19914531aa","Engelska"]];
assert.equal(pooled906Fixtures.length,11);
for(const [id,sport,noc,qid,slug,embed,language] of pooled906Fixtures){
 const profile=verifiedTopProfile([{id,sport,noc}]);assert.equal(profile?.qid,qid,id);
 assert.equal(verifiedTopProfile([{id,sport,noc:'ZZZ'}]),null,id);
 assert.equal(verifiedTopProfile([{id,sport:'Wrong sport',noc}]),null,id);
 assert.equal(profileInterview(qid)?.id,slug,id);assert.equal(profileInterview(qid)?.embed,embed,id);assert.equal(profileInterview(qid)?.language,language,id);assert(validAcastEmbed(embed));
 assert.equal(listProfileInterviews().filter(p=>p.qid===qid||p.id===slug||p.embed===embed).length,1,id);
 const controller=new AbortController();const card=mountProfileInterview(new Element('details'),qid,controller.signal);const [button,body]=card.children;
 assert(body.hidden);await button.click();assert.equal(body.children[0].src,embed,id);await button.click();assert(body.hidden);assert.equal(body.children.length,0);await button.click();controller.abort();assert(body.hidden);assert.equal(body.children.length,0);
}

console.log('PASS 38 additional original player exact guards, unique embeds and open/close/abort cleanup');

// User-independent original playback verified; career now canonical, preserve legacy alias.
const melissa=verifiedTopProfile([{id:'131803',canonicalAthleteId:'137145',sport:'Diving',noc:'AUS'}]);assert.equal(melissa.qid,'Q466227');assert.equal(verifiedTopProfile([{id:'131803',sport:'Diving',noc:'AUS'}]),null);assert.equal(profileInterview('Q466227').embed,"https://embed.acast.com/5e8ed4ef7c5d68f3598f51bc/6134c7b0d66171001b56df01");assert.equal(listProfileInterviews().filter(p=>p.qid==='Q466227'||p.id==="melissa-wu-where-do-we-begin").length,1);
console.log('PASS Melissa Wu original podcast only attaches to exact canonical identity');

const tufteMedia=verifiedTopProfile([{id:'122530',canonicalAthleteId:'156120',sport:'Rowing',noc:'NOR'}]);assert.equal(tufteMedia.qid,'Q436113');assert.equal(verifiedTopProfile([{id:'122530',sport:'Rowing',noc:'NOR'}]),null);assert.equal(profileInterview('Q436113').embed,"https://embed.acast.com/68d6ddef60e4b2ea7d46017f/693a7f0a34867e026d6f7642");assert.equal(listProfileInterviews().filter(p=>p.qid==='Q436113'||p.id==="olaf-tufte-gukild-johaug").length,1);console.log('PASS Olaf Tufte exact canonical original podcast guard');

const nyenget=verifiedTopProfile([{id:"149341",sport:"Cross Country Skiing",noc:"NOR"}]);assert.equal(nyenget.qid,"Q18706450");assert.equal(verifiedTopProfile([{id:"149341",sport:"Cross Country Skiing",noc:"SWE"}]),null);assert.equal(profileInterview(nyenget.qid).embed,"https://embed.acast.com/68d6ddef60e4b2ea7d46017f/6ad8b0483ad7f6855100a274");assert.equal(listProfileInterviews().filter(p=>p.qid===nyenget.qid||p.embed==="https://embed.acast.com/68d6ddef60e4b2ea7d46017f/6ad8b0483ad7f6855100a274").length,1);

for(const [id,qid,guid] of [['136458','Q18604417','69b6b3a31b5a7dfbdf04e8ca'],['136454','Q246399','6abf8c0c893be0f2ba897058'],['local-xc-156949','Q59555092','6a0ecda280978431da8a1508']]){assert.equal(verifiedTopProfile([{id,sport:'Cross Country Skiing',noc:'NOR'}])?.qid,qid);assert.equal(profileInterview(qid).embed,`https://embed.acast.com/68d6ddef60e4b2ea7d46017f/${guid}`);assert.equal(verifiedTopProfile([{id,sport:'Canoeing',noc:'NOR'}]),null);assert.equal(verifiedTopProfile([{id,sport:'Cross Country Skiing',noc:'SWE'}]),null);}
assert.equal(verifiedTopProfile([{id:'3555',sport:'Canoeing',noc:'NOR'}])?.qid,'Q5653685');assert.equal(verifiedTopProfile([{id:'3555',sport:'Cross Country Skiing',noc:'NOR'}]),null);assert(!profileInterview('Q5653685'));

// Four verified cross-country publisher originals; joint episode appears once.
for(const [id,qid,show,guid] of [['14453','Q729348','67b4641cd7f65bb045935186','67e415463f025bbde3d35a46'],['123284','Q370499','614aebe33d53080012701c6f','618c1e326038dc0013271e1f'],['136631','Q100063','614aebe33d53080012701c6f','61d7fcc13ffb1d0012f1f9b0'],['136578','Q3514727','6091572e118baf47a0294dd7','60ca849994c30c0019ad690f']]){assert.equal(verifiedTopProfile([{id,sport:'Cross Country Skiing',noc:'NOR'}])?.qid,qid);assert.equal(profileInterview(qid).embed,`https://embed.acast.com/${show}/${guid}`);assert.equal(verifiedTopProfile([{id,sport:'Canoeing',noc:'NOR'}]),null);assert.equal(verifiedTopProfile([{id,sport:'Cross Country Skiing',noc:'SWE'}]),null);}
assert.equal(verifiedTopProfile([{id:'136571',sport:'Cross Country Skiing',noc:'NOR'}])?.qid,'Q496267');assert.equal(profileInterview('Q496267').embed,'https://embed.acast.com/614aebe33d53080012701c6f/61fbcc08e3f036001373edcb');assert.notEqual(profileInterview('Q496267').embed,'https://embed.acast.com/62d68536e2086b00122dbea8/636e304ea25f4a0011c4b284'); // Dyrhaug now has a different original interview; joint episode remains once.

for (const [id,sport,noc,qid,slug,embed,language] of [
 ['136571','Cross Country Skiing','NOR','Q496267','niklas-dyrhaug-skidnytt','https://embed.acast.com/614aebe33d53080012701c6f/61fbcc08e3f036001373edcb','Svenska/norska'],
 ['6611','Ice Hockey','SWE','Q708671','nicklas-backstrom-nystrom-world-cup','https://embed.acast.com/599e43f9-40ff-4b8c-9738-ec6a6affd0c2/78139395-134e-48ef-95ed-110cc25d0a33','Svenska'],
 ["111508","Handball","SWE","Q4830358","axel-sjoblad-lunds-stolthet","https://embed.acast.com/5df89d34bb6f44d05631b637/5e7dd15b0148540372eb73da","Svenska"],
 ["102372","Ski Jumping","NOR","Q336461","bjorn-einar-romoren-k-ordet","https://embed.acast.com/6529150dbb4a4d00121beee7/654bc7f6d58e860013a20ca3","Norska"],
 ["36226","Curling","CAN","Q520971","atina-ford-inside-curling","https://embed.acast.com/66a3e0096208aa89fe8ada98/675b7c6665cf55f4474a9e1c","Engelska"],
 ["138216","Athletics","GBR","Q20727716","josh-kerr-tom-pidcock-high-performance","https://embed.acast.com/3d30295e-f7fb-5af1-b618-30a8763cc75a/66b52f6fa311e6d741395b52","Engelska"],
 ["30491","Figure Skating","CAN","Q2036950","meagan-duhamel-anything-goes-olympic-team","https://embed.acast.com/640f95839760530011daa9e1/6984e210e3a23197cb3f86b6","Engelska"],
 ["135869","Figure Skating","FRA","Q4344606","gabriella-papadakis-anything-goes-skate-america","https://embed.acast.com/640f95839760530011daa9e1/691e39270c464c16bd4cc0e7","Engelska"],
 ["127534","Cycling","NED","Q6242","marianne-vos-rouleur-tour-femmes","https://embed.acast.com/dba8f56e-cd21-4164-a184-2397b4784ead/62e1a583a677bf001344d87e","Engelska"],
 ["127873","Football","USA","Q450237","aly-wagner-playing-business","https://embed.acast.com/65d8cca34fa56a001631e374/65d8cca827c79b00165f0567","Engelska"],
 ["92507","Football","USA","Q181302","christie-pearce-rampone-totally-booked","https://embed.acast.com/dd9bf09f-c85c-5b84-8fc6-ac7c8574cacc/e6d56132-75e7-475b-a3c4-582a55bdda5c","Engelska"],
 ["10766","Alpine Skiing","NOR","Q262950","hedda-berntsen-alsgaard-olafsen","https://embed.acast.com/625eb7a1758c840012816f9b/62cd60fa0a6d140013917583","Norska"]
]) {
 const profile=verifiedTopProfile([{id,sport,noc}]);assert.equal(profile?.qid,qid);
 assert.equal(verifiedTopProfile([{id,sport,noc:'ZZZ'}]),null);
 assert.equal(verifiedTopProfile([{id,sport:'Wrong sport',noc}]),null);
 assert.equal(profileInterview(qid)?.id,slug);assert.equal(profileInterview(qid)?.embed,embed);assert.equal(profileInterview(qid)?.language,language);assert(validAcastEmbed(embed));
 assert.equal(listProfileInterviews().filter(p=>p.qid===qid||p.id===slug||p.embed===embed).length,1);
 const controller=new AbortController();const card=mountProfileInterview(new Element('details'),qid,controller.signal);const [button,body]=card.children;
 assert(body.hidden);await button.click();assert.equal(body.children[0].src,embed);await button.click();assert(body.hidden);assert.equal(body.children.length,0);await button.click();controller.abort();assert(body.hidden);assert.equal(body.children.length,0);
}
console.log('PASS recent original interviews exact identity, distinct episodes, lazy mount and cleanup');

assert.equal(verifiedTopProfile([{id:'10766',sport:'Freestyle Skiing',noc:'NOR'}])?.qid,'Q262950');

// Three publisher-issued golf interview embeds; no general Podbean URL relaxation.
for(const [id,qid,slug,embed,source] of [["140674","Q34703749","nelly-korda-leave-it-in-the-locker-room","https://www.podbean.com/player-v2/?from=embed&i=efscj-fb67bd-pb&square=1&share=1&download=1&fonts=Arial&skin=1&font-color=auto&rtl=0&logo_link=episode_page&btn-skin=7&size=300","Leave It In The Locker Room · Podbean"],["140619","Q27306341","xander-schauffele-drop-zone","https://www.podbean.com/player-v2/?from=embed&i=fbfu7-17a9b0f-pb&square=1&share=1&download=1&fonts=Arial&skin=1&font-color=&rtl=0&logo_link=&btn-skin=7&size=300","Drop Zone – GOLF Podcast · Podbean"],["64576","Q654877","matt-kuchar-golfs-next-gen","https://www.podbean.com/player-v2/?from=embed&i=4kp5h-1b58b25-pb&square=1&share=1&download=0&fonts=Trebuchet%20MS&skin=f6f6f6&font-color=000000&rtl=0&logo_link=episode_page&btn-skin=c73a3a&size=300","Golf’s Next GEN · AJGA · Podbean"]]) {
 const p=verifiedTopProfile([{id,sport:'Golf',noc:'USA'}]);assert.equal(p?.qid,qid);
 assert.equal(verifiedTopProfile([{id,sport:'Golf',noc:'NZL'}]),null);
 assert.equal(verifiedTopProfile([{id,sport:'Tennis',noc:'USA'}]),null);
 const item=profileInterview(qid);assert.equal(item.id,slug);assert.equal(item.embed,embed);assert.equal(item.source,source);assert.equal(item.language,'Engelska');
 assert(validPodbeanEmbed(embed));assert(validAudioEmbed(embed));assert(!validAcastEmbed(embed));
 assert.equal(listProfileInterviews().filter(x=>x.qid===qid||x.id===slug||x.embed===embed).length,1);
 const u=new URL(embed);for(const wrong of [embed.replace('www.podbean.com','evil.example'),embed+'#x',embed+'&x=1',embed.replace(u.searchParams.get('i'),'unknown-episode-pb'),embed.replace('size=300','size=150'),embed.replace('share=1','share=0')]){assert(!validPodbeanEmbed(wrong));assert(!validAudioEmbed(wrong));}
 const controller=new AbortController();const card=mountProfileInterview(new Element('details'),qid,controller.signal);const [button,body]=card.children;
 assert(body.hidden);assert.equal(body.children.length,0);await button.click();assert.equal(body.children[0].src,embed);assert.equal(body.children[0].className,'os-interview-podbean');assert.equal(body.children[1].textContent,source);await button.click();assert(body.hidden);assert.equal(body.children.length,0);await button.click();controller.abort();assert(body.hidden);assert.equal(body.children.length,0);
}
console.log('PASS three golf publisher embeds, exact-only allowlist, identity, lazy mount and cleanup');

// Exact three more original publisher Podbean embeds. No general relaxation.
for (const [id,qid,slug,embed,source,sport,noc] of [["50932","Q1154954","justin-huish-easton-target-archery","https://www.podbean.com/player-v2/?from=embed&i=kddgn-fedb23-pb&square=1&share=1&download=1&fonts=Arial&skin=1&font-color=auto&rtl=0&logo_link=episode_page&btn-skin=7&size=300","Easton Target Archery Podcast · Podbean","Archery","USA"],["8174","Q1369789","jay-barrs-easton-target-archery","https://www.podbean.com/player-v2/?from=embed&i=5wjsr-e8c7f4-pb&square=1&share=1&download=1&fonts=Arial&skin=1&font-color=auto&rtl=0&logo_link=episode_page&btn-skin=7&size=300","Easton Target Archery Podcast · Podbean","Archery","USA"],["141730","Q24689189","bryony-page-supporting-champions","https://www.podbean.com/player-v2/?from=embed&i=i4gbf-16e8811-pb&square=1&share=1&download=1&fonts=Arial&skin=1&font-color=auto&rtl=0&logo_link=episode_page&btn-skin=12&size=300","Supporting Champions · Podbean","Gymnastics","GBR"]]) {
 const p=verifiedTopProfile([{id,sport,noc}]);assert.equal(p?.qid,qid);
 assert.equal(verifiedTopProfile([{id,sport,noc:'JPN'}]),null);
 assert.equal(verifiedTopProfile([{id,sport:'Tennis',noc}]),null);
 const item=profileInterview(qid);assert.equal(item.id,slug);assert.equal(item.embed,embed);assert.equal(item.source,source);assert.equal(item.language,'Engelska');
 assert(validPodbeanEmbed(embed));assert(validAudioEmbed(embed));assert(!validAcastEmbed(embed));
 assert.equal(listProfileInterviews().filter(x=>x.qid===qid||x.id===slug||x.embed===embed).length,1);
 const u=new URL(embed);for(const wrong of [embed.replace('www.podbean.com','evil.example'),embed+'#x',embed+'&x=1',embed.replace(u.searchParams.get('i'),'unknown-episode-pb'),embed.replace('size=300','size=150'),embed.replace('share=1','share=0')]){assert(!validPodbeanEmbed(wrong));assert(!validAudioEmbed(wrong));}
 const controller=new AbortController();const card=mountProfileInterview(new Element('details'),qid,controller.signal);const [button,body]=card.children;
 assert(body.hidden);assert.equal(body.children.length,0);await button.click();assert.equal(body.children[0].src,embed);assert.equal(body.children[0].className,'os-interview-podbean');assert.equal(body.children[1].textContent,source);await button.click();assert(body.hidden);assert.equal(body.children.length,0);await button.click();controller.abort();assert(body.hidden);assert.equal(body.children.length,0);
}
assert.equal(verifiedTopProfile([{id:'90546',canonicalAthleteId:'141730',sport:'Gymnastics',noc:'GBR'}])?.qid,'Q24689189');
console.log('PASS Huish, Barrs and Page original publisher embeds, exact identity and lazy mount/cleanup');

// Four exact original golf podcast interviews. Scope/alias guard retained.
for (const [id,qid,slug,embed,source,noc] of [["140621","Q15913730","ct-pan-golfs-next-gen","https://www.podbean.com/player-v2/?from=embed&i=e5nwi-1b5148b-pb&square=1&share=1&download=0&fonts=Trebuchet%20MS&skin=f6f6f6&font-color=000000&rtl=0&logo_link=episode_page&btn-skin=c73a3a&size=300","Golf’s Next GEN · AJGA · Podbean","TPE"],["140676","Q6707639","lydia-ko-drop-zone-rio-silver","https://www.podbean.com/player-v2/?from=embed&i=ps9ce-e41d9c-pb&square=1&share=1&download=1&fonts=Arial&skin=1&font-color=&rtl=0&logo_link=&btn-skin=7&size=300","Drop Zone – GOLF Podcast · Podbean","NZL"],["140693","Q2690977","inbee-park-drop-zone-rio-gold","https://www.podbean.com/player-v2/?from=embed&i=572ad-e41db6-pb&square=1&share=1&download=1&fonts=Arial&skin=1&font-color=&rtl=0&logo_link=&btn-skin=7&size=300","Drop Zone – GOLF Podcast · Podbean","KOR"],["147121","Q30161386","scottie-scheffler-drop-zone-masters-2022","https://www.podbean.com/player-v2/?from=embed&i=2strv-122885b-pb&square=1&share=1&download=1&fonts=Arial&skin=1&font-color=&rtl=0&logo_link=&btn-skin=7&size=300","Drop Zone – GOLF Podcast · Podbean","USA"]]) {
 const p=verifiedTopProfile([{id,sport:'Golf',noc}]);assert.equal(p?.qid,qid);
 assert.equal(verifiedTopProfile([{id,sport:'Golf',noc:'JPN'}]),null);
 assert.equal(verifiedTopProfile([{id,sport:'Tennis',noc}]),null);
 const item=profileInterview(qid);assert.equal(item.id,slug);assert.equal(item.embed,embed);assert.equal(item.source,source);assert.equal(item.language,'Engelska');
 assert(validPodbeanEmbed(embed));assert(validAudioEmbed(embed));assert(!validAcastEmbed(embed));
 assert.equal(listProfileInterviews().filter(x=>x.qid===qid||x.id===slug||x.embed===embed).length,1);
 const u=new URL(embed);for(const wrong of [embed.replace('www.podbean.com','evil.example'),embed+'#x',embed+'&x=1',embed.replace(u.searchParams.get('i'),'unknown-episode-pb'),embed.replace('size=300','size=150'),embed.replace('share=1','share=0')]){assert(!validPodbeanEmbed(wrong));assert(!validAudioEmbed(wrong));}
 const controller=new AbortController();const card=mountProfileInterview(new Element('details'),qid,controller.signal);const [button,body]=card.children;
 assert(body.hidden);assert.equal(body.children.length,0);await button.click();assert.equal(body.children[0].src,embed);assert.equal(body.children[0].className,'os-interview-podbean');assert.equal(body.children[1].textContent,source);await button.click();assert(body.hidden);assert.equal(body.children.length,0);await button.click();controller.abort();assert(body.hidden);assert.equal(body.children.length,0);
}
for (const [id,canonicalAthleteId,noc,qid] of [['61640','140676','NZL','Q6707639'],['91521','140693','KOR','Q2690977'],['90934','140621','TPE','Q15913730']]) {
 assert.equal(verifiedTopProfile([{id,canonicalAthleteId,sport:'Golf',noc}])?.qid,qid);
 assert.equal(verifiedTopProfile([{id,canonicalAthleteId,sport:'Golf',noc:'JPN'}]),null);
}
console.log('PASS Pan, Ko, Park and Scheffler exact publisher embeds, verified alias, lazy mount and cleanup');

// Two verified original interviews. Exact Libsyn publisher share URL only.
const {validLibsynEmbed,WILLIS_LIBSYN_EMBED}=await import('../public/profile-interviews.mjs');
const media2030=[{"id":"140681","name":"Xiyu Lin","qid":"Q18821588","sport":"Golf","noc":"CHN","birth":"1996-02-25","old":"70003","slug":"xiyu-lin-golfs-next-gen","title":"Xiyu Lin om OS-karriären och vägen fram för unga golfare","en":"Xiyu Lin on her Olympic career and opening doors for young golfers","source":"Golf’s Next GEN · AJGA · Podbean","provider":"podbean","duration":"42 min","embed":"https://www.podbean.com/player-v2/?from=embed&i=7gy8u-1ba57b6-pb&square=1&share=1&download=0&fonts=Trebuchet%20MS&skin=f6f6f6&font-color=000000&rtl=0&logo_link=episode_page&btn-skin=c73a3a&size=300"},{"id":"138231","name":"Nick Willis","qid":"Q9112","sport":"Athletics","noc":"NZL","birth":"1983-04-25","old":"130734","slug":"nick-willis-physical-performance-rio","title":"Nick Willis om OS-bronset på 1 500 meter i Rio 2016","en":"Nick Willis on his Olympic 1500 metres bronze at Rio 2016","source":"The Physical Performance Show · Libsyn","provider":"libsyn","duration":"55 min","embed":"https://html5-player.libsyn.com/embed/episode/id/4919436/height/90/theme/custom/thumbnail/yes/direction/forward/render-playlist/no/custom-color/87A93A/"}];

assert.equal(WILLIS_LIBSYN_EMBED,media2030[1].embed);
assert.equal(listProfileInterviews().filter(p=>validLibsynEmbed(p.embed)).length,29);
for(const wrong of [WILLIS_LIBSYN_EMBED.replace('4919436','1'),WILLIS_LIBSYN_EMBED.replace('height/90','height/180'),WILLIS_LIBSYN_EMBED.replace('html5-player.libsyn.com','evil.example'),WILLIS_LIBSYN_EMBED.replace('https:','http:'),WILLIS_LIBSYN_EMBED+'?x=1',WILLIS_LIBSYN_EMBED+'#x',WILLIS_LIBSYN_EMBED.replace('html5-player.','user@html5-player.'),null]) {assert(!validLibsynEmbed(wrong));assert(!validAudioEmbed(wrong));}
for(const {id,qid,old,sport,noc,birth,slug,source,provider,embed} of media2030){
 const p=verifiedTopProfile([{id,sport,noc}]);assert.equal(p?.qid,qid);assert.equal(p.birth.iso,birth);
 if(old){assert.equal(verifiedTopProfile([{id:old,canonicalAthleteId:id,sport,noc}])?.qid,qid);assert.equal(verifiedTopProfile([{id:old,canonicalAthleteId:id,sport,noc:'JPN'}]),null)}
 assert.equal(verifiedTopProfile([{id,sport,noc:'JPN'}]),null);assert.equal(verifiedTopProfile([{id,sport:'Tennis',noc}]),null);
 const item=profileInterview(qid);assert.equal(item.id,slug);assert.equal(item.embed,embed);assert.equal(item.source,source);assert.equal(item.language,'Engelska');
 assert(validAudioEmbed(embed));assert.equal(validPodbeanEmbed(embed),provider==='podbean');assert.equal(validAcastEmbed(embed),provider==='acast');assert.equal(validLibsynEmbed(embed),provider==='libsyn');
 assert.equal(listProfileInterviews().filter(x=>x.qid===qid||x.id===slug||x.embed===embed).length,1);
 const controller=new AbortController();const card=mountProfileInterview(new Element('details'),qid,controller.signal);const [button,body]=card.children;
 assert(body.hidden);assert.equal(body.children.length,0);await button.click();assert.equal(body.children[0].src,embed);if(provider!=='acast')assert.equal(body.children[0].className,'os-interview-'+provider);assert.equal(body.children[1].textContent,source);await button.click();assert(body.hidden);assert.equal(body.children.length,0);await button.click();controller.abort();assert(body.hidden);assert.equal(body.children.length,0);
}
console.log('PASS Lin and Willis original embeds, identity scope, exact Libsyn URL, lazy open/close/abort');

// Official Talks at Google Libsyn embed, exact issuer-provided URL.
const {JOYNER_KERSEE_LIBSYN_EMBED}=await import('../public/profile-interviews.mjs');
const media2100={"id":"56085","name":"Jackie Joyner-Kersee","qid":"Q209390","sport":"Athletics","noc":"USA","birth":"1962-03-03","slug":"jackie-joyner-kersee-talks-at-google","title":"Jackie Joyner-Kersee om sin OS-karriär och livet efter friidrotten","en":"Jackie Joyner-Kersee on her Olympic career and life after athletics","source":"Talks at Google · Libsyn","provider":"libsyn","duration":"1 tim 2 min","embed":"https://html5-player.libsyn.com/embed/episode/id/20624825/height/90/theme/custom/thumbnail/yes/direction/forward/render-playlist/no/custom-color/f8f9fa/"};

assert.equal(JOYNER_KERSEE_LIBSYN_EMBED,media2100.embed);
for(const wrong of [JOYNER_KERSEE_LIBSYN_EMBED.replace('20624825','1'),JOYNER_KERSEE_LIBSYN_EMBED.replace('height/90','height/180'),JOYNER_KERSEE_LIBSYN_EMBED.replace('f8f9fa','555555'),JOYNER_KERSEE_LIBSYN_EMBED.replace('html5-player.libsyn.com','evil.example'),JOYNER_KERSEE_LIBSYN_EMBED+'?x=1',JOYNER_KERSEE_LIBSYN_EMBED+'#x',null]) {assert(!validLibsynEmbed(wrong));assert(!validAudioEmbed(wrong));}
{
 const {id,qid,sport,noc,birth,slug,source,provider,embed}=media2100;
 const p=verifiedTopProfile([{id,sport,noc}]);assert.equal(p?.qid,qid);assert.equal(p.birth.iso,birth);
 assert.equal(verifiedTopProfile([{id,sport,noc:'JPN'}]),null);assert.equal(verifiedTopProfile([{id,sport:'Tennis',noc}]),null);
 const item=profileInterview(qid);assert.equal(item.id,slug);assert.equal(item.embed,embed);assert.equal(item.source,source);assert.equal(item.language,'Engelska');
 assert(validAudioEmbed(embed));assert(validLibsynEmbed(embed));assert(!validPodbeanEmbed(embed));assert(!validAcastEmbed(embed));
 assert.equal(listProfileInterviews().filter(x=>x.qid===qid||x.id===slug||x.embed===embed).length,1);
 const controller=new AbortController();const card=mountProfileInterview(new Element('details'),qid,controller.signal);const [button,body]=card.children;
 assert(body.hidden);assert.equal(body.children.length,0);await button.click();assert.equal(body.children[0].src,embed);assert.equal(body.children[0].className,'os-interview-libsyn');assert.equal(body.children[1].textContent,source);await button.click();assert(body.hidden);assert.equal(body.children.length,0);await button.click();controller.abort();assert(body.hidden);assert.equal(body.children.length,0);
}
console.log('PASS Jackie Joyner-Kersee exact original embed, identity and lazy open/close/abort');

// Torsbytalks: source-reviewed exact episode and canonical biathlon profile.
const media2130={"id":"71016","name":"Mikael Löfgren","qid":"Q1386629","sport":"Biathlon","noc":"SWE","birth":"1969-09-02","slug":"mikael-lofgren-torsbytalks","title":"Mikael Löfgren om skidskyttekarriären och OS i Albertville","en":"Mikael Löfgren on his biathlon career and the Albertville Olympics","source":"Torsbytalks · Podbean","provider":"podbean","duration":"46 min","embed":"https://www.podbean.com/player-v2/?from=embed&i=izpyh-f0b6b3-pb&square=1&share=1&download=1&fonts=Arial&skin=1&font-color=auto&rtl=0&logo_link=episode_page&btn-skin=7&size=300"};

{
 const {id,qid,sport,noc,birth,slug,source,embed}=media2130;
 const p=verifiedTopProfile([{id,sport,noc}]);assert.equal(p?.qid,qid);assert.equal(p.birth.iso,birth);
 assert.equal(verifiedTopProfile([{id,sport,noc:'NOR'}]),null);assert.equal(verifiedTopProfile([{id,sport:'Tennis',noc}]),null);
 const item=profileInterview(qid);assert.equal(item.id,slug);assert.equal(item.embed,embed);assert.equal(item.source,source);assert.equal(item.language,'Svenska');
 assert(validAudioEmbed(embed));assert(validPodbeanEmbed(embed));assert(!validAcastEmbed(embed));assert(!validLibsynEmbed(embed));
 for(const wrong of [embed.replace('izpyh-f0b6b3-pb','other'),embed.replace('square=1','square=0'),embed.replace('size=300','size=150'),embed+'#x'])assert(!validAudioEmbed(wrong));
 assert.equal(listProfileInterviews().filter(x=>x.qid===qid||x.id===slug||x.embed===embed).length,1);
 const controller=new AbortController();const card=mountProfileInterview(new Element('details'),qid,controller.signal);const [button,body]=card.children;
 assert(body.hidden);assert.equal(body.children.length,0);await button.click();assert.equal(body.children[0].src,embed);assert.equal(body.children[0].className,'os-interview-podbean');assert.equal(body.children[1].textContent,source);await button.click();assert(body.hidden);assert.equal(body.children.length,0);await button.click();controller.abort();assert(body.hidden);assert.equal(body.children.length,0);
}
console.log('PASS Mikael Löfgren exact original embed, identity and lazy open/close/abort');

// Shaun White and Petra Kvitová: exact publisher episodes and canonical verified aliases.
const {KVITOVA_LIBSYN_EMBED}=await import('../public/profile-interviews.mjs');
const media2200=[{"id":"136786","old":"130018","name":"Shaun White","qid":"Q288656","sport":"Snowboarding","noc":"USA","birth":"1986-09-03","slug":"shaun-white-agrr-olympic-career","title":"Shaun White om OS-karriären och livet efter snowboard","en":"Shaun White on his Olympic career and life after competitive snowboarding","source":"AGRR Magazine Podcast · Podbean","provider":"podbean","duration":"32 min","embed":"https://www.podbean.com/player-v2/?from=embed&i=28k5p-148f47f-pb&square=1&share=1&download=1&fonts=Arial&skin=1&font-color=auto&rtl=0&logo_link=episode_page&btn-skin=c73a3a&size=300"},{"id":"141101","old":"65461","name":"Petra Kvitová","qid":"Q30812","sport":"Tennis","noc":"CZE","birth":"1990-03-08","slug":"petra-kvitova-wta-miami-2023","title":"Petra Kvitová om sin 30:e WTA-titel i Miami 2023","en":"Petra Kvitová on her 30th WTA title in Miami in 2023","source":"WTA Insider Podcast · Libsyn","provider":"libsyn","duration":"11 min","embed":"https://html5-player.libsyn.com/embed/episode/id/26418423/height/90/theme/custom/thumbnail/yes/direction/forward/render-playlist/no/custom-color/000000/"}];

assert.equal(KVITOVA_LIBSYN_EMBED,media2200[1].embed);
for(const wrong of [KVITOVA_LIBSYN_EMBED.replace('26418423','1'),KVITOVA_LIBSYN_EMBED.replace('height/90','height/180'),KVITOVA_LIBSYN_EMBED.replace('000000','ffffff'),KVITOVA_LIBSYN_EMBED+'?x=1',KVITOVA_LIBSYN_EMBED+'#x'])assert(!validAudioEmbed(wrong));
for (const {id,old,qid,sport,noc,birth,slug,source,provider,embed} of media2200){
 const p=verifiedTopProfile([{id,sport,noc}]);assert.equal(p?.qid,qid);assert.equal(p.birth.iso,birth);
 assert.equal(verifiedTopProfile([{id:old,canonicalAthleteId:id,sport,noc}])?.qid,qid);
 assert.equal(verifiedTopProfile([{id:old,canonicalAthleteId:id,sport,noc:'JPN'}]),null);
 assert.equal(verifiedTopProfile([{id,sport,noc:'JPN'}]),null);assert.equal(verifiedTopProfile([{id,sport:'Swimming',noc}]),null);
 const item=profileInterview(qid);assert.equal(item.id,slug);assert.equal(item.embed,embed);assert.equal(item.source,source);assert.equal(item.language,'Engelska');
 assert(validAudioEmbed(embed));assert.equal(validPodbeanEmbed(embed),provider==='podbean');assert.equal(validLibsynEmbed(embed),provider==='libsyn');assert(!validAcastEmbed(embed));
 assert.equal(listProfileInterviews().filter(x=>x.qid===qid||x.id===slug||x.embed===embed).length,1);
 const controller=new AbortController();const card=mountProfileInterview(new Element('details'),qid,controller.signal);const [button,body]=card.children;
 assert(body.hidden);assert.equal(body.children.length,0);await button.click();assert.equal(body.children[0].src,embed);assert.equal(body.children[0].className,'os-interview-'+provider);assert.equal(body.children[1].textContent,source);await button.click();assert(body.hidden);assert.equal(body.children.length,0);await button.click();controller.abort();assert(body.hidden);assert.equal(body.children.length,0);
}
console.log('PASS Shaun White and Petra Kvitová exact original embeds, identity and lazy open/close/abort');

// Two exact figure skating originals, counted once each.
const {CHOCK_BATES_LIBSYN_EMBED}=await import('../public/profile-interviews.mjs');
const media2230=[{"id":"157286","old":"81017","name":"Scott Moir","qid":"Q440940","sport":"Figure Skating","noc":"CAN","birth":"1987-09-02","slug":"scott-moir-skate-ontario","title":"Scott Moir om sin OS-karriär och samarbetet med Tessa Virtue","en":"Scott Moir on his Olympic career and partnership with Tessa Virtue","source":"Let’s Talk About It · Skate Ontario · Podbean","provider":"podbean","duration":"58 min","embed":"https://www.podbean.com/player-v2/?from=embed&i=t5q9f-1a3ecac-pb&square=1&share=1&download=1&fonts=Arial&skin=1&font-color=auto&rtl=0&logo_link=episode_page&btn-skin=7&size=300"},{"id":"135875","old":"20947","name":"Madison Chock","qid":"Q457792","sport":"Figure Skating","noc":"USA","birth":"1992-07-02","slug":"chock-bates-beijing-2022-antidoping-2023","title":"Madison Chock och Evan Bates om väntan på lagmedaljerna från Peking-OS (2023)","en":"Madison Chock and Evan Bates on the wait for their Beijing Olympic team medals (2023)","source":"The Anti-Doping Podcast · Partnership for Clean Competition · Libsyn","provider":"libsyn","duration":"49 min","embed":"https://html5-player.libsyn.com/embed/episode/id/27174051/height/90/theme/custom/thumbnail/yes/direction/forward/render-playlist/no/custom-color/000000/"}];

assert.equal(CHOCK_BATES_LIBSYN_EMBED,media2230[1].embed);
for(const wrong of [CHOCK_BATES_LIBSYN_EMBED.replace('27174051','1'),CHOCK_BATES_LIBSYN_EMBED.replace('height/90','height/180'),CHOCK_BATES_LIBSYN_EMBED.replace('000000','ffffff'),CHOCK_BATES_LIBSYN_EMBED+'?x=1',CHOCK_BATES_LIBSYN_EMBED+'#x'])assert(!validAudioEmbed(wrong));
const bates=verifiedTopProfile([{id:'8553',sport:'Figure Skating',noc:'USA'}]);assert.equal(bates.qid,'Q2470854');assert.equal(bates.birth.iso,'1989-02-23');assert(!profileInterview(bates.qid));
for (const {id,old,qid,sport,noc,birth,slug,source,provider,embed} of media2230){
 const p=verifiedTopProfile([{id,sport,noc}]);assert.equal(p?.qid,qid);assert.equal(p.birth.iso,birth);
 assert.equal(verifiedTopProfile([{id:old,canonicalAthleteId:id,sport,noc}])?.qid,qid);
 assert.equal(verifiedTopProfile([{id:old,canonicalAthleteId:id,sport,noc:'JPN'}]),null);
 assert.equal(verifiedTopProfile([{id,sport,noc:'JPN'}]),null);assert.equal(verifiedTopProfile([{id,sport:'Swimming',noc}]),null);
 const item=profileInterview(qid);assert.equal(item.id,slug);assert.equal(item.embed,embed);assert.equal(item.source,source);assert.equal(item.language,'Engelska');
 assert(validAudioEmbed(embed));assert.equal(validPodbeanEmbed(embed),provider==='podbean');assert.equal(validLibsynEmbed(embed),provider==='libsyn');assert(!validAcastEmbed(embed));
 assert.equal(listProfileInterviews().filter(x=>x.qid===qid||x.id===slug||x.embed===embed).length,1);
 const controller=new AbortController();const card=mountProfileInterview(new Element('details'),qid,controller.signal);const [button,body]=card.children;
 assert(body.hidden);assert.equal(body.children.length,0);await button.click();assert.equal(body.children[0].src,embed);assert.equal(body.children[0].className,'os-interview-'+provider);assert.equal(body.children[1].textContent,source);await button.click();assert(body.hidden);assert.equal(body.children.length,0);await button.click();controller.abort();assert(body.hidden);assert.equal(body.children.length,0);
}
console.log('PASS Scott Moir and Madison Chock/Evan Bates exact original embeds, identity and lazy open/close/abort');

// Heather Moyse and Greg Barton: exact original sharing URLs and strict provider allowlists.
const {MOYSE_LIBSYN_EMBED,BARTON_POWERPRESS_EMBED,validPowerpressEmbed}=await import('../public/profile-interviews.mjs');
const media2300=[{"id":"82726","name":"Heather Moyse","qid":"Q289780","sport":"Bobsleigh","noc":"CAN","birth":"1978-07-23","slug":"heather-moyse-peak-performance-life","title":"Heather Moyse om vägen till fyra OS och drivkraften bakom guldmedaljerna","en":"Heather Moyse on her journey to four Olympics and the mindset behind her gold medals","source":"Peak Performance Life Podcast · Libsyn","duration":"54 min","provider":"libsyn","embed":"https://html5-player.libsyn.com/embed/episode/id/41659440/height/90/theme/custom/thumbnail/no/direction/backward/render-playlist/no/custom-color/7f7769/"},{"id":"8330","name":"Greg Barton","qid":"Q3116184","sport":"Canoeing","noc":"USA","birth":"1959-12-02","slug":"greg-barton-peak-paddle-performance","title":"Greg Barton om sina OS-guld och utvecklingen av tävlingskajaker","en":"Greg Barton on his Olympic gold medals and the evolution of racing kayaks","source":"Peak Paddle Performance Podcast · TC Surfski","duration":"1 tim 51 min","provider":"powerpress","embed":"https://tcsurfski.com/?powerpress_embed=2575-podcast&powerpress_player=mediaelement-audio"}];

assert.equal(MOYSE_LIBSYN_EMBED,media2300[0].embed);assert.equal(BARTON_POWERPRESS_EMBED,media2300[1].embed);
for(const wrong of [MOYSE_LIBSYN_EMBED.replace('41659440','1'),MOYSE_LIBSYN_EMBED.replace('height/90','height/180'),MOYSE_LIBSYN_EMBED.replace('thumbnail/no','thumbnail/yes'),MOYSE_LIBSYN_EMBED+'?x=1',MOYSE_LIBSYN_EMBED+'#x',BARTON_POWERPRESS_EMBED.replace('2575','1'),BARTON_POWERPRESS_EMBED.replace('tcsurfski.com','evil.example'),BARTON_POWERPRESS_EMBED.replace('https:','http:'),BARTON_POWERPRESS_EMBED+'#x',BARTON_POWERPRESS_EMBED+'&x=1'])assert(!validAudioEmbed(wrong));
assert.equal(listProfileInterviews().filter(p=>validPowerpressEmbed(p.embed)).length,1);
for (const {id,qid,sport,noc,birth,slug,source,provider,embed} of media2300){
 const p=verifiedTopProfile([{id,sport,noc}]);assert.equal(p?.qid,qid);assert.equal(p.birth.iso,birth);
 assert.equal(verifiedTopProfile([{id,sport,noc:'JPN'}]),null);assert.equal(verifiedTopProfile([{id,sport:'Swimming',noc}]),null);
 const item=profileInterview(qid);assert.equal(item.id,slug);assert.equal(item.embed,embed);assert.equal(item.source,source);assert.equal(item.language,'Engelska');
 assert(validAudioEmbed(embed));assert(!validPodbeanEmbed(embed));assert.equal(validLibsynEmbed(embed),provider==='libsyn');assert.equal(validPowerpressEmbed(embed),provider==='powerpress');assert(!validAcastEmbed(embed));
 assert.equal(listProfileInterviews().filter(x=>x.qid===qid||x.id===slug||x.embed===embed).length,1);
 const controller=new AbortController();const card=mountProfileInterview(new Element('details'),qid,controller.signal);const [button,body]=card.children;
 assert(body.hidden);assert.equal(body.children.length,0);await button.click();assert.equal(body.children[0].src,embed);assert.equal(body.children[0].className,'os-interview-'+provider);assert.equal(body.children[1].textContent,source);await button.click();assert(body.hidden);assert.equal(body.children.length,0);await button.click();controller.abort();assert(body.hidden);assert.equal(body.children.length,0);
}
console.log('PASS Heather Moyse and Greg Barton exact original embeds, identity and lazy open/close/abort');

// Two original Nordic sailing interviews: exact distinct careers and source embeds.
const media2330=[{"id":"71267","name":"Fredrik Lööf","qid":"Q3542729","sport":"Sailing","noc":"SWE","birth":"1969-12-13","slug":"fredrik-loof-seilmagasinet","title":"Fredrik Lööf om livet efter OS-guldet och att stötta unga seglare","en":"Fredrik Lööf on life after Olympic gold and supporting young sailors","source":"SEILmagasinet Podcast med Mikkel Thommessen · Acast","language":"Svenska/norska","duration":"20 min","embed":"https://embed.acast.com/5fc4911ab7f5454ffe663e0a/62d1279518f3d2001296ee0e"},{"id":"72290","name":"Peder Lunde, Jr.","qid":"Q352657","sport":"Sailing","noc":"NOR","birth":"1942-02-09","slug":"peder-lunde-jr-seilmagasinet","title":"Peder Lunde jr. om OS-medaljerna och livet som seglare","en":"Peder Lunde Jr. on his Olympic medals and a lifetime of sailing","source":"SEILmagasinet Podcast med Mikkel Thommessen · Acast","language":"Norska","duration":"27 min","embed":"https://embed.acast.com/5fc4911ab7f5454ffe663e0a/663e85d1cede820013224064"}];

assert.equal(verifiedTopProfile([{id:'72291',sport:'Sailing',noc:'NOR'}])?.qid,'Q352649');assert(!profileInterview('Q352649'));
for (const {id,qid,sport,noc,birth,slug,source,language,embed} of media2330){
 const p=verifiedTopProfile([{id,sport,noc}]);assert.equal(p?.qid,qid);assert.equal(p.birth.iso,birth);
 assert.equal(verifiedTopProfile([{id,sport,noc:'JPN'}]),null);assert.equal(verifiedTopProfile([{id,sport:'Swimming',noc}]),null);
 const item=profileInterview(qid);assert.equal(item.id,slug);assert.equal(item.embed,embed);assert.equal(item.source,source);assert.equal(item.language,language);
 assert(validAudioEmbed(embed));assert(validAcastEmbed(embed));assert(!validPodbeanEmbed(embed));assert(!validLibsynEmbed(embed));assert(!validPowerpressEmbed(embed));
 assert.equal(listProfileInterviews().filter(x=>x.qid===qid||x.id===slug||x.embed===embed).length,1);
 const controller=new AbortController();const card=mountProfileInterview(new Element('details'),qid,controller.signal);const [button,body]=card.children;
 assert(body.hidden);assert.equal(body.children.length,0);await button.click();assert.equal(body.children[0].src,embed);assert.equal(body.children[1].textContent,source);await button.click();assert(body.hidden);assert.equal(body.children.length,0);await button.click();controller.abort();assert(body.hidden);assert.equal(body.children.length,0);
}
console.log('PASS Lööf/Lunde Jr. exact Acast original embeds, identity and lazy open/close/abort');

// Publisher-original Miller and Van Moorsel interviews, exact career scope.
const media0000=[{"id":"79875","name":"Bode Miller","qid":"Q2129","sport":"Alpine Skiing","noc":"USA","birth":"1977-10-12","slug":"bode-miller-thirty-minute-mentors","title":"Bode Miller om sin alpina karriär och att prestera under press","en":"Bode Miller on his alpine skiing career and performing under pressure","source":"Thirty Minute Mentors · Adam Mendler · Libsyn","language":"Engelska","duration":"30 min","provider":"libsyn","embed":"https://html5-player.libsyn.com/embed/episode/id/18419705/height/90/theme/custom/thumbnail/yes/direction/forward/render-playlist/no/custom-color/000000/"},{"id":"134980","name":"Leontien van Moorsel","qid":"Q234158","sport":"Cycling","noc":"NED","birth":"1970-03-22","slug":"leontien-van-moorsel-inspiratie","title":"Leontien van Moorsel om cykelkarriären, återhämtning och livet efter elitidrotten","en":"Leontien van Moorsel on her cycling career, recovery and life after elite sport","source":"Inspiratie uit het zwarte gat · Acast","language":"Nederländska","duration":"36 min","provider":"acast","embed":"https://embed.acast.com/68de67adcedc54691eb89677/69020f86fc950e90d2a22b71"}];

const {MILLER_LIBSYN_EMBED}=await import('../public/profile-interviews.mjs');
assert.equal(MILLER_LIBSYN_EMBED,media0000[0].embed);
assert(!validLibsynEmbed(MILLER_LIBSYN_EMBED.replace('18419705','1')));
for (const {id,qid,sport,noc,birth,slug,source,language,embed,provider} of media0000){
 const p=verifiedTopProfile([{id,sport,noc}]);assert.equal(p?.qid,qid);assert.equal(p.birth.iso,birth);
 assert.equal(verifiedTopProfile([{id,sport,noc:'JPN'}]),null);assert.equal(verifiedTopProfile([{id,sport:'Swimming',noc}]),null);
 const item=profileInterview(qid);assert.equal(item.id,slug);assert.equal(item.embed,embed);assert.equal(item.source,source);assert.equal(item.language,language);
 assert(validAudioEmbed(embed));assert(!validPodbeanEmbed(embed));assert.equal(validLibsynEmbed(embed),provider==='libsyn');assert.equal(validAcastEmbed(embed),provider==='acast');assert(!validPowerpressEmbed(embed));
 assert.equal(listProfileInterviews().filter(x=>x.qid===qid||x.id===slug||x.embed===embed).length,1);
 const controller=new AbortController();const card=mountProfileInterview(new Element('details'),qid,controller.signal);const [button,body]=card.children;
 assert(body.hidden);assert.equal(body.children.length,0);await button.click();assert.equal(body.children[0].src,embed);if(provider==='libsyn')assert.equal(body.children[0].className,'os-interview-libsyn');assert.equal(body.children[1].textContent,source);await button.click();assert(body.hidden);assert.equal(body.children.length,0);await button.click();controller.abort();assert(body.hidden);assert.equal(body.children.length,0);
}
console.log('PASS Miller/Van Moorsel exact original embeds, identity and lazy open/close/abort');

// Publisher-original Kaggestad and Obiri interviews, exact career scope.
const media0030=[{"id":"56639","name":"Mads Kaggestad","qid":"Q938893","sport":"Cycling","noc":"NOR","birth":"1977-02-22","slug":"mads-kaggestad-ella-gjomle-antidoping","title":"Mads Kaggestad och Ella Gjømle Berg om utövarperspektivet på antidopning","en":"Mads Kaggestad and Ella Gjømle Berg on athletes’ perspectives on anti-doping","source":"Antidoping Norge · Antidoping-podden · Acast","language":"Norska","duration":"19 min","provider":"acast","embed":"https://embed.acast.com/5ece4e1d6bdd224ca43e7d36/64a7ee4ec632c000126edb33","members":["56639"]},{"id":"139033","name":"Hellen Obiri","qid":"Q438827","sport":"Athletics","noc":"KEN","birth":"1989-12-13","slug":"hellen-obiri-ali-on-the-run-boston","title":"Hellen Obiri, Conner Mantz och Dakotah Popehn inför Boston Marathon 2025","en":"Hellen Obiri, Conner Mantz and Dakotah Popehn ahead of the 2025 Boston Marathon","source":"Ali on the Run Show · Libsyn","language":"Engelska","duration":"48 min","provider":"libsyn","embed":"https://html5-player.libsyn.com/embed/episode/id/36300550/height/90/theme/custom/thumbnail/yes/direction/forward/render-playlist/no/custom-color/000000/","members":["139033","87792"]}];

const {OBIRI_LIBSYN_EMBED}=await import('../public/profile-interviews.mjs');
assert.equal(OBIRI_LIBSYN_EMBED,media0030[1].embed);
assert(!validLibsynEmbed(OBIRI_LIBSYN_EMBED.replace('36300550','1')));
for (const {id,qid,sport,noc,birth,slug,source,language,embed,provider} of media0030){
 const p=verifiedTopProfile([{id,sport,noc}]);assert.equal(p?.qid,qid);assert.equal(p.birth.iso,birth);
 assert.equal(verifiedTopProfile([{id,sport,noc:'JPN'}]),null);assert.equal(verifiedTopProfile([{id,sport:'Swimming',noc}]),null);
 const item=profileInterview(qid);assert.equal(item.id,slug);assert.equal(item.embed,embed);assert.equal(item.source,source);assert.equal(item.language,language);
 assert(validAudioEmbed(embed));assert(!validPodbeanEmbed(embed));assert.equal(validLibsynEmbed(embed),provider==='libsyn');assert.equal(validAcastEmbed(embed),provider==='acast');assert(!validPowerpressEmbed(embed));
 assert.equal(listProfileInterviews().filter(x=>x.qid===qid||x.id===slug||x.embed===embed).length,1);
 const controller=new AbortController();const card=mountProfileInterview(new Element('details'),qid,controller.signal);const [button,body]=card.children;
 assert(body.hidden);assert.equal(body.children.length,0);await button.click();assert.equal(body.children[0].src,embed);if(provider==='libsyn')assert.equal(body.children[0].className,'os-interview-libsyn');assert.equal(body.children[1].textContent,source);await button.click();assert(body.hidden);assert.equal(body.children.length,0);await button.click();controller.abort();assert(body.hidden);assert.equal(body.children.length,0);
}
console.log('PASS Kaggestad/Obiri original embeds, identity and lazy open/close/abort');

// Publisher-original Silivaș and Baugé interviews, exact career scope.
const media0100=[{"id":"110459","name":"Daniela Silivaș","qid":"Q237283","sport":"Gymnastics","noc":"ROU","birth":"1972-05-09","slug":"daniela-silivas-dance-dad-la28","title":"Daniela Silivaș om gymnastiken, Seoul 1988 och vägen till OS-gulden","en":"Daniela Silivaș on gymnastics, Seoul 1988 and the road to Olympic gold","source":"Dance Dad with John Corella · Podbean","language":"Engelska","duration":"55 min","provider":"podbean","embed":"https://www.podbean.com/player-v2/?from=embed&i=esfxn-1b220dc-pb&square=1&share=1&download=1&fonts=Arial&skin=1&font-color=auto&rtl=0&logo_link=episode_page&btn-skin=7&size=300"},{"id":"8729","name":"Grégory Baugé","qid":"Q553634","sport":"Cycling","noc":"FRA","birth":"1985-01-31","slug":"gregory-bauge-glad-one","title":"Grégory Baugé om bancyklingen och övergången från medaljör till tränare","en":"Grégory Baugé on track cycling and his transition from medallist to coach","source":"The GLAD ONE Podcast · Acast","language":"Franska","duration":"1 tim 7 min","provider":"acast","embed":"https://embed.acast.com/64ca6f7806bb6f0011901426/66242ff809a932001210af8c"}];

assert(!validAudioEmbed(media0100[0].embed.replace('esfxn-1b220dc-pb','not-reviewed')));
for (const {id,qid,sport,noc,birth,slug,source,language,embed,provider} of media0100){
 const p=verifiedTopProfile([{id,sport,noc}]);assert.equal(p?.qid,qid);assert.equal(p.birth.iso,birth);
 assert.equal(verifiedTopProfile([{id,sport,noc:'JPN'}]),null);assert.equal(verifiedTopProfile([{id,sport:'Swimming',noc}]),null);
 const item=profileInterview(qid);assert.equal(item.id,slug);assert.equal(item.embed,embed);assert.equal(item.source,source);assert.equal(item.language,language);
 assert(validAudioEmbed(embed));assert.equal(validPodbeanEmbed(embed),provider==='podbean');assert(!validLibsynEmbed(embed));assert.equal(validAcastEmbed(embed),provider==='acast');assert(!validPowerpressEmbed(embed));
 assert.equal(listProfileInterviews().filter(x=>x.qid===qid||x.id===slug||x.embed===embed).length,1);
 const controller=new AbortController();const card=mountProfileInterview(new Element('details'),qid,controller.signal);const [button,body]=card.children;
 assert(body.hidden);assert.equal(body.children.length,0);await button.click();assert.equal(body.children[0].src,embed);if(provider==='podbean')assert.equal(body.children[0].className,'os-interview-podbean');assert.equal(body.children[1].textContent,source);await button.click();assert(body.hidden);assert.equal(body.children.length,0);await button.click();controller.abort();assert(body.hidden);assert.equal(body.children.length,0);
}
console.log('PASS Silivaș/Baugé original embeds, identity and lazy open/close/abort');

// Publisher-original two distinct US ski mountaineering episodes.
const media0130=[{"id":"149114","name":"Anna Gibson","qid":"Q136384620","sport":"Ski Mountaineering","noc":"USA","birth":"1999-05-07","slug":"anna-gibson-cam-smith-freetrail-olympic","title":"Anna Gibson och Cam Smith inför skidalpinismens OS-debut 2026","en":"Anna Gibson and Cam Smith ahead of ski mountaineering’s Olympic debut in 2026","source":"The Freetrail Podcast · Dylan Bowman · Libsyn","language":"Engelska","duration":"1 tim 13 min","provider":"libsyn","embed":"https://html5-player.libsyn.com/embed/episode/id/39998740/height/90/theme/custom/thumbnail/yes/direction/forward/render-playlist/no/custom-color/000000/"},{"id":"149099","name":"Cam Smith","qid":"Q137714385","sport":"Ski Mountaineering","noc":"USA","birth":"1995-09-18","slug":"cam-smith-freetrail-mountain","title":"Cam Smith om sin väg in i skidalpinism och bergslöpning","en":"Cam Smith on his path into ski mountaineering and mountain running","source":"The Freetrail Podcast · Dylan Bowman · Libsyn","language":"Engelska","duration":"1 tim 17 min","provider":"libsyn","embed":"https://html5-player.libsyn.com/embed/episode/id/22132562/height/90/theme/custom/thumbnail/yes/direction/forward/render-playlist/no/custom-color/000000/"}];

const {GIBSON_SMITH_LIBSYN_EMBED,CAM_SMITH_LIBSYN_EMBED}=await import('../public/profile-interviews.mjs');
assert.equal(GIBSON_SMITH_LIBSYN_EMBED,media0130[0].embed);assert.equal(CAM_SMITH_LIBSYN_EMBED,media0130[1].embed);
for(const wrong of [GIBSON_SMITH_LIBSYN_EMBED.replace('39998740','1'),CAM_SMITH_LIBSYN_EMBED.replace('22132562','1'),CAM_SMITH_LIBSYN_EMBED+'?x=1'])assert(!validAudioEmbed(wrong));
for (const {id,qid,sport,noc,birth,slug,source,language,embed,provider} of media0130){
 const p=verifiedTopProfile([{id,sport,noc}]);assert.equal(p?.qid,qid);assert.equal(p.birth.iso,birth);
 assert.equal(verifiedTopProfile([{id,sport,noc:'JPN'}]),null);assert.equal(verifiedTopProfile([{id,sport:'Swimming',noc}]),null);
 const item=profileInterview(qid);assert.equal(item.id,slug);assert.equal(item.embed,embed);assert.equal(item.source,source);assert.equal(item.language,language);
 assert(validAudioEmbed(embed));assert(!validPodbeanEmbed(embed));assert(validLibsynEmbed(embed));assert(!validAcastEmbed(embed));assert(!validPowerpressEmbed(embed));
 assert.equal(listProfileInterviews().filter(x=>x.qid===qid||x.id===slug||x.embed===embed).length,1);
 const controller=new AbortController();const card=mountProfileInterview(new Element('details'),qid,controller.signal);const [button,body]=card.children;
 assert(body.hidden);assert.equal(body.children.length,0);await button.click();assert.equal(body.children[0].src,embed);assert.equal(body.children[0].className,'os-interview-libsyn');assert.equal(body.children[1].textContent,source);await button.click();assert(body.hidden);assert.equal(body.children.length,0);await button.click();controller.abort();assert(body.hidden);assert.equal(body.children.length,0);
}
console.log('PASS Gibson/Smith distinct original embeds, identity and lazy open/close/abort');

// Publisher-original French moguls and Canadian ski cross interviews.
const media0200=[{"id":"65818","name":"Perrine Laffont","qid":"Q15712845","sport":"Freestyle Skiing","noc":"FRA","birth":"1998-10-28","slug":"perrine-laffont-extraterrien","title":"Perrine Laffont om puckelpist, laganda och ambitioner","en":"Perrine Laffont on moguls, teamwork and ambition","source":"Extraterrien – Sport · Acast","language":"Franska","duration":"56 min","provider":"acast","embed":"https://embed.acast.com/85b0db36-e94b-4f90-a1ef-6d5919e60498/e6303f0d-f335-441e-b705-1498771a4dde"},{"id":"119937","name":"Marielle Thompson","qid":"Q514175","sport":"Freestyle Skiing","noc":"CAN","birth":"1992-06-15","slug":"marielle-thompson-low-pressure","title":"Marielle Thompson om skicross och det kanadensiska landslagets framgångar","en":"Marielle Thompson on ski cross and the Canadian national team’s success","source":"Low Pressure Podcast · Libsyn","language":"Engelska","duration":"1 tim 33 min","provider":"libsyn","embed":"https://html5-player.libsyn.com/embed/episode/id/30979823/height/90/theme/custom/thumbnail/no/direction/backward/render-playlist/no/custom-color/3f5e5e/"}];

const {THOMPSON_LIBSYN_EMBED}=await import('../public/profile-interviews.mjs');
assert.equal(THOMPSON_LIBSYN_EMBED,media0200[1].embed);
for(const wrong of [THOMPSON_LIBSYN_EMBED.replace('30979823','1'),THOMPSON_LIBSYN_EMBED+'?x=1'])assert(!validAudioEmbed(wrong));
for (const {id,qid,sport,noc,birth,slug,source,language,embed,provider} of media0200){
 const p=verifiedTopProfile([{id,sport,noc}]);assert.equal(p?.qid,qid);assert.equal(p.birth.iso,birth);
 assert.equal(verifiedTopProfile([{id,sport,noc:'JPN'}]),null);assert.equal(verifiedTopProfile([{id,sport:'Swimming',noc}]),null);
 const item=profileInterview(qid);assert.equal(item.id,slug);assert.equal(item.embed,embed);assert.equal(item.source,source);assert.equal(item.language,language);
 assert(validAudioEmbed(embed));assert(!validPodbeanEmbed(embed));assert.equal(validLibsynEmbed(embed),provider==='libsyn');assert.equal(validAcastEmbed(embed),provider==='acast');assert(!validPowerpressEmbed(embed));
 assert.equal(listProfileInterviews().filter(x=>x.qid===qid||x.id===slug||x.embed===embed).length,1);
 const controller=new AbortController();const card=mountProfileInterview(new Element('details'),qid,controller.signal);const [button,body]=card.children;
 assert(body.hidden);assert.equal(body.children.length,0);await button.click();assert.equal(body.children[0].src,embed);if(provider==='libsyn')assert.equal(body.children[0].className,'os-interview-libsyn');assert.equal(body.children[1].textContent,source);await button.click();assert(body.hidden);assert.equal(body.children.length,0);await button.click();controller.abort();assert(body.hidden);assert.equal(body.children.length,0);
}
console.log('PASS Laffont/Thompson exact original embeds, identity and lazy open/close/abort');

// Publisher-original Belle Trace interviews; confirmed historic NOCs and canonical Guigou.
const media0230=[{"id":"157227","name":"Guillaume Cizeron","qid":"Q5616031","sport":"Figure Skating","nocs":["FRA"],"birth":"1994-11-12","ids":["157227","135869"],"slug":"guillaume-cizeron-gabriella-papadakis-belle-trace","title":"Guillaume Cizeron och Gabriella Papadakis om isdans och OS-guldet i Peking 2022","en":"Guillaume Cizeron and Gabriella Papadakis on ice dance and Olympic gold at Beijing 2022","source":"Belle Trace – Florence Masnada · Acast","language":"Franska","duration":"54 min","embed":"https://embed.acast.com/178b0a7a-024e-410c-96b9-ed5d19751add/638ccf0eac0ab600122215d8"},{"id":"151549","name":"Michaël Guigou","qid":"Q445935","sport":"Handball","nocs":["FRA"],"birth":"1982-01-28","ids":["151549","43698"],"slug":"michael-guigou-belle-trace","title":"Michaël Guigou om fransk handboll, OS-gulden och ledarskap","en":"Michaël Guigou on French handball, Olympic gold and leadership","source":"Belle Trace – Florence Masnada · Acast","language":"Franska","duration":"50 min","embed":"https://embed.acast.com/178b0a7a-024e-410c-96b9-ed5d19751add/6394b8cb28c3c900110851d1"},{"id":"131154","name":"Katarina Witt","qid":"Q58028","sport":"Figure Skating","nocs":["GDR","GER"],"birth":"1965-12-03","ids":["131154"],"slug":"katarina-witt-belle-trace","title":"Katarina Witt om konståkning, OS-guld och pressen under kalla kriget","en":"Katarina Witt on figure skating, Olympic gold and the pressure of the Cold War","source":"Belle Trace – Florence Masnada · Acast","language":"Engelska","duration":"19 min","embed":"https://embed.acast.com/178b0a7a-024e-410c-96b9-ed5d19751add/65cf63a80357880016689098"}];

for (const {id,qid,sport,nocs,birth,slug,source,language,embed} of media0230){
 for(const noc of nocs){const p=verifiedTopProfile([{id,sport,noc}]);assert.equal(p?.qid,qid);assert.equal(p.birth.iso,birth);}
 assert.equal(verifiedTopProfile([{id,sport,noc:'JPN'}]),null);assert.equal(verifiedTopProfile([{id,sport:'Swimming',noc:nocs[0]}]),null);
 const item=profileInterview(qid);assert.equal(item.id,slug);assert.equal(item.embed,embed);assert.equal(item.source,source);assert.equal(item.language,language);
 assert(validAudioEmbed(embed));assert(validAcastEmbed(embed));assert(!validPodbeanEmbed(embed));assert(!validLibsynEmbed(embed));assert(!validPowerpressEmbed(embed));
 assert.equal(listProfileInterviews().filter(x=>x.qid===qid||x.id===slug||x.embed===embed).length,1);
 const controller=new AbortController();const card=mountProfileInterview(new Element('details'),qid,controller.signal);const [button,body]=card.children;
 assert(body.hidden);assert.equal(body.children.length,0);await button.click();assert.equal(body.children[0].src,embed);assert.equal(body.children[1].textContent,source);await button.click();assert(body.hidden);assert.equal(body.children.length,0);await button.click();controller.abort();assert(body.hidden);assert.equal(body.children.length,0);
}
assert.equal(verifiedTopProfile([{id:'43698',canonicalAthleteId:'151549',sport:'Handball',noc:'FRA'}])?.qid,'Q445935');
assert.equal(verifiedTopProfile([{id:'135869',sport:'Figure Skating',noc:'FRA'}])?.qid,'Q4344606');
assert.equal(profileInterview('Q4344606').id,'gabriella-papadakis-anything-goes-skate-america');
console.log('PASS Belle Trace Cizeron/Papadakis, Guigou and Witt exact originals, identity, lazy open/close/abort');

// Publisher-original Swedish hockey and Finn sailor interviews.
const media0300=[{"id":"84626","name":"Mats Näslund","qid":"Q742452","sport":"Ice Hockey","nocs":["SWE"],"birth":"1959-10-31","ids":["84626"],"slug":"mats-naslund-femtefemman","title":"Mats Näslund om hockeykarriären, Stanley Cup och återkomsten till NHL","en":"Mats Näslund on his hockey career, the Stanley Cup and his return to the NHL","source":"Femtefemman · Acast","language":"Svenska","duration":"1 tim 18 min","embed":"https://embed.acast.com/9881476d-e25f-4b4f-8dfc-dfcc11d27de1/61faf338567b9f0013c19262"},{"id":"112706","name":"Håkan Södergren","qid":"Q1339803","sport":"Ice Hockey","nocs":["SWE"],"birth":"1959-06-14","ids":["112706"],"slug":"hakan-sodergren-sporthuset","title":"Håkan Södergren om hockeyminnen, Tre Kronor och karriären som tv-expert","en":"Håkan Södergren on hockey memories, Sweden’s national team and his broadcasting career","source":"Sporthuset · Acast","language":"Svenska","duration":"1 tim 9 min","embed":"https://embed.acast.com/651a7761ebbe5d00111d5805/681272d5f3c711a5d0223d2e"},{"id":"143185","name":"Giles Scott","qid":"Q20063711","sport":"Sailing","nocs":["GBR"],"birth":"1987-06-23","ids":["108000","143185"],"slug":"giles-scott-seilmagasinet","title":"Giles Scott om Finnjollen, OS-guldet i Rio och uppladdningen inför Tokyo","en":"Giles Scott on Finn sailing, Olympic gold in Rio and preparing for Tokyo","source":"SEILmagasinet Podcast med Mikkel Thommessen · Acast","language":"Engelska","duration":"22 min","embed":"https://embed.acast.com/5fc4911ab7f5454ffe663e0a/619e8d80a107c40013869207"}];

for (const {id,qid,sport,nocs,birth,slug,source,language,embed} of media0300){
 for(const noc of nocs){const p=verifiedTopProfile([{id,sport,noc}]);assert.equal(p?.qid,qid);assert.equal(p.birth.iso,birth);}
 assert.equal(verifiedTopProfile([{id,sport,noc:'JPN'}]),null);assert.equal(verifiedTopProfile([{id,sport:'Swimming',noc:nocs[0]}]),null);
 const item=profileInterview(qid);assert.equal(item.id,slug);assert.equal(item.embed,embed);assert.equal(item.source,source);assert.equal(item.language,language);
 assert(validAudioEmbed(embed));assert(validAcastEmbed(embed));assert(!validPodbeanEmbed(embed));assert(!validLibsynEmbed(embed));assert(!validPowerpressEmbed(embed));
 assert.equal(listProfileInterviews().filter(x=>x.qid===qid||x.id===slug||x.embed===embed).length,1);
 const controller=new AbortController();const card=mountProfileInterview(new Element('details'),qid,controller.signal);const [button,body]=card.children;
 assert(body.hidden);assert.equal(body.children.length,0);await button.click();assert.equal(body.children[0].src,embed);assert.equal(body.children[1].textContent,source);await button.click();assert(body.hidden);assert.equal(body.children.length,0);await button.click();controller.abort();assert(body.hidden);assert.equal(body.children.length,0);
}
assert.equal(verifiedTopProfile([{id:'108000',canonicalAthleteId:'143185',sport:'Sailing',noc:'GBR'}])?.qid,'Q20063711');
console.log('PASS Näslund, Södergren and Scott exact original embeds, identity and lazy open/close/abort');

// Publisher-original Swedish hockey career interviews.
const media0330=[{"id":"88288","name":"Mattias Öhlund","qid":"Q944255","sport":"Ice Hockey","nocs":["SWE"],"birth":"1976-09-09","ids":["88288"],"slug":"mattias-ohlund-holmgren-moter","title":"Mattias Öhlund om hockeykarriären, OS-guldet och livet i NHL","en":"Mattias Öhlund on his hockey career, Olympic gold and life in the NHL","source":"Holmgren Möter – Niklas Holmgren · Acast","language":"Svenska","duration":"1 tim 33 min","provider":"acast","embed":"https://embed.acast.com/1ec35e91-e601-43e0-b217-0fb2a8f44aee/eb297277-8b3a-430d-950d-8820ea55a988"},{"id":"119569","name":"Michael Thelvén","qid":"Q653592","sport":"Ice Hockey","nocs":["SWE"],"birth":"1961-01-07","ids":["119569"],"slug":"michael-thelven-holmgren-moter","title":"Michael Thelvén om Djurgården, Boston Bruins och livet som hockeyexpert","en":"Michael Thelvén on Djurgården, the Boston Bruins and his career as a hockey analyst","source":"Holmgren Möter – Niklas Holmgren · Acast","language":"Svenska","duration":"1 tim 38 min","provider":"acast","embed":"https://embed.acast.com/1ec35e91-e601-43e0-b217-0fb2a8f44aee/60de0ded75acb20014a8ec60"},{"id":"89492","name":"Stefan Örnskog","qid":"Q948426","sport":"Ice Hockey","nocs":["SWE"],"birth":"1969-04-04","ids":["89492"],"slug":"stefan-ornskog-bla-vibbar","title":"Stefan Örnskog om OS-guldet i Lillehammer 1994 och åren i HV71","en":"Stefan Örnskog on Olympic gold at Lillehammer 1994 and his years at HV71","source":"Blå Vibbar · Daniel Högberg · Libsyn","language":"Svenska","duration":"58 min","provider":"libsyn","embed":"https://html5-player.libsyn.com/embed/episode/id/9396194/height/90/theme/custom/thumbnail/yes/direction/forward/render-playlist/no/custom-color/000000/"}];

for (const {id,qid,sport,nocs,birth,slug,source,language,embed,provider} of media0330){
 for(const noc of nocs){const p=verifiedTopProfile([{id,sport,noc}]);assert.equal(p?.qid,qid);assert.equal(p.birth.iso,birth);}
 assert.equal(verifiedTopProfile([{id,sport,noc:'JPN'}]),null);assert.equal(verifiedTopProfile([{id,sport:'Swimming',noc:nocs[0]}]),null);
 const item=profileInterview(qid);assert.equal(item.id,slug);assert.equal(item.embed,embed);assert.equal(item.source,source);assert.equal(item.language,language);
 assert(validAudioEmbed(embed));assert.equal(validAcastEmbed(embed),provider==="acast");assert(!validPodbeanEmbed(embed));assert.equal(validLibsynEmbed(embed),provider==="libsyn");assert(!validPowerpressEmbed(embed));if(provider==="libsyn")assert(!validAudioEmbed(embed.replace("9396194","9396195")));
 assert.equal(listProfileInterviews().filter(x=>x.qid===qid||x.id===slug||x.embed===embed).length,1);
 const controller=new AbortController();const card=mountProfileInterview(new Element('details'),qid,controller.signal);const [button,body]=card.children;
 assert(body.hidden);assert.equal(body.children.length,0);await button.click();assert.equal(body.children[0].src,embed);if(provider==='libsyn')assert.equal(body.children[0].className,'os-interview-libsyn');assert.equal(body.children[1].textContent,source);await button.click();assert(body.hidden);assert.equal(body.children.length,0);await button.click();controller.abort();assert(body.hidden);assert.equal(body.children.length,0);
}
console.log('PASS Öhlund, Thelvén and Örnskog exact original embeds, identity and lazy open/close/abort');

// Publisher-original Australian skimo and Norwegian football interviews.
const media0400=[{"id":"149123","name":"Lara Hamilton","qid":"Q137920389","sport":"Ski Mountaineering","nocs":["AUS"],"birth":"1998-06-10","ids":["149123"],"slug":"lara-hamilton-challenges-that-change-us","title":"Lara Hamilton om skidalpinismen och vägen mot OS 2026","en":"Lara Hamilton on ski mountaineering and her road to the 2026 Olympics","source":"Challenges That Change Us · Ali Flynn · Acast","language":"Engelska","duration":"59 min","provider":"acast","embed":"https://embed.acast.com/624a4a024a85240012f497d4/693cbf549bb376c45d720d1c"},{"id":"37","name":"Ann Kristin Aarønes","qid":"Q270197","sport":"Football","nocs":["NOR"],"birth":"1973-01-19","ids":["37"],"slug":"ann-kristin-aarones-typisk-uavgjort","title":"Ann Kristin Aarønes om norsk damfotboll och VM-guldet 1995","en":"Ann Kristin Aarønes on Norwegian women’s football and the 1995 World Cup title","source":"Typisk Uavgjort · iÅlesund · Acast","language":"Norska","duration":"44 min","provider":"acast","embed":"https://embed.acast.com/69b17f72a9beefe722d6df91/6a29345e74e72c6295dd4e0f"}];

for (const {id,qid,sport,nocs,birth,slug,source,language,embed,provider} of media0400){
 for(const noc of nocs){const p=verifiedTopProfile([{id,sport,noc}]);assert.equal(p?.qid,qid);assert.equal(p.birth.iso,birth);}
 assert.equal(verifiedTopProfile([{id,sport,noc:'JPN'}]),null);assert.equal(verifiedTopProfile([{id,sport:'Swimming',noc:nocs[0]}]),null);
 const item=profileInterview(qid);assert.equal(item.id,slug);assert.equal(item.embed,embed);assert.equal(item.source,source);assert.equal(item.language,language);
 assert(validAudioEmbed(embed));assert.equal(validAcastEmbed(embed),provider==="acast");assert(!validPodbeanEmbed(embed));assert.equal(validLibsynEmbed(embed),provider==="libsyn");assert(!validPowerpressEmbed(embed));if(provider==="libsyn")assert(!validAudioEmbed(embed.replace("9396194","9396195")));
 assert.equal(listProfileInterviews().filter(x=>x.qid===qid||x.id===slug||x.embed===embed).length,1);
 const controller=new AbortController();const card=mountProfileInterview(new Element('details'),qid,controller.signal);const [button,body]=card.children;
 assert(body.hidden);assert.equal(body.children.length,0);await button.click();assert.equal(body.children[0].src,embed);assert.equal(body.children[1].textContent,source);await button.click();assert(body.hidden);assert.equal(body.children.length,0);await button.click();controller.abort();assert(body.hidden);assert.equal(body.children.length,0);
}
console.log('PASS Hamilton and Aarønes exact original embeds, identity and lazy open/close/abort');

// Publisher-original Norwegian athletics, cycling and handball interviews.
const media0430=[{"id":"49081","name":"Steinar Hoen","qid":"Q947814","sport":"Athletics","nocs":["NOR"],"birth":"1971-02-08","ids":["49081"],"slug":"steinar-hoen-kompodden","title":"Steinar Hoen om Bislett Games och internationell friidrott","en":"Steinar Hoen on the Bislett Games and international athletics","source":"Kompodden · Kommunikasjonsforeningen · Acast","language":"Norska","duration":"54 min","provider":"acast","embed":"https://embed.acast.com/64e46e675fcb340011bafcdd/6a16ab798ff41815a8c7249d"},{"id":"50427","name":"Rune Høydahl","qid":"Q2625324","sport":"Cycling","nocs":["NOR"],"birth":"1969-12-10","ids":["50427"],"slug":"rune-hoydahl-gode-dager","title":"Rune Høydahl om sin karriär inom mountainbike","en":"Rune Høydahl on his mountain biking career","source":"Gode Dager · Acast","language":"Norska","duration":"74 min","provider":"acast","embed":"https://embed.acast.com/5f846dbc69fe620b14900d0f/644e3c6ff2675e00117660ff"},{"id":"100714","name":"Linn-Kristin Riegelhuth Koren","qid":"Q18755","sport":"Handball","nocs":["NOR"],"birth":"1984-08-01","ids":["100714"],"slug":"linn-kristin-riegelhuth-koren-gode-dager","title":"Linn-Kristin Riegelhuth Koren om att växa upp som elitidrottare","en":"Linn-Kristin Riegelhuth Koren on growing up as an elite athlete","source":"Gode Dager · Acast","language":"Norska","duration":"52 min","provider":"acast","embed":"https://embed.acast.com/5f846dbc69fe620b14900d0f/61edccd683f7a700132767f9"}];

for (const {id,qid,sport,nocs,birth,slug,source,language,embed,provider} of media0430){
 for(const noc of nocs){const p=verifiedTopProfile([{id,sport,noc}]);assert.equal(p?.qid,qid);assert.equal(p.birth.iso,birth);}
 assert.equal(verifiedTopProfile([{id,sport,noc:'JPN'}]),null);assert.equal(verifiedTopProfile([{id,sport:'Swimming',noc:nocs[0]}]),null);
 const item=profileInterview(qid);assert.equal(item.id,slug);assert.equal(item.embed,embed);assert.equal(item.source,source);assert.equal(item.language,language);
 assert(validAudioEmbed(embed));assert.equal(validAcastEmbed(embed),provider==="acast");assert(!validPodbeanEmbed(embed));assert.equal(validLibsynEmbed(embed),provider==="libsyn");assert(!validPowerpressEmbed(embed));if(provider==="libsyn")assert(!validAudioEmbed(embed.replace("9396194","9396195")));
 assert.equal(listProfileInterviews().filter(x=>x.qid===qid||x.id===slug||x.embed===embed).length,1);
 const controller=new AbortController();const card=mountProfileInterview(new Element('details'),qid,controller.signal);const [button,body]=card.children;
 assert(body.hidden);assert.equal(body.children.length,0);await button.click();assert.equal(body.children[0].src,embed);assert.equal(body.children[1].textContent,source);await button.click();assert(body.hidden);assert.equal(body.children.length,0);await button.click();controller.abort();assert(body.hidden);assert.equal(body.children.length,0);
}
console.log('PASS Hoen, Høydahl and Riegelhuth Koren exact original embeds, identity and lazy open/close/abort');

// Publisher-original two German-language Olympic interviews.
const media0500=[{"id":"107199","name":"Martin Schmitt","qid":"Q44713","sport":"Ski Jumping","nocs":["GER"],"birth":"1978-01-29","ids":["107199"],"slug":"martin-schmitt-hambuchen-friends","title":"Martin Schmitt om backhoppningen och OS-guldet 2002","en":"Martin Schmitt on ski jumping and his 2002 Olympic gold","source":"Hambüchen & Friends · Eurosport · Acast","language":"Tyska","duration":"33 min","provider":"acast","embed":"https://embed.acast.com/61e68c2ad9ce860012706146/62066b863172080012d887c0"},{"id":"106347","name":"Aljona Savchenko","qid":"Q57518","sport":"Figure Skating","nocs":["UKR","GER"],"birth":"1984-01-19","ids":["106347"],"slug":"aljona-savchenko-hambuchen-friends","title":"Aljona Savchenko om vägen till OS-guldet i paråkning 2018","en":"Aljona Savchenko on her journey to Olympic pairs gold in 2018","source":"Hambüchen & Friends · Eurosport · Acast","language":"Tyska","duration":"36 min","provider":"acast","embed":"https://embed.acast.com/61e68c2ad9ce860012706146/6210d0d13443010014c05b0a"}];

for (const {id,qid,sport,nocs,birth,slug,source,language,embed,provider} of media0500){
 for(const noc of nocs){const p=verifiedTopProfile([{id,sport,noc}]);assert.equal(p?.qid,qid);assert.equal(p.birth.iso,birth);}
 assert.equal(verifiedTopProfile([{id,sport,noc:'JPN'}]),null);assert.equal(verifiedTopProfile([{id,sport:'Swimming',noc:nocs[0]}]),null);
 const item=profileInterview(qid);assert.equal(item.id,slug);assert.equal(item.embed,embed);assert.equal(item.source,source);assert.equal(item.language,language);
 assert(validAudioEmbed(embed));assert.equal(validAcastEmbed(embed),provider==="acast");assert(!validPodbeanEmbed(embed));assert.equal(validLibsynEmbed(embed),provider==="libsyn");assert(!validPowerpressEmbed(embed));if(provider==="libsyn")assert(!validAudioEmbed(embed.replace("9396194","9396195")));
 assert.equal(listProfileInterviews().filter(x=>x.qid===qid||x.id===slug||x.embed===embed).length,1);
 const controller=new AbortController();const card=mountProfileInterview(new Element('details'),qid,controller.signal);const [button,body]=card.children;
 assert(body.hidden);assert.equal(body.children.length,0);await button.click();assert.equal(body.children[0].src,embed);assert.equal(body.children[1].textContent,source);await button.click();assert(body.hidden);assert.equal(body.children.length,0);await button.click();controller.abort();assert(body.hidden);assert.equal(body.children.length,0);
}
console.log('PASS Schmitt and Savchenko exact original embeds, identity and lazy open/close/abort');

// Publisher-original Norwegian-language Olympic retrospective.
const media0530=[{"id":"64100","name":"Ingrid Kristiansen","qid":"Q256770","sport":"Athletics","nocs":["NOR"],"birth":"1956-03-21","ids":["64100"],"slug":"ingrid-kristiansen-hennes-verden","title":"Ingrid Kristiansen om världsrekorden, OS och löparkarriären","en":"Ingrid Kristiansen on world records, the Olympics and her running career","source":"Hennes Verden · Acast","language":"Norska","duration":"53:41","embed":"https://embed.acast.com/6abf678e01239e8aeef117ac/6abf67b7893be0f2ba7c689b","provider":"acast"}];

for (const {id,qid,sport,nocs,birth,slug,source,language,embed,provider} of media0530){
 for(const noc of nocs){const p=verifiedTopProfile([{id,sport,noc}]);assert.equal(p?.qid,qid);assert.equal(p.birth.iso,birth);}
 assert.equal(verifiedTopProfile([{id,sport,noc:'JPN'}]),null);assert.equal(verifiedTopProfile([{id,sport:'Swimming',noc:nocs[0]}]),null);
 const item=profileInterview(qid);assert.equal(item.id,slug);assert.equal(item.embed,embed);assert.equal(item.source,source);assert.equal(item.language,language);
 assert(validAudioEmbed(embed));assert.equal(validAcastEmbed(embed),provider==="acast");assert(!validPodbeanEmbed(embed));assert.equal(validLibsynEmbed(embed),provider==="libsyn");assert(!validPowerpressEmbed(embed));if(provider==="libsyn")assert(!validAudioEmbed(embed.replace("9396194","9396195")));
 assert.equal(listProfileInterviews().filter(x=>x.qid===qid||x.id===slug||x.embed===embed).length,1);
 const controller=new AbortController();const card=mountProfileInterview(new Element('details'),qid,controller.signal);const [button,body]=card.children;
 assert(body.hidden);assert.equal(body.children.length,0);await button.click();assert.equal(body.children[0].src,embed);assert.equal(body.children[1].textContent,source);await button.click();assert(body.hidden);assert.equal(body.children.length,0);await button.click();controller.abort();assert(body.hidden);assert.equal(body.children.length,0);
}
console.log('PASS Ingrid Kristiansen exact original embeds, identity and lazy open/close/abort');

// Publisher-original Norwegian-language Olympic retrospective.
const media0700=[{"id":"14852","name":"Espen Bredesen","qid":"Q542821","sport":"Ski Jumping","nocs":["NOR"],"birth":"1968-02-02","ids":["14852"],"slug":"espen-bredesen-subjektiv-idrett","title":"Espen Bredesen om V-stilen och OS-guldet i Lillehammer 1994","en":"Espen Bredesen on the V-style and his Olympic gold at Lillehammer 1994","source":"Subjektiv idrett · Acast","language":"Norska","duration":"42:17","embed":"https://embed.acast.com/633eeed2fc7f5a0012ad28b2/65c810562cea4f001719733e","provider":"acast"},{"id":"80725","name":"Magnus Moan","qid":"Q370579","sport":"Nordic Combined","nocs":["NOR"],"birth":"1983-08-26","ids":["80725"],"slug":"magnus-moan-subjektiv-idrett","title":"Magnus Moan om OS-karriären och den nordiska kombinationens framtid","en":"Magnus Moan on his Olympic career and the future of Nordic combined","source":"Subjektiv idrett · Acast","language":"Norska","duration":"55:38","embed":"https://embed.acast.com/633eeed2fc7f5a0012ad28b2/65e3d740cedd730017cc420d","provider":"acast"}];

for (const {id,qid,sport,nocs,birth,slug,source,language,embed,provider} of media0700){
 for(const noc of nocs){const p=verifiedTopProfile([{id,sport,noc}]);assert.equal(p?.qid,qid);assert.equal(p.birth.iso,birth);}
 assert.equal(verifiedTopProfile([{id,sport,noc:'JPN'}]),null);assert.equal(verifiedTopProfile([{id,sport:'Swimming',noc:nocs[0]}]),null);
 const item=profileInterview(qid);assert.equal(item.id,slug);assert.equal(item.embed,embed);assert.equal(item.source,source);assert.equal(item.language,language);
 assert(validAudioEmbed(embed));assert.equal(validAcastEmbed(embed),provider==="acast");assert(!validPodbeanEmbed(embed));assert.equal(validLibsynEmbed(embed),provider==="libsyn");assert(!validPowerpressEmbed(embed));if(provider==="libsyn")assert(!validAudioEmbed(embed.replace("9396194","9396195")));
 assert.equal(listProfileInterviews().filter(x=>x.qid===qid||x.id===slug||x.embed===embed).length,1);
 const controller=new AbortController();const card=mountProfileInterview(new Element('details'),qid,controller.signal);const [button,body]=card.children;
 assert(body.hidden);assert.equal(body.children.length,0);await button.click();assert.equal(body.children[0].src,embed);assert.equal(body.children[1].textContent,source);await button.click();assert(body.hidden);assert.equal(body.children.length,0);await button.click();controller.abort();assert(body.hidden);assert.equal(body.children.length,0);
}
console.log('PASS Bredesen and Moan exact original embeds, identity and lazy open/close/abort');


// Publisher-original interview with Atle Vårvik, exact identity-bound.
{
 const qid='Q4816905',id='125355',sport='Speed Skating',embed='https://embed.acast.com/64f858b8ebd79000110bbd3f/64f861f66a8f910011ac925a',slug='atle-varvik-donald-drakta';
 const p=verifiedTopProfile([{id,sport,noc:'NOR'}]);assert.equal(p?.qid,qid);assert.equal(p.birth.iso,'1965-12-12');assert.equal(verifiedTopProfile([{id,sport,noc:'SWE'}]),null);assert.equal(verifiedTopProfile([{id,sport:'Short Track Speed Skating',noc:'NOR'}]),null);
 const item=profileInterview(qid);assert.equal(item.id,slug);assert.equal(item.embed,embed);assert.equal(item.source,'#mislykka · Acast');assert.equal(item.language,'Norska');assert(validAcastEmbed(embed));assert(validAudioEmbed(embed));assert.equal(listProfileInterviews().filter(x=>x.qid===qid||x.id===slug||x.embed===embed).length,1);
 const controller=new AbortController();const card=mountProfileInterview(new Element('details'),qid,controller.signal);const [button,body]=card.children;assert(body.hidden);assert.equal(body.children.length,0);await button.click();assert.equal(body.children[0].src,embed);assert.equal(body.children[1].textContent,item.source);await button.click();assert(body.hidden);assert.equal(body.children.length,0);await button.click();controller.abort();assert(body.hidden);assert.equal(body.children.length,0);
}
console.log('PASS Vårvik exact original embed, identity and lazy open/close/abort');


// Publisher-original Pål Trulsen interview; exact Libsyn iframe allowlist.
{
 const qid='Q1367063',id='122115',sport='Curling',embed='https://html5-player.libsyn.com/embed/episode/id/6271233/height/90/theme/custom/thumbnail/yes/direction/forward/tdest_id/557847/render-playlist/no/custom-color/555555/',slug='pal-trulsen-curling-legends';
 const p=verifiedTopProfile([{id,sport,noc:'NOR'}]);assert.equal(p?.qid,qid);assert.equal(p.birth.iso,'1962-04-19');assert.equal(verifiedTopProfile([{id,sport,noc:'SWE'}]),null);assert.equal(verifiedTopProfile([{id,sport:'Short Track Speed Skating',noc:'NOR'}]),null);
 const item=profileInterview(qid);assert.equal(item.id,slug);assert.equal(item.embed,embed);assert.equal(item.source,'Curling Legends Podcast · Kevin Palmer · Libsyn');assert.equal(item.language,'Engelska');assert.equal(item.duration,'43:22');assert(validLibsynEmbed(embed));assert(validAudioEmbed(embed));assert(!validAcastEmbed(embed));assert(!validAudioEmbed(embed.replace('6271233','6271234')));assert.equal(listProfileInterviews().filter(x=>x.qid===qid||x.id===slug||x.embed===embed).length,1);
 const controller=new AbortController();const card=mountProfileInterview(new Element('details'),qid,controller.signal);const [button,body]=card.children;assert(body.hidden);assert.equal(body.children.length,0);await button.click();assert.equal(body.children[0].src,embed);assert.equal(body.children[0].className,'os-interview-libsyn');assert.equal(body.children[1].textContent,item.source);await button.click();assert(body.hidden);assert.equal(body.children.length,0);await button.click();controller.abort();assert(body.hidden);assert.equal(body.children.length,0);
}
console.log('PASS Trulsen exact original embed, identity and lazy open/close/abort');

// Publisher-original Danish profile interviews; allow only the two exact verified players.
for(const [qid,id,sport,birth,slug,sv,en,source,duration,embed] of [["Q922529","143083","Cycling","1992-02-11","lasse-norman-leth-forhjulslir","Lasse Norman Leth om bancyklingen och satsningen mot Tokyo 2020","Lasse Norman Leth on track cycling and his preparations for Tokyo 2020","Forhjulslir · Anders Mielke · Libsyn","18:38","https://html5-player.libsyn.com/embed/episode/id/12226235/height/90/theme/custom/thumbnail/yes/direction/forward/tdest_id/1067201/render-playlist/no/custom-color/000000/"],["Q1565607","151558","Handball","1985-01-02","henrik-mollgaard-duften-af-harpiks","Henrik Møllgaard om karriären och två decennier i danska landslaget","Henrik Møllgaard on his career and two decades with the Danish national team","Duften af Harpiks · Radioteket · Libsyn","42:25","https://html5-player.libsyn.com/embed/episode/id/35834430/height/90/theme/custom/thumbnail/yes/direction/forward/tdest_id/1587887/render-playlist/no/custom-color/000000/"]]) {
 const p=verifiedTopProfile([{id,sport,noc:'DEN'}]);assert.equal(p?.qid,qid);assert.equal(p.birth.iso,birth);
 assert.equal(verifiedTopProfile([{id,sport,noc:'SWE'}]),null);assert.equal(verifiedTopProfile([{id,sport:'Short Track Speed Skating',noc:'DEN'}]),null);
 const item=profileInterview(qid);assert.equal(item.id,slug);assert.equal(item.title,sv);assert.equal(item.source,source);assert.equal(item.language,'Danska');assert.equal(item.duration,duration);assert.equal(item.embed,embed);assert(validLibsynEmbed(embed));assert(validAudioEmbed(embed));assert(!validAcastEmbed(embed));assert(!validAudioEmbed(embed+'?x=1'));assert.equal(listProfileInterviews().filter(x=>x.qid===qid||x.id===slug||x.embed===embed).length,1);
 const controller=new AbortController();const card=mountProfileInterview(new Element('details'),qid,controller.signal);const [button,body]=card.children;assert(body.hidden);assert.equal(body.children.length,0);await button.click();assert.equal(body.children[0].src,embed);assert.equal(body.children[0].className,'os-interview-libsyn');await button.click();assert(body.hidden);assert.equal(body.children.length,0);await button.click();controller.abort();assert(body.hidden);assert.equal(body.children.length,0);
}
console.log('PASS Danish publisher exact embeds, identity and lazy open/close/abort');

// Publisher-generated Podbean player, exact identity and locale.
{
 const qid='Q289826',id='143001',sport='Cycling',embed="https://www.podbean.com/player-v2/?from=embed&i=qg879-e0002a-pb&share=1&download=1&fonts=Arial&skin=1&font-color=auto&rtl=0&logo_link=episode_page&btn-skin=7&size=150";
 const p=verifiedTopProfile([{id,sport,noc:'NED'}]);assert.equal(p?.qid,qid);assert.equal(p.birth.iso,'1982-10-08');assert.equal(verifiedTopProfile([{id,sport,noc:'DEN'}]),null);assert.equal(verifiedTopProfile([{id,sport:'Curling',noc:'NED'}]),null);
 const item=profileInterview(qid);assert.deepEqual(item,{"id":"annemiek-van-vleuten-drive","type":"audio","title":"Annemiek van Vleuten om cykelkarriären och vägen tillbaka efter Rio 2016","source":"Mark Tuitert Drive Podcast · Podbean","language":"Nederländska","duration":"1:04:35","embed":"https://www.podbean.com/player-v2/?from=embed&i=qg879-e0002a-pb&share=1&download=1&fonts=Arial&skin=1&font-color=auto&rtl=0&logo_link=episode_page&btn-skin=7&size=150"});assert(validAudioEmbed(embed));assert(validPodbeanEmbed(embed));assert(!validAcastEmbed(embed));assert(!validLibsynEmbed(embed));assert(!validAudioEmbed(embed.replace('size=150','size=300')));assert.equal(listProfileInterviews().filter(x=>x.id===item.id||x.qid===qid||x.embed===embed).length,1);
 const controller=new AbortController();const card=mountProfileInterview(new Element('details'),qid,controller.signal);const [button,body]=card.children;assert(body.hidden);assert.equal(body.children.length,0);await button.click();assert.equal(body.children[0].src,embed);assert.equal(body.children[0].className,'os-interview-podbean');await button.click();assert(body.hidden);assert.equal(body.children.length,0);await button.click();controller.abort();assert(body.hidden);assert.equal(body.children.length,0);
}
console.log('PASS Annemiek van Vleuten exact Podbean embed, identity and lifecycle');

// Publisher-original Pfeifer interview.
{
 const qid='Q1677822',id='149660',sport='Skeleton',embed="https://www.podbean.com/player-v2/?from=embed&i=22kb8-1a31b06-pb&square=1&share=1&download=1&fonts=Arial&skin=1&font-color=&rtl=0&logo_link=&btn-skin=7&size=300";
 const p=verifiedTopProfile([{id,sport,noc:'GER'}]);assert.equal(p?.qid,qid);assert.equal(p.birth.iso,'1995-02-06');assert.equal(verifiedTopProfile([{id,sport,noc:'DEN'}]),null);assert.equal(verifiedTopProfile([{id,sport:'Curling',noc:'GER'}]),null);
 const item=profileInterview(qid);assert.deepEqual(item,{"id":"jacqueline-pfeifer-spiel-satz","type":"audio","title":"Jacqueline Pfeifer om skeleton och uppladdningen inför vinter-OS 2026","source":"Spiel Satz & Siegerland · Chris Cramer & Tom Schirmer · Podbean","language":"Tyska","duration":"34:12","embed":"https://www.podbean.com/player-v2/?from=embed&i=22kb8-1a31b06-pb&square=1&share=1&download=1&fonts=Arial&skin=1&font-color=&rtl=0&logo_link=&btn-skin=7&size=300"});assert(validAudioEmbed(embed));assert(validPodbeanEmbed(embed));assert(!validAcastEmbed(embed));assert(!validLibsynEmbed(embed));assert(!validAudioEmbed(embed.replace('size=300','size=150')));assert.equal(listProfileInterviews().filter(x=>x.id===item.id||x.qid===qid||x.embed===embed).length,1);
 const controller=new AbortController();const card=mountProfileInterview(new Element('details'),qid,controller.signal);const [button,body]=card.children;assert(body.hidden);assert.equal(body.children.length,0);await button.click();assert.equal(body.children[0].src,embed);assert.equal(body.children[0].className,'os-interview-podbean');await button.click();assert(body.hidden);assert.equal(body.children.length,0);await button.click();controller.abort();assert(body.hidden);assert.equal(body.children.length,0);
}
console.log('PASS Jacqueline Pfeifer exact original Podbean embed and lifecycle');

// Publisher-original Katie Smith interview; exact identity and official embed.
{
 const qid='Q435141',id='112322',sport='Basketball',embed="https://www.podbean.com/player-v2/?from=embed&i=4qftk-1a72e9c-pb&share=1&download=1&fonts=Arial&skin=1&font-color=auto&rtl=0&logo_link=episode_page&btn-skin=c73a3a&size=150";
 const p=verifiedTopProfile([{id,sport,noc:'USA'}]);assert.equal(p?.qid,qid);assert.equal(p.birth.iso,'1974-06-04');assert.equal(verifiedTopProfile([{id,sport,noc:'CAN'}]),null);assert.equal(verifiedTopProfile([{id,sport:'Curling',noc:'USA'}]),null);
 const item=profileInterview(qid);assert.deepEqual(item,{"id":"katie-smith-her-business-playbook","type":"audio","title":"Katie Smith om basketkarriären och övergången till tränaryrket","source":"Her Business Playbook · Podbean","language":"Engelska","duration":"38:08","embed":"https://www.podbean.com/player-v2/?from=embed&i=4qftk-1a72e9c-pb&share=1&download=1&fonts=Arial&skin=1&font-color=auto&rtl=0&logo_link=episode_page&btn-skin=c73a3a&size=150"});assert(validAudioEmbed(embed));assert(validPodbeanEmbed(embed));assert(!validAcastEmbed(embed));assert(!validLibsynEmbed(embed));assert(!validAudioEmbed(embed.replace('size=150','size=300')));assert.equal(listProfileInterviews().filter(x=>x.id===item.id||x.qid===qid||x.embed===embed).length,1);
 const controller=new AbortController();const card=mountProfileInterview(new Element('details'),qid,controller.signal);const [button,body]=card.children;assert(body.hidden);assert.equal(body.children.length,0);await button.click();assert.equal(body.children[0].src,embed);assert.equal(body.children[0].className,'os-interview-podbean');await button.click();assert(body.hidden);assert.equal(body.children.length,0);await button.click();controller.abort();assert(body.hidden);assert.equal(body.children.length,0);
}
console.log('PASS Katie Smith exact official Podbean embed and lifecycle');

// Three exact original Danish cycling episodes, no duplicate embeds.
for(const [qid,id,sport,birth,slug,sv,en,source,duration,embed] of [["Q447816","148529","Cycling","1985-04-30","michael-moerkoev-bak-lane","Michael Mørkøv om cykelkarriären och livet efter tävlandet","Michael Mørkøv on his cycling career and life after racing","Forhjulslir · Bak Lane · Libsyn","1:25:46","https://html5-player.libsyn.com/embed/episode/id/39843345/height/90/theme/custom/thumbnail/yes/direction/forward/tdest_id/1067201/render-playlist/no/custom-color/000000/"],["Q507962","142898","Cycling","1985-03-22","jakob-fuglsang-bak-lane","Jakob Fuglsang om cykelkarriären och cykelsportens utveckling","Jakob Fuglsang on his cycling career and the evolution of cycling","Forhjulslir · Bak Lane · Libsyn","1:31:20","https://html5-player.libsyn.com/embed/episode/id/35152530/height/90/theme/custom/thumbnail/yes/direction/forward/tdest_id/1067201/render-playlist/no/custom-color/000000/"],["Q23008098","156837","Cycling","1998-01-22","frederik-madsen-forhjulslir-tokyo","Frederik Madsen och danska banlandslaget inför Tokyo 2020","Frederik Madsen and the Danish track team preparing for Tokyo 2020","Forhjulslir · Anders Mielke · Libsyn","48:03","https://html5-player.libsyn.com/embed/episode/id/13187663/height/90/theme/custom/thumbnail/yes/direction/forward/tdest_id/1067201/render-playlist/no/custom-color/000000/"]]){
 const p=verifiedTopProfile([{id,sport,noc:'DEN'}]);assert.equal(p?.qid,qid);assert.equal(p.birth.iso,birth);
 assert.equal(verifiedTopProfile([{id,sport,noc:'SWE'}]),null);assert.equal(verifiedTopProfile([{id,sport:'Short Track Speed Skating',noc:'DEN'}]),null);
 const item=profileInterview(qid);assert.equal(item.id,slug);assert.equal(item.title,sv);assert.equal(item.source,source);assert.equal(item.language,'Danska');assert.equal(item.duration,duration);assert.equal(item.embed,embed);assert(validLibsynEmbed(embed));assert(validAudioEmbed(embed));assert(!validAcastEmbed(embed));assert(!validAudioEmbed(embed+'?x=1'));assert.equal(listProfileInterviews().filter(x=>x.qid===qid||x.id===slug||x.embed===embed).length,1);
 const controller=new AbortController();const card=mountProfileInterview(new Element('details'),qid,controller.signal);const [button,body]=card.children;assert(body.hidden);assert.equal(body.children.length,0);await button.click();assert.equal(body.children[0].src,embed);assert.equal(body.children[0].className,'os-interview-libsyn');await button.click();assert(body.hidden);assert.equal(body.children.length,0);await button.click();controller.abort();assert(body.hidden);assert.equal(body.children.length,0);
}
console.log('PASS additional Danish cycling original interviews and lazy lifecycle');
