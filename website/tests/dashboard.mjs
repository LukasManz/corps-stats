import assert from 'node:assert/strict'
import fs from 'node:fs'
import vm from 'node:vm'

const read=name=>JSON.parse(fs.readFileSync('dist/'+name+'.json'))
const source=fs.readFileSync('dist/dashboard.js','utf8')
const stats=vm.runInNewContext('('+source.slice(source.indexOf('function seasonStats'),source.indexOf('function chart'))+')')
const profiles=read('profiles')
for(const file of fs.readdirSync('dist/years').filter(f=>f.endsWith('.json'))){
  const y=file.slice(0,4),events=read('years/'+y)
  const rows=stats(profiles,events,y)
  for(const p of profiles.filter(p=>p.years[y])){
    const row=rows.get(p.name)
    assert.ok(row,p.name+' '+y)
    assert.equal(row.rank,1+[...rows.values()].filter(r=>r.best>row.best).length)
    assert.equal(row.best,Math.max(...row.shows.map(s=>s.score)))
    assert.ok(row.shows.every((s,i)=>!i||row.shows[i-1].event.date<=s.event.date))
  }
  if(y==='2026'){
    const blue=rows.get('Bluecoats')
    assert.equal(blue.rank,1)
    assert.equal(blue.shows.at(-1).score,99.1)
    assert.equal(blue.shows.at(-2).score,98.563)
  }
}
console.log('Dashboard rankings and show order verified')
