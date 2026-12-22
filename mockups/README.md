# Santa's Adventure — Visual Art Direction & UI/UX Mockups

This directory contains the cohesive suite of **5 retro-modern 16-bit/32-bit pixel-art arcade mockups** for **Santa's Adventure**, engineered to match the exact visual pillars, biome palettes, un-shadered HUD hierarchy, control diagrams, boss encounters, and responsive mobile portrait layout specified in [`GAME_DESIGN_SPEC.md`](../GAME_DESIGN_SPEC.md).

## Unified Art Direction Pillars
- **Midnight Arcade Palette:** Pure `#000000` jet-black sky paired with crimson red, warm gold, ice cyan, festive neon magenta, and glowing amber hearth lights for instant silhouette readability.
- **Retro-Modern Pixel Craft:** 16-bit/32-bit arcade pixel art with volumetric lantern, chimney, aurora, and beacon-nose lighting.
- **Dual-Camera Visual Hierarchy:** Subtle CRT scanlines on the active gameplay viewport (`GameScene`), while all HUD numbers, meters, hearts, and menus (`HUDScene`, `TitleScene`, `GameOverScene`) remain razor-sharp and un-shadered.

---

## Mockup Index

| # | File | Aspect | Scene / Screen | GDD Mapping |
| :-: | :--- | :-: | :--- | :--- |
| **01** | [`01_title_screen.png`](./01_title_screen.png) | `16:9` | **Title & Controls Screen** (`TitleScene`) | Sections **1.3** (Game Modes), **8.3** (Gamepad + Keyboard Controls Diagram), **8.4** (Strict wait-for-input Title Screen), **9.1** (`#000000` sky & pixel typography). Displays `HI 025000`, golden-red snow-capped logo, mode selector (`CLASSIC ARCADE`, `WORLD TOUR`, `SLEIGH SPRINT`), and `PRESS A OR X TO START`. |
| **02** | [`02_gameplay_desktop.png`](./02_gameplay_desktop.png) | `16:9` | **Desktop / Arcade Cabinet Gameplay — Alpine Village (`B2-W4`)** (`GameScene` + `HUDScene`) | Sections **2.1–2.5** (Sleigh flight, gift ballistics, Dash/Fever bars), **3.1–3.3** (Golden Wishlist Chimney `+300 x4` burst), **4.1** (Grumpy Snow Owl & crackling Storm Cloud telegraph), **6.1** (Biome 2 Alpine Village palette), **8.2** (Inset un-shadered top HUD: `SCORE 012450`, `HI 025000`, 3 hearts + shield, `B2-W4`). |
| **03** | [`03_boss_encounter.png`](./03_boss_encounter.png) | `16:9` | **Final Boss Encounter — Aurora Citadel** (`BossPhase` + `HUDScene`) | Sections **4.2** (Final Boss: *King Krampus-Bot & The Clockwork Nutcracker Airship* with brass gears, nutcracker turrets, glowing furnace core), **2.4–2.5** (Festive Fever stardust trail + glowing snowball volleys), **6.1** (Biome 5 Aurora Borealis & ice spires), top HUD (`SCORE 048900`, `HI 050000`) and ornate bottom Boss Health Bar (`KING KRAMPUS-BOT`). |
| **04** | [`04_mobile_portrait.png`](./04_mobile_portrait.png) | `9:16` | **Mobile Portrait / PWA Handheld Layout — Neon Toy Metropolis** (`GameScene` + `HUDScene` Touch Deck) | Sections **6.1** (Biome 3 *Neon Toy Metropolis* magenta/cyan skyline & festive chimneys), **8.1** (Upper 58% active gameplay viewport + lower 42% dedicated dark touch deck preventing thumb occlusion), **8.3B** (Glowing translucent floating directional joystick on left + sculpted circular `DROP`, `DASH`, `SNOW` arcade buttons on right). |
| **05** | [`05_gameover_leaderboard.png`](./05_gameover_leaderboard.png) | `16:9` | **Game Over & Top-10 Arcade Leaderboard** (`GameOverScene`) | Sections **7.2** (End-of-run `GRADE S` badge & run summary: `FINAL SCORE 027450`, `BIOME 4`), **7.3** (Sandbox-safe pre-seeded Top-10 Arcade Leaderboard `1. NJA 027450` through `10. TOY 001500` + 3-letter arcade initials selector `[ N ] [ J ] [ A ]` with `NEW HIGH SCORE!` banner and `PRESS A / X TO PLAY AGAIN`). |
