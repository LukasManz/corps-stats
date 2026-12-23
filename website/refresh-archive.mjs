// Run from website/ after updating dist/years, then commit api/archive.mjs.
import { readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { gzipSync } from 'node:zlib'
const target = 'api/archive.mjs'
const marker = '\nconst archive = '
const source = readFileSync(target, 'utf8')
if (!source.includes(marker)) throw Error('Expected the standalone archive handler')
const data = {}
for (const name of readdirSync('dist/years').sort()) {
  if (!/^\d{4}\.json$/.test(name)) continue
  const bytes = readFileSync('dist/years/' + name)
  const shows = JSON.parse(bytes)
  if (!Array.isArray(shows) || !shows.length) throw Error('Empty season ' + name)
  data[name.slice(0,4)] = gzipSync(bytes, {level:9}).toString('base64')
}
if (Object.keys(data).length < 53) throw Error('Incomplete season directory')
writeFileSync(target, source.split(marker)[0] + marker + JSON.stringify(data, null, 2) + '\n')
