import {createElement,House,Swords,BookOpen,ChartNoAxesCombined,MessagesSquare,ArrowRight,ChevronRight,Headphones,History,Crosshair,GraduationCap,Flame,Target,Shield,Timer,Volume2,VolumeX} from 'lucide'
import {plan} from './personal'
import {lessons,openings,lessonKeys,progress,drillBoard} from './academy'
import {silence} from './voice'
const pages=[['Home',House],['Play',Swords],['Academy',BookOpen],['Coach',MessagesSquare],['Progress',ChartNoAxesCombined]]
const icon=i=>createElement(i).outerHTML
const $=s=>document.querySelector(s)
const go=(route,label,ico)=>'<button data-page="'+route+'">'+(ico?icon(ico):'')+label+'</button>'
const act=(a,label,ico)=>'<button data-a="'+a+'">'+(ico?icon(ico):'')+label+'</button>'
const number=(v,k)=>'<div><strong>'+v+'</strong><span>'+k+'</span></div>'
const pct=xs=>xs.length?Math.round(100*xs.filter(m=>m.loss<100).length/xs.length)+'%':'—'
const task=(id,t,desc,i)=>'<button class="task" data-page="'+id+'"><i>'+icon(i)+'</i><span>'+t+'<em>'+desc+'</em></span>'+icon(ChevronRight)+'</button>'
const modes=['Walkthrough','Guided game','Instant feedback','Ranked test']
const groupNames=['Openings','Basics','Tactics','Calculation','Endgames']
const groups=[openings.map((_,i)=>'book'+i),lessonKeys.slice(0,6),lessonKeys.slice(6,12),lessonKeys.slice(12,18),lessonKeys.slice(18)]
export function app(db,save,say,draw){
 const panel=$('#panel'),menu=$('#dock')
 let cleanup,tab=1
 menu.innerHTML=pages.map(([t,i])=>go(t,t,i)).join('')
 function lesson(id,n){
 show('Lesson')
 cleanup=drillBoard(panel,id,n,db,save,say,(next,num)=>next?lesson(next,num):show('Academy'))
 }
 function show(page){
 cleanup?.();cleanup=null;silence()
 document.body.dataset.page=page
 $('main').hidden=page!=='Play';panel.hidden=page==='Play'
 for(const b of menu.children)b.classList.toggle('chosen',b.dataset.page===(page==='Lesson'?'Academy':page))
 window.scrollTo(0,0)
 if(page==='Play'){panel.replaceChildren();requestAnimationFrame(()=>{window.dispatchEvent(new Event('resize'));draw()});return}
 if(page==='Lesson')return
 const p=plan(db),done=Object.keys(db.completed||{}).length
 const ranked=db.games.filter(g=>g.mode===3)
 const stats='<div class="numbers">'+number(db.rating,'Practice rating')+number(db.games.length,'Games played')+number(done,'Lessons solved')+'</div>'
 const focus=({'Mate defense':'mateIn1','Piece safety':'hangingPiece','Opening play':'book0','Calculation':'fork','Endgame':'pawnEndgame','Missed mate':'mateIn2','Tactics':'pin'})[p.focus]||'defensiveMove'
 const next=groups.flat().find(id=>!progress(db,id))||'fork'
 const target=progress(db,focus)>=(focus.startsWith('book')?1:16)?next:focus
 const title=id=>lessons[id]?.[0]||openings[+id.slice(4)][0]
 const exercise=task('lesson-'+target,title(target),target.startsWith('book')?'Opening rehearsal · 2 min':'Targeted exercise · 2 min',Crosshair)
 const active=db.current&&!db.current.result&&db.current.moves.length
 const drills=db.errors.filter(e=>e.due<=Date.now()).length
 const hero='<div class="hero"><div class="art"><div class="cg-wrap"><piece class="knight white"></piece></div></div><small>Today’s focus</small><h1>'+p.focus+'</h1><p>'+p.cue+'</p>'+(p.due?act('drill','Retry a mistake',ArrowRight):active?go('Play','Resume game',ArrowRight):go('lesson-'+target,'Start lesson',ArrowRight))+'</div>'
 const lead='<div class="eyebrow">'+icon(GraduationCap)+' Your training plan</div>'
 if(page==='Home'){
 panel.innerHTML='<div class="welcome"><div>'+lead+'<h1>Ready to play?</h1></div>'+act('new','New game',Swords)+'</div><div class="columns"><div>'+hero+stats+'</div><div class="sheet"><h2>Up next</h2>'+exercise+task('Play',active?'Continue game':'Practice board',active?'Move '+(1+Math.floor(active/2))+' · '+modes[db.current.mode]:'Play your current opponent',Swords)+task('Coach','Coach’s notes',drills?drills+' positions due for review':modes[p.mode]+' recommended',MessagesSquare)+act('train','Train me',Target)+'</div></div><div class="row"><h2>Explore lessons</h2>'+go('Academy','See all',ChevronRight)+'</div><div class="tiles">'+[['book5','Openings','bishop'],['fork','Tactics','knight'],['rookEndgame','Endgames','rook']].map(([id,t,piece])=>'<button data-page="lesson-'+id+'"><div class="cg-wrap"><piece class="'+piece+' white"></piece></div>'+t+'</button>').join('')+'</div>'
 }
 if(page==='Academy'){
 const ids=groups[tab]
 panel.innerHTML='<small>12 lines · 384 positions</small><h1>Academy</h1><div class="tabs">'+groupNames.map((t,i)=>'<button class="'+(i===tab?'chosen':'')+'" data-page="group'+i+'">'+t+'</button>').join('')+'</div><div class="catalog">'+ids.map((id,i)=>task('lesson-'+id,title(id),tab?progress(db,id)+' / 16 solved · '+['','200–600','600–1200','1200–2000','All levels'][tab]:(openings[i][1]==='w'?'White':'Black')+(progress(db,id)?' · Complete':' · Rehearse line'),[BookOpen,Target,Flame,Timer,Shield][tab])).join('')+'</div>'
 }
 if(page==='Coach'){
 const timing=p.free.filter(m=>m.seconds)
 panel.innerHTML='<small>Personal coach</small><h1>Your next steps</h1><div class="columns"><div class="sheet"><h2>'+p.focus+'</h2><p>'+p.reason+'</p><p>'+p.cue+'</p>'+exercise+(p.due?act('drill','Review missed position',History):'')+act('train','Train me',Target)+'</div><div class="sheet"><h2>Ask your coach</h2><p>Ask about your timing, recurring mistakes or the position in your game.</p>'+act('ask','Ask a question',MessagesSquare)+act('insights','Learning report',ChartNoAxesCombined)+act('voiceToggle',db.voice?'Voice on':'Voice off',db.voice?Volume2:VolumeX)+'<p>'+timing.length+' independent moves timed recently.</p></div></div>'
 }
 if(page==='Progress'){
 const ratings=ranked.filter(g=>g.ratingAfter!=null).slice(0,30).reverse().map(g=>g.ratingAfter)
 const recent=p.samples.slice(0,50)
 const plot=ratings.length>1?'<svg class="chart" viewBox="0 0 320 84"><polyline fill="none" stroke="currentColor" stroke-width="3" points="'+ratings.map((r,i)=>[8+304*i/(ratings.length-1),74-64*(r-Math.min(...ratings))/Math.max(1,Math.max(...ratings)-Math.min(...ratings))].join(',')).join(' ')+'"/></svg>':'<p>Finish two ranked games to start your rating chart.</p>'
 panel.innerHTML='<small>Training history</small><h1>Progress</h1>'+stats+'<div class="columns"><div class="sheet"><h2>Ranked results</h2>'+plot+'<p>'+ranked.filter(g=>g.score===1).length+' wins · '+ranked.filter(g=>g.score===.5).length+' draws · '+ranked.filter(g=>g.score===0).length+' losses</p><h2>Independent play</h2><p>Moves losing less than a pawn of evaluation, across your last 50 reviewed decisions.</p>'+[['White',p.free.filter(m=>m.color==='w')],['Black',p.free.filter(m=>m.color==='b')]].map(([label,x])=>'<div class="item">'+label+' · '+x.length+' moves<b>'+pct(x)+'</b></div>').join('')+act('insights','Full report',ChartNoAxesCombined)+'</div><div class="sheet"><h2>Recent games</h2>'+db.games.slice(0,6).map((g,i)=>act('review'+i,g.result+' · '+modes[g.mode]+' · '+g.bot,History)).join('')+(!db.games.length?'<p>Your games appear here after checkmate, a draw or resignation.</p>':'')+act('history','All games',History)+'</div></div>'
 }
 }
 document.addEventListener('click',e=>{
 const page=e.target.closest('button[data-page],strong[data-page]')?.dataset.page
 if(!page)return
 if(page.startsWith('lesson-')){const id=page.slice(7);tab=groups.findIndex(ids=>ids.includes(id));lesson(id)}
 else if(page.startsWith('group')){tab=+page.slice(5);show('Academy')}
 else show(page)
 })
 return show
}

