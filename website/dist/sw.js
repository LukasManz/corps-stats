// Only public, same-origin archive assets are eligible for offline storage.
const prefix='corpsstats-offline-'
const cacheName=prefix+'v1'
const shell=[
  '/index.html','/about.html','/api.html','/corps.html','/dashboard.html','/history.html',
  '/judges.html','/legal.html','/records.html','/scores.html','/tracker.html',
  '/archive.css','/corps.css','/dashboard.css','/docs.css','/judges.css','/records.css','/tracker.css','/web.css',
  '/browse.js','/corps.js','/dashboard.js','/docs.js','/favorites.js','/finals.js','/judges.js',
  '/nav.js','/pwa.js','/records.js','/scores.js','/seasons.js','/theme.js','/tracker.js',
  '/manifest.json','/icon.svg','/inter.woff2','/dci-finals-2024.jpg','/profiles.json',
  '/years/2026.json','/subscores/2026.json'
]
const optional=/^\/(?:(?:years|subscores)\/\d{4}|judges|search-index|records-(?:all|\d{4}s))\.json$/
self.addEventListener('install',event=>{
  event.waitUntil(caches.open(cacheName).then(cache=>cache.addAll(shell)))
})
self.addEventListener('activate',event=>{
  event.waitUntil((async()=>{
    const keys=await caches.keys()
    await Promise.all(keys.filter(k=>k.startsWith(prefix)&&k!==cacheName).map(k=>caches.delete(k)))
    await self.clients.claim()
  })())
})

// A scores page can load entirely through the API. Save its static equivalent too.
self.addEventListener('message',event=>{
  const year=event.data?.year
  if(typeof year!=='string'||!/^\d{4}$/.test(year))return
  const files=['/years/'+year+'.json']
  if(+year>=2013)files.push('/subscores/'+year+'.json')
  event.waitUntil(caches.open(cacheName).then(cache=>Promise.allSettled(files.map(async path=>{
    if(!await cache.match(path))await cache.add(path)
  }))))
})
self.addEventListener('fetch',event=>{
  const request=event.request,url=new URL(request.url)
  if(request.method!=='GET'||url.origin!==self.location.origin||request.headers.has('range'))return
  const path=url.pathname==='/'?'/index.html':url.pathname
  if(!shell.includes(path)&&!optional.test(path))return
  // HTML query parameters select a view client-side. All views use the same file.
  event.respondWith((async()=>{
    let response
    try{response=await fetch(request)}catch{}
    if(response?.ok){
      if(!response.redirected&&!response.headers.get('cache-control')?.includes('no-store')){
        try{
          const cache=await caches.open(cacheName)
          await cache.put(path,response.clone())
        }catch{ /* A full cache must not block online access. */ }
      }
      return response
    }
    if(response&&response.status<500)return response
    const saved=await caches.match(path,{cacheName})
    return saved||response||new Response('Not saved offline',{status:503})
  })())
})
