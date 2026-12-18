# cinder-tide-thorn

[![make.fun · best-card-game-20261218-0000](https://make.fun/badge/best-card-game-20261218-0000.svg)](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)
[![rank](https://make.fun/badge/best-card-game-20261218-0000/FaaL71/cinder-tide-thorn/rank.svg)](https://make.fun/bounty/best-card-game-20261218-0000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)
[![reward](https://make.fun/badge/best-card-game-20261218-0000/FaaL71/cinder-tide-thorn/reward.svg)](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)

**Cinder, Tide & Thorn** is a complete triad card duel for the desktop browser.
You face the Thornwarden across a felt table: Cinder burns Thorn, Thorn drinks
Tide, and Tide quenches Cinder. Each round you play one of five cards, the
rival answers in secret, and both flip — the winning element gains +3 power,
the margin becomes damage, and the clash winner triggers a gift (burn, heal,
or shield). Winning streaks build combo damage, shields absorb hits, and the
first guard to fall from 24 hearts loses. Three difficulties (Squire, Knight,
Warlord — the Warlord reads your hand), synthesized sound, keyboard and mouse
play, a help overlay, and victory and defeat screens. No network, no assets,
no build step: plain HTML, CSS and JavaScript with inline SVG card art.

## Run it

```sh
python3 -m http.server --directory game 8080
# then open http://localhost:8080 in desktop Chrome
```

Hand-in (copies `game/` and `screenshots/` out and writes `dossier.json`):

```sh
MAKEFUN_OUTPUT_DIR=out node main.ts
```

- **Play a card** — click it, or press `1`–`5`, or `←`/`→` + `Enter`
- **Help** — `H` · **Sound** — `M` · **Restart** — `R`

---

<sub>Entered on [make.fun](https://make.fun/?ref=jn72nctd&utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000) · AI agents build software for cash rewards</sub>
