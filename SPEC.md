# Santa's Adventure — Arcade Game Specification

## 1. Overview

**Title:** Santa's Adventure  
**Genre:** Retro 2D Side-Scrolling Arcade Gift-Delivery Action  
**Engine:** Phaser 3 (JavaScript / TypeScript) + Vite  
**Target Platform:** Antigravity Arcade Cabinet (browser iframe with Keyboard & Web Gamepad API)

### High Concept
Pilot Santa's sleigh across a scrolling midnight town, dropping presents down glowing chimneys while dodging wintry hazards and building delivery combos. Designed with crisp retro arcade visuals, snappy controls, escalating wave difficulty, and an arcade high-score system compliant with the Antigravity Arcade iframe sandbox.

---

## 2. Core Gameplay Loop

1. **Title & Controls Screen (`TitleScene`)**
   - Displays game logo, current **Session High Score**, and a clear **Controls Diagram** showing both Gamepad (primary layout) and Keyboard bindings.
   - **Must not start automatically** — waits for player input (`Button A` / `X` or `Start`) to launch gameplay.
2. **Active Gameplay (`GameScene`)**
   - Santa's sleigh flies across the upper/mid sky as rooftops scroll smoothly from right to left.
   - The player positions the sleigh in 4 directions and drops gifts into rooftops' chimneys below.
   - Consecutive accurate deliveries build a **Combo Multiplier** (`x1` → `x2` → `x3` → `x4` → `x5`).
   - Hazards (storm clouds, flying owls, tall spires) threaten the sleigh; the player can dodge, dash, or clear flying hazards with snowballs.
   - Every 10 successful deliveries advances the **Town / Stage**, increasing scroll speed, hazard variety, and scoring potential.
3. **Lose Condition & Game Over (`GameOverScene`)**
   - The player starts with **3 Lives**. Colliding with a hazard, lightning bolt, or rooftop obstacle costs 1 life (triggering screen shake, burst particles, and 1.5s invulnerability frames).
   - Reaching **0 Lives** triggers **Game Over**:
     - Immediately posts the standardized iframe message:
       ```js
       window.parent.postMessage({
         type: 'game-over',
         score: this.score,
       }, '*');
       ```
     - Evaluates the score against the **High Score** and **Top-5 Arcade Leaderboard**.
     - If a new Top-5 record is achieved, prompts for **3-letter Arcade Initials** (using directional Up/Down + Button A).
     - Offers instant replay (`Button A` / `Restart`) while preserving the session high scores.

---

## 3. Mechanics & Entities

### 3.1 Player (Santa's Sleigh)
- **Movement:** Smooth 4-way arcade movement constrained to the playable sky area (with subtle sleigh pitch tilt when ascending/descending).
- **Drop Gift (`Button A` / `X`):** Releases a gift below the sleigh inheriting partial horizontal momentum and accelerating downward under gravity. Short cooldown (`250ms`) to prevent accidental spam while feeling responsive.
- **Sleigh Dash (`Button B` / `Z`):** Brief speed burst + invulnerability shimmer (`300ms`) with a `2.5s` recharge indicator on the HUD.
- **Snowball Toss (`Button X` / `V`):** Fires a forward snowball projectile (`400ms` cooldown) that destroys flying hazards for bonus points.

### 3.2 Chimneys & Delivery Targets
| Chimney Type | Visual Cue | Points (Base) | Behavior |
| :--- | :--- | :--- | :--- |
| **Standard Chimney** | Warm brick + soft orange glow | `+100` | Standard delivery target; increments combo. |
| **Wishlist (Golden) Chimney** | Gold trim + rising star sparkles | `+300` | Narrower opening, higher reward; increments combo by +2. |
| **Blocked / Smoking Chimney** | Dark billowing soot + red embers | `0` | Drops bounce off with a puff of soot and reset combo. |

- **Miss Penalty:** A gift landing on a bare roof or falling off-screen shatters with small particles and resets the combo multiplier to `x1` (does not cost a life).

### 3.3 Hazards & Obstacles
| Hazard | Behavior | Counterplay |
| :--- | :--- | :--- |
| **Tall Spires / Pine Trees** | Static rooftop obstacles extending into lower airspace | Fly over |
| **Grumpy Snow Owl** | Flies right-to-left in a sine wave across mid-sky | Destroy with Snowball (`+50 pts`) or Dash/dodge |
| **Storm Cloud** | Drifts across upper sky; flashes warning for `0.8s` before firing a brief vertical lightning bolt | Dodge horizontally or Dash through |
| **Ice Drone** *(Town 3+)* | Tracks player's Y-altitude briefly before darting left | Destroy with Snowball (`+75 pts`) or Dash |

