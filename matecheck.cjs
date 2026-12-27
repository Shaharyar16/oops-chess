const {chromium}=require('playwright'),{Chess}=require('chess.js'),assert=require('node:assert')
;(async()=>{
const b=await chromium.launch({channel:'chrome'})
try{
 const p=await b.newPage()
 p.on('pageerror',console.error)
 await p.goto(process.argv[2]||'http://127.0.0.1:4831/')
 await p.waitForFunction(()=>localStorage.oops1)
 const puzzle=require('./puzzles.json').mateIn2[0]
 const c=new Chess(puzzle[1]),line=puzzle[2].split(' ')
 const first=c.move(line[0])
 await p.evaluate(({first,fen})=>{
 const db=JSON.parse(localStorage.oops1)
 db.current={mode:3,side:first.color,start:fen,bot:200,style:'Tricky',date:Date.now(),moves:[first]}
 db.voice=false
 localStorage.oops1=JSON.stringify(db)
 },{first,fen:puzzle[1]})
 await p.reload()
 await p.waitForFunction(()=>JSON.parse(localStorage.oops1).current.moves.length===2)
 const reply=await p.evaluate(()=>JSON.parse(localStorage.oops1).current.moves[1].lan)
 c.move(reply)
 const answers=c.moves()
 assert(answers.length)
 for(const m of answers){
 c.move(m);assert(c.moves().some(m=>m.endsWith('#')));c.undo()
 }
 console.log('Forced mate in two against every defense',puzzle[3],reply,answers.length)
}finally{await b.close()}
})()
