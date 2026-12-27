import {readFileSync} from 'node:fs'
import {resolve} from 'node:path'
export default {plugins:[{name:"speech-source",enforce:"pre",load(id){if(id.endsWith("/mespeak/src/ESpeak.js"))return readFileSync(id,"latin1")}}],worker:{format:"es"},resolve:{alias:{'onnxruntime-web':resolve('node_modules/onnxruntime-web/dist/ort.wasm.min.mjs')}}}
 


