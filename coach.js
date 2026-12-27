import {plan} from './personal'
import {Chess} from 'chess.js'
import {play,describe,reason} from './engine'
// Small on-device intent model. Every answer is grounded in recorded decisions or a legal variation.
const examples={
 pace:'am i rushing | do i play too fast | should i slow down | time quick speed pace seconds | how long do i think',
 errors:'what are my weaknesses | which mistakes do i make most often | patterns blunder losing weakness | why am i losing | what can i improve | how do i get better',
 move:'what should i play | best move here | why that move | explain the plan position | hint help find next move | what is the best move',
 reply:'what if they take | what will they play | next reply response variation | calculate line | follow up continuation',
 rank:'how is my rating | elo progress wins | am i getting better | how many games did i win | results stats',
 session:'which mode should i train | what to practice today | how to train | drills lesson focus training schedule | what should i do next',
 opening:'what opening am i playing | openings repertoire | how to start opening | best opening for me | develop castle',
 threat:'what are they attacking | threats hanging pieces | danger check safety | what is attacked | am i in check'
}
const words=s=>s.toLowerCase().match(/[a-z]+/g)?.filter(w=>!['am','is','do','i','a','the','what','how','my','to','in','that','it','me','are','should','they'].includes(w))||[]
const training=Object.entries(examples).map(([intent,s])=>[intent,words(s)])
function intent(text){
 const q=words(text)
 const scores=training.map(([id,set])=>[id,q.reduce((sum,w)=>sum+(set.includes(w)?Math.log(1+8/training.filter(([,v])=>v.includes(w)).length):0),0)])
 scores.sort((a,b)=>b[1]-a[1])
 return scores[0][1]?scores[0][0]:null
}
export function answer(question,db,c,best,opening,mode){
 const {free,samples,cue,focus,reason:why}=plan(db)
 const type=intent(question)
 if(type==='session')return mode+'. '+why+' '+cue
 if(type==='rank'){
 const ranked=db.games.filter(g=>g.mode===3)
 return 'Practice rating '+db.rating+'. '+ranked.filter(g=>g.score===1).length+' wins in '+ranked.length+' independent games. Only ranked results change this estimate.'
 }
 if(type==='pace'){
 const fast=free.filter(m=>m.seconds>0&&m.seconds<4),slow=free.filter(m=>m.seconds>=4)
 const misses=ms=>ms.filter(m=>m.loss>=100).length
 return fast.length&&slow.length?'Moves under four seconds cost at least a pawn '+misses(fast)+' times in '+fast.length+'. Slower moves did so '+misses(slow)+' times in '+slow.length+'. '+(Math.min(fast.length,slow.length)<5?'I need more examples to compare.':cue):'I need both quick and slower unassisted moves to compare your timing. Try Guided play without a hint.'
 }
 if(type==='errors'){
 const mistakes=samples.filter(m=>m.loss>=50&&m.theme===focus)
 const m=mistakes[0]
 return focus+'. '+cue+(m?' In '+mistakes.length+' recent decisions this theme cost you at least half a pawn. For example, after choosing '+m.san+', compare '+describe(play(new Chess(m.before),m.better)).toLowerCase()+'.':' I’ll update this focus as you play.')
 }
 if(!type)return 'I can answer questions about your weaknesses, timing, rating, training plan, opening, threats, best move or likely reply.'
 if(!best)return 'Position advice is available on your turn in a coached game. Ask about past games or your training plan here.'
 if(type==='opening')return (opening==='Move list'?'No named opening yet.':opening+'.')+' '+reason(c.fen(),best.line[0])
 if(type==='threat'){
 const attacked=c.board().flat().filter(p=>p&&p.color===c.turn()&&c.isAttacked(p.square,c.turn()==='w'?'b':'w'))
 return (c.inCheck()?'You’re in check. ':'')+(attacked.length?'Your pieces on '+attacked.map(p=>p.square).join(', ')+' are attacked. Check whether a capture can be answered before retreating.':'None of your pieces is under direct attack. Check for forcing moves next.')
 }
 const pos=new Chess(c.fen())
 if(type==='reply')return 'One possible line. '+best.line.slice(0,4).map((u,i)=>(i%2?'They play ':'You play ')+describe(play(pos,u)).toLowerCase()+'.').join(' ')
 return describe(play(pos,best.line[0]))+'. '+reason(c.fen(),best.line[0])
}
