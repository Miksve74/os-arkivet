import assert from 'node:assert/strict'
import {heroGames,stepHero,lookupHero} from '../public/hero-games.mjs'
import {existsSync} from 'node:fs'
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
