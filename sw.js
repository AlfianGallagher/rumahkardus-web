const CACHE_PREFIX = "rumahkardus-shell-";
const CACHE_NAME = CACHE_PREFIX + "v7";
const APP_SHELL = [
  "./", "./index.html", "./favicon.png", "./icon-192.png", "./icon-512.png",
  "./manifest.webmanifest", "./project.css", "./project-routes.js",
  "./project-i18n.js", "./project-page.js", "./config.js",
  "./p3precomp/", "./assassinscreed/", "./fifastreet/"
];
const scope = new URL(self.registration.scope);
const appPagePaths = new Set(["./", "./index.html","./p3precomp/","./p3precomp/index.html","./assassinscreed/","./assassinscreed/index.html","./fifastreet/","./fifastreet/index.html"].map(p=>new URL(p,scope).pathname));
self.addEventListener("install", event => {
  event.waitUntil(caches.open(CACHE_NAME).then(cache => cache.addAll(APP_SHELL)).then(()=>self.skipWaiting()));
});
self.addEventListener("activate", event => {
  event.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(key=>key.startsWith(CACHE_PREFIX)&&key!==CACHE_NAME).map(key=>caches.delete(key)))).then(()=>self.clients.claim()));
});
self.addEventListener("fetch", event => {
  const request = event.request;
  const url = new URL(request.url);
  if (request.method !== "GET" || url.origin !== scope.origin || !url.pathname.startsWith(scope.pathname)) return;
  const isPage = request.mode === "navigate" && appPagePaths.has(url.pathname);
  if (isPage) {
    // Prefer fresh HTML online; offline, return only the requested public page.
    event.respondWith(fetch(request).then(async response=>{
      if(response.ok) {
        const copy=response.clone();
        try { await caches.open(CACHE_NAME).then(cache=>cache.put(request,copy)); } catch {}
      }
      return response;
    }).catch(async()=>{
      const requestPage=new URL(url.href);requestPage.search="";requestPage.hash="";
      const cache=await caches.open(CACHE_NAME);
      let fallback=await cache.match(request)||await cache.match(requestPage.href);
      if(!fallback && requestPage.pathname.endsWith("/index.html")) {
        requestPage.pathname=requestPage.pathname.slice(0,-"index.html".length);
        fallback=await cache.match(requestPage.href);
      }
      return fallback||new Response("Offline. Reconnect to load this project page.",{status:503,headers:{"Content-Type":"text/plain;charset=utf-8"}});
    }));
    return;
  }
  if (!["script","style","image","manifest"].includes(request.destination)) return;
  event.respondWith(caches.open(CACHE_NAME).then(async cache=>{
    const cached=await cache.match(request);
    if(cached)return cached;
    const response=await fetch(request);
    if(response.ok) await cache.put(request,response.clone());
    return response;
  }));
});
