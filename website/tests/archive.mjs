import worker from '../api/archive.mjs'
import assert from 'node:assert/strict'
import fs from 'node:fs'
async function call(p,s=200,method='GET'){
 const r=await worker.fetch(new Request('https://example.org/api/v1/'+p,{method,headers:{Origin:'https://example.com'}}))
 assert.equal(r.status,s,p)
 assert.equal(r.headers.get('x-corpsstats-backend'),'vercel')
 assert.equal(r.headers.get('access-control-allow-origin'),'*')
 if(method==='GET')return r.json()
}
let n=0
for(const year of (await call('seasons')).seasons){
 const data=JSON.parse(fs.readFileSync('dist'+'/years/'+year+'.json'))
 const f=data.find(s=>s.name==='Finals')
 assert.deepEqual((await call('finals/'+year)).results,f.results)
 assert.deepEqual((await call('shows/'+year+'/'+f.id)).results,f.results)
 assert.equal((await call('shows/'+year)).count,data.length)
 const scores=await call('scores/'+year)
 assert.equal(scores.count,data.flatMap(x=>x.results).length)
 n+=scores.count
}
assert.equal(n,56745)
assert.equal((await call('finals/1999')).results.filter(x=>x.place===1).length,2)
const b=await call('scores/2026?corps=bluecoats&date=2026-08-08')
assert.equal(b.scores[0].score,99.1)
await call('shows/2000/invalid',404)
await call('scores/2020',404)
await call('scores/2000?date=2000-02-31',400)
await call('seasons',405,'POST')
await call('seasons',204,'OPTIONS')
await call('finals/2026',200,'HEAD')
console.log(n,'scores verified')
assert.deepEqual(await call('health'), { backend: 'vercel', seasons: 53 })
