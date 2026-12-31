/* ASCENDR · service worker: guarda la app (no los datos) para que abra al instante y sin conexión.
   v5.04 · Cada versión de la app tiene su propia copia (CACHE = 'ascendr-' + VERSION) con TODOS sus archivos, descargados
   juntos al instalarse (sin la caché HTTP). Los archivos propios se sirven desde esa copia, así la app abre sin esperar a la
   red y nunca mezcla archivos de dos versiones. Al publicar una versión hay que cambiar VERSION (= APP_VER de app31.js) y,
   si cambia la lista de archivos de index.html, PRECACHE: el navegador ve el sw.js nuevo, descarga la versión completa y la
   app muestra «Hay una versión nueva · Actualizar». Lo que no está en la lista (p. ej. docs/MANUAL.md) va primero a la red.
   La librería de Supabase (versión fija): copia guardada y actualización en segundo plano. Los datos nunca pasan por aquí. */
const VERSION='7.03.1';
const CACHE='ascendr-'+VERSION;
const PRECACHE=['./','index.html','manifest.webmanifest','icon.svg','icon-fis.svg','css/ascendr.css','css/v3.css','css/v4.css','css/v5.css','js/app01.js','js/app02.js','js/app03.js','js/app04.js','js/app05.js','js/app06.js','js/app07.js','js/app08.js','js/app10.js','js/app11.js','js/app12.js','js/app13.js','js/app14.js','js/app15.js','js/app16.js','js/app17.js','js/app18.js','js/app19.js','js/app20.js','js/app21.js','js/app22.js','js/app23.js','js/app24.js','js/app25.js','js/app26.js','js/app27.js','js/app28.js','js/app29.js','js/app30.js','js/app31.js','js/app32.js','js/app33.js','js/app34.js','js/app35.js','js/app36.js','js/app37.js','js/app38.js','js/app39.js','js/app40.js','js/app41.js','js/app42.js','js/app43.js','js/app44.js','js/app45.js','js/app46.js','js/app47.js','js/app48.js','js/app49.js','js/app09.js'];
const WAIT=4000;
self.addEventListener('install',e=>{e.waitUntil(caches.open(CACHE).then(c=>c.addAll(PRECACHE.map(u=>new Request(u,{cache:'reload'})))).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==CACHE&&k.startsWith('ascendr-')).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{const r=e.request;if(r.method!=='GET')return;const u=new URL(r.url);
  const own=u.origin===self.location.origin,lib=u.hostname==='cdn.jsdelivr.net'&&u.pathname.includes('supabase-js');
  if(!own&&!lib)return;
  if(own&&u.searchParams.has('vchk'))return; /* comprobación de versión de app41.js: siempre a la red */
  if(lib){e.respondWith(caches.open(CACHE).then(async c=>{const hit=await c.match(r);
    const net=fetch(r).then(res=>{if(res&&(res.ok||res.type==='opaque'))c.put(r,res.clone());return res}).catch(()=>hit);
    return hit||net}));return}
  e.respondWith(caches.open(CACHE).then(async c=>{
    /* la app: de la copia de esta versión (la página, sin parámetros, es index.html) */
    const hit=await c.match(r,{ignoreSearch:true})||(r.mode==='navigate'?await c.match('index.html'):undefined);if(hit)return hit;
    /* el resto: primero la red; sin conexión o si tarda más de 4 s, la copia que haya */
    const net=fetch(r,{cache:'no-cache'}).then(res=>{if(res&&res.ok)c.put(r,res.clone());return res});net.catch(()=>{});
    let timer;const slow=new Promise(res=>{timer=setTimeout(()=>res(null),WAIT)});
    try{const res=await Promise.race([net,slow]);clearTimeout(timer);if(res)return res;return await net}
    catch(err){clearTimeout(timer);return (await caches.match(r,{ignoreSearch:true}))||Response.error()}}))});
