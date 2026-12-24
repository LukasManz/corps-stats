import assert from 'node:assert/strict'
import fs from 'node:fs'
import vm from 'node:vm'

const read = path => JSON.parse(fs.readFileSync('dist/'+path))
let count=0, events=0
const shows=new Set()
for(const file of fs.readdirSync('dist/subscores')){
 const season=read('years/'+file)
 for(const [id,fields] of Object.entries(read('subscores/'+file))){
  const e=season.find(s=>s.id===id)
  assert.ok(e?.slug && (e.judges || e.assignments),id)
  shows.add(e.slug)
  events++
  for(const [key,[type,marks]] of Object.entries(fields)){
   assert.match(type,/^(CA|RP|TA|CP)\*?$/)
   for(const [name,pair] of Object.entries(marks)){
    const row=e.results.find(r=>r.corps===name)
    const score=key.startsWith('j')?row.marks[Number(key.slice(1))]:row.captions[key]
    assert.equal(pair.length,2)
    assert.ok(pair.every(n=>Number.isInteger(n)&&n>0&&n<=10000))
    assert.equal(pair[0]+pair[1],Math.round(score*1000),[id,key,name].join(' '))
    count++
   }
  }
 }
}
console.log(count,'verified pairs across',events,'division recaps at',shows.size,'shows')

// Exercise the table with the same data used by the offline archive.
const elements={}
const get=id=>elements[id]??={setAttribute(){}}
const context=vm.createContext({
 Element:class {},document:{getElementById:get},profileLink:name=>name,
 finals:read('years/2026.json').find(e=>e.name==='Finals'),
 data:read('subscores/2026.json')
})
const run=code=>vm.runInContext(code,context)
run(fs.readFileSync('dist/scores.js','utf8').trim().replace(/start\(\)$/,''))
run("year.value='2026';show.value=finals.id;lookup.set(show.value,finals);splits=data;recap=true;panel.value='visual';refresh()")
assert.match(get('table').innerHTML,/Comp \+ Achv/)
assert.match(get('table').innerHTML,/19\.700<sup[^<]+<\/sup><small[^>]+>9\.800 \+ 9\.900/)
get('splitToggle').onclick()
assert.doesNotMatch(get('table').innerHTML,/class="split"/)
get('splitToggle').onclick()
run("recap=false;caption.value='visual_analysis';refresh()")
assert.match(get('table').innerHTML,/9\.800 \+ 9\.900/)
run("splits={};render()")
assert.ok(get('splitTools').hidden)
assert.doesNotMatch(get('table').innerHTML,/class="split"/)
assert.match(get('table').innerHTML,/19\.700/)
