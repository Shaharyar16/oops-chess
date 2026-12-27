import zstandard,csv,io,json
themes='mateIn1 hangingPiece fork pin skewer backRankMate discoveredAttack doubleCheck deflection attraction clearance defensiveMove sacrifice quietMove mateIn2 mateIn3 pawnEndgame rookEndgame queenEndgame promotion advancedPawn zugzwang kingsideAttack trappedPiece'.split()
out={t:[] for t in themes}
f=io.TextIOWrapper(zstandard.ZstdDecompressor().stream_reader(open('puzzles.zst','rb')))
for i,r in enumerate(csv.DictReader(f)):
 if i>35000:break
 if int(r['Popularity'])<80 or int(r['NbPlays'])<25 or len(r['Moves'].split())>10:continue
 for t in reversed(themes):
  if t in r['Themes'].split() and len(out[t])<150:
   out[t].append([int(r['Rating']),r['FEN'],r['Moves'],r['PuzzleId']]);break
for t,a in out.items():
 a.sort()
 out[t]=[x for j,x in enumerate(a) if j<6 or (j-6)%max(1,(len(a)-6)//10)==0][:16]
print({t:len(a) for t,a in out.items()})
json.dump(out,open('puzzles.json','w'),separators=(',',':'))