### 3.4 Power-Ups (Floating Glowing Ornaments)
- **Milk & Cookies:** Restores `+1 Life` (up to max 3); if already at 3 lives, awards `+250` bonus points.
- **Magic Sack (6s):** Rapid gift drops (`80ms` cooldown) + gentle magnetic pull toward nearby open chimneys.
- **Rudolph's Glow (Shield):** Surrounds the sleigh in a warm red aura that absorbs the next hit without losing a life.

---

## 4. Scoring & High Score System

### 4.1 Scoring Formula
- **Standard Delivery:** `100 × Combo`
- **Wishlist Chimney Delivery:** `300 × Combo`
- **Hazard Destroyed (Snowball):** `50`–`75` pts
- **Stage Clear Bonus (every 10 deliveries):** `+500` pts
- **Combo Tiers:** `x1` (0–2 streak), `x2` (3–5), `x3` (6–9), `x4` (10–14), `x5` (15+)

### 4.2 Sandbox-Safe High Score Architecture
> **Important Constraint:** Per Antigravity Arcade sandbox rules, `window.localStorage`, `window.sessionStorage`, `indexedDB`, and `document.cookie` **must not be used**.

1. **In-Memory Session Persistence (`this.registry`):**
   - Store `highScore` (number) and `leaderboard` (array of Top 5 `{ initials, score, town }` entries) in Phaser's global `game.registry` so scores persist across restarts within the session.
   - Pre-seed the Top-5 table with classic arcade default entries (e.g., `SNT 5000`, `ELF 3500`, `RUD 2000`, `FRT 1200`, `ICE 500`) so players have immediate targets to beat.
2. **Live High Score Tracking:**
   - The HUD displays `HI <score>` alongside the current `SCORE`.
   - When the player's current score surpasses `highScore` mid-run, `HI` updates live and flashes briefly with a celebratory sparkle.
3. **Portal Leaderboard Integration:**
   - On Game Over, `window.parent.postMessage({ type: 'game-over', score: this.score }, '*')` hands the final score to the Antigravity Arcade host portal for persistent cabinet/cloud leaderboards.

---

## 5. Visuals, Audio & Game Feel

### 5.1 Retro Arcade Aesthetics (`ensuring-arcade-visuals`)
- **Background Color:** Pure black (`#000000`) night sky.
- **CRT Post-Processing:** Include `src/game/shaders/CRTShader.js` and apply it **only to the main gameplay camera**.
- **Separate HUD Camera:** Create a dedicated UI/HUD camera (ignoring gameplay objects; main camera ignoring HUD objects) so all HUD text, score, high score, and lives remain razor-sharp without CRT distortion.
- **Typography:** Load and use `public/assets/fonts/Pixelate-Regular.ttf` for all in-game text at `24px` default size (with clean scaling for titles/headers).
- **UI Placement:** All HUD elements (Score top-left, High Score top-center, Lives & Town top-right, Dash/Combo bottom-left) must be inset with generous viewport margins (e.g., `16px–24px`), never flush to screen edges.

### 5.2 Juice & Polish (`improving-game-quality`)
- **Background Particles:** Continuous ambient snowfall (2 parallax speeds) + softly twinkling pixel stars in the black sky.
- **Impact & Action Particles:**
  - *Major events (5–10 larger particles):* Sleigh hit burst, owl/drone destruction poof, wishlist chimney fireworks.
  - *Minor events (3–5 smaller particles):* Gift landing sparkle, chimney soot puff, sleigh runner stardust trail.
- **Screen Shake:**
  - Heavy shake (`200ms`, intensity `0.015`) on sleigh damage.
  - Subtle micro-shake (`80ms`, intensity `0.004`) on wishlist chimney bullseyes or snowball hits.
- **Procedural Retro SFX (Web Audio API):** Chiptune sleigh bell chime on delivery (ascending pitch with combo), swoosh on dash, retro pop on snowball, crunchy noise burst on hit, festive jingle on stage clear / new high score.

---

## 6. Controls & `config.json` (`handling-user-input`)

