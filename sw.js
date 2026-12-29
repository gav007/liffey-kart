'use strict'
// Keep private voices out of Cache Storage even for a private installation.
const prefix='liffey-kart-'+self.registration.scope+'-'
const version=prefix+'1'
const files=['index.html','phone.css','phone.js','core.js','tracks.js','sim.js','render.js',
  'sprites.js','audio.js','my-sounds.js','main.js','share.js','manifest.webmanifest',
  'icon-192.png','icon-512.png']
self.addEventListener('install',event=>event.waitUntil(
  caches.open(version).then(cache=>cache.addAll(files)).then(()=>self.skipWaiting())
))
self.addEventListener('activate',event=>event.waitUntil((async()=>{
  for(const name of await caches.keys())if(name.startsWith(prefix)&&name!==version)await caches.delete(name)
  await self.clients.claim()
})()))
self.addEventListener('fetch',event=>{
  const request=event.request,scope=self.registration.scope
  if(request.method!=='GET'||!request.url.startsWith(scope))return
  const path=request.url.slice(scope.length).split('?')[0]||'index.html'
  if(!files.includes(path))return
  event.respondWith((async()=>{
    const cache=await caches.open(version)
    // Pick up a change of sharing policy on the next online load.
    if(path==='share.js'){
      try{
        const response=await fetch(request,{cache:'no-store'})
        if(response.ok)await cache.put(path,response.clone()).catch(()=>{})
        return response
      }catch{}
    }
    return await cache.match(path)||fetch(request)
  })())
})
