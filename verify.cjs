const {chromium}=require('playwright')
;(async()=>{
 const b=await chromium.launch({channel:'chrome'})
 try{
 const p=await b.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true})
 p.setDefaultTimeout(14000)
 p.on('pageerror',e=>console.log(e.message))
 await p.goto(process.argv[2]||'https://shaharyar16.github.io/oops-chess/')
 await p.locator('#dock [data-page=Play]').click();await p.waitForSelector('[data-a=line]')
 const tap=a=>p.locator('[data-a='+a+']').first().tap()
 await tap('ask')
 for(const q of ['Why not Nf3?','What is the best move?','What are my weaknesses?','What will they play?','Am I rushing?']){
 await p.fill('#question',q);await tap('send');await p.waitForFunction(()=>!document.querySelector('#response').textContent.includes('Checking the position'));console.log(await p.locator('#response').innerText())
 }
 await p.keyboard.press('Escape')
 await p.evaluate(()=>{
 const db=JSON.parse(localStorage.oops1)
 db.games=[{...db.current,result:'Loss',score:0,moves:Array.from({length:19},(_,i)=>({color:'w',loss:i<5?300:0,theme:'Piece safety',help:false,seconds:i<5?2:9}))}]
 localStorage.oops1=JSON.stringify(db)
 })
 await p.reload();await p.locator('#panel [data-a=train]').tap();console.log(await p.locator('dialog').innerText())
 await p.locator('dialog [data-a=insights]').tap();console.log(await p.locator('dialog').innerText())
 }finally{await b.close()}
})()


