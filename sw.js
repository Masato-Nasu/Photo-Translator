const CACHE = "photo-translator-pwa-v19-security1";
const scope = new URL(self.registration.scope);
const root = scope.href;
const urls = ["./","./app.js?v=20261212-security1","./manifest.json","./icons/icon-192.png","./icons/icon-512.png"].map(x=>new URL(x,scope).href);
const allowed = new Set(urls);
self.addEventListener("install",e=>e.waitUntil((async()=>{
 const c=await caches.open(CACHE);
 for(const url of urls){
  const r=await fetch(new Request(url,{cache:"reload",redirect:"error",credentials:"omit",referrerPolicy:"no-referrer"}));
  if(!r.ok||r.redirected||((r.headers.get("content-type")||"").includes("text/html") !== (url===root)))throw Error("App asset unavailable");
  await c.put(url,r);
 }
 await self.skipWaiting();
})()));
self.addEventListener("activate",e=>e.waitUntil((async()=>{
 for(const key of await caches.keys())if(key.startsWith("photo-translator-pwa-")&&key!==CACHE)await caches.delete(key);
 await self.clients.claim();
})()));
self.addEventListener("fetch",e=>{
 const req=e.request,url=new URL(req.url);
 if(req.method!=="GET"||req.headers.has("Authorization")||url.origin!==scope.origin)return;
 if(req.mode==="navigate"){
  if(url.pathname!==scope.pathname&&url.pathname!==new URL("index.html",scope).pathname)return;
  e.respondWith((async()=>{try{return await fetch(req,{cache:"no-store"})}catch{return (await (await caches.open(CACHE)).match(root))||Response.error()}})());return;
 }
 if(!allowed.has(url.href))return;
 e.respondWith((async()=>{const c=await caches.open(CACHE);return (await c.match(url.href))||fetch(req)})());
});
