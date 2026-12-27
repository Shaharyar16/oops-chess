import apikey from './cloud-key'
const get=k=>localStorage.getItem('oops-'+k),set=(k,v)=>localStorage.setItem('oops-'+k,v)
const hex=buf=>Array.from(new Uint8Array(buf),v=>v.toString(16).padStart(2,'0')).join('')
const random=n=>crypto.getRandomValues(new Uint8Array(n))
const bytes=s=>Uint8Array.from(s.match(/../g),v=>parseInt(v,16))
const encode=s=>new TextEncoder().encode(s)
const revision=()=>Number(get('revision')||0)
let busy=false,timer
async function request(code,expected,snapshot){
 if(!/^[a-f0-9]{64}$/.test(code))throw Error('Check your pairing code.')
 const token=hex(await crypto.subtle.digest('SHA-256',encode('oops-sync:'+code)))
 const key=await crypto.subtle.importKey('raw',bytes(code),'AES-GCM',false,['encrypt','decrypt'])
 let content=null
 if(snapshot){
 const iv=random(12)
 const compressed=await new Response(new Blob([snapshot]).stream().pipeThrough(new CompressionStream('gzip'))).arrayBuffer()
 const cipher=await crypto.subtle.encrypt({name:'AES-GCM',iv},key,compressed)
 content=hex(iv)+hex(cipher)
 }
 const res=await fetch('https://nftlbcnnkuaruzggzgbk.supabase.co/rest/v1/rpc/chess_sync',{method:'POST',headers:{apikey,'Content-Type':'application/json'},body:JSON.stringify({token,expected,content}),signal:AbortSignal.timeout(16000)})
 if(!res.ok)throw Error('Sync unavailable. Changes kept locally.')
 const data=await res.json()
 if(data.payload){
 const iv=bytes(data.payload.slice(0,24))
 const raw=await crypto.subtle.decrypt({name:'AES-GCM',iv},key,bytes(data.payload.slice(24)))
 data.save=await new Response(new Blob([raw]).stream().pipeThrough(new DecompressionStream('gzip'))).text()
 const parsed=JSON.parse(data.save)
 if(!parsed.current||!Array.isArray(parsed.games)||data.save.includes('<'))throw Error('Invalid save')
 }
 return data
}
function status(text){
 const el=document.querySelector('#syncState')
 if(el)el.textContent=text
 const btn=document.querySelector('[data-a=cloud]')
 if(btn){btn.title=text;btn.dataset.state=get('conflict')?'conflict':!get('code')?'off':get('dirty')?'pending':'on'}
}
export function changed(){
 if(!get('code'))return
 set('dirty',1);clearTimeout(timer);timer=setTimeout(()=>busy?changed():sync(),1300)
}
async function sync(action='auto'){
 if(busy)return
 let code=get('code')
 if(action==='create')code=hex(random(32))
 if(action==='join')code=document.querySelector('#pair').value.trim().toLowerCase().replaceAll(' ','')
 if(!code)return status('Sync off')
 if(get('conflict')&&action==='auto')return status('Choose a save to resolve the conflict.')
 busy=true;status('Syncing…')
 try{
 const snapshot=localStorage.getItem('oops1'),old=revision()
 const joining=action==='join',creating=action==='create',pull=action==='pull'
 let r=await request(code,joining||creating||pull?0:old,creating?snapshot:null)
 if(!creating&&!r.rev)throw Error('No save found. Check the code.')
 if(r.save){
 if(!joining&&!pull&&get('dirty')&&action!=='push'){
 set('conflict',1);status('Two devices changed. Choose which save to keep.');return
 }
 if(action!=='push'){if(get('dirty')&&!joining&&!pull){set('conflict',1);status('Choose which save to keep.');return}
 if((pull||joining||get('conflict'))&&!confirm('Replace this device’s progress with the cloud save?'))return
 if(localStorage.getItem('oops1')!==snapshot)throw Error('Game changed. Sync again.')
 localStorage.setItem('oops1',r.save)
 set('code',code);set('revision',r.rev);set('dirty','');set('conflict','');location.reload();return
 }
 }
 if(!creating&&(get('dirty')||action==='push'))r=await request(code,r.rev,snapshot)
 if(r.conflict){set('conflict',1);status('Open cloud sync to choose a save.');return}
 set('code',code);set('revision',r.rev);set('conflict','')
 set('dirty',localStorage.getItem('oops1')===snapshot?'':1)
 if(creating)cloudPanel()
 status('Synced · revision '+r.rev)
 }catch(err){status(navigator.onLine?err.message:'Offline · changes kept locally')}
 finally{busy=false}
}
export function cloudPanel(){
 const code=get('code'),b=(key,t)=>'<button data-sync="'+key+'">'+t+'</button>'
 document.querySelector('#content').innerHTML='<h2>Cloud sync</h2><p id="syncState" role="status">'+(get('conflict')?'Both devices changed. Choose one copy.':code?'Encrypted · revision '+revision():'Pair your devices with a private code. Only encrypted game data goes to Supabase.')+'</p>'+
 (code?(get('conflict')?b('pull','Keep cloud save')+b('push','Keep this device'):b('now','Sync now'))+'<details><summary>Pair another device</summary><p>Keep this code private. Anyone with it can read and change your games. Save it somewhere safe.</p><textarea readonly id="pair">'+code+'</textarea>'+b('copy','Copy code')+'</details>'+b('unlink','Disconnect this device'):
 b('create','Enable encrypted sync')+'<p>Already enabled elsewhere?</p><textarea id="pair" placeholder="Paste your private code" autocapitalize="off" autocomplete="off" spellcheck="false"></textarea>'+b('join','Connect this device'))
 document.querySelector('dialog').showModal()
}
document.addEventListener('click',async e=>{
 const k=e.target.dataset.sync;if(!k)return; if(busy){status('Finishing current sync…');while(busy)await new Promise(done=>setTimeout(done,150))}
 if(k==='copy'){try{await navigator.clipboard.writeText(get('code'));status('Copied')}catch{document.querySelector('#pair').select()}return}
 if(k==='unlink'){
 if(confirm('Disconnect this device? Keep your code to reconnect.')){for(const k of ['code','dirty','revision','conflict'])set(k,'');cloudPanel();status('Sync off')}return}
 if(k==='push'&&!confirm('Replace the cloud copy with this device’s progress?'))return
 await sync(k)
})
export function bootSync(){
 if(!get('code'))return
 sync()
 window.addEventListener('online',()=>sync())
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)sync()})
}
setInterval(()=>{if(get('code')&&!document.hidden)sync()},30000)

