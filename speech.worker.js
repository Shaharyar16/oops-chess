import * as ort from 'onnxruntime-web'
import {phonemize} from 'phonemizer'
import settings from './speech.json'
let model,latest=0
const cache=new Map()
async function load(root){
 ort.env.wasm.numThreads=1
 ort.env.wasm.wasmPaths=root
 const response=await fetch(root+'ljspeech.onnx')
 if(!response.ok)throw Error('Voice model unavailable')
 return ort.InferenceSession.create(await response.arrayBuffer(),{executionProviders:['wasm']})
}
onmessage=async({data:{root,text,id}})=>{
 latest=id
 if(!text)return
 try{
 model??=load(root)
 const session=await model
 if(latest!==id)return
 if(cache.has(text))return postMessage({id,pcm:cache.get(text)})
 const phrases=await phonemize(text,'en-us')
 const ids=[1,0]
 for(const symbol of phrases.join('. ')+(text.endsWith('?')?'?':'.')){
 const mapped=settings.phoneme_id_map[symbol]
 if(mapped)ids.push(...mapped,0)
 }
 ids.push(2)
 const feeds={
 input:new ort.Tensor('int64',BigInt64Array.from(ids,BigInt),[1,ids.length]),
 input_lengths:new ort.Tensor('int64',BigInt64Array.of(BigInt(ids.length)),[1]),
 scales:new ort.Tensor('float32',Float32Array.of(.59,1.02,.38),[3])
 }
 const result=await session.run(feeds)
 const pcm=result[session.outputNames[0]].data.slice()
 if(cache.size>12)cache.delete(cache.keys().next().value)
 cache.set(text,pcm)
 postMessage({id,pcm})
 }catch(e){postMessage({id,error:e.message})}
}