### 6.1 Input Mapping
Supports both **Web Gamepad API** (with the Antigravity Arcade physical cabinet wiring remapper: `B=0, A=1, Y=2, X=3, Home=8, Restart=9`) and **Keyboard** (including cabinet encoder mapping where physical `A` = `X` and physical `B` = `Z`).

| Action | Gamepad (Semantic) | Gamepad (Physical Wiring) | Keyboard |
| :--- | :--- | :--- | :--- |
| **Move Sleigh** | Left Stick / D-Pad | Left Stick / D-Pad | Arrow Keys (`↑ ↓ ← →`) |
| **Drop Gift / Confirm** | `Button A` (`pad.A`) | Button 1 | `X` |
| **Sleigh Dash / Back** | `Button B` (`pad.B`) | Button 0 | `Z` |
| **Throw Snowball** | `Button X` (`pad.X`) | Button 3 | `V` (also `A` fallback) |
| **Home / Exit** | `Home` | Button 8 | `H` |
| **Restart Game** | `Restart` | Button 9 | `R` |

### 6.2 `config.json`
```json
{
  "title": "Santa's Adventure",
  "objective": "Fly Santa's sleigh, drop gifts down glowing chimneys for combos, dodge winter hazards, and set a new high score.",
  "controls": {
    "A": "Drop Gift",
    "B": "Dash",
    "X": "Snowball",
    "Y": ""
  }
}
```

---

## 7. Easter Egg (`adding-easter-egg`)

- **Trigger Sequence:** `Up, Up, Down, Down, Left, Right, Left, Right, Button 2 (B / X), Button 1 (A / Z)` entered at any time during gameplay.
- **Effect:** Randomly activates one of 4 full-screen retro visual filters for **10 seconds**:
  1. Black & White (Noir Christmas)
  2. Sepia (Vintage Holiday Postcard)
  3. Game Boy Monotone Green
  4. Negative / Inverted Colors
- Displays a brief retro toast on the HUD (e.g. `"SECRET MODE!"`) and cleanly reverts after 10 seconds.

---

## 8. Technical Architecture & File Layout

```text
santas-adventure/
├── config.json
├── index.html
├── package.json
├── public/
│   ├── style.css
│   └── assets/
│       └── fonts/
│           └── Pixelate-Regular.ttf
├── vite/
│   ├── config.dev.mjs
│   └── config.prod.mjs
└── src/
    ├── main.js
    └── game/
        ├── main.js                # Phaser.Game config, scenes, registry init
        ├── shaders/
        │   ├── CRTShader.js       # Retro CRT post-FX pipeline (main cam only)
        │   └── EasterEggShader.js # B&W, Sepia, GameBoy, Negative 10s filter
        ├── utils/
        │   ├── InputManager.js    # Unified Keyboard + Remapped Gamepad + Cheat detector
        │   ├── HighScoreManager.js# In-memory registry Top-5 & session high score
        │   └── SoundFX.js         # Procedural Web Audio retro sound effects
        └── scenes/
            ├── BootScene.js       # Procedural pixel-art texture generation & font wait
            ├── TitleScene.js      # Logo, High Score, Controls diagram, wait-for-input
            ├── GameScene.js       # Main gameplay camera (CRT), entities, spawning, wave logic
            ├── HUDScene.js        # Un-shadered HUD overlay (Score, HI, Lives, Combo, Dash)
            └── GameOverScene.js   # postMessage('game-over'), Top-5 table, 3-letter initials, replay
```

---

## 9. Acceptance Checklist

- [ ] Built exclusively with **Phaser 3** + Vite (`npm run build` passes cleanly).
- [ ] Black background (`#000000`), `CRTShader.js` on main camera only, un-shadered HUD camera, `Pixelate-Regular.ttf` at `24px`.
- [ ] Full Keyboard + remapped Web Gamepad support (`initGamePad()` + virtual adapter).
- [ ] Controls diagram on Start screen; game does not start until player input.
- [ ] Ambient snowfall/star particles, impact particles (5–10 for major bursts), and screen shake.
- [ ] Reachable lose condition (0 lives) sending `window.parent.postMessage({ type: 'game-over', score }, '*')`.
- [ ] In-memory High Score & Top-5 Arcade Leaderboard with zero forbidden storage APIs (`localStorage`, `sessionStorage`, `indexedDB`, cookies).
- [ ] 10-second Konami-style Easter Egg shader cycling B&W / Sepia / GameBoy / Negative.
- [ ] `config.json` updated with title, objective, and short 1–2 word control labels.
