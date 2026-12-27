const {chromium}=require('playwright')
;(async()=>{
const b=await chromium.launch({channel:'chrome'})
try{
 const ctx=await b.newContext({viewport:{width:390,height:844},hasTouch:true,isMobile:true})
 const p=await ctx.newPage()
 p.on('pageerror',console.error)
 p.setDefaultTimeout(9000)
 await p.goto(process.argv[2]||'http://127.0.0.1:4831/')
 await p.locator('#dock [data-page=Play]').click();await p.waitForSelector('[data-a=line]')
 await p.evaluate(async()=>{await navigator.serviceWorker.ready})
 await ctx.setOffline(true)
 await p.reload()
 await p.locator('#dock [data-page=Play]').click();await p.waitForSelector('[data-a=line]')
 console.log('Offline engine ready')
 const click=a=>p.locator('[data-a="'+a+'"]').first().tap()
 await click('new');await p.selectOption('#kind','Guided');await click('start')
 await click('hint');await click('show');await click('line');await p.locator('form button').tap()
 await p.waitForTimeout(650);console.log(await p.evaluate(()=>[document.body.dataset.page,document.querySelector('#board').getBoundingClientRect().toJSON(),document.querySelector('cg-board').getBoundingClientRect().toJSON()])); const r=await p.locator('cg-board').boundingBox()
 async function tap(x,y){await p.touchscreen.tap(r.x+r.width*(x-.5)/8,r.y+r.height*(8.5-y)/8);await p.waitForTimeout(190)}
 await tap(6,2);await tap(6,3)
 await p.waitForTimeout(1800)
 console.log(await p.locator('article').innerText())
 if(await p.locator('[data-a=continue]').count()){await click('undo');await p.locator('#dock [data-page=Home]').click();await p.locator('#panel [data-a=train]').click();await p.locator('dialog [data-a=drill]').tap();await click('hint');console.log('Drill loaded')}
}finally{await b.close()}
})()


