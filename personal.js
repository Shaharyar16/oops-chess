import human from './human.json'
import {analyse} from './engine'
export const styles=['Balanced','Attacker','Solid','Tricky']
export const styleText=['A varied mix of human choices.','Prefers forcing checks and captures.','Favors development and castling.','Explores less common replies.']
function choose(pool,weight){
 const w=pool.map(weight),total=w.reduce((a,b)=>a+b,0)
 let roll=Math.random()*total
 return pool[w.findIndex(v=>(roll-=v)<0)]||pool[0]
}
export async function opponent(c,rating,style='Balanced'){
 const skill=Math.max(0,Math.min(1,(rating-200)/1800))
 const moves=c.moves({verbose:true}),history=c.history(),ply=history.length
 if(moves.length===1)return moves[0].lan
 const band=rating<900?0:rating<1550?1:2
 const opening=human.book[band+' '+history.join(' ')]
 const freq=human.policy[String(band)+(ply<16?0:ply<50?1:2)]
 function bias(m){
 const check=/[+#]/.test(m.san)
 if(style==='Attacker')return check?3:m.captured?2.2:['e4','e5','c5','f4'].includes(m.san)?1.6:1
 if(style==='Solid')return m.san.startsWith('O')?4:ply<16&&['n','b'].includes(m.piece)?2.3:m.piece==='q'?0.45:1
 return 1
 }
 const known=moves.filter(m=>opening?.[m.san])
 if(known.length&&Math.random()<.94)return choose(known,m=>opening[m.san]**(style==='Tricky'?.48:.94)*bias(m)).lan
 const lines=await analyse(c.fen(),4+Math.floor(skill*8),Math.min(moves.length,Math.round(9-6*skill)))
 const scores=new Map(lines.map(x=>[x.line[0],x.score]))
 const last=c.history({verbose:true}).at(-1)?.to
 const top=lines[0].score
 const miss=Math.random()<.43*(1-skill)**1.7
 const candidates=miss?moves:moves.filter(m=>scores.has(m.lan))
 return choose(candidates,m=>{
 const familiar=(2+(freq[m.san.replace(/[+#]/g,'')]||0))**(style==='Tricky'?.17:.33)
 const reply=m.to===last&&m.captured?3:1
 const value=miss?1:Math.exp(Math.max(-30,(scores.get(m.lan)-top)/(12+190*(1-skill)**2)))
 return value*familiar*bias(m)*reply
 }).lan
}
export function plan(db){
 const games=[...(db.current&&!db.current.result?[db.current]:[]),...db.games].slice(0,45)
 const samples=games.flatMap(g=>g.moves.filter(m=>m.color===g.side&&m.loss!=null).reverse().map(m=>({...m,mode:g.mode}))).slice(0,240)
 const recent=samples.slice(0,50)
 const free=recent.filter(m=>!m.help)
 const rate=ms=>(ms.filter(m=>m.loss<100).length+2)/(ms.length+4)
 const ability=rate(free)
 const byTheme={}
 for(const [i,m] of samples.entries()){
 if(m.loss<50)continue
 const key=m.theme||'Calculation'
 byTheme[key]=(byTheme[key]||0)+Math.exp(-i/40)*(m.loss>=220?3:m.loss>=100?2:1)
 }
 for(const e of db.errors)byTheme[e.theme]=(byTheme[e.theme]||0)+1/(1+(e.streak||0))
 const focus=Object.keys(byTheme).sort((a,b)=>byTheme[b]-byTheme[a])[0]||'Opening play'
 const overdue=db.errors.filter(e=>e.due<=Date.now()).sort((a,b)=>Number(b.theme===focus)-Number(a.theme===focus)||a.due-b.due)
 const fast=free.filter(m=>m.seconds>0&&m.seconds<4),slow=free.filter(m=>m.seconds>=4)
 const rush=fast.length>=5&&slow.length>=5&&rate(fast)+.15<rate(slow)
 // Estimate transfer: after training in a mode, how often did independent decisions hold up in the next game?
 const transfer=[0,1,2].map(mode=>{
 let n=0,good=0
 games.slice(1).forEach((g,i)=>{
 if(g.mode!==mode||g.moves.length<6)return
 const next=games[i]
 for(const m of next.moves.filter(m=>m.color===next.side&&m.loss!=null&&!m.help).slice(0,10)){n++;if(m.loss<100)good++}
 })
 return {mode,n,score:(good+4)/(n+8)}
 })
 const learned=transfer.filter(t=>t.n>=12).sort((a,b)=>b.score-a.score)
 let mode=samples.length<6?0:free.length<8||ability<.65?1:ability<.85?2:3
 let insight=''
 if(mode!==3&&learned.length>=2&&learned[0].score>learned[1].score+.08&&samples.length>10&&games[0]?.mode!==0){
 mode=learned[0].mode
 insight=' Your next-game independent results have been strongest after this mode.'
 }
 const advice={'Opening play':'Develop one minor piece before moving the same one twice.','Piece safety':'Before moving, check which piece will lose its defender.','Mate defense':'Look for enemy checks before planning your attack.',Calculation:'Calculate their strongest reply before committing.','Ranked review':'Revisit the first costly decision from your last test.'}
 const cue=rush?'Your quick moves have been less reliable. Pause and name their threat first.':advice[focus]||advice.Calculation
 const reason=!samples.length?'I’ll start with six coached moves to establish a baseline.':free.length?free.filter(m=>m.loss>=100).length+' of your last '+free.length+' independent moves lost at least a pawn in evaluation. '+(mode===3?'Try an unassisted test.':insight||'Practice with feedback.'):'You’ve used help on every move so far. '+(mode?'Try finding the next move yourself.':'Finish the opening walkthrough.')
 return {mode,focus,due:overdue[0],cue,reason,samples,free,transfer}
}
