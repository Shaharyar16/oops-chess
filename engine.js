import {Chess} from 'chess.js'
const engine=new Worker(new URL('./stockfish-19-lite-single.js',document.baseURI).href)
let queue=Promise.resolve()
export function analyse(fen,depth=11,n=1){
 const task=queue.then(()=>new Promise(resolve=>{
 const result=[]
 engine.onmessage=({data})=>{
 const info=data.match(/multipv (\d+) score (cp|mate) (-?\d+).* pv (.+)/)
 if(info){
 const [,i,type,value,pv]=info
 result[i-1]={score:type==='cp'?+value:Math.sign(value)*(100000-Math.abs(value)),line:pv.trim().split(' ')}
 }
 if(data.startsWith('bestmove'))resolve(result.filter(Boolean))
 }
 for(const cmd of ['setoption name MultiPV value '+n,'position fen '+fen,'go depth '+depth])engine.postMessage(cmd)
 }))
 queue=task
 return task
}
export const names={p:'pawn',n:'knight',b:'bishop',r:'rook',q:'queen',k:'king'}
export function play(c,u){return c.move({from:u.slice(0,2),to:u.slice(2,4),promotion:u[4]||'q'})}
export function describe(m){return m.isKingsideCastle()?'Castle kingside':m.isQueensideCastle()?'Castle queenside':names[m.piece][0].toUpperCase()+names[m.piece].slice(1)+(m.captured?' takes '+names[m.captured]+' on ':' to ')+m.to+(m.promotion?', promote to '+names[m.promotion]:'')}
export function reason(fen,u){
 const c=new Chess(fen),check=c.inCheck(),m=play(c,u)
 if(c.isCheckmate())return 'Checkmate. The king has no escape and the check cannot be stopped.'
 if(m.isKingsideCastle()||m.isQueensideCastle())return 'Tuck the king away and bring your rook closer to the center.'
 if(m.promotion)return 'Your pawn reaches the last rank and turns into a '+names[m.promotion]+'.'
 const all=c.board().flat().filter(Boolean)
 const hit=p=>c.attackers(p.square,m.color).includes(m.to)
 const targets=all.filter(p=>p.color!==m.color&&p.type!=='p'&&hit(p))
 const defended=all.find(p=>p.color===m.color&&c.isAttacked(p.square,c.turn())&&hit(p))
 if(targets.length>1)return 'Fork. Your '+names[m.piece]+' attacks both the '+targets.slice(0,2).map(p=>names[p.type]+' on '+p.square).join(' and the ')+'.'
 if(m.captured)return 'Take the '+names[m.captured]+' on '+m.to+'. '+(c.inCheck()?'You also give check.':'Check whether they can recapture.')
 if(check)return 'This gets your king out of check.'
 if(c.inCheck())return 'Give check. Your opponent must deal with the threat to their king.'
 if(defended)return 'Add a defender to the attacked '+names[defended.type]+' on '+defended.square+'.'
 if(targets.length)return 'Put pressure on the '+names[targets[0].type]+' on '+targets[0].square+'.'
 if(m.piece==='p'&&['e4','d4','e5','d5'].includes(m.to))return 'Claim space in the center. Pawns here restrict where the other side can develop.'
 if('nb'.includes(m.piece)&&'18'.includes(m.from[1]))return 'Develop your '+names[m.piece]+' from the back rank and give it more influence over the board.'
 const squares=['d4','d5','e4','e5'].filter(square=>hit({square}))
 if(squares.length)return 'Your '+names[m.piece]+' now controls '+squares.join(' and ')+' in the center.'
 return 'Look at the likely reply before committing. Compare how active your pieces are afterward.'
}
export async function bot(c,rating){
 const skill=Math.max(0,Math.min(1,(rating-200)/1800)),legal=c.moves({verbose:true})
 if(c.history().length===0)return ['e2e4','e2e4','d2d4','g1f3'][Math.floor(Math.random()*4)]
 const choices=await analyse(c.fen(),4+Math.floor(skill*8),Math.min(legal.length,Math.round(10-8*skill)))
 if(Math.random()<.34*(1-skill)**2){
 const pool=legal.flatMap(m=>Array(m.captured?5:m.san.includes('+')?4:'nb'.includes(m.piece)?3:1).fill(m.lan))
 return pool[Math.floor(Math.random()*pool.length)]
 }
 const weights=choices.map((x,i)=>Math.exp((x.score-choices[0].score)/(180*(1-skill)**2+10)-i*(.18+skill)))
 let r=Math.random()*weights.reduce((a,b)=>a+b)
 return choices[weights.findIndex(w=>(r-=w)<=0)]?.line[0]||choices[0].line[0]
}
export function updateRating(p,opponent,score){
 const q=Math.log(10)/400,g=1/Math.sqrt(1+3*q*q*80**2/Math.PI**2),e=1/(1+10**(-g*(p.rating-opponent)/400))
 const variance=1/(1/p.rd**2+q*q*g*g*e*(1-e))
 p.rating=Math.max(0,Math.round(p.rating+q*g*variance*(score-e)))
 p.rd=Math.max(35,Math.sqrt(variance))
}
