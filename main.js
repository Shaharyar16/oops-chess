import {app} from './hub'
import {unlock,say,silence,voices} from './voice'
import {prepare} from './neural'
import {answer,compare} from './coach'
import './polish.css'
import {bootSync,changed,cloudPanel} from './sync'
import {plan,opponent,styles,styleText} from './personal'
let turnStart=0,localReady=false
import {Chess} from 'chess.js'
import {Chessground} from '@lichess-org/chessground'
import '@lichess-org/chessground/assets/chessground.base.css'
import '@lichess-org/chessground/assets/chessground.brown.css'
import '@lichess-org/chessground/assets/chessground.cburnett.css'
import './style.css'
import './hub.css'
import {createElement,Cloud,Settings2,ChartNoAxesColumn,Volume2,Flag,ChevronLeft,ChevronRight,Undo2,History,UserRound,Bot,Target} from 'lucide'
import {analyse,play,describe,reason,updateRating,names} from './engine'
import book from './openings.json'
const $=s=>document.querySelector(s),dialog=$('dialog'),modes=['Walkthrough','Guided','Instant','Ranked']
for(const [key,ico] of Object.entries({cloud:Cloud,settings:Settings2,stats:ChartNoAxesColumn,speak:Volume2,resign:Flag,back:ChevronLeft,forward:ChevronRight,undo:Undo2,history:History,train:Target})){
 const b=$('[data-a="'+key+'"]');b.append(createElement(ico));if(key==='train')b.append('Train me')
}
const db=JSON.parse(localStorage.getItem('oops1')||'null')||{theme:'Forest',sound:true,voice:true,rating:200,rd:180,games:[],errors:[],drills:0}
let screen,game,c,epoch=0,phase,view,shown,best,level,message,review,drill
const board=Chessground($('#board'),{premovable:{enabled:false},movable:{free:false,rookCastle:false,events:{after:(from,to)=>move(from,to)}},drawable:{enabled:true},animation:{duration:180}})
const color=x=>x==='b'?'black':'white',mine=()=>c.turn()===game.side,ranked=()=>game.mode===3,save=()=>{localStorage.setItem('oops1',JSON.stringify(db));if(localReady)changed()}
const button=(id,text)=>'<button data-a="'+id+'">'+text+'</button>'
function modal(title,body){$('#content').innerHTML='<h2>'+title+'</h2>'+body;dialog.showModal()}
function speak(force=false){say(message,force,db.speaker)}
function updateVoice(){
 $('#voiceSwitch').textContent=db.voice?'Voice on':'Voice off'
 $('#voiceSwitch').setAttribute('aria-pressed',String(db.voice))
}
function card(tag,title,copy,actions='',read=false){
 $('#reviewGraph')?.remove();$('#tag').textContent=tag;$('#title').textContent=title;$('#copy').textContent=copy;$('#actions').innerHTML=actions
 message=title+'. '+copy
 if(read&&db.voice&&!dialog.open&&document.body.dataset.page==='Play')speak()
}
let lastBoard
function position(fen,m,interactive=false,arrows=[]){
 lastBoard=[fen,m,interactive,arrows];if(document.body.dataset.page!=='Play')return
 const pos=new Chess(fen),dests=new Map()
 if(interactive)for(const x of c.moves({verbose:true}))dests.set(x.from,[...(dests.get(x.from)||[]),x.to])
 board.set({orientation:color(shown.side),fen,turnColor:color(pos.turn()),check:pos.inCheck(),lastMove:m?[m.from,m.to]:undefined,movable:{color:interactive?color(game.side):undefined,dests}})
 board.setAutoShapes(arrows.map(u=>({orig:u.slice(0,2),dest:u.slice(2,4),brush:'green'})))
}
function draw(arrows=[]){
 const history=shown.moves,prev=history[view-1],fen=prev?.after||shown.start
 position(fen,prev,!review&&view===history.length&&phase==='turn',arrows)
 $('#mode').textContent=review?'Replay':drill?'Retry drill':modes[game.mode]
 let key=history.slice(0,view).map(m=>m.san)
 while(key.length&&!Object.hasOwn(book,key.join(' ')))key.pop()
 $('#opening').textContent=book[key.join(' ')]||'Move list'
 $('#moves').innerHTML=history.map((m,i)=>(i%2?'':'<span>'+Math.ceil((i+1)/2)+'.</span>')+'<button class="'+(view===i+1?'active ':'')+((review||!ranked())&&m.loss>=100?'bad':'')+'" data-a="at'+(i+1)+'">'+m.san+'</button>').join('')
 $('#moves').scrollTop=Math.max(0,(Math.ceil(view/2)-2)*34)
 for(const id of ['op','me']){
 const me=id==='me',side=me?shown.side:shown.side==='w'?'b':'w'
 const el=$('#'+id);el.replaceChildren(createElement(me?UserRound:Bot),me?'You':({Balanced:'Remy',Solid:'Sage',Attacker:'Blitz',Tricky:'Jinx'})[shown.style]||'Remy')
 const label=document.createElement('span');label.textContent=(me?db.rating:shown.bot)+' · '+color(side)+(me?'':' · '+(shown.style||'Balanced'));el.append(label)
 const turn=document.createElement('em');turn.textContent=fen.split(' ')[1]===side&&!shown.result?(me?'Your turn':'Thinking…'):'';el.append(turn)
 }
 $('#undoBtn')?.remove()
 $('[data-a=undo]').disabled=review||ranked()||!!game.result||!!drill||phase==='busy'||!game.moves.some(m=>m.color===game.side)
 $('[data-a=resign]').disabled=review||!!game.result||!!drill
 $('[data-a=back]').disabled=view===0||(!review&&ranked()&&!game.result)
 $('[data-a=forward]').disabled=view>=history.length
}
function start(mode,side,op,exercise=null,adaptive=false){
 epoch++;silence();drill=exercise;review=false
 game={adaptive,style:db.style||'Balanced',mode,side,bot:op,start:exercise?.fen||new Chess().fen(),moves:[],date:Date.now()}
 if(!exercise){db.current=game;save()}
 resume(game)
}
function resume(g){
 game=shown=g;review=false;c=new Chess(g.start);for(const m of g.moves)play(c,m.lan)
 run()
}
function commit(u){
 const m=play(c,u);game.moves.push(m);if(!drill)save()
 if(db.sound)new Audio('./'+(m.captured?'take':'move')+'.mp3').play().catch(()=>{})
 return m
}
async function run(note=''){
 const id=++epoch;view=game.moves.length;shown=game;review=false;level=0;phase='busy';draw()
 if(game.result||c.isGameOver())return finish()
 if(!mine()){
 card(modes[game.mode],note||'Opponent to move','Calculating a reply…')
 const [u]=await Promise.all([opponent(c,game.bot,game.style),new Promise(r=>setTimeout(r,450+Math.random()*720))])
 if(id!==epoch)return
 commit(u);return run(note)
 }
 if(!ranked()){
 card('Coach','Reading the board…','')
 const [x]=await analyse(c.fen())
 if(id!==epoch)return
 best=x
 }
 phase='turn';turnStart=Date.now();draw();promptTurn(note)
}
function promptTurn(note=''){
 const last=game.moves.at(-1),lead=last?'They played '+describe(last).toLowerCase()+'. ':''
 if(ranked())return card('Ranked practice','Your move','Play independently. Analysis unlocks after the game.')
 if((!game.mode&&(!game.adaptive||game.moves.length<12))||level===2){
 const u=best.line[0],m=play(new Chess(c.fen()),u)
 const mate=best.score>90000?100000-best.score:0
 const context=mate?'Mate in '+mate+'. ':c.inCheck()?'Your king is in check. ':lead
 draw([u]);return card(note||'Coach · '+m.san,describe(m),context+reason(c.fen(),u),button('line','Show continuation'),true)
 }
 if(level===1){
 const m=play(new Chess(c.fen()),best.line[0])
 return card('Hint','Look at your '+names[m.piece],reason(c.fen(),best.line[0]),button('show','Show move'),true)
 }
 card(note||'Coach',c.inCheck()?'You’re in check':drill?'Try this position again':'Your move',lead+(game.mode===2?'I’ll check your move once you play it.':c.inCheck()?'Can you capture, block or escape?':plan(db).cue),button('hint','Hint')+button('show','Show move'),true)
}
function variation(fen,line){
 const pos=new Chess(fen)
 return line.slice(0,5).map(u=>play(pos,u).san).join('  ')
}
async function move(from,to,promo){
 if(phase!=='turn'||review||view!==game.moves.length)return draw()
 if(!promo&&c.get(from)?.type==='p'&&'18'.includes(to[1])){
 draw();modal('Promote pawn',['q','r','b','n'].map(p=>button('promote'+from+to+p,names[p])).join(''));return
 }
 const id=++epoch,fen=c.fen(),m=commit(from+to+(promo||''))
 m.seconds=Math.max(.1,Math.round((Date.now()-turnStart)/100)/10);phase='busy';view++;draw()
 if(ranked())return run()
 card('Coach','Checking your move…','')
 const reply=c.isGameOver()?null:(await analyse(c.fen()))[0]
 if(id!==epoch)return
 const actual=c.isCheckmate()?100000:c.isDraw()?0:-reply.score
 const loss=m.lan===best.line[0]?0:Math.max(0,best.score-actual)
 const grade=c.isCheckmate()||m.lan===best.line[0]?'Best move':loss>=220?'Blunder':loss>=100?'Mistake':loss>=50?'Inaccuracy':'Good move'
 const punishment=reply?play(new Chess(c.fen()),reply.line[0]):null
 const theme=best.score>90000&&actual<90000?'Missed mate':punishment?.san.includes('#')?'Mate defense':punishment?.captured?'Piece safety':c.history().length<=12?'Opening play':fen.split(' ')[0].replace(/[^a-z]/ig,'').length<11?'Endgame':'Calculation'
 Object.assign(m,{evaluation:actual,grade,loss,better:best.line[0],reply:reply?.line.slice(0,5),help:(!game.mode&&(!game.adaptive||game.moves.length<=12))||level>0||!!game.asked,theme})
 game.asked=false
 if(drill){
 if(loss>=50)drill.streak=0; if(loss<50){db.drills++;drill.streak=m.help?0:(drill.streak||0)+1;drill.due=Date.now()+(m.help?600000:86400000*Math.min(30,2**(drill.streak-1)));save();phase='done';return card('Drill complete',grade,reason(fen,m.lan),button('return','Return to game')+button('train','Train me'),true)}
 }else if(loss>=50&&!db.errors.some(x=>x.fen===fen)){
 db.errors.unshift({fen,theme,due:Date.now(),side:game.side});db.errors.length=Math.min(150,db.errors.length)
 }
 save()
 if(loss<50&&!drill)return run(grade)
 phase='feedback'
 const suggestion=describe(play(new Chess(fen),m.better))
 const why=punishment?'They can play '+describe(punishment).toLowerCase()+'. '+(punishment.captured?'That takes your '+names[punishment.captured]+'. ':punishment.san.includes('+')?'That forces you to answer check. ':''):''
 if(best.score>90000&&actual<90000)m.grade='Missed mate'
 card(theme,m.grade,why+'Try '+suggestion.toLowerCase()+'. '+reason(fen,m.better),(drill?button('return','Leave drill'):button('continue','Continue'))+(reply?button('punish','See reply'):'')+button('undo','Retry'),true)
}
function undo(){
 if(ranked()||game.result)return
 while(game.moves.length){const m=game.moves.pop();c.undo();if(m.color===game.side)break}
 save();run()
}
function finish(resign=false){
 phase='done';epoch++
 if(!game.result){
 const score=resign?0:c.isCheckmate()?Number(!mine()):.5
 game.result=score===1?'Win':score===0?'Loss':'Draw';game.score=score
 if(ranked())updateRating(db,game.bot,score);game.ratingAfter=db.rating
 db.games.unshift(game);db.games.length=Math.min(db.games.length,200);save()
 if(ranked())postmortem(game)
 }
 draw();card('Game over',game.result,ranked()?'Practice rating '+db.rating+' · Review for move feedback.':'Training game saved. Your independent rating is unchanged.',button('review0','Review')+button('new','New game'))
}
async function postmortem(g){
 for(const m of g.moves.filter(m=>m.color===g.side&&m.loss==null)){
 const [x]=await analyse(m.before,9),next=new Chess(m.after)
 const y=next.isGameOver()?null:(await analyse(m.after,9))[0]
 const loss=m.lan===x.line[0]||next.isCheckmate()?0:Math.max(0,x.score+(y?.score||0))
 const punishment=y?play(new Chess(m.after),y.line[0]):null;m.theme=punishment?.san.includes('#')?'Mate defense':punishment?.captured?'Piece safety':g.moves.indexOf(m)<12?'Opening play':'Calculation'
 Object.assign(m,{evaluation:next.isCheckmate()?100000:-(y?.score||0),better:x.line[0],loss,grade:loss>=220?'Blunder':loss>=100?'Mistake':loss>=50?'Inaccuracy':'Good move'})
 if(loss>=50&&!db.errors.some(e=>e.fen===m.before))db.errors.unshift({fen:m.before,side:g.side,theme:m.theme,due:Date.now()})
 save()
 }
}
function select(label,id,options,selected){
 return '<label>'+label+'<select id="'+id+'">'+options.map(o=>'<option '+(selected===o?'selected':'')+'>'+o+'</option>').join('')+'</select></label>'
}
function suggested(){
 const prev=db.games[0]
 return Math.min(2000,Math.max(200,Math.round((prev?prev.bot+(prev.score-.5)*100:db.rating+50)/50)*50))
}
const item=(a,b)=>'<div class="item">'+a+'<b>'+b+'</b></div>'

