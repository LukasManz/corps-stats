import { readFileSync, readdirSync, writeFileSync } from 'node:fs'
const read = file => JSON.parse(readFileSync('dist/'+file))
const corps = read('profiles.json').map(({name,years,count}) =>
  [name,Object.keys(years),[...new Set(Object.values(years).flat())].filter(n=>n!==name),count])
const {names,events} = read('judges.json')
const yearsByJudge = new Map()
for(const [,,date,,,,,panel] of events){
  for(const [key] of panel){
    if(!names[key])continue
    if(!yearsByJudge.has(key))yearsByJudge.set(key,new Set())
    yearsByJudge.get(key).add(date.slice(0,4))
  }
}
const judges = [...yearsByJudge].map(([key,years])=>[names[key],[...years].sort()])
const seasons = readdirSync('dist/years').filter(f=>/^\d{4}\.json$/.test(f)).map(f=>f.slice(0,4)).sort().reverse()
const shows = seasons.flatMap(year=>read('years/'+year+'.json').map(e=>
  [e.id,e.date,e.name,e.location,e.division||''])).sort((a,b)=>b[1].localeCompare(a[1]))
writeFileSync('dist/search-index.json', JSON.stringify({seasons,corps,judges,shows})+'\n')
console.log({seasons:seasons.length,corps:corps.length,judges:judges.length,shows:shows.length})
