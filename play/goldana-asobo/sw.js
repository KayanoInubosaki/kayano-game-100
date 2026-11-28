const cacheName = 'goldana-' + self.registration.scope + '-BUILD_REVISION';
const local = path => new URL(path,self.registration.scope).href;
async function fillCache(repair=false) {
  const cache = await caches.open(cacheName);
  const response = (repair && await cache.match(local('catalog.json'))) || await fetch(local('catalog.json'),{cache:'reload'});
  if (!response.ok) throw Error('catalog');
  const data = await response.clone().json();
  const files = ['index.html','style.css','main.js','manifest.json','assets/icon192.png','assets/icon512.png',...data.images,...data.songs.map(s=>s.url),...Object.values(data.sounds)];
  for(let i=0;i<files.length;i+=10){
    const batch=files.slice(i,i+10);
    const pending=repair ? (await Promise.all(batch.map(async f=>(await cache.match(local(f))) ? null : f))).filter(Boolean) : batch;
    await cache.addAll(pending.map(f=>new Request(local(f),{cache:'reload'})));
  }
  await cache.put(local('catalog.json'),response);
}
self.addEventListener('install',event=>event.waitUntil(fillCache().then(()=>self.skipWaiting())));
self.addEventListener('message',event=>{
  if(event.data==='verify-cache' && event.ports[0]) event.waitUntil(fillCache(true).then(
    ()=>event.ports[0].postMessage(true),()=>event.ports[0].postMessage(false)
  ));
});
self.addEventListener('activate',e=>e.waitUntil((async()=>{
  for(const key of await caches.keys()) if(key.startsWith('goldana-'+self.registration.scope+'-') && key!==cacheName) await caches.delete(key);
  await self.clients.claim();
})()));
self.addEventListener('fetch',event=>{
  if(!event.request.url.startsWith(self.registration.scope) || event.request.method!=='GET') return;
  event.respondWith((async()=>{
    const cache=await caches.open(cacheName);
    return await cache.match(event.request.mode==='navigate'?local('index.html'):event.request) || fetch(event.request);
  })());
});
