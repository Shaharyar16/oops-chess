const {chromium}=require('playwright'),assert=require('node:assert')
;(async()=>{
const b=await chromium.launch({channel:'chrome'})
try{
const url=process.argv[2]||'http://127.0.0.1:4831/'
async function open(){
 const p=await b.newPage({viewport:{width:390,height:844}})
 p.on('pageerror',e=>console.error(e.message));p.on('dialog',d=>d.accept())
 p.on('response',r=>{if(r.status()>=400)console.log(r.status(),r.url().split('?')[0])})
 p.setDefaultTimeout(22000)
 await p.goto(url);await p.locator('#dock [data-page=Play]').click();await p.waitForSelector('[data-a=line]')
 return p
}
const click=(p,k)=>p.locator('[data-a='+k+']').first().click()
const a=await open()
await a.screenshot({path:'new.png'})
await a.locator('#dock [data-page=Home]').click();await a.locator('#panel [data-a=train]').first().click();await a.waitForTimeout(300);await a.screenshot({path:'coach.png'});await a.keyboard.press('Escape')
await click(a,'settings');await a.selectOption('#theme','Midnight');await a.keyboard.press('Escape')
await click(a,'cloud');await a.click('[data-sync=create]')
await a.waitForSelector('summary');await a.click('summary')
const code=await a.inputValue('#pair')
assert.equal(code.length,64)
const p=await open();await click(p,'cloud');await p.fill('#pair',code);await p.click('[data-sync=join]')
await p.waitForSelector('body[data-theme=Midnight]')
console.log('Loaded private save on second device')
await click(p,'settings');await p.selectOption('#theme','Walnut');await p.keyboard.press('Escape')
await p.waitForFunction(()=>localStorage.getItem('oops-revision')==='2')
await a.keyboard.press('Escape');await click(a,'cloud');await a.click('[data-sync=now]')
await a.waitForSelector('body[data-theme=Walnut]').catch(async e=>{console.log(await a.locator('body').innerText());throw e})
console.log('Synced back')
await a.locator('#dock [data-page=Play]').click();await click(a,'new');await a.selectOption('#personality','Attacker');await a.selectOption('#side','Black');await click(a,'start');await a.waitForSelector('[data-a=line]')
console.log(await a.locator('#op').innerText(),await a.locator('article').innerText())
}finally{await b.close()}
})()

