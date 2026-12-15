/* ASCENDR · service worker: guarda la app (no los datos) para que abra sin conexión.
   v3.03 · Archivos propios: primero la red (siempre la versión publicada) y, si no hay conexión o tarda más de
   4 s, la copia guardada. La librería de Supabase (versión fija): copia guardada y actualización en segundo plano.
   Las llamadas a Supabase (datos) nunca pasan por la caché. */
const CACHE='ascendr-v2';
const SHELL=['./','index.html','css/ascendr.css','icon.svg','manifest.webmanifest'];
const WAIT=4000;
self.addEventListener('install',e=>{e.waitUntil(caches.open(CACHE).then(c=>c.addAll(SHELL)).then(()=>self.skipWaiting()).catch(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{const r=e.request;if(r.method!=='GET')return;const u=new URL(r.url);
  const own=u.origin===self.location.origin,lib=u.hostname==='cdn.jsdelivr.net'&&u.pathname.includes('supabase-js');
  if(!own&&!lib)return;
  if(lib){e.respondWith(caches.open(CACHE).then(async c=>{const hit=await c.match(r);
    const net=fetch(r).then(res=>{if(res&&(res.ok||res.type==='opaque'))c.put(r,res.clone());return res}).catch(()=>hit);
    return hit||net}));return}
  /* propios: red primero (sin la caché HTTP del navegador, para no recibir una copia de hace minutos) */
  e.respondWith(caches.open(CACHE).then(async c=>{
    const fallback=async()=>(await c.match(r,{ignoreSearch:true}))||(r.mode==='navigate'?await c.match('index.html'):undefined)||Response.error();
    const net=fetch(r,{cache:'no-cache'}).then(res=>{if(res&&res.ok)c.put(r,res.clone());return res});net.catch(()=>{});
    let timer;const slow=new Promise(res=>{timer=setTimeout(()=>res(null),WAIT)});
    try{const res=await Promise.race([net,slow]);clearTimeout(timer);if(res)return res;
      const hit=await c.match(r,{ignoreSearch:true});if(hit)return hit;return await net}
    catch(err){clearTimeout(timer);return fallback()}}))});
