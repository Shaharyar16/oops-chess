let ctx,source,generation=0,active=false,local
function indicate(text){
 const el=document.querySelector('#speechStatus')
 if(el)el.textContent=text
 document.body.dataset.voice=text
}
export function unlock(){
 active=true
 try{ctx??=new (window.AudioContext||window.webkitAudioContext)();if(ctx.state!=='running')ctx.resume()}catch{}
}
export function silence(){
 generation++;window.speechSynthesis?.cancel();if(source){source.stop();source=null}
 indicate('')
}
export function say(line,force=false,offline=false){
 if(force)unlock()
 if(!active||!line)return
 silence()
 const id=generation
 const text=line.replace(/\b([a-h])([1-8])\b/gi,(_,f,r)=>f.toUpperCase()+' '+r).replace(/’/g,"'")
 let started=false
 async function fallback(){
 if(id!==generation||started)return
 started=true;window.speechSynthesis?.cancel()
 try{
 indicate('Preparing voice…')
 local??=import('./voice-local')
 const audio=await (await local).render(text)
 const buffer=await ctx.decodeAudioData(audio)
 if(id!==generation)return
 if(ctx.state!=='running')throw Error('Tap to unlock audio')
 source=ctx.createBufferSource();source.buffer=buffer;source.connect(ctx.destination)
 source.onended=()=>{if(id===generation)indicate('')}
 source.start();indicate('Speaking · offline')
 }catch(e){console.warn('Audio unavailable',e.message);indicate('Tap speaker to retry')}
 }
 const synth=window.speechSynthesis
 if(offline||!synth)return fallback()
 const u=new SpeechSynthesisUtterance(text)
 const en=synth.getVoices().filter(v=>v.lang.startsWith('en'))
 const v=en.find(v=>/Samantha|Daniel|Karen|Google US|Natural/.test(v.name))||en[0]
 if(v)u.voice=v
 u.lang=v?.lang||'en-US';u.rate=1
 u.onstart=()=>{if(id===generation){started=true;indicate('Speaking')}}
 u.onend=()=>{if(id===generation)indicate('')}
 u.onerror=()=>{if(id===generation&&!started)fallback()}
 try{synth.resume();synth.speak(u);setTimeout(fallback,1800)}catch{fallback()}
}
