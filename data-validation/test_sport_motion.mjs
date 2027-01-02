import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {sportMotion,mountSportMotion,sportMotionPresentation} from '../public/sport-motion.mjs';
import {sportMotionFormats} from '../public/sport-motion-formats.mjs';
assert.deepEqual(Object.keys(sportMotion),['Alpinism','Alpine Skiing','Ski Jumping','Badminton','Baseball','Basketball','Basque Pelota','Table Tennis','Boxing','Golf','Synchronized Swimming','Synchronised Swimming','Artistic Swimming','Equestrianism','Equestrian','Cross Country Skiing','Cross-Country Skiing','Roque','Athletics','Curling','Gymnastics','Artistic Gymnastics','Freestyle Skiing','Wrestling','Speed Skating','Nordic Combined','Bobsleigh','Bobsled','Figure Skating','Ice Hockey','Luge','Short Track Speed Skating','Ski Mountaineering','Skeleton','Snowboarding','Biathlon','Cricket','Archery','Handball','Tug-Of-War','Tug of War','Aeronautics','Breaking','Sport Climbing','Art Competitions','Jeu De Paume','Diving','Jeu de Paume','Fencing','Football','Hockey','Field Hockey','Weightlifting','Swimming','Sailing','Water Polo','Lacrosse','Modern Pentathlon']);
assert.equal(sportMotion.Alpinism,'./sport-motion/alpinism.mp4');
assert.equal(sportMotion['Alpine Skiing'],'./sport-motion/alpine-skiing.mp4');
const alpine=readFileSync('public/sport-motion/alpine-skiing.mp4');
assert.equal(alpine.length,2725495);
assert.equal(createHash('sha256').update(alpine).digest('hex'),'1ac00989157072330f3a8ba5dd9d2ecb94fe3b9a922c9d3f62628160821212ed');
assert.equal(sportMotion['Ski Jumping'],'./sport-motion/ski-jumping.mp4');
const skiJump=readFileSync('public/sport-motion/ski-jumping.mp4');
assert.equal(skiJump.length,2745901);
assert.equal(createHash('sha256').update(skiJump).digest('hex'),'b2879e6848b0d817e3fa8c2bef10df571ee26068d64ff249d670301e4a7cc867');
assert.equal(sportMotion['Badminton'],'./sport-motion/badminton.mp4');
const badminton=readFileSync('public/sport-motion/badminton.mp4');
assert.equal(badminton.length,2715130);
assert.equal(createHash('sha256').update(badminton).digest('hex'),'4704662aa24400ff2ad999bcb660213f5a26e3cb1ed7f9fdbffddb943a770780');
assert.equal(sportMotion['Baseball'],'./sport-motion/baseball.mp4');
const baseball=readFileSync('public/sport-motion/baseball.mp4');
assert.equal(baseball.length,2717851);
assert.equal(createHash('sha256').update(baseball).digest('hex'),'3070d6b4225f50ed13f43468221a4cd49206cc35948949d2b9ef123396cca40e');
assert.equal(sportMotion['Basketball'],'./sport-motion/basketball.mp4');
const basketball=readFileSync('public/sport-motion/basketball.mp4');
assert.equal(basketball.length,2716464);
assert.equal(createHash('sha256').update(basketball).digest('hex'),'1d17ed8eaae04e82bc6e563b123c31d66540341de55684ee7be0e26656549b3a');
// Owner-approved replacement from the corrected reference. Prior film no longer used.
assert.equal(sportMotion['Basque Pelota'],'./sport-motion/basque-pelota.mp4');
const basque=readFileSync('public/sport-motion/basque-pelota.mp4');
assert.equal(basque.length,3703869);
assert.equal(createHash('sha256').update(basque).digest('hex'),'927c192a11ccc26198cce532c61f1ef726534c6c43854533f1f2d0a56172bb5e');
assert.equal(sportMotion["Table Tennis"],'./sport-motion/table-tennis.mp4');
{const b=readFileSync('public/sport-motion/table-tennis.mp4');assert.equal(b.length,3578661);assert.equal(createHash('sha256').update(b).digest('hex'),'b23c23eaf373bb7261e94bb04023a5d1e9fba9fc549615512b28c4765a778071');}
assert.equal(sportMotion["Boxing"],'./sport-motion/boxing.mp4');
{const b=readFileSync('public/sport-motion/boxing.mp4');assert.equal(b.length,3655994);assert.equal(createHash('sha256').update(b).digest('hex'),'d08e7a3a36f698f1c75289ebeadf5f5e4db344f5d336961f2d034102da371fa1');}
assert.equal(sportMotion["Golf"],'./sport-motion/golf.mp4');
{const b=readFileSync('public/sport-motion/golf.mp4');assert.equal(b.length,3608397);assert.equal(createHash('sha256').update(b).digest('hex'),'932648d21895f8086ad07c462d772e5c37a4f5e54049f667c812f4d7076eadad');}
for(const sport of ['Synchronized Swimming','Synchronised Swimming','Artistic Swimming'])assert.equal(sportMotion[sport],'./sport-motion/artistic-swimming.mp4');
{const b=readFileSync('public/sport-motion/artistic-swimming.mp4');assert.equal(b.length,3557761);assert.equal(createHash('sha256').update(b).digest('hex'),'13642e5705274ffb22e4d13955d7b67fadfda6c1e948495e703240f2289fb5be');}
for(const sport of ["Equestrianism", "Equestrian"])assert.equal(sportMotion[sport],'./sport-motion/equestrianism.mp4');
{const b=readFileSync('public/sport-motion/equestrianism.mp4');assert.equal(b.length,3695950);assert.equal(createHash('sha256').update(b).digest('hex'),'bd40047531d17ca4c15157bdcd01255013341811ee537b284223aa70f8fe9c2f');}
for(const sport of ["Cross Country Skiing", "Cross-Country Skiing"])assert.equal(sportMotion[sport],'./sport-motion/cross-country-skiing.mp4');
{const b=readFileSync('public/sport-motion/cross-country-skiing.mp4');assert.equal(b.length,3647031);assert.equal(createHash('sha256').update(b).digest('hex'),'d660e4b2e74eefd5b4daa20df7daaf822061e06f673730a64bd163e0ab7cbf18');}
assert.equal(sportMotion.Roque,'./sport-motion/roque.mp4');
assert.equal(sportMotion.Croquet,undefined);
assert.equal(sportMotion.Athletics,'./os-kollen-results-loop.mp4');
assert.equal(sportMotion.Curling,'./sport-motion/curling.mp4');
{const b=readFileSync('public/sport-motion/curling.mp4');assert.equal(b.length,3507177);assert.equal(createHash('sha256').update(b).digest('hex'),'abe74075202f979ef2311ce02d746859b9de06ece2d4f473a3086d37eaa4f9b9');}
{const b=readFileSync('public/os-kollen-results-loop.mp4');assert.equal(b.length,610001);assert.equal(createHash('sha256').update(b).digest('hex'),'d16ab263eb1366395dca9038a5448821c5323de2e78f60b64a320fab925ccd3d');}
{const b=readFileSync('public/sport-motion/roque.mp4');assert.equal(b.length,3643280);assert.equal(createHash('sha256').update(b).digest('hex'),'86aa0e5647d23ef8bd0d510a7a39a709bdd575bfcf6ed48c998e5d384dfe9b36');}
assert.equal(sportMotion['Gymnastics'],'./sport-motion/gymnastics.mp4');
assert.equal(sportMotion['Artistic Gymnastics'],'./sport-motion/gymnastics.mp4');
{const b=readFileSync('public/sport-motion/gymnastics.mp4');assert.equal(b.length,3634146);assert.equal(createHash('sha256').update(b).digest('hex'),'f14d3cafb1e1e551955a6b559b96ae97d6fe467aa93e8aaf77d7d7d4e6326a2a');}
assert.equal(sportMotion['Freestyle Skiing'],'./sport-motion/freestyle-skiing.mp4');
{const b=readFileSync('public/sport-motion/freestyle-skiing.mp4');assert.equal(b.length,3545970);assert.equal(createHash('sha256').update(b).digest('hex'),'774490b32293d06a5a4103cb05b4ff1503a136caab8ba555841108746b7ff6a6');}
assert.equal(sportMotion['Wrestling'],'./sport-motion/wrestling.mp4');
{const b=readFileSync('public/sport-motion/wrestling.mp4');assert.equal(b.length,3474521);assert.equal(createHash('sha256').update(b).digest('hex'),'2628c50da77f1686bd430aef04f64635860e1da30edcf56e25524058f7683adb');}
assert.equal(sportMotion['Speed Skating'],'./sport-motion/speed-skating.mp4');
{const b=readFileSync('public/sport-motion/speed-skating.mp4');assert.equal(b.length,3597446);assert.equal(createHash('sha256').update(b).digest('hex'),'5b3ca24ca900f3a785519c5c24c20fdb5e1a25d1bb7b85ac90fce79567e6e3b4');}
assert.equal(sportMotion['Nordic Combined'],'./sport-motion/nordic-combined.mp4');
{const b=readFileSync('public/sport-motion/nordic-combined.mp4');assert.equal(b.length,3648692);assert.equal(createHash('sha256').update(b).digest('hex'),'d7b7d5c915a0c732ff329bf71f7ed9d896868367680843177c271ffbdecc1335');}
for (const sport of ['Bobsleigh','Bobsled']) assert.equal(sportMotion[sport],'./sport-motion/bobsleigh.mp4');
{const b=readFileSync('public/sport-motion/bobsleigh.mp4');assert.equal(b.length,3673819);assert.equal(createHash('sha256').update(b).digest('hex'),'0829c3dab6aab00ca3bc6fcb7f94109d42d2f6fd1470d1e9fb283cda82687e8d');}
assert.equal(sportMotion['Figure Skating'],'./sport-motion/figure-skating.mp4');
{const b=readFileSync('public/sport-motion/figure-skating.mp4');assert.equal(b.length,3548397);assert.equal(createHash('sha256').update(b).digest('hex'),'f9522f3e100d3590f115804a90d267499fb746b9027a2d7e09808742b43664c4');}
assert.equal(sportMotion['Ice Hockey'],'./sport-motion/ice-hockey.mp4');
{const b=readFileSync('public/sport-motion/ice-hockey.mp4');assert.equal(b.length,3628692);assert.equal(createHash('sha256').update(b).digest('hex'),'11861a7926645b46920b1f72fc7fa14e6bfaaa9a91d9c71dc61eb4d587874c81');}
assert.equal(sportMotion.Luge,'./sport-motion/luge.mp4');
{const b=readFileSync('public/sport-motion/luge.mp4');assert.equal(b.length,3695308);assert.equal(createHash('sha256').update(b).digest('hex'),'2421294dd2bbe9cb34615995c6c76a2357880a7d465b40ff6164967e912f05d0');}
assert.equal(sportMotion.Skeleton,'./sport-motion/skeleton.mp4');
{const b=readFileSync('public/sport-motion/skeleton.mp4');assert.equal(b.length,3660732);assert.equal(createHash('sha256').update(b).digest('hex'),'1c2c251d09dcd76714eb0f1893bd119fb8f2b2f413a5d545960d9aaeff86fb07');}
assert.equal(sportMotion.Snowboarding,'./sport-motion/snowboarding.mp4');
{const b=readFileSync('public/sport-motion/snowboarding.mp4');assert.equal(b.length,3615577);assert.equal(createHash('sha256').update(b).digest('hex'),'6d426a6106e9ac49a3259f7f1f3b31807a534557555eec1a2fdd331e77628153');}
assert.equal(sportMotion.Biathlon,'./sport-motion/biathlon.mp4');
{const b=readFileSync('public/sport-motion/biathlon.mp4');assert.equal(b.length,3603488);assert.equal(createHash('sha256').update(b).digest('hex'),'ecc8fc40853d9ecae4718fdb2f43cc3e3c1766be14b1351d2d7c2dc78cb6c835');}
assert.equal(sportMotion.Cricket,'./sport-motion/cricket.mp4');
{const b=readFileSync('public/sport-motion/cricket.mp4');assert.equal(b.length,3670140);assert.equal(createHash('sha256').update(b).digest('hex'),'65a5fc7aac4c7281b284f881fbe20ecf1863652f5cc002f5280ed4133237eafb');}
assert.equal(sportMotion.Archery,'./sport-motion/archery.mp4');
{const b=readFileSync('public/sport-motion/archery.mp4');assert.equal(b.length,3409274);assert.equal(createHash('sha256').update(b).digest('hex'),'5f46b77229d5e488e00d8cdc829128be7afbd13cc532934a8a156b47df8dc4f1');}
assert.equal(sportMotion.Handball,'./sport-motion/handball.mp4');
{const b=readFileSync('public/sport-motion/handball.mp4');assert.equal(b.length,3672047);assert.equal(createHash('sha256').update(b).digest('hex'),'08539a837a67ec86bb9805d3d3269aaab9197e78e9d924f8c2b748018635a68f');}
assert.equal(sportMotion['Rhythmic Gymnastics'],undefined);
assert.equal(sportMotion['Trampoline Gymnastics'],undefined);
assert.equal(sportMotion['Short Track Speed Skating'],'./sport-motion/short-track.mp4');
{const b=readFileSync('public/sport-motion/short-track.mp4');assert.equal(b.length,3626652);assert.equal(createHash('sha256').update(b).digest('hex'),'aac02a6c30858eedb483e719ccc465179e961d42855ec88a146818e3b007da0e');}
assert.equal(sportMotion['Ski Mountaineering'],'./sport-motion/ski-mountaineering.mp4');
{const b=readFileSync('public/sport-motion/ski-mountaineering.mp4');assert.equal(b.length,3646455);assert.equal(createHash('sha256').update(b).digest('hex'),'ab13a4f6807a2551f2056674d58bc5cf56479101188405db339a272724294e28');}
assert.equal(typeof mountSportMotion(null,'Fencing'),'function');
const original=readFileSync('public/sport-motion/alpinism.mp4');
assert.equal(original.length,2709362);
assert.equal(createHash('sha256').update(original).digest('hex'),'c363404d95e5bde11e1f65db75cce8840c150e95385d4d72dfe90f21a8f9c808');
const source=readFileSync('public/sport-motion.mjs','utf8'),sw=readFileSync('public/sw.js','utf8');
assert.match(source,/video\.preload='none'/);assert.match(source,/video\.loop=false/);
assert.match(source,/prefers-reduced-motion/);assert.match(source,/navigator\.connection\?\.saveData/);
assert.match(sw,/u\.pathname.startsWith\('\/sport-motion\/'\)&&u\.pathname.endsWith\('\.mp4'\)\)return/);
assert(!sw.includes('alpine-skiing.mp4'));
assert(!sw.includes('ski-jumping.mp4'));
assert(!sw.includes('basketball.mp4'));
assert(!sw.includes('baseball.mp4'));
assert(!sw.includes('badminton.mp4'));
assert(!sw.includes('basque-pelota.mp4'));
assert(!sw.includes('table-tennis.mp4'));
assert(!sw.includes('boxing.mp4'));
assert(!sw.includes('golf.mp4'));
assert(!sw.includes('artistic-swimming.mp4'));
assert(!sw.includes('equestrianism.mp4'));
assert(!sw.includes('cross-country-skiing.mp4'));
assert(!sw.includes('roque.mp4'));
assert(!sw.includes('curling.mp4'));
assert(!sw.includes('gymnastics.mp4'));
assert(!sw.includes('freestyle-skiing.mp4'));
assert(!sw.includes('wrestling.mp4'));
assert(!sw.includes('speed-skating.mp4'));
assert(!sw.includes('nordic-combined.mp4'));
assert(!sw.includes('bobsleigh.mp4'));
assert(!sw.includes('figure-skating.mp4'));
assert(!sw.includes('ice-hockey.mp4'));
assert(!sw.includes('luge.mp4'));
assert(!sw.includes('short-track.mp4'));
assert(!sw.includes('ski-mountaineering.mp4'));
assert(!sw.includes('skeleton.mp4'));
assert(!sw.includes('snowboarding.mp4'));
assert(!sw.includes('biathlon.mp4'));
assert(!sw.includes('cricket.mp4'));
assert.match(sw,/u\.pathname==='\/os-kollen-results-loop\.mp4'\|\|u\.pathname==='\/os-kollen-media-rewind\.mp4'\)return/);
assert(!sw.slice(0,sw.indexOf("self.addEventListener('install'")).includes('alpinism.mp4'));
console.log('PASS exact owner-supplied silent film, scoped motion mapping, lazy/range and accessibility guards');

