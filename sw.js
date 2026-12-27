const key='oops-chess-1798358472595'
const root=self.registration.scope
self.addEventListener('install',e=>e.waitUntil(caches.open(key).then(c=>c.addAll(["app.webmanifest","chess-license.txt","credits.txt","GPL.txt","grain.svg","icon.png","icons-license.txt","index.html","ljspeech.onnx","maia-license.txt","maia3_5m.onnx","move.mp3","ort-license.txt","ort-wasm-simd-threaded.mjs","ort-wasm-simd-threaded.wasm","phonemizer-license.txt","stockfish-19-lite-single.js","stockfish-19-lite-single.wasm","take.mp3","assets/index-B-f2iWCT.js","assets/index-BWVuK04V.css","assets/maia.worker-CUXIt6TK.js","assets/ort.wasm.min-IrigZZb-.js","assets/speech.worker-4Ss57wAf.js"])).then(()=>self.skipWaiting())))
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('oops-chess-')&&k!==key).map(k=>caches.delete(k)))).then(()=>self.clients.claim())))
self.addEventListener('fetch',e=>{
 if(e.request.method!=='GET'||!e.request.url.startsWith(root))return
 e.respondWith(caches.open(key).then(async c=>(await c.match(e.request.mode==='navigate'?'index.html':e.request,{ignoreSearch:true}))||fetch(e.request)))
})