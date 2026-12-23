# makefun-kart-racer

[![make.fun · best-kart-racer-game-20261222-1600](https://make.fun/badge/best-kart-racer-game-20261222-1600.svg)](https://make.fun/bounty/best-kart-racer-game-20261222-1600?utm_source=github&utm_medium=readme&utm_campaign=best-kart-racer-game-20261222-1600)
[![rank](https://make.fun/badge/best-kart-racer-game-20261222-1600/zhangniwo36-collab/makefun-kart-racer/rank.svg)](https://make.fun/bounty/best-kart-racer-game-20261222-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-kart-racer-game-20261222-1600)
[![reward](https://make.fun/badge/best-kart-racer-game-20261222-1600/zhangniwo36-collab/makefun-kart-racer/reward.svg)](https://make.fun/bounty/best-kart-racer-game-20261222-1600?utm_source=github&utm_medium=readme&utm_campaign=best-kart-racer-game-20261222-1600)

Neon Kart GP - a complete original top-down 2D kart racer with drift mechanics, AI opponents, item pickups, and a 3-lap race system. Built entirely with vanilla JavaScript and Canvas API, no external dependencies.

## Features

- **8 karts** on a starting grid with unique colors and names
- **3-lap races** with lap counter, position tracking, and finish results
- **Drift + boost** mechanics with a drift gauge for turbo boosts
- **Item pickups**: boost (⚡), banana (🍌), shell (💎) with comeback mechanics
- **AI opponents** with personality-based behavior and rubber-banding
- **Minimap** showing track and all karts
- **HUD** with lap, position, speed, and item display
- **Start countdown** (3-2-1-GO!)
- **Results screen** with final rankings and time statistics
- **Deterministic showcase scenes** via URL params: `?scene=grid`, `?scene=race`, `?scene=finish`
- **Skid marks**, **boost flames**, **hit spin animations**, **particle effects**
- **Sound effects** generated via WebAudio API (no audio files needed)
- **Pause** with P or Escape
- **Mute** toggle

## Controls

- **Arrow Keys / WASD**: Accelerate forward, Brake backward
- **Arrow Left / A**: Turn left
- **Arrow Right / D**: Turn right
- **Shift**: Activate drift (hold while turning for speed boost)
- **Space**: Use collected item
- **P / Escape**: Pause game
- **M**: Toggle sound on/off
- **R**: Restart (after finishing)

## Item Types

- **Boost (⚡)**: Instant speed boost, good for overtaking
- **Banana (🍌)**: Place on track to slow down opponents
- **Shell (💎)**: Homing projectile that tracks the closest ahead kart

## Gameplay Tips

- **Drift early** and hold the turn to build up your boost gauge
- **Release drift** at the right moment for maximum speed boost
- **Items help you catch up** - leaders get fewer items, laggards get more
- **Watch your position** - aim for the top 3 to get better items!
- **Use bananas strategically** to slow down opponents ahead of you
- **Shell targets the kart ahead** - perfect for overtaking

## Run Instructions

```bash
# Serve the game statically
npx serve game/

# Or use Python's built-in server
cd game && python3 -m http.server 8000
```

Then open `http://localhost:8000` in your browser.

## URL Parameters

- `?scene=grid` - Show starting grid lineup
- `?scene=race` - Show mid-race state with items and HUD
- `?scene=finish` - Show results screen

## Project Structure

```
kart-entry3/
├── game/
│   ├── index.html          # Main HTML entry
│   ├── style.css           # Game styles
│   └── src/
│       ├── track.js        # Track geometry and collision
│       ├── kart.js         # Kart physics and controls
│       ├── items.js        # Item boxes, bananas, shells
│       ├── ai.js           # AI opponent logic
│       ├── render.js       # Canvas rendering
│       ├── input.js        # Keyboard input handling
│       └── main.js         # Game loop and state management
├── screenshots/
│   ├── 1-grid.png          # Real rendered starting grid
│   ├── 2-race.png          # Real rendered mid-race state
│   └── 3-finish.png        # Real rendered results screen
├── vendor/
│   └── makefun-game.ts     # MakeFun build tool (unchanged)
├── .makefun/
│   └── owner.json          # Owner wallet address
├── main.ts                 # Build script (uses entryRoot from import.meta.url or MAKEFUN_BOT_DIR)
├── LICENSE                 # MIT License
└── README.md
```