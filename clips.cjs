const fs=require('fs')
;(async()=>{
const {phonemize}=await import('phonemizer')
const phrases=['Before you move, take a look at their knight. What is it attacking?','Coach voice is on. I will talk you through your moves.','Voice coaching is on.','Pawn to E four. Claim space in the center. Pawns here restrict where the other side can develop.','Pawn to D four. Claim space in the center. Pawns here restrict where the other side can develop.','Find the continuation.',"That's a different variation. Find the move in this line.",'That misses the exercise line. Try again or reveal the next move.','Knight to F three. Develop your knight from the back rank and give it more influence over the board.','Your move. Develop one minor piece before moving the same one twice.',"Your move. I'll check your move once you play it."]
const tokens=[]
for(const t of phrases){
 let ipa=''
 for(const part of t.match(/[^,;:!?.]+|[,;:!?.]+/g)||[])ipa+=/^[,;:!?.]/.test(part)?part+' ':(await phonemize(part.trim(),'en-us')).join(' ')
 tokens.push([0,...Array.from(ipa.trim().replaceAll('r','ɹ').replaceAll('ʲ','j').replaceAll('x','k'),c=>require('./public/tokenizer.json').model.vocab[c]).filter(n=>n!=null),0])
}
fs.writeFileSync('prompts.json',JSON.stringify(phrases))
fs.writeFileSync('tokens.json',JSON.stringify(tokens))
})()
