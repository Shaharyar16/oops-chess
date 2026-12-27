import zstandard,io,re,json
groups={800:[],1200:[],1600:[],2000:[]}
with io.TextIOWrapper(zstandard.ZstdDecompressor().stream_reader(open('sample.zst','rb'))) as f:
 for line in f:
  if line.startswith('[Event '): use='Rated Blitz' in line or 'Rated Rapid' in line
  if not use:continue
  if line.startswith('[WhiteElo'): w=int(line.split('"')[1])
  if line.startswith('[BlackElo'): b=int(line.split('"')[1])
  if not line.startswith('1. '):continue
  for k,rows in groups.items():
   if len(rows)>=205:continue
   n=10+2*(len(rows)*7%18)
   if abs(w-k)>150:n+=1
   if abs((w,b)[n%2]-k)>150:continue
   seq=re.sub(r'\{.*?\}|\d+\.+|[!?]','',line).split()[:-1]
   if len(seq)>n:rows.append(seq[:n+1])
   break
  if min(map(len,groups.values()))>=205:break
print({k:len(v) for k,v in groups.items()})
json.dump(groups,open('samples.json','w'))
