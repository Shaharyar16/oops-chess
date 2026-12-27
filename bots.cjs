const {chromium}=require('playwright'),{Chess}=require('chess.js'),assert=require('node:assert')
;(async()=>{
 const b=await chromium.launch({channel:'chrome'})
 try{
 const p=await b.newPage();p.setDefaultTimeout(30000)
 p.on('response',r=>{if(/onnx|threaded/.test(r.url()))console.log(r.status(),r.url())});p.on('pageerror',console.error);p.on('console',m=>console.log(m.text().slice(0,180)))
 await p.goto(process.argv[2]||'http://127.0.0.1:4831/')
 await p.waitForFunction(()=>localStorage.oops1)
 for(const [list,match] of [[['f3','e5','g4'],/#/],[['e4','e5','Nf3','Nc6'],/./]]){
 const c=new Chess();const moves=list.map(m=>c.move(m))
 await p.evaluate(({moves,side})=>{let d=JSON.parse(localStorage.oops1);Object.assign(d.current,{side,moves,mode:1,result:null});localStorage.oops1=JSON.stringify(d)}, {moves,side:c.turn()==='w'?'b':'w'})
 await p.reload();await p.waitForFunction(n=>JSON.parse(localStorage.oops1).current.moves.length>n,list.length)
 const m=await p.evaluate(()=>JSON.parse(localStorage.oops1).current.moves.at(-1).san)
 console.log(m,await p.evaluate(()=>document.body.dataset.model));assert.match(m,match)
 }
 }finally{await b.close()}
})()

