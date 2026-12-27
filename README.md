# Oops! Chess practice

Run npm ci and npm run dev. Run npm run build for an offline-capable static site in dist. Stockfish.js 19.0.2 lite single worker and wasm are copied from node_modules/stockfish/bin into public. Run python book.py to refresh the opening index. Run node check.cjs URL for a Chrome smoke test.
See public/credits.txt and public/GPL.txt for licenses.

## Personal training update
Tap the owl to ask a short chess question. A local intent classifier routes it to Stockfish or recent statistics. Train me prioritizes due drills, then estimates independent accuracy and compares next-game outcomes after different training modes using smoothed counts. The estimates are observational. Bot strengths are approximate. Rebuild human.json with python human.py using the zstandard package and the January 2013 standard rated PGN from database.lichess.org saved as games.zst.

Cloud sync is opt-in. Use the cloud icon on one device, enable sync, then copy the private pairing code to a second device. Store the code securely. The service cannot recover it. Disconnecting leaves encrypted data on the server. When saves conflict, export local progress before selecting the winning copy. For a separate deployment, apply cloud.sql to a dedicated Supabase project and replace the project URL and publishable key. Only the publishable key belongs in the client.

## Academy and engine update
Five tabs separate the daily plan, live board, lessons, coach and progress. For voice, tap Play or choose Voice on. Settings offers on-device Kokoro speech and native voice selection. Use Preview voice to listen. Test with node appcheck.cjs URL and node bots.cjs URL in desktop Chrome.
The self-hosted Maia3 5M model runs in a worker after the first four plies. Stockfish checks forced mates, filters alternatives by evaluation and converts winning positions. If Maia is unavailable or takes longer than 2.4 seconds, the human frequency model supplies weights. Levels are approximate.
To reproduce the 384 drills run lessons.py with Python zstandard and the first 6000000 bytes of the Lichess puzzle archive as puzzles.zst. The archive changes over time. The checked-in puzzles.json fixes the exact positions used by this version.


