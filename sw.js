// Network first, so new content shows up the next time the app opens online.
// Everything (lessons, game, fonts) is cached on first visit, so the course works offline.
const C='ccna-shift-4';
const L=['u0-1','u0-2','u0-3','u0-4','u1-1','u1-2','u1-3','u1-4','u1-5'].map(x=>'lessons/'+x+'.html');
self.addEventListener('install',e=>{self.skipWaiting();e.waitUntil(caches.open(C).then(c=>c.addAll(['./','index.html','game.html','course.css','app.js','sim.js','demos.js','manifest.webmanifest','icons/icon-192.png','icons/icon-512.png',...L])))});
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==C).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{
  if(e.request.method!=='GET')return;
  const u=new URL(e.request.url);
  if(/fonts\.(googleapis|gstatic)\.com$/.test(u.hostname)){
    e.respondWith(caches.match(e.request).then(m=>m||fetch(e.request).then(r=>{const k=r.clone();caches.open(C).then(c=>c.put(e.request,k));return r}).catch(()=>new Response('',{status:504}))));return;
  }
  e.respondWith(fetch(e.request,{cache:'no-cache'}).then(r=>{
    if(r.ok&&u.origin===location.origin){const k=r.clone();caches.open(C).then(c=>c.put(e.request,k))}
    return r;
  }).catch(()=>caches.match(e.request,{ignoreSearch:true}).then(m=>m||caches.match('./'))));
});
