import assert from 'node:assert/strict'
import {questionIntent22,answerArchive22} from '../public/ask-v22.mjs'
// Preserve the hotfix's single-token safety regression with the new
// explicit selection mechanism. The synthetic rows are deliberately
// separate from release data and cannot modify any archive identity.
const rec={year:'2024',season:'Summer',sport:'Swimming',event:'x',medal:'Gold',noc:'SWE'}
const make=(id,name)=>({id,name,records:[rec]})
const data={people:[make('a','Eriksson'),make('b','Anna Eriksson'),make('c','Sarah Sjöström'),make('d','Michael Phelps')],editions:[{year:'2024',season:'Summer'}],medals:[],complete:true}
const checks=[
 ['Hur många medaljer har Eriksson?',true],['Hur många medaljer har Sjöström?',true],
 ['Hur många medaljer har Phelps i simning 2024?',true],['Jämför Sarah Sjöström och Phelps',true],
 ['Jämför Sjöström och Michael Phelps',true],['Hur många medaljer har Sarah Sjöström?',false],
 ['Jämför Sarah Sjöström och Michael Phelps',false],['Hur många medaljer har Michael Phelps i simning 2024?',false]
]
for(const [text,expected] of checks){const q=questionIntent22(text);assert.ok(q,text);const a=answerArchive22(q,data);assert.equal(a.status==='clarify',expected,text);if(expected){assert.ok(a.choices.length,text);assert.equal(a.links.length,0,text)}}
assert.equal(answerArchive22(questionIntent22('Hur många medaljer har Eriksson?'),data,{person:'unrelated'}).status,'clarify')
assert.equal(answerArchive22(questionIntent22('Hur många medaljer har Eriksson?'),data,{person:'b'}).status,'ok')
console.log('ASK single-token identity guard: 10 local regression checks PASS (explicit selection)')
