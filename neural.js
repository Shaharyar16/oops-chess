let worker,seq=0
const jobs=new Map()
export function prepare(input){
 if(!worker){
 worker=new Worker(new URL('./maia.worker.js',import.meta.url),{type:'module'})
 worker.onmessage=({data:{id,error,moves}})=>{
 if(error)console.warn('Maia unavailable',error)
 document.body.dataset.model=error?'fallback':moves?'predicted':'ready'
 jobs.get(id)?.(moves);jobs.delete(id)
 }
 worker.onerror=()=>{document.body.dataset.model='fallback';for(const resolve of jobs.values())resolve(null);jobs.clear()}
 }
 const id=++seq
 worker.postMessage({root:new URL('./',document.baseURI).href,id,input})
 return new Promise(resolve=>jobs.set(id,resolve))
}
export function predict(c,rating){
 return prepare({fen:c.fen(),priorFens:c.history({verbose:true}).slice(-8).map(m=>m.before),selfElo:Math.max(600,rating),oppoElo:Math.max(600,rating-50)})
}