function train(){
 const {mode,focus,due,cue,reason}=plan(db)
 const active=db.current&&!db.current.result&&db.current.moves.length
 modal('Your session','<div class="focus"><small>Focus · '+focus+'</small><h2>'+cue+'</h2></div><p>'+reason+'</p>'+(due?'<p>First, revisit a missed position. A clean solve increases the review interval.</p>'+button('drill','Retry position'):'')+item('Next game',modes[mode])+item('Opponent level',suggested())+(active?button('resume','Continue current game'):'')+button('auto'+mode,'Start '+modes[mode].toLowerCase())+(active?'<p>Starting a new game replaces the current board.</p>':'')+button('insights','How am I learning?'))
}
function insights(){
 const {samples,free,transfer,cue,focus}=plan(db)
 const pct=n=>Math.round(100*n)+'%'
 const ranked=db.games.filter(g=>g.mode===3&&g.ratingAfter).slice(0,16).reverse()
 const ratings=ranked.map(g=>g.ratingAfter),low=Math.min(...ratings),range=Math.max(1,Math.max(...ratings)-low)
 const plot=ratings.length<2?'':'<svg viewBox="0 0 300 72" class="chart"><polyline fill="none" stroke="currentColor" stroke-width="3" points="'+ratings.map((v,i)=>[6+288*i/(ratings.length-1),65-56*(v-low)].map((x,j)=>j?65-(65-x)/range:x).join(',')).join(' ')+'"/></svg>'+item('Ranked trend',ratings[0]+' → '+ratings.at(-1))
 modal('Learning report',plot+'<p>'+focus+' · '+cue+'</p>'+item('Moves reviewed',samples.length)+item('Unassisted · last 50',free.length)+item('Blunders · last 50',samples.slice(0,50).filter(m=>m.loss>=220).length)+item('Average time',free.some(m=>m.seconds)?Math.round(free.reduce((a,m)=>a+(m.seconds||0),0)/free.filter(m=>m.seconds).length)+' sec':'—')+'<h3>What sticks?</h3><p>Estimated chance of avoiding a pawn-sized error on your next game’s independent moves. I compare modes after 12 examples each.</p>'+transfer.map(t=>item(modes[t.mode],t.n>=12?pct(t.score):t.n+' / 12')).join('')+button('train','Plan training'))
}
function ask(){
 const info=plan(db)
 modal('Ask your coach','<p id="response" role="status">'+info.reason+'</p><input id="question" placeholder="Try “Why not Nf3?”" maxlength="240" autocomplete="off">'+button('send','Ask coach')+button('weak','What should I work on?')+button('insights','Which mode works for me?')+(!ranked()&&!review&&phase==='turn'?button('why','What is the plan here?'):'')+button('train','Plan my session'))
}
function chart(){
 const points=shown.moves.map((m,i)=>m.evaluation==null?null:[(i+1)/shown.moves.length*300,38-33*Math.tanh(m.evaluation/380)]).filter(Boolean)
 if(points.length<2)return
 const x=view/shown.moves.length*300
 $('#copy').insertAdjacentHTML('afterend','<svg id="reviewGraph" aria-label="Position from your perspective" viewBox="0 0 300 76"><path stroke="var(--line)" d="M0 38H300"/><polyline stroke="var(--a)" stroke-width="2" fill="none" points="'+points.map(v=>v.join(',')).join(' ')+'"/><path stroke="currentColor" d="M'+x+' 0V76"/></svg>')
 $('#reviewGraph').onclick=e=>{const box=e.currentTarget.getBoundingClientRect();replay(Math.round((e.clientX-box.left)/box.width*shown.moves.length))}
}
function replay(n){
 if(!review&&(phase!=='turn'&&phase!=='done'||ranked()&&!game.result))return
 review=true;view=Math.max(0,Math.min(shown.moves.length,n));draw()
 const m=shown.moves[view-1]
 card('Replay · '+view+' / '+shown.moves.length,m?m.san+(m.grade?' · '+m.grade:''):'Starting position',m?reason(m.before,m.lan):'Step through the moves below.',(m?.better?button('alternative','Best move'):'')+button('pgn','PGN')+button('live','Return'))
 chart()
}
async function doAction(a){
 const close=()=>dialog.close()
 if(a==='voiceToggle'){
 db.voice=!db.voice;updateVoice();save()
 if(document.body.dataset.page==='Coach')screen('Coach')
 if(db.voice)say('Coach voice is on. I will talk you through your moves.',true,db.speaker)
 else silence()
 }
 if(a==='pgn'){
 const out=new Chess(shown.start);for(const m of shown.moves)play(out,m.lan)
 const l=document.createElement('a');l.href=URL.createObjectURL(new Blob([out.pgn()],{type:'application/x-chess-pgn'}));l.download='oops-'+shown.date+'.pgn';l.click()
 }
 if(a==='start'||a.startsWith('auto')||a==='drill'||a.startsWith('review')||a==='resume')screen('Play')
 
 if(a==='cloud')cloudPanel()
 if(a==='ask')ask()
 if(a==='send'){
 const q=$('#question').value.trim()
 if(!q)return
 const ready=!ranked()&&!review&&phase==='turn'
 const output=$('#response')
 output.textContent='Checking the position…'
 const response=await compare(q,c,ready?best:null)||answer(q,db,c,ready?best:null,$('#opening').textContent,modes[plan(db).mode])
 if(!output.isConnected)return
 if(ready&&/move|play|[a-h][1-8]|threat|reply|hint|position/i.test(q))game.asked=true
 $('#response').textContent=response;$('#question').value=''
 if(db.voice){const original=message;message=response;speak();message=original}
 }
 if(a==='weak'){const {focus,cue}=plan(db);modal(focus,'<p>'+cue+'</p>'+button('train','Practice now'))}
 if(a==='why'&&!ranked()&&phase==='turn'){close();level=2;promptTurn()}
 if(a==='insights')insights()
 if(a==='resume'){close();if(drill||review){drill=null;resume(db.current)}else if(db.voice)speak(true)}
 if(a==='settings')modal('Settings',select('Board theme','theme',['Forest','Walnut','Midnight'],db.theme)+['sound','voice'].map((k,i)=>'<label>'+['Piece sounds','Speak coaching tips'][i]+'<input type="checkbox" id="'+k+'" '+(db[k]?'checked':'')+'></label>').join('')+select('Coach voice','speaker',voices(),db.speaker||voices()[0])+button('speak','Preview voice')+button('cloud','Cloud sync')+button('export','Save backup')+'<label>Restore backup<input type="file" accept=".json" id="restore"></label><p>Local autosave is on. Open Cloud sync to pair devices.</p><a href="./credits.txt" target="_blank">Open source credits</a>')
 if(a==='new')modal('New game',select('Coaching','kind',modes,modes[game.mode])+select('Play as','side',['White','Black','Random'],game.side==='w'?'White':'Black')+select('Opponent style','personality',styles,db.style||'Balanced')+'<p id="styleHelp">'+styleText[Math.max(0,styles.indexOf(db.style))]+'</p>'+select('Bot level','difficulty',Array.from({length:37},(_,i)=>200+i*50),suggested())+'<p>Bot ratings are estimates. Only ranked games change your practice rating.'+(!game.result?' This replaces your current game.':'')+'</p>'+button('start','Start game'))
 if(a==='start'){close();db.style=$('#personality').value;const s=$('#side').selectedIndex;start($('#kind').selectedIndex,s===2?Math.random()<.5?'w':'b':s?'b':'w',+$('#difficulty').value);close()}
 if(a==='train')train()
 if(a.startsWith('auto')){close();start(+a.slice(4),game.side,suggested(),null,true)}
 if(a==='drill'){close();const e=plan(db).due;if(e)start(1,e.side,game.bot,e)}
 if(a==='return'){drill=null;resume(db.current)}
 if(a==='stats'){
 const games=db.games,rank=games.filter(g=>g.mode===3)
 modal('Your progress','<p>Independent practice rating</p><h1>'+db.rating+' <small>RD '+Math.round(db.rd)+'</small></h1>'+item('Games completed',games.length)+item('Ranked games',rank.length)+item('Wins / draws / losses',[1,.5,0].map(s=>games.filter(g=>g.score===s).length).join(' / '))+item('Drills solved',db.drills)+item('Positions due',db.errors.filter(e=>e.due<=Date.now()).length)+[...new Set(db.errors.map(e=>e.theme))].map(t=>item(t,db.errors.filter(e=>e.theme===t).length)).join('')+button('insights','Learning report')+button('history','Game history')+button('train','Train me'))
 }
 if(a==='history')modal('Game history',db.games.map((g,i)=>'<button class="item" data-a="review'+i+'">'+new Date(g.date).toLocaleDateString()+' · '+modes[g.mode]+' '+g.bot+'<b>'+g.result+'</b></button>').join('')||'<p>Finished games will appear here.</p>')
 if(a.startsWith('review')){close();if(phase==='busy'||phase==='feedback')return modal('Finish your turn','<p>Wait for analysis or choose Retry or Continue first.</p>');shown=db.games[+a.slice(6)];review=true;const idx=shown.moves.findIndex(m=>m.loss>=100);replay(idx<0?shown.moves.length:idx+1)}
 if(a==='alternative'){const m=shown.moves[view-1];position(m.before,null,false,[m.better]);card('Alternative',describe(play(new Chess(m.before),m.better)),reason(m.before,m.better),button('pgn','PGN')+button('live','Return'))}
 if(a==='line'){
 const pos=new Chess(c.fen())
 const rows=best.line.slice(0,6).map((u,i)=>{const before=pos.fen(),m=play(pos,u);return '<div class="item"><b>'+(i%2?'Them':'You')+' · '+m.san+'</b></div><p>'+reason(before,u)+'</p>'})
 modal('Possible line',rows.join(''))
 }
 if(a==='punish'){const m=game.moves.at(-1);draw([m.reply[0]]);modal('Possible reply','<p>'+variation(c.fen(),m.reply)+'</p>'+reason(c.fen(),m.reply[0]))}
 if(a==='speak')say(dialog.open?'Before you move, take a look at their knight. What is it attacking?':message,true,db.speaker)
 if(a==='hint'||a==='show'){level=a==='hint'?1:2;promptTurn()}
 if(a==='continue')run()
 if(a==='undo'&&!review)undo()
 if(a==='resign')modal('Resign this game?','<p>This counts as a loss.</p>'+button('confirm','Resign game'))
 if(a==='confirm'){close();finish(true)}
 if(a.startsWith('promote')){close();move(a.slice(7,9),a.slice(9,11),a[11])}
 if(a==='back'||a==='forward')replay(view+(a==='back'?-1:1))
 if(a.startsWith('at'))replay(+a.slice(2))
 if(a==='live'&&review){if(drill&&phase==='done'){drill=null;resume(db.current)}else resume(game)}
 if(a==='export'){const link=document.createElement('a');link.href=URL.createObjectURL(new Blob([JSON.stringify(db)],{type:'application/json'}));link.download='oops-backup.json';link.click()}
}
document.addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target.id==='question'){e.preventDefault();doAction('send')}})
document.addEventListener('click',e=>{const a=e.target.closest('[data-a]')?.dataset.a;if(a)doAction(a)})
dialog.addEventListener('change',async e=>{
 const x=e.target
 if(x.id==='personality')$('#styleHelp').textContent=styleText[x.selectedIndex]
 if(x.id==='restore'&&x.files.length){
 try{const data=JSON.parse(await x.files[0].text());if(!Array.isArray(data.games)||!Array.isArray(data.errors)||!data.current||!Number.isInteger(data.rating)||JSON.stringify(data).includes('<'))throw Error()
 if(confirm('Replace this device’s progress with the backup?')){localStorage.setItem('oops1',JSON.stringify(data));changed();location.reload()}}
 catch{alert('Invalid backup file.')}return
 }
 if(['theme','voice','sound','speaker'].includes(x.id)){db[x.id]=['theme','speaker'].includes(x.id)?x.value:x.checked;document.body.dataset.theme=db.theme;save();updateVoice();if(x.id==='voice'||x.id==='speaker'){if(db.voice)say('Voice coaching is on.',true,db.speaker);else silence()}}
})
document.body.dataset.theme=db.theme
updateVoice()
screen=app(db,save,(text,force)=>{if(db.voice||force)say(text,force,db.speaker)},()=>{board.redrawAll();if(lastBoard)position(...lastBoard);turnStart=Date.now()})
screen('Home')
document.addEventListener('pointerdown',unlock,{once:true})
document.addEventListener('click',e=>{
 const page=e.target.closest('button[data-page],strong[data-page]')?.dataset.page
 if(page==='Play'&&phase!=='busy'&&db.voice)speak(true)
},false)
if(db.current)resume(db.current);else start(0,'w',250)
localReady=true;bootSync();prepare().catch(()=>{})
for(const g of db.games.filter(g=>g.mode===3&&g.moves.some(m=>m.color===g.side&&m.loss==null)))postmortem(g)
if(import.meta.env.PROD&&'serviceWorker'in navigator)navigator.serviceWorker.register('./sw.js')




