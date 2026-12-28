import assert from 'node:assert/strict'
import {requiresFullAthleteName} from '../public/ask-ui.mjs'
import {questionIntent21} from '../public/ask-v21.mjs'
const checks=[
 ['Hur många medaljer har Eriksson?',true],['Hur många medaljer har Sjöström?',true],
 ['Hur många medaljer har Phelps i simning 2008?',true],['Jämför Sarah Sjöström och Phelps',true],
 ['Jämför Sjöström och Michael Phelps',true],['Hur många medaljer har Sarah Sjöström?',false],
 ['Jämför Sarah Sjöström och Michael Phelps',false],['Hur många medaljer tog Sverige i friidrott 2024?',false],
 ['Vem vann herrarnas 100 meter 2024?',false],['Hur många medaljer har Michael Phelps i simning 2008?',false]
]
for(const [text,expected] of checks){const q=questionIntent21(text);assert.ok(q,text);assert.equal(requiresFullAthleteName(q),expected,text)}
console.log('ASK single-token identity guard: 10 local regression checks PASS')
