const {chromium}=require('playwright'),assert=require('node:assert')
;(async()=>{
 const b=await chromium.launch({channel:'chrome'})
 try{
 const p=await b.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true})
 const errors=[]
 p.on('pageerror',e=>{errors.push(e);console.log(e.message)})
 p.on('console',m=>console.log(m.text().slice(0,150)))
 p.setDefaultTimeout(13000)
 await p.addInitScript(()=>{
 window.voiced=[]
 const start=AudioBufferSourceNode.prototype.start
 AudioBufferSourceNode.prototype.start=function(...args){window.voiced.push([this.buffer.duration,this.buffer.getChannelData(0).some(x=>x>.01)]);return start.apply(this,args)}
 })
 await p.goto(process.argv[2]||'http://127.0.0.1:4831/')
 await p.waitForSelector('.hero')
 await p.screenshot({path:'home.png'})
 const tap=sel=>p.locator(sel).first().tap()
 await tap('[data-a=settings]');await tap('dialog [data-a=speak]');await p.waitForFunction(()=>window.voiced.length>0,null,{timeout:95000})
 console.log('voice',await p.evaluate(()=>[window.voiced,document.body.dataset.voice]))
 await p.keyboard.press('Escape')
 await tap('#dock [data-page=Academy]');await tap('[data-page=lesson-mateIn1]')
 await tap('#revealLesson');await p.screenshot({path:'lesson.png'})
 await tap('#out');await tap('[data-page=group0]');await tap('[data-page=lesson-book0]')
 const r=await p.locator('#practice').boundingBox()
 const square=async(x,y)=>{await p.touchscreen.tap(r.x+(x-.5)*r.width/8,r.y+(8.5-y)*r.width/8);await p.waitForTimeout(125)}
 await square(5,2);await square(5,4);await p.waitForTimeout(880);console.log(await p.innerText('#instruction'))
 await tap('#dock [data-page=Play]');await p.screenshot({path:'board.png'})
 console.log(await p.evaluate(()=>[document.body.dataset.model,window.voiced]))
 await p.waitForTimeout(500);console.log(await p.evaluate(()=>[innerWidth,innerHeight,document.querySelector('#dock').getBoundingClientRect().toJSON(),document.elementFromPoint(345,816)?.outerHTML.slice(0,90)]));await tap('#dock [data-page=Progress]');await tap('#dock [data-page=Coach]');await tap('#dock [data-page=Home]')
 await p.setViewportSize({width:1360,height:900});await p.screenshot({path:'large.png'})
 assert(!errors.length)
 }finally{await b.close()}
})()

