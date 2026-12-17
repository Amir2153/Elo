/* Elo · service worker. Suba o número de VERSION a cada atualização do app. */
const VERSION='elo-v18';
const TILES='elo-tiles-v1';
const SHELL=['./','index.html','css/app.css','js/vault.js','vendor/qrcode/qrcode.js','js/app.js','js/ext.js','js/sync.js','vendor/leaflet/leaflet.js','vendor/leaflet/leaflet.css','fonts/nunito-400.woff2','fonts/nunito-600.woff2','fonts/nunito-700.woff2','fonts/nunito-800.woff2','manifest.webmanifest','icons/icon.svg','icons/icon-192.png'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(VERSION).then(c=>c.addAll(SHELL)).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==VERSION&&k!==TILES).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
async function trim(cache,max){const ks=await cache.keys();if(ks.length>max)await Promise.all(ks.slice(0,ks.length-max).map(k=>cache.delete(k)))}
self.addEventListener('fetch',e=>{
 const r=e.request;if(r.method!=='GET')return;
 const u=new URL(r.url);
 if(u.origin===location.origin){
  e.respondWith(caches.open(VERSION).then(async c=>{
   const hit=await c.match(r,{ignoreSearch:true});
   const net=fetch(r).then(res=>{if(res.ok)c.put(r,res.clone());return res}).catch(()=>hit);
   return hit||net}));
  return}
 if(u.hostname==='tile.openstreetmap.org'){
  e.respondWith(caches.open(TILES).then(async c=>{
   const hit=await c.match(r);if(hit)return hit;
   try{const res=await fetch(r);if(res.ok){c.put(r,res.clone());trim(c,500)}return res}catch(err){return hit||Response.error()}}))}
});
