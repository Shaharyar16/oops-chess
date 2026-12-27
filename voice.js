import prompts from './prompts.json'
let playing=false,nextLine,ctx,source,generation=0,active=false,local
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
 playing=false;nextLine=null;generation++;window.speechSynthesis?.cancel()
 if(source){source.onended=null;source.stop();source=null}
 local?.postMessage({id:generation})
 indicate('')
}
export function voices(){
 return ['Heart · US English','Michael · US English','Device default',...(window.speechSynthesis?.getVoices()||[]).filter(v=>v.lang.startsWith('en')&&!/[<>&]/.test(v.name)).map(v=>v.name)]
}
function finish(id){
 if(id!==generation)return
 playing=false;source=null;indicate('')
 const pending=nextLine;nextLine=null
 if(pending)pending()
}
function play(pcm,id){
 if(id!==generation)return
 if(!ctx||ctx.state!=='running'){indicate('Tap the speaker to enable audio');return}
 const buffer=ctx.createBuffer(1,pcm.length,24000)
 buffer.copyToChannel(pcm,0)
 startBuffer(buffer,id)
}
function startBuffer(buffer,id){
 if(id!==generation)return
 source=ctx.createBufferSource();source.buffer=buffer;source.connect(ctx.destination)
 playing=true;source.onended=()=>finish(id)
 source.start();indicate('Speaking')
}
export function say(line,force=false,voice){
 if(force)unlock()
 if(!active||!line)return
 const queued=playing&&!force
 if(!queued)silence()
 const id=generation
 const text=line.replace(/\b([a-h])([1-8])\b/gi,(_,f,r)=>f.toUpperCase()+' '+['','one','two','three','four','five','six','seven','eight'][r]).replace(/’/g,"'").replace(/\.{2,}/g,'.')
 const synth=window.speechSynthesis
 const name=voice===voices()[1]?'am_michael':'af_heart'
 const prompt=prompts.indexOf(text)
 const neural=!voice||['Neural · US English',...voices().slice(0,2)].includes(voice)
 if(queued){
 nextLine=()=>say(line,false,voice)
 if(neural&&prompt<0){
 local??=new Worker(new URL('./speech.worker.js',import.meta.url),{type:'module'})
 local.postMessage({id:-id,text,voice:name,root:new URL('./',document.baseURI).href})
 }
 return
 }
 function device(){
 if(id!==generation)return
 if(!synth){indicate('Audio unavailable · tap to retry');return}
 const u=new SpeechSynthesisUtterance(text)
 const en=synth.getVoices().filter(v=>v.lang.startsWith('en'))
 const v=en.find(v=>v.name===voice)||en.find(v=>/Samantha|Daniel|Karen|Google US|Natural/.test(v.name))||en[0]
 if(v)u.voice=v
 u.lang=v?.lang||'en-US';u.rate=.98
 u.onstart=()=>{if(id===generation){playing=true;indicate('Speaking · device')}}
 u.onend=()=>finish(id)
 u.onerror=()=>{finish(id);if(id===generation)indicate('Choose another voice in Settings')}
 synth.resume();synth.speak(u)
 }
 if(!neural)return device()
 if(prompt>=0&&ctx){
 fetch('./prompts/'+name+prompt+'.mp3').then(r=>r.arrayBuffer()).then(b=>ctx.decodeAudioData(b)).then(b=>startBuffer(b,id)).catch(device)
 return
 }
 indicate('Preparing neural voice…')
 try{
 local??=new Worker(new URL('./speech.worker.js',import.meta.url),{type:'module'})
 local.onmessage=({data})=>{
 if(data.id!==generation)return
 if(data.error){console.warn(data.error);device()}else play(data.pcm,id)
 }
 local.onerror=e=>{console.warn(e.message);local?.terminate();local=null;device()}
 local.postMessage({id,text,voice:voice===voices()[1]?'am_michael':'af_heart',root:new URL('./',document.baseURI).href})
 }catch{device()}
}
