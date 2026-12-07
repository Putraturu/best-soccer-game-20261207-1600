# Sunday Strikers

Sunday Strikers is a small top-down 5v5 soccer game you play in a desktop browser. You control the blue striker (marked "YOU") on the home team and try to outscore the away side before the 90-second match clock runs out.

## How it works

- **Match flow:** Kickoff starts at center field. A short pause follows each goal, then play restarts at midfield. When the clock hits 90:00 the match ends and the final score is shown.
- **Teams:** Each side has 5 players: a goalkeeper, two defenders, a midfielder, and a striker. The away team is fully AI-controlled; on the home team you control the striker while the keeper and other outfielders are AI-controlled.
- **AI:** Field players chase, support, and take shots based on ball position and possession. Keepers track the ball and step out to clear danger. Players separate from overlaps and the ball bounces off posts, walls, and the net.
- **Physics:** The ball dribbles with your movement, can be passed or shot, slows with friction, and collides with players and pitch boundaries. Goals count when the ball fully crosses the goal line inside the mouth.

## How to play

- **Move:** `WASD` or Arrow keys
- **Shoot / pass:** `Space` or mouse click (aims toward the mouse pointer; Space gives a stronger kick)
- **Restart:** Click "Play again" or press `Space`/`Enter` on the final screen

Open `game/index.html` in a browser (or serve the folder with any static file server) to play locally.

To build the hand-in output (copies `game/` and `screenshots/` and writes `dossier.json`):

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

## Art & assets

Everything is original and drawn at runtime on an HTML5 canvas (pitch, lines, goals, nets, players, ball, UI). There are no external assets, no images to load, no libraries, and no network requests.
