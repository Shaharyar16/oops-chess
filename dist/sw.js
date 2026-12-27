const key='oops-chess-1798356386679'
const root=self.registration.scope
self.addEventListener('install',e=>e.waitUntil(caches.open(key).then(c=>c.addAll(["app.webmanifest","chess-license.txt","credits.txt","GPL.txt","grain.svg","icon.png","icons-license.txt","index.html","move.mp3","stockfish-19-lite-single.js","stockfish-19-lite-single.wasm","take.mp3","assets/index-B8pdJmLx.js","assets/index-BJs9z3TJ.css"])).then(()=>self.skipWaiting())))
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('oops-chess-')&&k!==key).map(k=>caches.delete(k)))).then(()=>self.clients.claim())))
self.addEventListener('fetch',e=>{
 if(e.request.method!=='GET'||!e.request.url.startsWith(root))return
 e.respondWith(caches.open(key).then(async c=>(await c.match(e.request.mode==='navigate'?'index.html':e.request,{ignoreSearch:true}))||fetch(e.request)))
})