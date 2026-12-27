import onnxruntime as ort, numpy as np,json,subprocess,os
os.makedirs('public/prompts',exist_ok=True)
opt=ort.SessionOptions()
opt.intra_op_num_threads=3
s=ort.InferenceSession('public/model_quantized.onnx',opt)
for name in ['af_heart','am_michael']:
 styles=np.fromfile('public/'+name+'.bin',np.float32).reshape(-1,256)
 for i,t in enumerate(json.load(open('tokens.json'))):
  y=s.run(None,{'input_ids':np.array([t],dtype=np.int64),'style':styles[[len(t)-2]],'speed':np.array([1.01],np.float32)})[0]
  subprocess.run(['ffmpeg','-loglevel','error','-y','-f','f32le','-ar','24000','-i','-','-b:a','64k',f'public/prompts/{name}{i}.mp3'],input=y.tobytes(),check=True)