// Film heroes reserve the uncropped screen before playing; static sports keep their banner layout.
const css=readFileSync('public/sport-premium.css','utf8');
assert.match(source,/hero\.classList\.add\('sp-hero-motion'\)/);
assert.match(source,/video\.remove\(\);control\.remove\(\);hero\.classList\.remove\('sp-hero-motion'\)/);
assert.match(css,/\.v2 \.sp-hero\.sp-hero-motion\{width:100%;aspect-ratio:var\(--sp-film-ratio,16\/9\);min-height:0;max-height:none;/);
assert.match(css,/\.v2 \.sp-hero\.sp-hero-motion>img,\.v2 \.sp-hero\.sp-hero-motion>\.sp-hero-video\{object-fit:contain;object-position:center\}/);
assert.equal(sportMotion['Fencing'],'./sport-motion/fencing.mp4');
assert.equal(sportMotion.Handball,'./sport-motion/handball.mp4');
assert.equal(sportMotion['Tug-Of-War'],'./sport-motion/tug-of-war.mp4');
assert.equal(sportMotion['Tug of War'],sportMotion['Tug-Of-War']);
assert.equal(createHash('sha256').update(readFileSync('public/sport-motion/tug-of-war.mp4')).digest('hex'),'ebbc1108bbac7cd1f6dfff5d02fe855a0886a85ef5826c3616e7f1761643c3ad');
assert(!sw.includes('tug-of-war.mp4'));
assert(!sw.includes('handball.mp4'));
assert.deepEqual(new Set(Object.keys(sportMotionFormats)),new Set(Object.values(sportMotion)));
assert.equal(Object.keys(sportMotionFormats).length,49);
const counts={};let derived=0,borderCleaned=0,pillarCleaned=0;
const reviewedBorderFilms=new Set(["alpine-skiing","alpinism","badminton","baseball","basketball","ski-jumping","art-competitions","jeu-de-paume","diving","fencing","football","swimming","modern-pentathlon"].map(x=>"./sport-motion/"+x+".mp4"));
const reviewedPillarFilms=new Set(['./sport-motion/breaking.mp4','./sport-motion/sport-climbing.mp4','./sport-motion/field-hockey.mp4','./sport-motion/sailing.mp4','./sport-motion/water-polo.mp4','./sport-motion/lacrosse.mp4']);
for(const sport of Object.keys(sportMotion)){
 const p=sportMotionPresentation(sport);assert.equal(p.originalSrc,sportMotion[sport]);assert.equal(p.ratio,'16 / 9');assert(Math.abs(p.width/p.height-16/9)<.001);
 const format=sportMotionFormats[p.originalSrc];
 assert.equal(createHash('sha256').update(readFileSync('public/'+p.originalSrc.slice(2))).digest('hex'),format.original.sha256);
 const display=readFileSync('public/'+p.src.slice(2));assert.equal(createHash('sha256').update(display).digest('hex'),format.displaySha256);
 if(p.src!==p.originalSrc){assert.match(p.src,/^\.\/sport-motion\/wide\//);assert(display.length<=3900000);assert.equal(format.method,reviewedBorderFilms.has(p.originalSrc)?'letterbox-edge-v1':reviewedPillarFilms.has(p.originalSrc)?'pillarbox-edge-v1':'panorama-edge-v1');}
 const poster=readFileSync('public/'+p.poster.slice(2));assert.equal(poster.toString('ascii',8,12),'WEBP');assert(poster.length<175000);assert.equal(createHash('sha256').update(poster).digest('hex'),format.posterSha256);
}
for(const f of Object.values(sportMotionFormats)){const [a,b]=f.original.ratio;counts[a+'/'+b]=(counts[a+'/'+b]||0)+1;derived+=f.method==='panorama-edge-v1'?1:0;borderCleaned+=f.method==='letterbox-edge-v1'?1:0;pillarCleaned+=f.method==='pillarbox-edge-v1'?1:0;}
assert.deepEqual(counts,{'16/9':22,'411/256':10,'453/256':11,'3/2':6});assert.equal(derived,27);assert.equal(borderCleaned,13);assert.equal(pillarCleaned,6);
assert.equal(sportMotionPresentation('Fencing').ratio,'16 / 9');
assert.equal(sportMotionPresentation('Curling').ratio,'16 / 9');assert.equal(sportMotionPresentation('Curling').src,'./sport-motion/wide/curling.mp4');
assert.equal(sportMotionPresentation('Alpine Skiing').src,'./sport-motion/wide/alpine-skiing.mp4');
assert.match(readFileSync('public/index.html','utf8'),/<link id="sport-premium-css" rel="stylesheet" href="\.\/sport-premium.css">/);
assert.match(readFileSync('public/sport-premium.mjs','utf8'),/motion\?\.poster\|\|api.photo/);
console.log('PASS 49 exact 16:9 display asset mappings, 27 panoramic, thirteen thin-border and six pillarbox-edge display files, unchanged originals and matching first frames');

// User-approved six new films: fail closed on exact original file hashes and lazy fetch.
assert.equal(sportMotion["Aeronautics"],'./sport-motion/aeronautics.mp4');
{const b=readFileSync('public/sport-motion/aeronautics.mp4');assert.equal(b.length,3704314);assert.equal(createHash('sha256').update(b).digest('hex'),'b9fa37efacb5fce917fd87a85452a286290cd72f96154442aa055db09cb91bc1');assert(!sw.includes('aeronautics.mp4'));}
assert.equal(sportMotion["Breaking"],'./sport-motion/breaking.mp4');
{const b=readFileSync('public/sport-motion/breaking.mp4');assert.equal(b.length,3591917);assert.equal(createHash('sha256').update(b).digest('hex'),'80b0e322c7a9c412c463d0b31b818c5eef9722103deaba5e974907bbb52ab051');assert(!sw.includes('breaking.mp4'));}
assert.equal(sportMotion["Sport Climbing"],'./sport-motion/sport-climbing.mp4');
{const b=readFileSync('public/sport-motion/sport-climbing.mp4');assert.equal(b.length,3653750);assert.equal(createHash('sha256').update(b).digest('hex'),'82f8fb43d5696971280ce0a1f8d72f645fefe147c77a175884d74aaf097d0dcb');assert(!sw.includes('sport-climbing.mp4'));}
assert.equal(sportMotion["Art Competitions"],'./sport-motion/art-competitions.mp4');
{const b=readFileSync('public/sport-motion/art-competitions.mp4');assert.equal(b.length,3580350);assert.equal(createHash('sha256').update(b).digest('hex'),'55055d78cfcd7a0b5b56c7e45a8dd029a0f20a713357853646168e9ea2cb4fe6');assert(!sw.includes('art-competitions.mp4'));}
assert.equal(sportMotion["Jeu De Paume"],'./sport-motion/jeu-de-paume.mp4');
{const b=readFileSync('public/sport-motion/jeu-de-paume.mp4');assert.equal(b.length,3603180);assert.equal(createHash('sha256').update(b).digest('hex'),'2ba25d1ed052e18388f96889a60725e73c51ba22513f5c5c399c9aaf384505df');assert(!sw.includes('jeu-de-paume.mp4'));}
assert.equal(sportMotion["Diving"],'./sport-motion/diving.mp4');
{const b=readFileSync('public/sport-motion/diving.mp4');assert.equal(b.length,3600686);assert.equal(createHash('sha256').update(b).digest('hex'),'5df4dbe1d7245309e4e17ae0d155851d1f164dff44e99b9a5ba53316f7cbb1bb');assert(!sw.includes('diving.mp4'));}
assert.equal(sportMotion['Jeu de Paume'],sportMotion['Jeu De Paume']);
console.log('PASS six new exact user-approved original sport films, lazy assets and aliases');

assert.equal(sportMotion['Fencing'],'./sport-motion/fencing.mp4');
{const b=readFileSync('public/sport-motion/fencing.mp4');assert.equal(b.length,3623978);assert.equal(createHash('sha256').update(b).digest('hex'),'cc63adb04885877a948cf9cb94503beb11c9200ae184a2c89bffe699b5b363f4');assert(!sw.includes('fencing.mp4'));}
assert.equal(sportMotion['Football'],'./sport-motion/football.mp4');
{const b=readFileSync('public/sport-motion/football.mp4');assert.equal(b.length,3634500);assert.equal(createHash('sha256').update(b).digest('hex'),'b0b131cd70540e6887c3d86748e62845a3f5d619db846065a12371672e489e9a');assert(!sw.includes('football.mp4'));}
assert.equal(sportMotion['Hockey'],'./sport-motion/field-hockey.mp4');
{const b=readFileSync('public/sport-motion/field-hockey.mp4');assert.equal(b.length,3629196);assert.equal(createHash('sha256').update(b).digest('hex'),'ede66ee9162ec98d1c4ea1e5c6c0bb11bd2bd54f954f4fe1d3a1d2eafdc6451e');assert(!sw.includes('field-hockey.mp4'));}
assert.equal(sportMotion['Field Hockey'],'./sport-motion/field-hockey.mp4');
{const b=readFileSync('public/sport-motion/field-hockey.mp4');assert.equal(b.length,3629196);assert.equal(createHash('sha256').update(b).digest('hex'),'ede66ee9162ec98d1c4ea1e5c6c0bb11bd2bd54f954f4fe1d3a1d2eafdc6451e');assert(!sw.includes('field-hockey.mp4'));}
assert.equal(sportMotion['Weightlifting'],'./sport-motion/weightlifting.mp4');
{const b=readFileSync('public/sport-motion/weightlifting.mp4');assert.equal(b.length,3221768);assert.equal(createHash('sha256').update(b).digest('hex'),'e473c6ff802f69ddfe6348336f5e6af4885a67d1f7157d8a39ca51272c9e848b');assert(!sw.includes('weightlifting.mp4'));}
console.log('PASS four new exact owner-approved sport films and aliases');

assert.equal(sportMotion.Swimming,'./sport-motion/swimming.mp4');
{const b=readFileSync('public/sport-motion/swimming.mp4');assert.equal(b.length,3626750);assert.equal(createHash('sha256').update(b).digest('hex'),'d3517c953b57cd5995f8752ef8517cced1886de5f42c9a78f680394cda94d880');assert(!sw.includes('swimming.mp4'));}
console.log('PASS owner-approved swimming film');

assert.equal(sportMotion.Sailing,'./sport-motion/sailing.mp4');
{const b=readFileSync('public/sport-motion/sailing.mp4');assert.equal(b.length,3579870);assert.equal(createHash('sha256').update(b).digest('hex'),'eb5030c0a1c0081c603efbacfce6e0836606f885b8e20c3a5bbb63d817542584');assert(!sw.includes('sailing.mp4'));}
console.log('PASS owner-approved sailing film with pillarbox correction');

assert.equal(sportMotion['Water Polo'],'./sport-motion/water-polo.mp4');
{const b=readFileSync('public/sport-motion/water-polo.mp4');assert.equal(b.length,3640757);assert.equal(createHash('sha256').update(b).digest('hex'),'7e7ca47add283ef34e13e332849f1a61ef7775fbb5e78bd3da41de8b81968f2e');assert(!sw.includes('water-polo.mp4'));}
console.log('PASS owner-approved water polo film with pillarbox correction');

assert.equal(sportMotion.Lacrosse,'./sport-motion/lacrosse.mp4');
{const b=readFileSync('public/sport-motion/lacrosse.mp4');assert.equal(b.length,3618084);assert.equal(createHash('sha256').update(b).digest('hex'),'d18ff9b23f2aba4d58a4fb432b008aadbbbb50c8f74c4b9188cd6caf478629ce');assert(!sw.includes('lacrosse.mp4'));}
console.log('PASS owner-approved lacrosse film with pillarbox correction');

assert.equal(sportMotion['Modern Pentathlon'],'./sport-motion/modern-pentathlon.mp4');
{const b=readFileSync('public/sport-motion/modern-pentathlon.mp4');assert.equal(b.length,3603399);assert.equal(createHash('sha256').update(b).digest('hex'),'69327abbeb769595ff952f0742ac39aeef96054bc060b6d288485b3c8396a5b9');assert(!sw.includes('modern-pentathlon.mp4'));}
console.log('PASS owner-approved modern pentathlon film with thin-border correction');
