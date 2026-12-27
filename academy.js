import {Chess} from 'chess.js'
import {Chessground} from '@lichess-org/chessground'
import {describe,play,reason} from './engine'
import puzzles from './puzzles.json'
export const lessons={
 mateIn1:['Mate in one','Check every king escape square. Can they capture the checking piece or block it?'],
 hangingPiece:['Loose pieces','Find a piece with fewer defenders than attackers. Check for a stronger reply before taking it.'],
 fork:['Forks','Find a square that attacks two targets. Forcing the king to move can leave the other target behind.'],
 pin:['Pins','Look along a file or diagonal. What valuable piece sits behind the defender?'],
 skewer:['Skewers','Attack the more valuable piece in front to uncover the one behind it.'],
 backRankMate:['Back rank','Check whether the king is boxed in by its own pawns. Find a path along the last rank.'],
 discoveredAttack:['Discovered attacks','Move the front piece with tempo to uncover the long-range attacker behind it.'],
 doubleCheck:['Double check','Uncover one check while delivering a second. The king must move.'],
 trappedPiece:['Trapped pieces','Count the safe exits of an enemy piece. Close its last escape route.'],
 mateIn2:['Mate in two','Name every legal answer to your first move. Find a finish for each.'],
 deflection:['Deflection','Identify the key defender and force it away from its job.'],
 attraction:['Attraction','Force a piece onto a vulnerable square with a check or sacrifice.'],
 clearance:['Clearance','Vacate a square or line so another piece can use it.'],
 defensiveMove:['Only defense','Name the threat. Check for an escape, interception or forcing counterattack.'],
 sacrifice:['Sacrifices','Calculate past the recapture. What forcing continuation justifies giving up material?'],
 quietMove:['Quiet moves','Consider a non-checking move that leaves your opponent without a useful defense.'],
 mateIn3:['Mate in three','Work backward from a mating pattern. Calculate the most stubborn defense.'],
 kingsideAttack:['King hunts','Count attackers near the king. Look for a way to open a file or remove a guard.'],
 promotion:['Promotion','Count the steps to the last rank. Check whether promotion comes with check.'],
 advancedPawn:['Passed pawns','Calculate the race to promotion before stopping to take material.'],
 pawnEndgame:['King and pawn','Check the opposition. Can your king control the square in front of your pawn?'],
 rookEndgame:['Rook endings','Activate your rook. Consider checks, cutting off their king and getting behind a passed pawn.'],
 queenEndgame:['Queen endings','Check forcing moves first. Watch for a perpetual check when pushing a pawn.'],
 zugzwang:['Zugzwang','Find a waiting move that forces the opponent to abandon a critical square.']
}
export const openings=[
 ['Italian Game','w','e4 e5 Nf3 Nc6 Bc4 Bc5 c3 Nf6 d3','Aim the bishop at f7 and support a future central pawn break.'],
 ['London System','w','d4 d5 Bf4 Nf6 e3 e6 Nf3 c5 c3','Develop your bishop before closing the pawn chain with e3.'],
 ['Scotch Game','w','e4 e5 Nf3 Nc6 d4 exd4 Nxd4','Open the center early and recapture with a developed piece.'],
 ['Queen’s Gambit','w','d4 d5 c4 e6 Nc3 Nf6 Bg5','Challenge the d5 pawn from the side and develop toward the center.'],
 ['Ruy Lopez','w','e4 e5 Nf3 Nc6 Bb5 a6 Ba4 Nf6 O-O','Pressure the knight defending e5 and get your king to safety.'],
 ['Classical e5','b','e4 e5 Nf3 Nc6 Bc4 Bc5 O-O Nf6','Match the central pawn and develop with threats.'],
 ['Caro-Kann','b','e4 c6 d4 d5 e5 Bf5 Nf3 e6','Support d5 with c6 and bring the light-squared bishop outside the chain.'],
 ['French Defense','b','e4 e6 d4 d5 e5 c5 c3 Nc6','Attack the base of the white pawn chain on d4.'],
 ['Sicilian Defense','b','e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6','Trade the c-pawn for a central pawn and create an open c-file.'],
 ['Queen’s Gambit Declined','b','d4 d5 c4 e6 Nc3 Nf6 Bg5 Be7','Defend d5, develop the kingside and prepare to castle.'],
 ['Slav Defense','b','d4 d5 c4 c6 Nf3 Nf6 Nc3 dxc4','Keep the diagonal open for your light-squared bishop.'],
 ['King’s Indian','b','d4 Nf6 c4 g6 Nc3 Bg7 e4 d6 Nf3 O-O','Develop your bishop on the long diagonal and prepare to challenge the center.']
]
export function course(id,n){
 if(id.startsWith('book')){
 const [title,side,line,tip]=openings[+id.slice(4)]
 const board=new Chess(),moves=line.split(' ').map(m=>board.move(m).lan)
 const c=new Chess();if(side==='b')play(c,moves.shift())
 return {title,tip,fen:c.fen(),moves,key:id}
 }
 const [title,tip]=lessons[id], [rating,fen,line,key]=puzzles[id][n]
 const c=new Chess(fen),moves=line.split(' ');play(c,moves.shift())
 return {title,tip,fen:c.fen(),moves,key,rating}
}
export const lessonKeys=Object.keys(lessons)
export function progress(db,id){
 if(id.startsWith('book'))return +!!db.completed?.[id]
 return puzzles[id].filter(p=>db.completed?.[p[3]]).length
}
export function drillBoard(root,id,idx,db,save,say,exit){
 const opening=id.startsWith('book')
 if(!opening&&idx==null)idx=Math.max(0,puzzles[id].findIndex(p=>!db.completed?.[p[3]]))
 const lesson=course(id,idx),c=new Chess(lesson.fen),side=c.turn()==='w'?'white':'black'
 const line=lesson.moves
 let step=0,ground,busy=false,hinted=false,active=true
 root.innerHTML='<div class="workshop"><section><div class="row"><button id="out">← Academy</button><small>'+side+' to move</small></div><div id="practice"></div></section><article><small>'+(opening?'Opening rehearsal':'Puzzle '+(idx+1)+' / 16 · '+lesson.rating)+'</small><h1>'+lesson.title+'</h1><p>'+lesson.tip+'</p><div id="instruction" role="status"></div><div class="actions"><button id="hintLesson">Hint</button><button id="revealLesson">Show move</button></div><button id="readLesson">Listen</button></article></div>'
 const $=q=>root.querySelector(q)
 const report=(text,force=false)=>{$('#instruction').textContent=text;say(text,force)}
 function draw(arrow){
 const dests=new Map()
 if(!busy)for(const m of c.moves({verbose:true}))dests.set(m.from,[...(dests.get(m.from)||[]),m.to])
 const m=c.history({verbose:true}).at(-1)
 ground.set({orientation:side,fen:c.fen(),turnColor:c.turn()==='w'?'white':'black',check:c.inCheck(),lastMove:m?[m.from,m.to]:undefined,movable:{color:side,dests}})
 ground.setAutoShapes(arrow?[{orig:arrow.slice(0,2),dest:arrow.slice(2,4),brush:'green'}]:[])
 }
 function guide(reveal=false){
 const u=line[step],m=play(new Chess(c.fen()),u)
 draw(reveal?u:null);report(reveal?describe(m)+'. '+reason(c.fen(),u):'Look at the piece on '+m.from+'.')
 }
 function after(from,to){
 if(busy||!active)return
 const u=line[step],attempt=from+to
 const choice=c.moves({verbose:true}).find(m=>m.lan.startsWith(attempt))
 if(!choice)return draw()
 if(!u.startsWith(attempt)&&!choice.san.endsWith('#')){
 draw();report(opening?'That’s a different variation. Find the move in this line.':'That misses the exercise line. Try again or reveal the next move.');return
 }
 const before=c.fen(),m=play(c,choice.san.endsWith('#')?choice.lan:u)
 step++;busy=true;draw()
 if(step===line.length||c.isCheckmate()){
 db.completed??={};db.completed[lesson.key]={date:Date.now(),hinted};save()
 report((m.san.endsWith('#')?'Checkmate. ':'Line complete. ')+reason(before,m.lan))
 $('.actions').innerHTML='<button id="again">Repeat</button><button id="next">'+(opening?'Next opening':'Next puzzle')+'</button>'
 $('#again').onclick=()=>exit(id,idx)
 $('#next').onclick=()=>exit(opening?'book'+((+id.slice(4)+1)%openings.length):id,opening?0:(idx+1)%16)
 return
 }
 report(reason(before,m.lan))
 setTimeout(()=>{if(!active)return;play(c,line[step++]);busy=false;draw();if(opening)guide(true);else report('Find the continuation.')},680)
 }
 ground=Chessground($('#practice'),{premovable:{enabled:false},movable:{free:false,rookCastle:false,events:{after}}})
 draw()
 if(opening)guide(true);else report(lesson.tip)
 $('#hintLesson').onclick=()=>{if(!busy){hinted=true;guide()}}
 $('#revealLesson').onclick=()=>{if(!busy){hinted=true;guide(true)}}
 $('#readLesson').onclick=()=>say($('#instruction').textContent,true)
 $('#out').onclick=()=>exit()
 return ()=>{active=false;ground.destroy()}
}
