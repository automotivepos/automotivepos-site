const C="stampcard-v10",F=["./","./index.html","./icon-192.png","./icon-512.png"];
self.addEventListener("install",e=>{e.waitUntil(caches.open(C).then(c=>c.addAll(F)).then(()=>self.skipWaiting()))});
self.addEventListener("activate",e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==C).map(x=>caches.delete(x)))).then(()=>self.clients.claim()))});
self.addEventListener("fetch",e=>{const r=e.request;if(r.method!=="GET")return;
  if(r.mode==="navigate"){e.respondWith(fetch(r).then(x=>{const c=x.clone();caches.open(C).then(ch=>ch.put("./index.html",c));return x}).catch(()=>caches.match("./index.html")));return}
  e.respondWith(caches.match(r).then(x=>x||fetch(r)))});

/* offer alerts: the page tells us which shop to watch; when Chrome wakes us (periodic sync) we look for new offers */
const CF="stampcard-cfg";
self.addEventListener("message",e=>{const d=e.data;if(d&&d.type==="offers-cfg"){e.waitUntil(caches.open(CF).then(c=>c.put("cfg",new Response(JSON.stringify(d)))))}});
async function checkOffers(){
  const c=await caches.open(CF),r=await c.match("cfg");if(!r)return;const cfg=await r.json();
  const lr=await c.match("last"),last=lr?(await lr.json()).at:0;
  const res=await fetch("https://firestore.googleapis.com/v1/projects/"+encodeURIComponent(cfg.projectId)+"/databases/(default)/documents/shopOffers/"+encodeURIComponent(cfg.sid)+"?key="+encodeURIComponent(cfg.apiKey));
  if(!res.ok)return;const j=await res.json(),f=j.fields||{},at=+(f.at&&f.at.integerValue||0);
  if(!at)return;await c.put("last",new Response(JSON.stringify({at})));
  if(last&&at>last){const v=(f.items&&f.items.arrayValue&&f.items.arrayValue.values)||[],t=v[0]&&v[0].mapValue&&v[0].mapValue.fields&&v[0].mapValue.fields.t&&v[0].mapValue.fields.t.stringValue;
    await self.registration.showNotification((cfg.shop||"Shop")+": new offers",{body:t||"Tap to see the latest offers.",icon:"icon-192.png",tag:"offers",renotify:true,data:{url:cfg.url}})}}
self.addEventListener("periodicsync",e=>{if(e.tag==="offers")e.waitUntil(checkOffers().catch(()=>{}))});
self.addEventListener("notificationclick",e=>{e.notification.close();const u=(e.notification.data&&e.notification.data.url)||"./";
  e.waitUntil(self.clients.matchAll({type:"window",includeUncontrolled:true}).then(l=>{for(const c of l){if("focus" in c)return c.focus()}return self.clients.openWindow(u)}))});
