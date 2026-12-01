const V='scan-v64';
const FILES=['./','./index.html','./manifest.json','./icon-192.png','./icon-512.png','./sfx/ok.mp3','./sfx/bad.mp3'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(V).then(c=>Promise.all(FILES.map(f=>fetch(new Request(f,{cache:'reload'})).then(r=>r.ok&&c.put(f,r)).catch(()=>{})))).then(()=>self.skipWaiting()));});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==V).map(k=>caches.delete(k)))).then(()=>self.clients.claim()));});
// 網頁本身:有網路時一律抓最新版(略過瀏覽器暫存),沒網路才用手機裡存的
self.addEventListener('fetch',e=>{
  const r=e.request;
  if(r.method!=='GET'||new URL(r.url).origin!==location.origin)return;
  e.respondWith(fetch(new Request(r,{cache:'reload'})).then(res=>{if(res.ok){const cp=res.clone();caches.open(V).then(c=>c.put(r,cp));}return res;}).catch(()=>caches.open(V).then(c=>c.match(r,{ignoreSearch:true}))));
});
