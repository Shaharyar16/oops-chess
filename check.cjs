const {chromium}=require('playwright')
;(async()=>{
const b=await chromium.launch({channel:'chrome',headless:true})
try{
const p=await b.newPage({viewport:{width:390,height:844}})
p.setDefaultTimeout(6500)
p.on('pageerror',console.error);p.on('console',m=>console.log(m.text().slice(0,110)))
await p.goto(process.argv[2]||'http://127.0.0.1:4831/')
const click=a=>p.locator('[data-a="'+a+'"]').first().click()
await p.locator('#dock [data-page=Play]').click();await p.waitForTimeout(1500)
console.log(await p.locator('body').innerText())
await p.screenshot({path:'phone.png'})
async function tap(file,rank){const r=await p.locator('cg-board').boundingBox();await p.mouse.click(r.x+(file-.5)*r.width/8,r.y+(8.5-rank)*r.height/8);await p.waitForTimeout(170)}
await tap(5,2);await tap(5,4);await p.waitForTimeout(1800);console.log(await p.locator('#moves').innerText())
await click('settings');await p.selectOption('#theme','Walnut');await p.keyboard.press('Escape')
await p.setViewportSize({width:1340,height:880});await p.waitForTimeout(400);await p.screenshot({path:'desk.png'})
await click('new');await p.selectOption('#kind','Ranked');await p.selectOption('#side','Black');await click('start');await p.waitForTimeout(1000)
console.log(await p.locator('body').innerText())
await click('resign');await click('confirm');await click('stats');console.log(await p.locator('dialog').innerText())
}finally{await b.close()}
})()
