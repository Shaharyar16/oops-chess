import {Maia3} from 'maia3-js/web'
let model
onmessage=async({data:{root,id,input}})=>{
 try{
 model??=(async()=>{
 const response=await fetch(root+'maia3_5m.onnx')
 if(!response.ok)throw Error('Model unavailable')
 const net=new Maia3({modelBytes:await response.arrayBuffer(),wasmPaths:root,numThreads:1,topK:1})
 await net.load()
 return net
 })()
 const net=await model
 const moves=input?(await net.predict(input)).moves:null
 postMessage({id,moves})
 }catch(e){postMessage({id,error:e.message})}
}
