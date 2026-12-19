import assert from 'node:assert/strict'
import {heroGames,stepHero,lookupHero} from '../public/hero-games.mjs'
import {readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
assert.equal(heroGames.length,55)
assert.equal(new Set(heroGames.map(g=>g.id)).size,55)
assert.equal(heroGames[0].id,'2026-Winter')
assert.equal(heroGames.at(-1).id,'1896-Summer')
assert.equal(heroGames.filter(g=>g.season==='Winter').length,25)
assert.equal(heroGames.filter(g=>g.season==='Summer').length,30)
for(let i=1;i<heroGames.length;i++)assert.ok(+heroGames[i-1].year>=+heroGames[i].year)
assert.equal(stepHero(0,-1),0)
assert.equal(stepHero(0,1),1)
assert.equal(stepHero(54,1),54)
const games=[{year:'1952',season:'Summer',city:'Helsinki'},{year:'1952',season:'Winter',city:'Oslo'}]
assert.equal(lookupHero('1952-Winter',games).city,'Oslo')
assert.equal(lookupHero('1952-Summer',games).city,'Helsinki')

// No silent omissions, duplicate illustrations, or broken files.
const imageHashes=new Set()
for(const game of heroGames){
 const bytes=readFileSync(new URL('../public/'+game.image,import.meta.url))
 assert.ok(bytes.length>10000,game.id+' illustration is too small')
 assert.equal(bytes.subarray(0,4).toString(),'RIFF',game.id)
 assert.equal(bytes.subarray(8,12).toString(),'WEBP',game.id)
 imageHashes.add(createHash('sha256').update(bytes).digest('hex'))
}
assert.equal(imageHashes.size,heroGames.length)
