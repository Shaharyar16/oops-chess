const {chromium}=require('playwright'),fs=require('fs')
;(async()=>{
 const {createServer}=await import('vite')
 const server=await createServer({server:{hmr:false,host:'127.0.0.1',port:0}})
 await server.listen()
 const b=await chromium.launch({channel:'chrome'})
 const mode=process.argv[2],log=(...x)=>{fs.appendFileSync(mode+'.log',x.join(' ')+'\n')}
 try{await Promise.all((mode.startsWith('games')?[[1200,800],[2000,1600],[800,200]]:[800,1200,1600,2000]).map(async k=>{
 const p=await b.newPage();p.on('pageerror',e=>log(e.message));p.on('console',m=>log(k,m.text().slice(0,90)))
 await p.goto(server.resolvedUrls.local[0]+'benchmark.html')
 await p.waitForFunction(()=>window.test!==undefined)
 if(Array.isArray(k))return log(k,JSON.stringify(await p.evaluate(k=>match(...k),k)))
 const rows=require('./samples.json')[k]
 const r=await p.evaluate(([rows,k,mode])=>test(rows,k,mode),[mode==='human'?rows:mode==='base'?rows.slice(0,20):rows.slice(120,200),k,mode])
 fs.writeFileSync(mode+k+'.json',JSON.stringify(r));log(k,r.length,r[0].map((_,i)=>Math.round(100*r.reduce((s,row)=>s+row[i],0)/r.length)/100))
 }))}finally{await b.close();await server.close()}
})()
