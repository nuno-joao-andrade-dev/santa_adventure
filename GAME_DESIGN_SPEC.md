# Santa's Adventure — Production Game Design Document (GDD) & Technical Specification

> **Document Version:** 2.0 (Production Specification)  
> **Engine & Toolchain:** Phaser 3 (JavaScript / TypeScript) + Vite  
> **Target Platforms:** Antigravity Arcade Cabinet (Iframe), Web Desktop (16:9 / 4:3), Mobile Touch & Optional Standalone PWA Shell (Portrait & Landscape)  
> **Compliance:** Antigravity Arcade Guardrails (`phaserjs-development.md`), `ensuring-arcade-visuals`, `handling-user-input`, `improving-game-quality`, `messaging-game-over`, `adding-easter-egg`

---

## Table of Contents

1. [Vision, Design Pillars & Game Modes](#1-vision-design-pillars--game-modes)
2. [Core Gameplay Mechanics & Game Feel](#2-core-gameplay-mechanics--game-feel)
3. [Deep Delivery & Risk-Reward Systems](#3-deep-delivery--risk-reward-systems)
4. [Enemies, Environmental Hazards & Boss Encounters](#4-enemies-environmental-hazards--boss-encounters)
5. [Power-Ups, Sleigh Upgrades & North Pole Pitstop Draft](#5-power-ups-sleigh-upgrades--north-pole-pitstop-draft)
6. [5-Biome World Tour & Difficulty Curve](#6-5-biome-world-tour--difficulty-curve)
7. [Scoring, High Score, Leaderboard & Sandbox-Safe Persistence](#7-scoring-high-score-leaderboard--sandbox-safe-persistence)
8. [Responsive Web Desktop & Mobile / PWA UX Specification](#8-responsive-web-desktop--mobile--pwa-ux-specification)
9. [Retro-Modern Visuals, Shaders, Audio & Easter Egg](#9-retro-modern-visuals-shaders-audio--easter-egg)
10. [Technical Architecture, State Machine, Data Schemas & Roadmap](#10-technical-architecture-state-machine-data-schemas--roadmap)

---

## 1. Vision, Design Pillars & Game Modes

### 1.1 High Concept
**Santa's Adventure** is a crisp, high-skill retro-modern 2D side-scrolling arcade action game where players pilot Santa's turbocharged sleigh across five handcrafted midnight winter biomes. Players weave through escalating wintry hazards, lob snowballs at sky-bound pests, trigger tactical sleigh dashes, and drop presents with ballistic precision down glowing chimneys to chain massive combo multipliers and unleash Festive Fever bursts.

### 1.2 Core Design Pillars
1. **Ballistic Tactility:** Dropping a gift feels like a physical skill shot—inheriting sleigh momentum, curving through biome wind vectors, and landing with crunchy particle bursts and ascending chime harmonics.
2. **Risk-Reward Altitude Dancing:** Flying high is safe; flying low over chimneys earns **Swoop Bonuses**, tighter drop windows, and faster Fever charge at the risk of rooftop spires and rising soot plumes.
3. **Instant Arcade Readability:** Pure `#000000` midnight sky, high-contrast pixel-art silhouettes, un-shadered razor-sharp HUD, and unmistakable visual/audio telegraphs (`0.6s–0.9s`) before every hazard strike.
4. **Universal Input Parity:** Plays identically well on an Antigravity physical arcade cabinet (with inverted hardware wiring), a desktop keyboard/gamepad, or a smartphone touchscreen in either portrait or landscape orientation.

### 1.3 Game Modes

| Mode | Structure | Pitstop Drafts? | Lives | Leaderboard Scope | Target Session |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Classic Arcade (Endless)** | Infinite looping 5-biome cycle (`Loop 1`, `Loop 2+` scaling). Pure arcade skill test with standard drops & floating power-ups. | No (Pure Arcade balance) | 3 (Max 3) | Session Top-10 (`CLASSIC`) + Portal `game-over` score | 3–8 min |
| **World Tour (5-Biome Campaign)** | 5 structured Biomes × 3 Waves each + Mini-Bosses (Biomes 2 & 4) + Final Boss (Biome 5). Unlocks **North Pole Pitstop** upgrade drafts between biomes. | Yes (Pick 1 of 3 after each Biome) | 3 (Max 5 w/ upgrades) | Session Top-10 (`TOUR`) + Portal `game-over` score | 10–15 min |
| **Sleigh Sprint (Speedrun / Daily Seed)** | Deterministic seeded 90-second high-intensity delivery blitz across all 5 biome palettes (18s per biome). Fixed chimney/hazard sequence per seed for fair competition. | No (Starts with Lv.1 Turbo) | 3 (Hit = `-5s` penalty or `-1` life; 0 lives = fail) | Session Top-10 (`SPRINT`) + Portal `game-over` score | 90 sec |

> **Lose Condition Guarantee:** All three modes contain a deterministic, reachable lose condition (`lives <= 0` or Sprint timer/lives depletion) that transitions to `GameOverScene` and emits `window.parent.postMessage({ type: 'game-over', score }, '*')`.

---

## 2. Core Gameplay Mechanics & Game Feel

All physics values are normalized to a logical virtual reference resolution of **`960 × 540` (16:9)** at a fixed simulation step of **`60 Hz` (`dt = 16.667 ms`)**, using Phaser 3 Arcade Physics with sub-pixel velocity clamping and delta-time scaling so 60Hz, 120Hz, and 144Hz monitors behave identically.

### 2.1 Sleigh Flight Physics & Feel Constants

| Parameter | Value | Design Intent |
| :--- | :--- | :--- |
| **Playable Sky Bounds** | `X: [64, 620]` (desktop/landscape), `Y: [68, 392]` | Keeps Santa inside safe margins, leaves right-side reaction runway (`340px`) for oncoming hazards. |
| **Max Horizontal Speed (`V_x_max`)** | `320 px/s` | Snappy horizontal positioning to lead moving chimneys or dodge lightning. |
| **Max Vertical Speed (`V_y_max`)** | `290 px/s` | Fast swooping down for Swoop Bonuses and climbing over spires. |
| **Acceleration (`A_move`)** | `2400 px/s²` | Reaches top speed in `~0.13s`—responsive without feeling twitchy. |
| **Air Drag / Deceleration (`D_air`)** | `1800 px/s²` | Slight silky winter glide (`~0.17s` stop) that gives the sleigh weight. |
| **Diagonal Normalization** | `vec.normalize()` when `|v| > 1` | Prevents `1.414×` diagonal speed exploits on D-pad/keyboard. |
| **Pitch Visual Tilt** | `clamp(vy / V_y_max, -1, 1) * 14°` | Smoothly lerped (`alpha = 0.2`) for expressive sleigh banking. |
| **Sleigh Sprite vs. Hurtbox** | Sprite: `72 × 36 px` · **Hurtbox: `42 × 20 px`** (centered on sleigh body) | **Forgiving arcade hurtbox** (~42% smaller than sprite); reindeer antlers and runners do not trigger unfair hits. |
| **Invulnerability Frames (On Hit)** | `1500 ms` (`10 Hz` alpha flicker `0.3 ↔ 1.0`) | Prevents multi-hit instant deaths from overlapping hazards. |

### 2.2 Gift Ballistics & Drop Feel

| Parameter | Value | Notes |
| :--- | :--- | :--- |
| **Drop Origin Offset** | `(sleigh.x - 6, sleigh.y + 14)` | Releases cleanly from the gift sack at the rear-bottom of the sleigh. |
| **Initial Gift Velocity** | `vx = sleigh.vx * 0.35 - worldScrollSpeed * 0.18`, `vy = 95 px/s` | Inherits subtle forward momentum while falling predictably relative to scrolling rooftops. |
| **Gift Gravity (`G_gift`)** | `780 px/s²` (terminal `vy = 620 px/s`) | Crisp parabolic arc; takes `~0.55s` from mid-sky (`Y=220`) to rooftop (`Y=430`). |
| **Wind Vector Influence** | `ax = biomeWindX * windMultiplier` | Biomes 2–5 introduce wind gusts (`-140` to `+140 px/s²`) visually telegraphed by angled snowfall & HUD wind sock. |
| **Drop Cooldown** | `240 ms` (reduced to `85 ms` during Magic Sack / Fever) | Prevents accidental double-drops while enabling rapid multi-chimney runs. |
| **Input Buffering** | `90 ms` pre-cooldown buffer | Pressing Drop `90ms` before cooldown ends fires on the exact frame it becomes ready. |
| **Gift Hitbox & Chimney Forgiveness** | Gift: `16 × 16 px` · Chimney Catch Funnel: **`+8 px` horizontal grace** on rim | Rim hits gently funnel inward if gift center is within `±(chimneyWidth/2 + 4px)`, eliminating frustrating pixel-edge bounces. |
| **Drop Reticle (Subtle Guide)** | Faint dotted 3-dot arc below sleigh (toggleable in Settings; on by default in Biome 1) | Teaches wind/momentum arc intuitively without cluttering the screen. |

### 2.3 Sleigh Dash (`Button B` / `Z`)
- **Duration:** `280 ms` active burst (`1.9×` movement speed along held direction, or forward `+X` if neutral).
- **Invulnerability (i-frames):** Full `320 ms` (includes **`40 ms` trailing grace** after burst ends so close dodges feel heroic).
- **Cooldown:** `2400 ms` base (recharged `-300 ms` per successful chimney delivery to reward aggressive delivery play).
- **Dash-Cancel / Buffer:** Can cancel out of any movement state; `100 ms` input buffer if pressed near cooldown completion.
- **Visual/Audio:** Cyan-white speed afterimage trail (3 ghost sprites), snow-ring burst (4 small particles), crisp wind-whoosh SFX.

### 2.4 Snowball Toss (`Button X` / `A`)
- **Projectile Speed:** `580 px/s` forward (`+X`) with slight gravity drop (`60 px/s²`) after `250 ms`.
- **Cooldown:** `380 ms` (max 3 active snowballs on screen).
- **Hitbox:** `14 × 14 px` (generous `+4 px` vs enemy hurtboxes).
- **Interactions:** Destroys flying hazards (Owls, Drones, Ice Bats), chips Boss weakpoints (`1 DMG`), and can **snuff out Blocked/Smoking Chimney embers** (`+25 pts`, turns a blocked chimney into a Standard open chimney for `1.5s`—high-skill tech!).

### 2.5 Magic Burst / Festive Fever (`Button Y` / `S`)
- **Activation Requirement:** Fever Meter at `100%` (fills via deliveries, swoops, and snowball clears).
- **Duration:** `7.0 seconds`.
- **Effects:**
  1. **Radial Shockwave on Activation:** Clears all non-boss projectiles/hazards on screen (`+50 pts` each) with a `120 ms` hitstop and gold screen flash.
  2. **Score Multiplier Boost:** Adds `+2` flat bonus to active Combo Tier (up to `x7` peak during Fever).
  3. **Magnetic Gift Funnel:** Gifts curve gently (`180 px/s²` homing pull within `110 px` radius) toward open chimneys.
  4. **Rapid Drop:** Drop cooldown reduced to `110 ms`.

---

## 3. Deep Delivery & Risk-Reward Systems

### 3.1 Chimney Taxonomy

| Chimney Type | Visual Silhouette & Cue | Opening Width | Base Points | Combo Gain | Special Mechanics | Biome Debut |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **Standard Brick** | Warm red brick, cozy orange hearth glow | `44 px` | `+100` | `+1` | Reliable bread-and-butter target. | Biome 1 |
| **Golden Wishlist** | Gold trim, rising star particles, soft bell hum | `34 px` | `+300` | `+2` | Narrower rim; awards `+18%` Fever Meter & triggers 8-particle gold burst. | Biome 1 |
| **Blocked / Smoking** | Dark charred stone, billowing gray soot + red embers | `44 px` | `0` (Bounce) | Resets to `0` | Gift bounces off unless player **snuffs embers with a Snowball** first (`+25 pts`), opening it as a Standard Chimney. | Biome 1 (Wave 2) |
| **Express Bell (Timed)** | Blue-white striped chimney with flashing countdown ring (`2.5s`) | `38 px` | `+250` | `+2` | Must be delivered before its shutter closes; grants `-0.5s` Dash cooldown. | Biome 2 |
| **Twin Hearth** | Dual side-by-side chimneys (`28 px` gap) | `36 px` each | `+150` each (`+400` Twin Bonus) | `+1` each (`+3` total) | Delivering to both before they scroll off triggers a **Twin Sync** bonus. | Biome 3 |
| **Moving Rail / Tugboat Stack** | Steam locomotive stack or harbor tugboat funnel moving at `±45 px/s` relative to scroll | `40 px` | `+350` | `+2` | Requires leading the shot; emits rhythmic puff cycles (safe window `1.8s`, steam puff `0.7s`). | Biome 4 |
| **Aurora Prism Chimney** | Crystalline cyan-magenta spire with shifting wind updraft | `36 px` | `+400` | `+3` | Updraft slows falling gift (`vy * 0.65`)—player must drop slightly earlier. | Biome 5 |

### 3.2 Risk-Reward Modifiers
1. **Low-Altitude "Swoop Bonus" (`+50%` delivery points, `+8%` Fever):**
   - Triggered when Santa drops a gift while flying within the **Danger Zone** (`Y >= 310`, within `120 px` of rooftop height).
   - Visual cue: Gold `"SWOOP!"` floating pop-up text + sleigh runner spark particles.
2. **Dead-Center Bullseye (`+25%` delivery points):**
   - Triggered when gift center lands within `±6 px` of chimney center.
   - Visual cue: Crisp `"PERFECT!"` text + pitched harmonic chime.
3. **High-Altitude "Long Shot" (`+30%` delivery points):**
   - Triggered when dropping from `Y <= 135` into a Golden Wishlist or Moving Chimney, rewarding wind-reading mastery.

### 3.3 Combo Multiplier & Decay Rules

| Streak Count | Multiplier Tier | HUD Color | Audio Chime Pitch Offset |
| :--- | :--- | :--- | :--- |
| `0 – 2` | `x1` | `#FFFFFF` (White) | `0 semitones` (C5) |
| `3 – 5` | `x2` | `#7CFC00` (Mint Green) | `+2 semitones` (D5) |
| `6 – 9` | `x3` | `#00E5FF` (Ice Cyan) | `+4 semitones` (E5) |
| `10 – 14` | `x4` | `#FFD700` (Star Gold) | `+7 semitones` (G5) |
| `15+` | `x5` *(MAX; `x7` in Fever)* | `#FF3B7F` (Festive Neon) | `+12 semitones` (C6) |

- **Combo Break Conditions:**
  - Gift misses and shatters on bare roof or falls off-screen → **Resets streak to `0` (`x1`)** (does NOT cost a life).
  - Gift hits an unsnuffed Blocked Chimney → **Resets streak to `0` (`x1`)**.
  - Sleigh takes damage → **Halves current streak** (e.g., `12 → 6`), softened so a single hit doesn't erase an entire run's momentum, unless Shield absorbs it (no combo loss).
- **Combo Grace Window:** Passing an open chimney without dropping does **not** break combo (encouraging deliberate shot selection over blind spam), *except* passing a **Golden Wishlist** chimney without attempting reduces Fever Meter by `-5%`.

---

## 4. Enemies, Environmental Hazards & Boss Encounters

### 4.1 Enemy & Hazard Roster

| Entity | HP | Speed (`px/s`) | Movement / Behavior | Telegraph Duration | Points | Biome Debut |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **Tall Pine / Clock Spire** | Indestructible | Scroll speed | Static rooftop obstacle protruding `90–145 px` above roofline | Visible on right edge (`~1.8s` lead) | — | Biome 1 |
| **Grumpy Snow Owl** | `1` | `150`–`210` | Sine-wave horizontal flight (`amp: 36px, freq: 2.4 rad/s`) | Wing-flap silhouette + hoot cue (`0.6s`) | `+50` | Biome 1 |
| **Storm Cloud** | Indestructible | `95` | Drifts in upper sky (`Y: 70–130`); fires vertical `28px`-wide lightning column | Cloud flashes yellow-white + crackle (`0.85s`) | — | Biome 1 (Wave 3) |
| **Gusting Snowball Yeti-Cub (Rooftop)** | `1` | Scroll speed | Perches on wide roofs, lobs arc snowball upward toward sleigh | Arms raised + glint (`0.75s`) | `+75` | Biome 2 |
| **Clockwork Ice Drone** | `1` | `240` | Enters right, matches player `Y` for `0.6s`, locks on and darts straight left | Red target laser line (`0.65s`) | `+100` | Biome 3 |
| **Neon Holo-Billboard** | Indestructible | Scroll speed | Tall mid-sky flickering sign with alternating open/closed laser gate | Gate hum + yellow blink (`0.9s`) | — | Biome 3 |
| **Steam Geyser (Rail/Harbor)** | Indestructible | Scroll speed | Periodic vertical white steam blast rising `180px` from locomotives/barges | Hissing valve glow (`0.7s`) | — | Biome 4 |
| **Frost Wisp Swarm** | `1` each (3 in V) | `190` | Tight 3-unit V-formation weaving toward sleigh altitude | Shimmering chime (`0.6s`) | `+60` ea | Biome 5 |
| **Aurora Ice Shard** | `1` | `280` | Falls diagonally from top-right (`-45°`) during Aurora storms | Top-edge warning chevron (`0.8s`) | `+80` | Biome 5 |

### 4.2 Multi-Phase Festive Boss Encounters (World Tour & Classic Milestone Loops)

Bosses appear at the end of **Biome 2 (Mini-Boss)**, **Biome 4 (Mini-Boss)**, and **Biome 5 (Final Boss)**. During Boss fights, the ground scrolls continuously with **Bonus Boss Chimneys** every `4.5s`—dropping gifts into Boss Chimneys deals **Super Festive Damage (`3 DMG`)** to the Boss or charges Fever rapidly, letting delivery skill *and* snowball aim both contribute to victory!

#### Boss 1 (Biome 2 End — Mini-Boss): **Barnaby, The Grumpy Storm Yeti**
- **Theme:** Towering alpine abominable snow-beast riding a thundercloud sled on the right third of the screen.
- **Total HP:** `24 HP` · **Defeat Bonus:** `+2,500 pts` + guaranteed Milk & Cookies drop.
- **Phase 1 (`100% – 50% HP`):**
  - *Boulder Snowball Volley:* Telegraphs (`0.8s` chest thump) then throws 3 spread snowballs (`-20°, 0°, +20°`) at `260 px/s`. Player can weave between or Dash through.
  - *Thunder Stomp:* Summons 2 Storm Cloud lightning columns with `0.9s` warning markers.
- **Phase 2 (`49% – 0% HP` — Enraged Blizzard):**
  - Wind shifts strongly left (`-110 px/s²`).
  - *Icicle Slam:* Sweeps downward toward mid-sky (`0.8s` roar telegraph), exposing his glowing red scarf weakpoint (`2×` snowball damage) during recovery (`1.4s`).
  - *Gift Counterplay:* Every `5s`, a **Golden Wishlist Igloo** scrolls beneath him—delivering a gift fires a celebratory firework straight up into Barnaby for `3 DMG` and stuns him for `0.8s`.

#### Boss 2 (Biome 4 End — Mini-Boss): **The Frostline Express (Runaway Steam Locomotive)**
- **Theme:** An enormous multi-car armored winter train thundering across the lower screen, with a grumpy Clockwork Conductor in the caboose turret.
- **Total HP:** `32 HP` · **Defeat Bonus:** `+4,000 pts`.
- **Phase 1 (`100% – 55% HP`):**
  - Three boiler smokestacks emit alternating Steam Geysers (`0.75s` hiss telegraph).
  - Between puffs, the **Boiler Stacks act as Moving Target Chimneys**—dropping presents directly into the glowing smokestacks clogs the engine for **`4 DMG` each** (primary damage path!).
  - Caboose fires slow homing Coal Embers (`170 px/s`, shootable with snowballs).
- **Phase 2 (`54% – 0% HP` — Overdrive Whistle):**
  - Train surges forward (`+80 px` left), shortening reaction window.
  - Deploys 2 **Clockwork Ice Drones** while cycling rapid double-steam blasts (`0.7s` telegraph).
  - Exposes the central **Brass Whistle Core** (`1×` snowball damage, `5 DMG` from a direct gift drop).

#### Final Boss (Biome 5 End): **King Krampus-Bot & The Clockwork Nutcracker Airship**
- **Theme:** A colossal retro-steampunk dirigible piloted by a brass-and-neon automaton King Krampus-Bot, hovering under the shimmering Aurora sky.
- **Total HP:** `48 HP` · **Defeat Bonus:** `+10,000 pts` + World Tour Victory Fanfare (then loops into **Endless Loop 2+** for high-score chasers!).
- **Phase 1 (`100% – 66% HP` — Broadside Toy Barrage):**
  - Two wing-mounted **Nutcracker Cannons** fire rhythmic marching-drum energy rings (`220 px/s`) with safe vertical gaps.
  - Bottom bomb-bay opens every `4s` revealing a **Magnetized Gift Chute**—dropping a gift inside deals `4 DMG` and disables one cannon for `3s`.
- **Phase 2 (`65% – 33% HP` — Aurora Storm Core):**
  - Outer hull sheds, exposing the spinning **Aurora Prism Core** (`+50%` snowball damage).
  - Triggers sweeping diagonal **Aurora Ice Shards** + alternating high/low laser sweeps (`0.9s` telegraph beam).
- **Phase 3 (`32% – 0% HP` — Final Festive Showdown):**
  - Airship accelerates; **Golden Wishlist Chimneys** spawn below in rapid pairs so the player can trigger **Magic Burst (Fever)** to shatter Krampus-Bot's shield and finish the core with a dramatic 10-particle fireworks finale and `350 ms` celebratory slow-mo.

---

## 5. Power-Ups, Sleigh Upgrades & North Pole Pitstop Draft

### 5.1 In-Flight Floating Power-Ups (All Modes)
Spawned as glowing bobbing holiday ornaments every `22–30 seconds` (biased slightly sooner if player is at `1 Life`):

| Power-Up | Visual Icon | Effect | Duration / Cap |
| :--- | :--- | :--- | :--- |
| **Milk & Cookies** | Warm pixel mug + cookie | Restores `+1 Life` (up to current Max Lives). If at full lives, awards `+300 pts` + `+20%` Fever. | Instant |
| **Magic Sack** | Shimmering crimson gift bag | Rapid drop (`85 ms` cooldown) + gentle chimney magnetism (`90 px` radius). | `6.5 sec` |
| **Beacon Nose Shield** | Glowing ruby-red star aura | Absorbs the next hazard/projectile hit with `1.0s` i-frames and **preserves active Combo**. | Until hit (max 1 stack) |
| **Turbo Peppermint** | Spinning red-white candy swirl | `+30%` sleigh speed + Dash cooldown halved (`1.2s`). | `8.0 sec` |

### 5.2 North Pole Pitstop Draft (World Tour Mode Only)
After clearing Biomes 1, 2, 3, and 4 in **World Tour**, the sleigh briefly lands at a cozy **North Pole Pitstop** overlay (un-shadered HUD layer, keyboard/gamepad/touch selectable). The player drafts **1 of 3 randomized Sleigh Upgrades** (never duplicated unless stackable):

| Upgrade Name | Category | Effect | Stack Cap |
| :--- | :--- | :--- | :--- |
| **Triple Gift Fan** | Delivery | Drop Gift releases 3 gifts in a tight `-12° / 0° / +12°` spread (`+80 ms` cooldown). Extra gifts that miss do **not** break combo as long as at least 1 lands! | 1 |
| **Magnetic Chimneys** | Delivery | Permanent subtle gift homing (`110 px/s²` within `85 px` of open chimneys). | 2 |
| **Beacon Laser Nose** | Offense | Snowball Toss upgrades into a piercing crimson light-bolt (`740 px/s`, hits up to 2 enemies in line, `1.5×` Boss DMG). | 1 |
| **Turbo Reindeer Harness** | Mobility | `+15%` base sleigh speed & `-400 ms` Dash cooldown. | 2 |
| **Soot-Buster Wraps** | Utility | Gifts automatically shatter Blocked Chimney embers on contact, converting them into Standard deliveries (`+100 pts`). | 1 |
| **Reinforced Runners** | Defense | Increases Max Lives by `+1` (up to `5`) and immediately grants `+1 Life` + 1 Beacon Shield. | 2 |
| **Chimney Magnet Fever** | Economy | Fever Meter charges `+35%` faster; Fever duration extended by `+2.0s`. | 2 |
| **Swoop Thrusters** | Risk-Reward | Doubles Swoop Bonus (`+100%` delivery points) and grants a brief `200 ms` speed surge after every Swoop delivery. | 1 |

> **Classic Arcade Purity:** In **Classic Arcade (Endless)** and **Sleigh Sprint**, Pitstop Drafts are disabled so every player competes on an identical, pure skill-based footing.

---

## 6. 5-Biome World Tour & Difficulty Curve

### 6.1 Biome Progression & Pacing Table

| Biome | Name & Visual Palette | Waves | Scroll Speed (`px/s`) | Wind Vector (`px/s²`) | Ambient Weather Particles | Chimney Mix | Key Hazards Introduced |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **1** | **Snowy Suburbs** *(Classic red brick, pine silhouettes, warm yellow windows)* | 1–3 (`30` deliveries) | `145 → 175` | `0` (Calm) | Gentle 2-layer snowfall + twinkling stars | 70% Standard, 20% Golden, 10% Blocked | Pines, Snow Owls, Storm Clouds (W3) |
| **2** | **Alpine Village** *(Steep timber chalets, jagged blue-white peaks, glowing lanterns)* | 4–6 (`35` deliveries + **Yeti Mini-Boss**) | `180 → 215` | Gusts `-75` to `+50` (cycles every `10s`) | Slanted wind-driven snow + chimney smoke wisps | 50% Standard, 20% Golden, 15% Blocked, 15% Express Bell | Rooftop Yeti-Cubs, Steep Spires, Wind Gusts |
| **3** | **Neon Toy Metropolis** *(Cyber-retro magenta/cyan skyscrapers, giant toy billboards)* | 7–9 (`40` deliveries) | `215 → 250` | Steady headwind `-60` | Neon sleet streaks + distant pixel skyline glow | 35% Standard, 20% Golden, 15% Blocked, 15% Express, 15% Twin Hearth | Clockwork Ice Drones, Neon Holo-Billboards |
| **4** | **Frostline Rail & Harbor** *(Steaming viaducts, frozen docks, cargo barges & locomotives)* | 10–12 (`45` deliveries + **Train Mini-Boss**) | `245 → 280` | Alternating `-110 / +90` | Sea-mist snow + rising orange engine embers | 30% Standard, 20% Golden, 10% Blocked, 15% Express, 25% Moving Rail/Boat | Steam Geysers, Moving Chimneys, Drone Escorts |
| **5** | **Aurora Citadel** *(Crystalline ice palaces, sweeping green/violet aurora curtains)* | 13–15 (`50` deliveries + **Krampus-Bot Final Boss**) | `275 → 315` | Dynamic gusts `-140` to `+140` | Luminous aurora motes + diamond dust | 20% Standard, 25% Golden, 10% Blocked, 15% Twin, 30% Aurora Prism | Frost Wisp Swarms, Aurora Ice Shards, Multi-Cloud Storms |

### 6.2 Procedural Wave Director & Spawn Budget Formula
To prevent impossible "checkmate" hazard overlaps, `WaveDirector` uses a **Director Budget** and **Spatial Separation Rules**:
- **Difficulty Scalar (`D`):** For Wave `w` (`1..15+`), `D = 1 + 0.12 * (w - 1) + 0.35 * loopCount`.
- **Scroll Speed Cap:** `scrollSpeed = min(380, 145 + 14 * (w - 1) + 25 * loopCount)` px/s.
- **Hazard Spawn Budget:** Every `2.0s`, the Director receives `budget = 2.0 * D` points (Owl = `1.5`, Yeti-Cub = `2.0`, Storm Cloud = `2.5`, Ice Drone = `2.5`, Wisp Swarm = `3.0`).
- **Anti-Checkmate Guarantee:**
  1. Never spawn a Storm Cloud lightning column within `120 px` horizontally of a Tall Spire or Holo-Billboard gate.
  2. Always leave a guaranteed vertical safe flight corridor of at least **`96 px`** (`> 4.5×` sleigh hurtbox height).
  3. After every Boss or Wave Clear, provide a `2.5s` **Breather Window** with zero hazards and celebratory banner text (`"BIOME 2: ALPINE VILLAGE"`).

---

## 7. Scoring, High Score, Leaderboard & Sandbox-Safe Persistence

### 7.1 Complete Scoring Formula
```text
DeliveryScore = floor(BaseChimneyPoints * (1 + SwoopMod + BullseyeMod + LongShotMod) * ActiveMultiplier)

Where:
  SwoopMod     = 0.50 (if dropped at Y >= 310; 1.00 with Swoop Thrusters)
  BullseyeMod  = 0.25 (if |gift.x - chimney.x| <= 6px)
  LongShotMod  = 0.30 (if dropped at Y <= 135 on Golden/Moving chimney)
  ActiveMultiplier = ComboTier (1..5) + (FeverActive ? 2 : 0)
```
- **Stage / Wave Clear Bonus:** `+500 × BiomeIndex` (`+500` to `+2,500`).
- **No-Hit Wave Bonus:** `+750` if zero lives/shields lost during the wave.
- **Boss Defeat Bonus:** `+2,500` (Yeti) / `+4,000` (Express) / `+10,000` (Krampus-Bot).

### 7.2 End-of-Run Grade Rankings
Displayed on `GameOverScene` & `VictoryScene` based on final score and delivery accuracy:

| Grade | Score Threshold (Classic) | Accuracy Bonus Criterion | Badge Color |
| :--- | :--- | :--- | :--- |
| **S+** | `>= 35,000` | `>= 85%` delivery accuracy | Animated Rainbow Gold |
| **S** | `>= 22,000` | `>= 75%` accuracy | `#FFD700` (Gold) |
| **A** | `>= 13,000` | — | `#00E5FF` (Cyan) |
| **B** | `>= 6,500` | — | `#7CFC00` (Mint) |
| **C** | `< 6,500` | — | `#FFFFFF` (White) |

### 7.3 Sandbox-Safe Persistence & Architecture Boundary

> [!IMPORTANT]
> **Antigravity Arcade Iframe Sandbox Compliance:**  
> Inside the **Core Phaser 3 Runtime** (`src/game/**`), the following browser APIs are **STRICTLY FORBIDDEN** and must NEVER be called:  
> `window.localStorage`, `window.sessionStorage`, `window.indexedDB`, `window.caches`, `window.open`, `document.cookie`, `navigator.credentials`, `navigator.serviceWorker.register`, `BroadcastChannel`, `SharedWorker`, HTML Form Submission, or direct inspection/mutation of `window.parent` / `window.top` DOM properties.

| Layer | Allowed Mechanism | Purpose |
| :--- | :--- | :--- |
| **Core Phaser 3 Runtime** *(Runs inside Arcade Iframe & Standalone)* | `this.game.registry` (in-memory JS state) | Persists `highScore`, Top-10 `leaderboards` (`CLASSIC`, `TOUR`, `SPRINT`), `settings` (CRT intensity, audio mute, mobile control scheme), and session stats across replays without touching forbidden storage APIs. |
| **Antigravity Portal Bridge** *(Sole sanctioned cross-frame call)* | `window.parent.postMessage({ type: 'game-over', score: this.score }, '*')` | Invoked immediately upon entering `GameOverScene` (wrapped in a `try/catch` guard for standalone safety) so the Antigravity Arcade cabinet host records cloud/cabinet high scores. |
| **Pre-Seeded Arcade Top-10** | Static constant in `HighScoreManager.js` | Pre-populates classic 3-letter arcade targets (`SNT 25000`, `ELF 18500`, `COM 14000`, `BLZ 11000`, `FRT 8500`, `ICE 6000`, `BEL 4200`, `SNO 2800`, `TOY 1500`, `HO! 800`) so every session has immediate rivalry. |
| **3-Letter Initials Entry** | Directional Up/Down + `Button A` (or Mobile on-screen `▲/▼/OK` pads) | Triggered on `GameOverScene` whenever `score > leaderboard[9].score`. |

#### Optional Standalone Web-App / PWA Shell Boundary (Outside Arcade Iframe)
When deploying **Santa's Adventure** as a standalone mobile/desktop web app *outside* the Antigravity Arcade iframe, a separate optional outer wrapper (`standalone/` build target via Vite env flag `VITE_TARGET=standalone`) may provide:
- `public/manifest.webmanifest` (`display: "standalone"`, `orientation: "any"`, festive pixel icons `192x192` & `512x512`, `theme_color: "#000000"`, `background_color: "#000000"`).
- Mobile viewport meta tags (`viewport-fit=cover`, `apple-mobile-web-app-capable`) and CSS `env(safe-area-inset-*)` padding.
- **Crucial Boundary:** The core arcade build (`npm run build`, default `VITE_TARGET=arcade`) **never** registers a Service Worker, never imports standalone storage plugins, and stays 100% sandbox-clean.

---

## 8. Responsive Web Desktop & Mobile / PWA UX Specification

### 8.1 Viewport Scaling & Safe-Zone Strategy
- **Base Logical Canvas:** `960 × 540` (16:9).
- **Phaser Scale Manager:** `Phaser.Scale.FIT` with `Phaser.Scale.CENTER_BOTH` inside a pure `#000000` outer container so letterboxing blends seamlessly into the midnight sky.
- **Aspect Ratio Handling:**
  - **16:9 Web Desktop (`1920×1080`, `1280×720`):** Pixel-crisp full fit (`pixelArt: true`, `roundPixels: true`).
  - **4:3 Arcade Cabinet (`1024×768`, `800×600`):** Letterboxed cleanly with pure `#000000` top/bottom bands; HUD remains inset `20 px` inside the `960×540` active viewport.
  - **19.5:9 Mobile Landscape:** Full height fit; virtual touch controls anchor cleanly into the left/right ergonomic zones (extending slightly into the safe black side margins if using DOM-free canvas touch zones, or positioned at bottom-left / bottom-right corners with `24 px` inset).
  - **Mobile Portrait Mode (`9:19.5`):** Supports two seamless UX behaviors:
    1. **Playable Portrait Layout (Default on narrow portrait):** The `960×540` gameplay viewport docks cleanly in the upper `58%` of the screen (black background), while the lower `42%` hosts a **dedicated retro handheld-style touch deck** (Virtual Thumbstick/D-Pad on bottom-left + tactile `DROP`, `DASH`, `SNOW`, `FEVER` arcade buttons on bottom-right)—preventing fingers from *ever* occluding Santa or chimneys!
    2. **Landscape Rotate Hint:** A subtle non-blocking icon on TitleScreen suggests rotating for widescreen arcade view, without forcing it.

### 8.2 Dual-Mode HUD Layout (Un-Shadered HUD Camera)
The HUD lives in `HUDScene` (rendered on top of `GameScene` with **no CRT shader** applied), respecting generous viewport margins (`20 px` desktop/cabinet, `24 px` + safe-area inset on mobile):

```text
+----------------------------------------------------------------------+
|  [20px margin]                                                       |
|  SCORE 012450           HI 025000           ♥♥♥ [SHIELD]   B2-W4    |
|  COMBO x4 [====--]      WIND >>>            [PAUSE]                  |
|                                                                      |
|                     ( PLAYABLE SKY & ROOFTOPS )                      |
|                      [Main Camera + CRTShader]                       |
|                                                                      |
|  DASH [█████]           FEVER [██████░░] 78%        [MUTE] [CRT]     |
|  [20px margin]                                                       |
+----------------------------------------------------------------------+
```

### 8.3 Multi-Modal Controls Specification (`handling-user-input`)

#### A. Arcade Cabinet & Desktop Controls
Follows `handling-user-input` **exact** hardware remapping:
- **Physical Cabinet Gamepad Wiring:** `B=0, A=1, Y=2, X=3, Home=8, Restart=9` → wrapped in `initGamePad()` and virtual `pad` adapter so game code reads semantic `pad.A`, `pad.B`, `pad.X`, `pad.Y`.
- **Cabinet Keyboard Encoder Quirk:** Physical `Button A` sends key **`X`**, physical `Button B` sends key **`Z`**. Primary keyboard action keys are **`A, S, Z, X`** plus **Arrow Keys**.

| Action | Semantic Gamepad | Physical Gamepad Index | Keyboard (Cabinet/Desktop) | Mobile Touch |
| :--- | :--- | :--- | :--- | :--- |
| **Move Sleigh** | Left Stick / D-Pad | Left Stick / D-Pad | Arrow Keys (`↑ ↓ ← →`) | Floating Virtual Joystick *or* Direct Drag-to-Fly (toggleable) |
| **Drop Gift / Confirm** | `pad.A` | Button `1` | `X` | Large Primary Red Button (`72×72 px` hit target) |
| **Sleigh Dash / Back** | `pad.B` | Button `0` | `Z` | Cyan Button (`60×60 px`, left of Drop) |
| **Throw Snowball** | `pad.X` | Button `3` | `A` | Ice-Blue Button (`60×60 px`, above Dash) |
| **Magic Burst (Fever)** | `pad.Y` | Button `2` | `S` | Gold Glow Button (`60×60 px`, pulses when 100%) |
| **Pause / Settings** | `Home` / Start | Button `8` | `H` / `Esc` / `P` | Top-Right Pause Icon (`44×44 px` touch target) |
| **Instant Restart** | `Restart` | Button `9` | `R` | Pause Menu / Game Over Replay Button |

#### B. Mobile Touch Ergonomics & Haptics
- **Two Movement Modes (Selectable in Pause/Title Settings):**
  1. **Floating Virtual Joystick (Default):** Touching anywhere on the left 45% of the screen spawns a semi-transparent (`35%` alpha) pixel thumbstick anchored at the initial touch point (`maxRadius: 56 px`, deadzone `10 px`).
  2. **Relative Drag-to-Fly:** Sleigh tracks finger delta (`1.25×` sensitivity) with an automatic `+48 px` upward/rightward visual offset so the player's thumb never covers Santa.
- **Right-Thumb Action Arc:** Positioned along a natural curved thumb arc in the bottom-right quadrant; supports **multi-touch** (move + drop + snowball simultaneously via Phaser's `input.addPointer(3)`).
- **Haptic Feedback:** Lightweight optional pulses via `navigator.vibrate?.(ms)` (safely guarded & toggleable in Settings): `12 ms` on Gift Delivery, `20 ms` on Dash, `50 ms` on Sleigh Hit.

### 8.4 Title Screen & Pause / Accessibility Settings
- **Title Screen (`TitleScene`):**
  - Renders festive pixel logo, Mode Selector (`CLASSIC`, `WORLD TOUR`, `SPRINT`), current `HI` score, and a **visual Controls Diagram** showing Arrow Keys + Gamepad face-button layout with both Gamepad & Keyboard labels (`A/X`, `B/Z`, `X/A`, `Y/S`).
  - **Strict Wait-for-Input:** Gameplay NEVER auto-starts; waits for explicit `Button A` (`X` / `pad.A` / Tap "PLAY").
- **Pause & Accessibility Overlay (`PauseScene`):**
  - **CRT Intensity:** `Full` (default) / `Subtle` / `Off` (shader parameter toggle on main camera).
  - **Reduced Motion:** Disables screen shake & reduces ambient snow density by 50%.
  - **High-Contrast Mode:** Adds `2px` bright white/yellow outlines to chimneys, gifts, and hazards + boosts Drop Reticle opacity.
  - **Audio Controls:** Master Mute toggle + separate Music / SFX volume steps (`0% / 50% / 100%`).
  - **Touch Mode (Mobile):** `Joystick` vs `Drag-to-Fly` + `Haptics On/Off`.

---

## 9. Retro-Modern Visuals, Shaders, Audio & Easter Egg

### 9.1 Arcade Visuals Checklist (`ensuring-arcade-visuals`)
- **Base Background Color:** Pure `#000000` midnight sky across all scenes.
- **CRT Shader (`src/game/shaders/CRTShader.js`):** Phaser `PostFXPipeline` implementing subtle scanlines, gentle phosphor curvature, and mild chromatic vignette—applied **strictly to `GameScene`'s main camera**, never to `HUDScene`.
- **Typography:** `public/assets/fonts/Pixelate-Regular.ttf` loaded via `@font-face` and awaited via `document.fonts.ready` in `BootScene`. Default body/HUD size: **`24px`** (headers `36px–48px`, micro pop-ups `18px–20px` crisp integer multiples).

### 9.2 Layered Parallax & Particle Budgets (`improving-game-quality`)
- **5 Parallax Depth Layers:**
  1. `Depth 0` (`0.05×` scroll): Pure `#000000` sky + twinkling pixel stars + Biome 5 Aurora ribbons.
  2. `Depth 1` (`0.15×` scroll): Distant moon & biome skyline silhouette (pines / alps / neon towers / harbor cranes / ice spires).
  3. `Depth 2` (`0.40×` scroll): Midground silhouettes + drifting snow layer (far).
  4. `Depth 3` (`1.00×` scroll): Interactive rooftops, chimneys, power-ups, sleigh, gifts, enemies, bosses.
  5. `Depth 4` (`1.30×` scroll): Foreground wind-blown snow/ember particles (sparse, never obscuring play).
- **Strict Particle Emission Budgets:**
  - **Ambient Background Particles:** Pooled emitter capped at `36` active particles (18 far, 18 near).
  - **Major Event Bursts (`5–10` larger `6×6`–`10×10 px` particles):** Sleigh hit explosion (`10`), Enemy destroyed (`7`), Golden Wishlist fireworks (`8`), Boss phase break (`10`).
  - **Minor Event Bursts (`3–5` smaller `3×3`–`4×4 px` particles):** Standard chimney sparkle (`4`), Gift roof shatter (`4`), Blocked soot puff (`5`), Dash snow ring (`4`), Sleigh runner stardust (`3`).

### 9.3 Screen Shake & Juice Table

| Event | Duration | Intensity | Extra Juice |
| :--- | :--- | :--- | :--- |
| **Sleigh Takes Damage** | `220 ms` | `0.016` | `60 ms` hitstop + red rim flash + 10-particle burst |
| **Boss Phase Transition / Defeat** | `320 ms` | `0.018` | `120 ms` hitstop + gold flash + 10-particle fireworks |
| **Magic Burst (Fever) Activation** | `160 ms` | `0.010` | Expanding gold ring wave + enemy vaporize |
| **Golden Wishlist / Bullseye** | `80 ms` | `0.004` | Floating `"+300!"` + ascending bell chord |
| **Snowball Enemy Kill** | `70 ms` | `0.003` | `20 ms` micro-hitstop + 7-particle snow poof |
| **Sleigh Dash** | `50 ms` | `0.002` | 3 cyan afterimage ghosts |

### 9.4 Procedural Web Audio Engine (`SoundFX.js` & `MusicSynth.js`)
Zero external MP3 bloat—100% deterministic **Web Audio API** chiptune synthesizer unlocked on first user gesture (satisfying mobile iOS/Android autoplay policies):
- **Music Loop:** 4-channel NES/SNES-inspired festive chiptune sequencer (Square lead, Triangle sleigh-bass, Pulse bell arpeggio, Noise hi-hat). Tempo subtly accelerates `+5 BPM` per Biome (`124 → 148 BPM`), shifts to minor-key driving bassline during Boss encounters, and doubles bell shimmer during Fever.
- **SFX Cues:**
  - *Gift Drop:* Soft downward pitch-bent triangle blip (`480 → 240 Hz`, `80 ms`).
  - *Chimney Delivery:* Bright FM sleigh-bell triad pitched up by Combo Tier (`C5 → C6`).
  - *Swoop / Bullseye:* Extra high shimmer harmonic (`+1 octave`, `120 ms`).
  - *Gift Shatter / Soot Bounce:* Low muffled noise burst + descending minor second (`180 → 110 Hz`).
  - *Sleigh Dash:* Bandpass-filtered white-noise whoosh (`400 → 1800 Hz`, `220 ms`).
  - *Snowball Throw / Hit:* Crisp square pop (`620 Hz`) + crunchy snow-burst noise (`90 ms`).
  - *Sleigh Hit:* Crunchy 8-bit sawtooth + noise crunch (`280 ms`).
  - *Easter Egg Activated:* Classic 6-note retro secret-discovery fanfare.

### 9.5 Konami-Style Easter Egg (`adding-easter-egg`)
- **Trigger Sequence:** `Up, Up, Down, Down, Left, Right, Left, Right, Button 2 (B / X), Button 1 (A / Z)` entered within a `6.0s` rolling input window during gameplay or on TitleScene.
  - *Input Tolerance:* `CheatDetector` accepts Arrow keys, Gamepad D-Pad/Stick flicks, and both semantic/physical face-button completions (`pad.B → pad.A` or keyboard `X → Z` / `Z → X` mapped to Button 2 → Button 1).
- **Random 10-Second Full-Screen Effect (`EasterEggShader.js`):** Randomly picks 1 of 4 modes (avoiding immediate repeats):
  1. **Noir Christmas** (High-contrast Black & White luminance).
  2. **Vintage Holiday Postcard** (Warm Sepia tone matrix).
  3. **Pocket Monotone** (4-shade classic Game Boy green `#0f380f`, `#306230`, `#8bac0f`, `#9bbc0f`).
  4. **Inverted Negative** (`1.0 - rgb` full color inversion).
- **Feedback & Cleanup:** Displays a bold HUD toast (`"SECRET FILTER: GAMEBOY!"`) with a `10.0s` countdown badge, then cleanly removes the post-FX pipeline after exactly `10,000 ms`.

---

## 10. Technical Architecture, State Machine, Data Schemas & Roadmap

### 10.1 Scene State Machine (Mermaid)

```mermaid
stateDiagram-v2
    [*] --> BootScene
    BootScene --> TitleScene : Fonts ready & procedural spritesheets built
    TitleScene --> GameScene : Player presses A / X / Tap PLAY (Mode selected)
    TitleScene --> PauseScene : Settings opened
    GameScene --> HUDScene : Launched in parallel (un-shadered camera)
    GameScene --> PauseScene : Home / Esc / Pause Tap
    PauseScene --> GameScene : Resume
    PauseScene --> TitleScene : Quit to Title
    GameScene --> PitstopScene : Biome Cleared (World Tour only)
    PitstopScene --> GameScene : Upgrade Drafted (Next Biome)
    GameScene --> BossPhase : End of Biome 2, 4, or 5
    BossPhase --> PitstopScene : Mini-Boss Defeated
    BossPhase --> VictoryScene : Final Boss Defeated (World Tour)
    VictoryScene --> GameScene : Continue Endless Loop 2+
    VictoryScene --> GameOverScene : Bank Score & Finish
    GameScene --> GameOverScene : Lives == 0 (or Sprint End)
    BossPhase --> GameOverScene : Lives == 0
    GameOverScene --> GameScene : Instant Replay (preserves registry scores)
    GameOverScene --> TitleScene : Return to Title
```

### 10.2 Project File Structure

```text
santas_adventure/
├── config.json                       # Antigravity Arcade metadata & 4-button labels
├── index.html                        # Arcade iframe entry (pure #000000, viewport-fit)
├── package.json                      # Phaser 3 + Vite
├── public/
│   ├── style.css                     # Safe-area insets, zero scrollbars, Pixelate @font-face
│   ├── manifest.webmanifest          # Optional standalone PWA metadata (never SW-registered in arcade)
│   └── assets/
│       └── fonts/
│           └── Pixelate-Regular.ttf
├── vite/
│   ├── config.dev.mjs
│   └── config.prod.mjs
└── src/
    ├── main.js
    └── game/
        ├── main.js                   # Phaser.Game bootstrap, Scale.FIT, registry init
        ├── data/
        │   ├── biomes.json           # 5-biome palettes, speeds, wind & chimney weights
        │   ├── upgrades.json         # North Pole Pitstop upgrade definitions
        │   └── enemies.json          # Enemy & boss stat tables
        ├── shaders/
        │   ├── CRTShader.js          # Main-camera CRT PostFXPipeline
        │   └── EasterEggShader.js    # B&W, Sepia, GameBoy, Negative 10s pipeline
        ├── systems/
        │   ├── InputManager.js       # Remapped Gamepad + Keyboard (A,S,Z,X) + Mobile Touch + CheatDetector
        │   ├── HighScoreManager.js   # Sandbox-safe Phaser registry Top-10 & postMessage bridge
        │   ├── WaveDirector.js       # Budgeted spawner, anti-checkmate rules, biome pacing
        │   ├── TextureFactory.js     # Crisp procedural pixel-art spritesheets & animations
        │   └── AudioEngine.js        # Procedural Web Audio chiptune BGM + SFX synth
        ├── entities/
        │   ├── Sleigh.js             # Physics, dash, pitch tilt, hurtbox, shield
        │   ├── Gift.js               # Ballistics, wind, chimney magnetism, swoop/bullseye tags
        │   ├── Chimney.js            # All 7 chimney variants & rim forgiveness funnel
        │   ├── Enemy.js              # Owl, Yeti-Cub, StormCloud, IceDrone, Wisp, Shard
        │   └── BossController.js     # Barnaby Yeti, Frostline Express, King Krampus-Bot
        └── scenes/
            ├── BootScene.js
            ├── TitleScene.js         # Mode select, HI score, Controls Diagram, wait-for-input
            ├── GameScene.js          # Main gameplay camera (CRTShader)
            ├── HUDScene.js           # Un-shadered HUD + Mobile Touch Overlay
            ├── PauseScene.js         # Accessibility & Audio/CRT/Touch settings
            ├── PitstopScene.js       # 3-card North Pole upgrade draft (World Tour)
            └── GameOverScene.js      # postMessage('game-over'), Grade, Top-10, 3-letter initials
```

### 10.3 Canonical Data Schemas

#### A. `config.json` (Strict 4-Button Antigravity Arcade Schema)
```json
{
  "title": "Santa's Adventure",
  "objective": "Fly Santa's sleigh across 5 winter biomes, drop gifts down chimneys for combos, dodge hazards, defeat festive bosses, and set a high score.",
  "controls": {
    "A": "Drop Gift",
    "B": "Dash",
    "X": "Snowball",
    "Y": "Fever"
  }
}
```

#### B. `src/game/data/biomes.json` (Schema Excerpt)
```json
{
  "biomes": [
    {
      "id": "snowy_suburbs",
      "index": 1,
      "name": "Snowy Suburbs",
      "deliveriesToClear": 30,
      "scrollSpeed": { "start": 145, "end": 175 },
      "wind": { "min": 0, "max": 0, "cycleSec": 0 },
      "palette": { "sky": "#000000", "far": "#101828", "mid": "#1d2939", "accent": "#ff6b35" },
      "chimneyWeights": { "standard": 70, "golden": 20, "blocked": 10 },
      "hazards": ["pine_spire", "snow_owl", "storm_cloud"],
      "miniBoss": null
    },
    {
      "id": "alpine_village",
      "index": 2,
      "name": "Alpine Village",
      "deliveriesToClear": 35,
      "scrollSpeed": { "start": 180, "end": 215 },
      "wind": { "min": -75, "max": 50, "cycleSec": 10 },
      "palette": { "sky": "#000000", "far": "#0c1b33", "mid": "#1b3a5c", "accent": "#00e5ff" },
      "chimneyWeights": { "standard": 50, "golden": 20, "blocked": 15, "express": 15 },
      "hazards": ["chalet_spire", "snow_owl", "yeti_cub", "storm_cloud"],
      "miniBoss": "barnaby_yeti"
    }
  ]
}
```

### 10.4 Performance Budgets (60 FPS Mobile & Cabinet Target)
- **Frame Budget:** `< 10 ms` JS + WebGL render time on mid-range mobile (`Snapdragon 6-series` / `iPhone SE`), leaving `6.6 ms` headroom at `60 FPS`.
- **Object Pooling:** Zero per-frame `new Phaser.GameObjects.*` allocations during active gameplay—pre-allocate pools for Gifts (`16`), Snowballs (`8`), Chimneys (`12`), Enemies (`16`), Projectiles (`24`), Floating Score Texts (`12`), and Particle Emitters (`4` shared managers).
- **Texture Atlas:** Bake all procedural pixel-art sprites into a single `512×512` dynamic canvas texture atlas in `BootScene` to keep WebGL draw calls under **`15` per frame**.
- **Shader Overhead:** Single-pass lightweight GLSL fragment shader for `CRTShader` (no multi-pass blur buffers) so mobile GPUs sustain locked `60 FPS`.

### 10.5 Phased Implementation Roadmap

| Phase | Milestone | Key Deliverables | Exit Gate |
| :--- | :--- | :--- | :--- |
| **Phase 1** | **Core Arcade Vertical Slice** | Project scaffold, `BootScene`, `TextureFactory`, `InputManager` (Keyboard + Remapped Gamepad), `Sleigh`, `Gift`, Biome 1 Chimneys, `CRTShader` + un-shadered `HUDScene`, `GameOverScene` (`postMessage` + registry Top-10). | `npm run build` passes; full playable loop from Title → Play → Game Over → Replay. |
| **Phase 2** | **Juice, Audio & Easter Egg** | `AudioEngine` (BGM + SFX), particle budgets, screen shake table, Swoop/Bullseye/Combo/Fever systems, `EasterEggShader` (10s Konami code), Controls Diagram on `TitleScene`. | All 5 workspace skills verified against acceptance checklists. |
| **Phase 3** | **5 Biomes, World Tour & Bosses** | Biomes 2–5 (`biomes.json`), wind vectors, full chimney & enemy roster, `WaveDirector`, `PitstopScene` upgrade draft, all 3 multi-phase Bosses, Sleigh Sprint mode. | Full World Tour clearable end-to-end with balanced difficulty curve. |
| **Phase 4** | **Mobile Touch, Accessibility & Polish** | Floating Joystick + Drag-to-Fly touch overlay, Portrait handheld deck + Landscape layout, `PauseScene` (CRT/Reduced Motion/High-Contrast/Audio toggles), optional standalone `manifest.webmanifest`, 60fps mobile profiling. | Zero console errors, zero forbidden storage APIs, locked 60 FPS on desktop & mobile. |
