import assert from 'node:assert/strict'
import {readFileSync,readdirSync,existsSync} from 'node:fs'
import vm from 'node:vm'
const source=file=>readFileSync('dist/'+file,'utf8')
const manifest=JSON.parse(source('manifest.json'))
assert.equal(manifest.display,'standalone')
assert.equal(manifest.start_url,'/')
for(const icon of [...manifest.icons,{src:'/apple-touch-icon.png',sizes:'180x180'}]){
  const bytes=readFileSync('dist'+icon.src)
  assert.equal(bytes.toString('ascii',1,4),'PNG')
  assert.equal(bytes.readUInt32BE(16)+'x'+bytes.readUInt32BE(20),icon.sizes)
}
const handlers={}
const shell=vm.runInNewContext(source('sw.js')+'\nshell',{self:{location:{origin:'https://example.org'},addEventListener:(k,f)=>handlers[k]=f},URL})
for(const path of shell)assert.ok(existsSync('dist'+path),path)
for(const page of readdirSync('dist').filter(file=>file.endsWith('.html'))){
  assert.ok(shell.includes('/'+page),page)
  assert.match(source(page),/rel="manifest" href="\/manifest.json"/)
  assert.match(source(page),/src="\/pwa.js"/)
}
for(const path of ['/api/v1/seasons','/api/v1/finals/2026','https://example.com/scores.html']){
  handlers.fetch({request:new Request(new URL(path,'https://example.org')),respondWith(){assert.fail(path)}})
}
console.log('App icons, offline assets and API exclusions verified')
