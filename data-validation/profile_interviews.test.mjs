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
 ['94406','Swimming','USA','9PWcKFUbefs','Engelska']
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
assert.equal(mountProfileInterview(new Element('details'),'Q19376368',new AbortController().signal),null);
assert.equal(profileInterview('__proto__'),null);
console.log('PASS three identity-bound profile interviews, lazy iframe, controls, retry and cleanup');
