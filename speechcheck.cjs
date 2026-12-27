const {chromium}=require('playwright'),assert=require('node:assert/strict')
;(async()=>{
 const browser=await chromium.launch({channel:'chrome'})
 try{
 const p=await browser.newPage()
 p.on('response',r=>{if(r.status()>=400)console.log(r.status(),r.url())});p.on('pageerror',console.error);p.on('console',m=>console.log(m.text().slice(0,100)))
 await p.addInitScript(()=>{
 window.trace=[]
 const start=AudioBufferSourceNode.prototype.start,stop=AudioBufferSourceNode.prototype.stop
 AudioBufferSourceNode.prototype.start=function(...a){window.trace.push(['start',performance.now(),this.buffer.duration]);this.addEventListener('ended',()=>window.trace.push(['end',performance.now()]));return start.apply(this,a)}
 AudioBufferSourceNode.prototype.stop=function(...a){trace.push(['stop',performance.now()]);return stop.apply(this,a)}
 })
 await p.goto(process.argv[2]||'http://127.0.0.1:4831/')
 await p.waitForFunction(()=>document.querySelector('[data-a=line]'));await p.click('#dock [data-page=Play]')
 await p.waitForTimeout(4500);console.log(await p.evaluate(()=>[window.trace,document.body.dataset.voice,document.body.dataset.page,document.querySelector('#copy').innerText]));await p.waitForFunction(()=>trace.length>0,null,{timeout:160000})
 console.log('started');await p.click('main [data-a=ask]')
 await p.fill('#question','Why not Nf3?')
 await p.click('[data-a=send]')
 await p.waitForTimeout(6500);console.log(await p.evaluate(()=>[trace,document.body.dataset.voice,document.querySelector("#response")?.textContent]));await p.waitForFunction(()=>trace.length>=3,null,{timeout:90000})
 const events=await p.evaluate(()=>trace)
 console.log(events);assert.deepEqual(events.slice(0,3).map(x=>x[0]),['start','end','start'])
 }finally{await browser.close()}
})()


