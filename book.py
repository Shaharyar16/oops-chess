import urllib.request,json,csv
book={}
for letter in "abcde":
 data=urllib.request.urlopen("https://raw.githubusercontent.com/lichess-org/chess-openings/master/"+letter+".tsv").read().decode()
 for row in csv.DictReader(data.splitlines(),delimiter="\t"):
  book[" ".join(m for m in row["pgn"].split() if not m[0].isdigit())]=row["name"]
json.dump(book,open("openings.json","w"))
