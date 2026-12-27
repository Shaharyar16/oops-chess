import * as ort from 'onnxruntime-web'
import {phonemize} from 'phonemizer'
let model,latest=0
const cache=new Map(),styles=new Map()
async function file(path){
 const r=await fetch(path)
 if(!r.ok)throw Error('Voice file unavailable')
 return r.arrayBuffer()
}
async function load(root){
 ort.env.wasm.numThreads=1
 ort.env.wasm.wasmPaths=root
 const vocab=(await (await fetch(root+'tokenizer.json')).json()).model.vocab
 const session=await ort.InferenceSession.create(await file(root+'model_quantized.onnx'),{executionProviders:['wasm']})
 return {session,vocab}
}
async function render(session,vocab,style,text){
 let ipa=''
 for(const part of text.match(/[^,;:!?.]+|[,;:!?.]+/g)||[]){
 if(/^[,;:!?.]/.test(part)){ipa+=part+' ';continue}
 ipa+=(await phonemize(part.trim(),'en-us')).join(' ')
 }
 const tokens=Array.from(ipa.trim().replaceAll('r','ɹ').replaceAll('ʲ','j').replaceAll('x','k'),c=>vocab[c]).filter(n=>n!=null)
 const chunks=[]
 while(tokens.length){
 let size=Math.min(440,tokens.length)
 if(size<tokens.length){const space=tokens.lastIndexOf(vocab[' '],size);if(space>240)size=space}
 const ids=[0,...tokens.splice(0,size),0]
 const feeds={
 input_ids:new ort.Tensor('int64',BigInt64Array.from(ids,BigInt),[1,ids.length]),
 style:new ort.Tensor('float32',style.slice((ids.length-2)*256,(ids.length-1)*256),[1,256]),
 speed:new ort.Tensor('float32',Float32Array.of(1.01),[1])
 }
 const out=await session.run(feeds)
 chunks.push(out[session.outputNames[0]].data.slice())
 }
 const pcm=new Float32Array(chunks.reduce((s,x)=>s+x.length+3600,0))
 let cursor=0
 for(const chunk of chunks){pcm.set(chunk,cursor);cursor+=chunk.length+3600}
 return pcm
}
onmessage=async({data:{root,text,id,voice}})=>{
 latest=id
 if(!text)return
 try{
 model??=load(root)
 const {session,vocab}=await model
 if(id!==latest)return
 const key=voice+text
 if(!cache.has(key)){
 if(cache.size>=8)cache.delete(cache.keys().next().value)
 // Share an in-flight synthesis with the player when the preceding clip finishes.
 const pending=(async()=>{
 if(!styles.has(voice))styles.set(voice,new Float32Array(await file(root+voice+'.bin')))
 return render(session,vocab,styles.get(voice),text)
 })()
 cache.set(key,pending)
 pending.catch(()=>cache.delete(key))
 }
 const pcm=await cache.get(key)
 if(id>0&&id===latest)postMessage({id,pcm})
 }catch(e){postMessage({id,error:e.message})}
}
