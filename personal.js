import {predict} from './neural'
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
 const mate=moves.find(m=>m.san.endsWith('#'))
 if(mate)return mate.lan
 const pieces=c.fen().split(' ')[0].replace(/[^a-z]/gi,'').length
 const ending=pieces<=10
 const material=c.board().flat().filter(Boolean)
 const bareKing=material.every(p=>p.color===c.turn()||p.type==='k')
 const conversion=ending&&material.some(p=>p.color===c.turn()&&'qr'.includes(p.type))
 const depth=conversion?23:ending?14:8+Math.floor(skill*4)
 const neural=ply>=4?Promise.race([predict(c,rating).catch(()=>null),new Promise(r=>setTimeout(()=>r(null),2400))]):null
 const [[principal],policy]=await Promise.all([analyse(c.fen(),depth,1,conversion?" nodes 450000":""),neural])
 // Do not give up a forced finish, or drift in a technically won ending.
 if(bareKing&&conversion&&principal.score>300&&principal.score<90000&&c.get(principal.line[0].slice(0,2))?.type==='p'){
 const active=moves.filter(m=>m.piece!=='p').map(m=>m.lan)
 if(active.length){
 const [finish]=await analyse(c.fen(),23,1,' nodes 350000 searchmoves '+active.join(' '))
 if(finish?.score>500)return finish.line[0]
 }
 }
 if(Math.abs(principal.score)>90000||ending&&principal.score>110||principal.score>650)return principal.line[0]
 const previous=c.history({verbose:true}).at(-2)
 const counts=opening?Object.values(opening).reduce((a,b)=>a+b,0):0
 function weight(m){
 const popularity=policy?.get(m.lan)??(counts?(opening[m.san]||0)/counts:((freq[m.san.replace(/[+#]/g,'')]||0)+1)**.3)
 const repeat=m.to===previous?.from&&m.from===previous?.to&&!m.captured
 return popularity**((style==='Tricky'?.88:1)*(.83+.26*skill))*bias(m)**.55*(repeat?.18:1)
 }
 const plausible=moves.filter(m=>policy?policy.get(m.lan)>.001:counts&&opening[m.san])
 if(!plausible.length){
 const lines=await analyse(c.fen(),8,5)
 const pool=moves.filter(m=>lines.some(x=>x.line[0]===m.lan&&x.score>=lines[0].score-160))
 return choose(pool,weight).lan
 }
 const candidate=choose(plausible,weight)
 if(candidate.lan===principal.line[0])return candidate.lan
 // Verify the neural choice. Prefer a human alternative unless it allows forced mate.
 const [reply]=await analyse(candidate.after,8)
 if(!reply)return principal.score>100?principal.line[0]:candidate.lan
 const loss=principal.score+reply.score
 const square=reply.line[0].slice(2,4)
 const target=square===candidate.to?candidate:c.get(square)
 const leavesQueen=target?.type==='q'&&target.color===c.turn()&&loss>240
 if(reply.score>90000||leavesQueen||loss>500&&rating>=1400)return principal.line[0]
 if(loss>150&&Math.random()<.13+.4*skill**3)return principal.line[0]
 return candidate.lan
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
 const advice={'Missed mate':'Look for a forced mate before capturing more material.',Endgame:'Activate your king and calculate the pawn race.','Opening play':'Develop one minor piece before moving the same one twice.','Piece safety':'Before moving, check which piece will lose its defender.','Mate defense':'Look for enemy checks before planning your attack.',Calculation:'Calculate their strongest reply before committing.','Ranked review':'Revisit the first costly decision from your last test.'}
 const cue=rush?'Your quick moves have been less reliable. Pause and name their threat first.':advice[focus]||advice.Calculation
 const reason=!samples.length?'I’ll start with six coached moves to establish a baseline.':free.length?free.filter(m=>m.loss>=100).length+' of your last '+free.length+' independent moves lost at least a pawn in evaluation. '+(mode===3?'Try an unassisted test.':insight||'Practice with feedback.'):'You’ve used help on every move so far. '+(mode?'Try finding the next move yourself.':'Finish the opening walkthrough.')
 return {mode,focus,due:overdue[0],cue,reason,samples,free,transfer}
}

