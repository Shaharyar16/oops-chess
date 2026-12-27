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
 generation++;window.speechSynthesis?.cancel()
 if(source){source.onended=null;source.stop();source=null}
 local?.postMessage({id:generation})
 indicate('')
}
export function voices(){
 return ['Neural · US English','Device default',...(window.speechSynthesis?.getVoices()||[]).filter(v=>v.lang.startsWith('en')&&!/[<>&]/.test(v.name)).map(v=>v.name)]
}
function play(pcm,id){
 if(id!==generation)return
 if(!ctx||ctx.state!=='running'){indicate('Tap the speaker to enable audio');return}
 const buffer=ctx.createBuffer(1,pcm.length,22050)
 buffer.copyToChannel(pcm,0)
 source=ctx.createBufferSource();source.buffer=buffer;source.connect(ctx.destination)
 source.onended=()=>{if(id===generation){source=null;indicate('')}}
 source.start();indicate('Speaking')
}
export function say(line,force=false,voice){
 if(force)unlock()
 if(!active||!line)return
 silence()
 const id=generation
 const text=line.replace(/\b([a-h])([1-8])\b/gi,(_,f,r)=>f.toUpperCase()+' '+['','one','two','three','four','five','six','seven','eight'][r]).replace(/’/g,"'").replace(/\.{2,}/g,'.').slice(0,420)
 const synth=window.speechSynthesis
 function device(){
 if(id!==generation)return
 if(!synth){indicate('Audio unavailable · tap to retry');return}
 const u=new SpeechSynthesisUtterance(text)
 const en=synth.getVoices().filter(v=>v.lang.startsWith('en'))
 const v=en.find(v=>v.name===voice)||en.find(v=>/Samantha|Daniel|Karen|Google US|Natural/.test(v.name))||en[0]
 if(v)u.voice=v
 u.lang=v?.lang||'en-US';u.rate=.98
 u.onstart=()=>{if(id===generation)indicate('Speaking · device')}
 u.onend=()=>{if(id===generation)indicate('')}
 u.onerror=()=>{if(id===generation)indicate('Choose another voice in Settings')}
 synth.resume();synth.speak(u)
 }
 if(voice&&voice!==voices()[0])return device()
 indicate('Preparing neural voice…')
 try{
 local??=new Worker(new URL('./speech.worker.js',import.meta.url),{type:'module'})
 local.onmessage=({data})=>{
 if(data.id!==generation)return
 if(data.error){console.warn(data.error);device()}else play(data.pcm,id)
 }
 local.onerror=e=>{console.warn(e.message);local?.terminate();local=null;device()}
 local.postMessage({id,text,root:new URL('./',document.baseURI).href})
 }catch{device()}
}
