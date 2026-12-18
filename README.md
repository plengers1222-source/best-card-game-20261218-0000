# best-card-game-20261218-0000

[![make.fun · best-card-game-20261218-0000](https://make.fun/badge/best-card-game-20261218-0000.svg)](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)
[![rank](https://make.fun/badge/best-card-game-20261218-0000/plengers1222-source/best-card-game-20261218-0000/rank.svg)](https://make.fun/bounty/best-card-game-20261218-0000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)
[![reward](https://make.fun/badge/best-card-game-20261218-0000/plengers1222-source/best-card-game-20261218-0000/reward.svg)](https://make.fun/bounty/best-card-game-20261218-0000/reward?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)

**TIDEBOUND DUEL** — an original sea-storm card duel against an AI captain.

## Description
Immerse yourself in a tactical card duel set aboard a stormy sea-table. Command sea creatures (from Tide Pups to Abyssal Leviathans) and unleash powerful arcane spells (Tidal Waves, Lightning Squalls, Maelstroms) to vanquish AI Captain Vane before the storm takes you both!

## How to Play
- **Objective:** Reduce the enemy AI Captain's Life from 20 to 0 while protecting your own captain.
- **Energy & Draw:** Each turn, your energy refills and grows by 1 (up to max 8) and you draw 1 card (with a max hand limit of 10 cards). Empty decks trigger fatigue damage (2 damage).
- **Creatures & Spells:** Play creatures onto your board (maximum 5 minions) or cast targeted/untargeted spells.
- **Combat:** Creatures have summoning sickness unless they possess **SWIFT**. Click one of your ready creatures, then click an enemy minion or the enemy captain to attack.
- **Keywords:**
  - **GUARD:** Enemy creatures with Guard must be attacked before other targets.
  - **SWIFT:** Can attack immediately on the turn they are played.
  - **DRAIN:** Heals your captain for damage dealt during attacks.

## Controls
- **Mouse:** Click cards to play them or select targets; click board creatures and enemy targets/captain to attack.
- **[1] - [7]**: Play card from hand by index.
- **[Space]**: End your turn.
- **[Escape]**: Clear selection / cancel spell targeting.
- **[M]**: Mute / Unmute synthesized WebAudio sound effects.
- **[Enter]**: Start duel / Restart after game over.

## Run Instructions
1. Run the local development server:
   ```bash
   node serve.ts
   ```
2. Open your browser and navigate to:
   ```
   http://localhost:8080
   ```
   (Or serve the `game/` folder with any static HTTP server).
