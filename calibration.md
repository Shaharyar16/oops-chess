# Oops chess calibration

The held-out test used 80 positions per band, one per game, from the January 2025 Lichess rated standard archive. Each player was within 150 points of the label. The sample mixes rapid and blitz. Move loss is the difference between the depth-8 Stockfish Lite evaluation before and after the move from the mover’s perspective, clipped to 0–500 centipawns. Exact agreement measures how often the bot played the recorded human move.

| Band | Human loss | Bot loss | Exact agreement |
| --- | ---: | ---: | ---: |
| 800 | 121.4 | 87.0 | 31% |
| 1200 | 48.2 | 66.8 | 34% |
| 1600 | 61.8 | 55.3 | 44% |
| 2000 | 34.6 | 30.8 | 49% |

The comparison covers the revised policy before the last endgame search change. Nine automated games in matches.pgn cover three iterations. The third batch uses the final endgame changes. The tests check behavior, without establishing a playing rating. Small samples, mixed clocks, one stochastic move per position and shallow analysis limit precision. Levels below 650 are extrapolated.

To repeat, save the first 15,000,000 bytes of the [Lichess archive](https://database.lichess.org/standard/lichess_db_standard_rated_2025-01.pgn.zst) as sample.zst, run python sample.py with zstandard installed, then node bench.cjs human and node bench.cjs final. Compare human indices 120–199 with all 80 final rows per band. Run node bench.cjs games4 for another batch. The starting pairs in batch one had reversed colors.
