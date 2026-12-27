# Input: CC0 Lichess standard rated Jan 2013 PGN archive. No player IDs retained.
import zstandard,io,json,re,collections
book=collections.defaultdict(collections.Counter)
policy=collections.defaultdict(collections.Counter)
games=0
with io.TextIOWrapper(zstandard.ZstdDecompressor().stream_reader(open('games.zst','rb'))) as f:
 for line in f:
  if line.startswith('[WhiteElo'): w=line.split('"')[1]
  if line.startswith('[BlackElo'): b=line.split('"')[1]
  if not line.startswith('1. ') or not w.isdigit() or not b.isdigit():continue
  games+=1
  moves=re.sub(r'\{.*?\}|\d+\.+|[!?]','',line).split()[:-1]
  bands=[int(int(x)>=1350)+int(int(x)>=1700) for x in [w,b]]
  for i,m in enumerate(moves):
   band=str(bands[i%2])
   if i<14:book[band+' '+' '.join(moves[:i])][m]+=1
   phase='0' if i<16 else '1' if i<50 else '2'
   policy[band+phase][m.rstrip('+#')]+=1
data={k:dict(v) for k,v in book.items() if sum(v.values())>=14}
json.dump(dict(games=games,book=data,policy=policy),open('human.json','w'),separators=(',',':'))
print(games,len(data))
