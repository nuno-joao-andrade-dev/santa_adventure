# Santa's Adventure

A retro-modern 2D arcade gift delivery game built with **Phaser 3** and **Vite**.

Fly Santa's sleigh across 5 winter biomes, drop gifts down chimneys for combos, dodge hazards, defeat festive bosses, and set a high score.

## Play Online

Once GitHub Pages is enabled (Source: **GitHub Actions**), the game is deployed at:
https://nuno-joao-andrade-dev.github.io/santa_adventure/

## Controls

| Action | Keyboard | Gamepad |
| --- | --- | --- |
| Move | Arrow Keys / WASD | D-Pad / Left Stick |
| Drop Gift (A) | X / F / Space / Enter | A |
| Dash (B) | Z | B |
| Snowball / Fire (X) | V / E | X |
| Fever (Y) | C | Y |
| Pause / Home | H / Esc / P | Home (Button 8) |
| Restart | R | Restart (Button 9) |

## Development

```bash
npm install
npm run dev
```

## Production Build

```bash
npm run build
```

The built static site is output to `dist/` and automatically deployed to GitHub Pages on push to `main` via `.github/workflows/deploy.yml`.
