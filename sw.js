/* ASCENDR · service worker: guarda la app (no los datos) para que abra sin conexión.
   Archivos propios y la librería de Supabase: se sirven de la caché y se actualizan en segundo plano.
   Las llamadas a Supabase (datos) nunca pasan por la caché. */
const CACHE='ascendr-v1';
const SHELL=['./','index.html','css/ascendr.css','icon.svg','manifest.webmanifest'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(CACHE).then(c=>c.addAll(SHELL)).then(()=>self.skipWaiting()).catch(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{const r=e.request;if(r.method!=='GET')return;const u=new URL(r.url);
  const own=u.origin===self.location.origin,lib=u.hostname==='cdn.jsdelivr.net'&&u.pathname.includes('supabase-js');
  if(!own&&!lib)return;
  e.respondWith(caches.open(CACHE).then(async c=>{const hit=await c.match(r,{ignoreSearch:own});
    const net=fetch(r).then(res=>{if(res&&(res.ok||res.type==='opaque'))c.put(r,res.clone());return res}).catch(()=>hit||(r.mode==='navigate'?c.match('index.html'):undefined));
    return hit||net}))});
