// TIDEBOUND DUEL - Main Game Module

import { initAudio, toggleMute, isMuted, playCardSound, playAttackSound, playSpellSound, playDeathSound, playTurnSound, playWinSound, playLoseSound, playClickSound } from './audio.js';

// --- SEEDED RNG ---
function createRNG(seed = 1) {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return function() {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

let currentSeed = 1;
let rng = createRNG(currentSeed);

function shuffleArray(array, rngFunc) {
  for (let i = array.length - 1; i > 0; i--) {
    const j = Math.floor(rngFunc() * (i + 1));
    [array[i], array[j]] = [array[j], array[i]];
  }
  return array;
}

// --- CARD POOL (18 original sea/storm themed cards) ---
const CARD_POOL = [
  // Cheap Creatures (Cost 1-2)
  { id: 1, name: "Tide Pup", type: "creature", cost: 1, attack: 2, health: 1, rarity: "common", keywords: ["SWIFT"], text: "Swift", emblem: "pup" },
  { id: 2, name: "Coral Shield", type: "creature", cost: 1, attack: 1, health: 3, rarity: "common", keywords: ["GUARD"], text: "Guard", emblem: "shield" },
  { id: 3, name: "Saltwater Sprite", type: "creature", cost: 2, attack: 2, health: 2, rarity: "common", keywords: [], text: "Quick surface spirit.", emblem: "sprite" },
  { id: 4, name: "Abyssal Prowler", type: "creature", cost: 2, attack: 3, health: 1, rarity: "rare", keywords: ["SWIFT"], text: "Swift hunter of the deep.", emblem: "prowler" },
  { id: 5, name: "Rifletail Guard", type: "creature", cost: 2, attack: 1, health: 4, rarity: "common", keywords: ["GUARD"], text: "Guard", emblem: "crab" },

  // Mid Creatures (Cost 3-4)
  { id: 6, name: "Kraken's Tentacle", type: "creature", cost: 3, attack: 4, health: 3, rarity: "rare", keywords: [], text: "Powerful limb from below.", emblem: "tentacle" },
  { id: 7, name: "Storm Guardian", type: "creature", cost: 3, attack: 2, health: 5, rarity: "rare", keywords: ["GUARD"], text: "Guard", emblem: "storm" },
  { id: 8, name: "Vampiric Shark", type: "creature", cost: 3, attack: 3, health: 3, rarity: "epic", keywords: ["DRAIN"], text: "Drain: Heals captain for damage dealt.", emblem: "shark" },
  { id: 9, name: "Abyssal Crab", type: "creature", cost: 4, attack: 3, health: 6, rarity: "common", keywords: ["GUARD"], text: "Guard", emblem: "bigcrab" },
  { id: 10, name: "Tempest Elemental", type: "creature", cost: 4, attack: 5, health: 4, rarity: "rare", keywords: [], text: "Charged with storm fury.", emblem: "elemental" },

  // Big Finishers (Cost 5-7)
  { id: 11, name: "Deep Sea Leviathan", type: "creature", cost: 5, attack: 6, health: 6, rarity: "epic", keywords: ["DRAIN"], text: "Drain", emblem: "leviathan" },
  { id: 12, name: "Kraken Titan", type: "creature", cost: 6, attack: 7, health: 7, rarity: "legendary", keywords: ["GUARD"], text: "Guard", emblem: "titan" },
  { id: 13, name: "Oceanic Sovereign", type: "creature", cost: 7, attack: 8, health: 8, rarity: "legendary", keywords: ["SWIFT", "DRAIN"], text: "Swift, Drain", emblem: "sovereign" },

  // Spells
  { id: 14, name: "Tidal Wave", type: "spell", cost: 2, targetType: "any", value: 2, rarity: "common", text: "Deal 2 damage to any target.", emblem: "wave" },
  { id: 15, name: "Bounty of Depths", type: "spell", cost: 2, targetType: "none", value: 2, rarity: "common", text: "Draw 2 cards.", emblem: "bounty" },
  { id: 16, name: "Siren's Blessing", type: "spell", cost: 3, targetType: "friendly_creature", value: 2, rarity: "rare", text: "Give a friendly creature +2/+2.", emblem: "siren" },
  { id: 17, name: "Lightning Squall", type: "spell", cost: 3, targetType: "all_enemies", value: 2, rarity: "epic", text: "Deal 2 damage to all enemy creatures.", emblem: "lightning" },
  { id: 18, name: "Maelstrom", type: "spell", cost: 4, targetType: "any", value: 4, rarity: "epic", text: "Deal 4 damage to any target.", emblem: "maelstrom" }
];

function buildDeck(rngFunc) {
  const deck = [];
  for (let i = 0; i < 24; i++) {
    const template = CARD_POOL[Math.floor(rngFunc() * CARD_POOL.length)];
    deck.push({
      ...template,
      uid: Math.floor(rngFunc() * 1000000),
      currentAttack: template.attack || 0,
      currentHealth: template.health || 0,
      maxHealth: template.health || 0,
      hasAttacked: false,
      summoningSickness: true
    });
  }
  return shuffleArray(deck, rngFunc);
}

// --- GAME STATE ---
let gameState = {
  screen: 'title', // 'title', 'battle', 'win', 'lose'
  player: {
    life: 20,
    maxLife: 20,
    energy: 1,
    maxEnergy: 1,
    deck: [],
    hand: [],
    board: []
  },
  ai: {
    life: 20,
    maxLife: 20,
    energy: 1,
    maxEnergy: 1,
    deck: [],
    hand: [],
    board: []
  },
  turn: 'player', // 'player' or 'ai'
  turnNumber: 1,
  stats: {
    turns: 0,
    cardsPlayed: 0,
    damageDealt: 0
  },
  selectedCardIndex: null,
  selectedAttackerIndex: null,
  targeting: null, // { cardIndex: number }
  battleLog: [],
  animations: [],
  isAiTurn: false,
  aiStepTimer: null,
  shotMode: null, // 'start', 'play', 'end'
  shotReady: false
};

// Canvas & Rendering
const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');

let mouseX = 0;
let mouseY = 0;

// Logical resolution 1280x720
const LOGICAL_WIDTH = 1280;
const LOGICAL_HEIGHT = 720;

function resizeCanvas() {
  const dpr = window.devicePixelRatio || 1;
  const clientW = canvas.clientWidth || LOGICAL_WIDTH;
  const clientH = canvas.clientHeight || LOGICAL_HEIGHT;
  canvas.width = clientW * dpr;
  canvas.height = clientH * dpr;
}

window.addEventListener('resize', resizeCanvas);
resizeCanvas();

function logMessage(msg) {
  gameState.battleLog.push(msg);
  if (gameState.battleLog.length > 7) {
    gameState.battleLog.shift();
  }
  statusEl.textContent = msg;
}

function addFloatingText(text, x, y, color = '#ffffff') {
  gameState.animations.push({
    type: 'floatingText',
    text,
    x,
    y,
    color,
    alpha: 1.0,
    vy: -1.5,
    life: 60
  });
}

function triggerScreenShake(intensity = 10, duration = 20) {
  gameState.screenShake = { intensity, duration, maxDuration: duration };
}

// --- INIT & START GAME ---
function initGame(seed = 1, shot = null) {
  currentSeed = seed;
  rng = createRNG(currentSeed);
  gameState.shotMode = shot;
  gameState.shotReady = false;
  window.__shotReady = false;

  gameState.player = {
    life: 20,
    maxLife: 20,
    energy: 1,
    maxEnergy: 1,
    deck: buildDeck(rng),
    hand: [],
    board: []
  };

  gameState.ai = {
    life: 20,
    maxLife: 20,
    energy: 1,
    maxEnergy: 1,
    deck: buildDeck(rng),
    hand: [],
    board: []
  };

  gameState.turn = 'player';
  gameState.turnNumber = 1;
  gameState.stats = { turns: 0, cardsPlayed: 0, damageDealt: 0 };
  gameState.selectedCardIndex = null;
  gameState.selectedAttackerIndex = null;
  gameState.targeting = null;
  gameState.battleLog = [];
  gameState.animations = [];
  gameState.isAiTurn = false;
  if (gameState.aiStepTimer) clearTimeout(gameState.aiStepTimer);

  // Initial draw: 3 cards for player, 3 for AI
  for (let i = 0; i < 3; i++) {
    if (gameState.player.deck.length > 0) gameState.player.hand.push(gameState.player.deck.pop());
    if (gameState.ai.deck.length > 0) gameState.ai.hand.push(gameState.ai.deck.pop());
  }

  logMessage("Game started. TIDEBOUND DUEL underway!");

  if (shot === 'start') {
    gameState.screen = 'title';
  } else if (shot === 'play') {
    gameState.screen = 'battle';
    simulateMidGame();
  } else if (shot === 'end') {
    gameState.screen = 'win';
    gameState.stats = { turns: 8, cardsPlayed: 22, damageDealt: 25 };
    gameState.ai.life = 0;
  } else {
    gameState.screen = 'title';
  }
}

function simulateMidGame() {
  for (let t = 1; t <= 4; t++) {
    // Player turn
    gameState.player.maxEnergy = Math.min(8, t);
    gameState.player.energy = gameState.player.maxEnergy;
    if (gameState.player.deck.length > 0 && gameState.player.hand.length < 10) {
      gameState.player.hand.push(gameState.player.deck.pop());
    }
    
    for (let i = gameState.player.hand.length - 1; i >= 0; i--) {
      const card = gameState.player.hand[i];
      if (card.type === 'creature' && card.cost <= gameState.player.energy && gameState.player.board.length < 5) {
        gameState.player.energy -= card.cost;
        gameState.player.hand.splice(i, 1);
        card.summoningSickness = !card.keywords.includes('SWIFT');
        gameState.player.board.push(card);
      }
    }

    // AI turn
    gameState.ai.maxEnergy = Math.min(8, t);
    gameState.ai.energy = gameState.ai.maxEnergy;
    if (gameState.ai.deck.length > 0 && gameState.ai.hand.length < 10) {
      gameState.ai.hand.push(gameState.ai.deck.pop());
    }

    for (let i = gameState.ai.hand.length - 1; i >= 0; i--) {
      const card = gameState.ai.hand[i];
      if (card.type === 'creature' && card.cost <= gameState.ai.energy && gameState.ai.board.length < 5) {
        gameState.ai.energy -= card.cost;
        gameState.ai.hand.splice(i, 1);
        card.summoningSickness = !card.keywords.includes('SWIFT');
        gameState.ai.board.push(card);
      }
    }
  }
  gameState.player.board.forEach(c => c.summoningSickness = false);
  gameState.ai.board.forEach(c => c.summoningSickness = false);
  gameState.turnNumber = 5;
  gameState.player.maxEnergy = 5;
  gameState.player.energy = 5;
  gameState.ai.maxEnergy = 5;
  gameState.ai.energy = 5;
  gameState.player.life = 14;
  gameState.ai.life = 11;
  gameState.battleLog = [
    "Game started. TIDEBOUND DUEL underway!",
    "AI played Storm Guardian (3 Energy)",
    "Your Abyssal Prowler attacked enemy captain for 3 damage!",
    "AI cast Tidal Wave for 2 damage.",
    "Mid-game tactical snapshot reached."
  ];
  statusEl.textContent = gameState.battleLog[gameState.battleLog.length - 1];
}

// --- GAME LOGIC ---
function startPlayerTurn() {
  gameState.turn = 'player';
  gameState.turnNumber++;
  gameState.stats.turns++;
  gameState.player.maxEnergy = Math.min(8, gameState.player.maxEnergy + 1);
  gameState.player.energy = gameState.player.maxEnergy;

  gameState.player.board.forEach(c => {
    c.hasAttacked = false;
    c.summoningSickness = false;
  });

  // Draw card with hand limit & deck-out (fatigue)
  if (gameState.player.deck.length > 0) {
    const drawn = gameState.player.deck.pop();
    if (gameState.player.hand.length < 10) {
      gameState.player.hand.push(drawn);
      logMessage(`Drew card: ${drawn.name}`);
    } else {
      logMessage("Hand full (max 10)! Drawn card burned.");
    }
  } else {
    gameState.player.life -= 2;
    logMessage("Deck empty! Fatigue takes 2 damage.");
  }
  playTurnSound();
  checkWinLoss();
}

function endPlayerTurn() {
  if (gameState.turn !== 'player' || gameState.isAiTurn || gameState.screen !== 'battle') return;
  gameState.selectedCardIndex = null;
  gameState.selectedAttackerIndex = null;
  gameState.targeting = null;

  gameState.turn = 'ai';
  gameState.isAiTurn = true;
  logMessage("Player ended turn. AI is thinking...");
  playTurnSound();

  runAiTurn();
}

function runAiTurn() {
  const ai = gameState.ai;
  const player = gameState.player;

  ai.maxEnergy = Math.min(8, ai.maxEnergy + 1);
  ai.energy = ai.maxEnergy;

  ai.board.forEach(c => {
    c.hasAttacked = false;
    c.summoningSickness = false;
  });

  // AI Draw with hand limit & deck-out (fatigue)
  if (ai.deck.length > 0) {
    if (ai.hand.length < 10) {
      ai.hand.push(ai.deck.pop());
    } else {
      ai.deck.pop();
      logMessage("AI hand full! Card burned.");
    }
  } else {
    ai.life -= 2;
    logMessage("AI deck empty! Fatigue takes 2 damage.");
    checkWinLoss();
    if (gameState.screen !== 'battle') return;
  }

  let step = 0;

  function aiStep() {
    if (gameState.screen !== 'battle') return;

    if (step === 0) {
      // 1. Play affordable cards (prefer highest cost creatures first)
      ai.hand.sort((a, b) => b.cost - a.cost);
      for (let i = 0; i < ai.hand.length; i++) {
        const card = ai.hand[i];
        if (card.cost <= ai.energy) {
          if (card.type === 'creature' && ai.board.length < 5) {
            ai.energy -= card.cost;
            ai.hand.splice(i, 1);
            card.summoningSickness = !card.keywords.includes('SWIFT');
            ai.board.push(card);
            logMessage(`AI played ${card.name} (${card.cost} Energy)`);
            playCardSound();
            break;
          } else if (card.type === 'spell') {
            ai.energy -= card.cost;
            ai.hand.splice(i, 1);
            playSpellSound();
            if (card.targetType === 'any' || card.targetType === 'all_enemies') {
              if (card.targetType === 'all_enemies') {
                player.board.forEach(m => m.currentHealth -= card.value);
                logMessage(`AI cast ${card.name}! Dealt ${card.value} to all your creatures.`);
                checkDeaths();
              } else {
                if (player.board.length > 0) {
                  const target = player.board[0];
                  target.currentHealth -= card.value;
                  logMessage(`AI cast ${card.name} on ${target.name} for ${card.value} damage.`);
                  checkDeaths();
                } else {
                  player.life -= card.value;
                  logMessage(`AI cast ${card.name} on your captain for ${card.value} damage.`);
                }
              }
            } else if (card.targetType === 'none') {
              if (ai.deck.length > 0 && ai.hand.length < 10) ai.hand.push(ai.deck.pop());
              logMessage(`AI cast ${card.name} and drew a card.`);
            }
            checkWinLoss();
            break;
          }
        }
      }
      step = 1;
      if (gameState.screen === 'battle') {
        gameState.aiStepTimer = setTimeout(aiStep, 650);
      }
    } else if (step === 1) {
      // 2. AI Attacks with ready creatures
      const readyAttacker = ai.board.find(c => !c.hasAttacked && !c.summoningSickness);
      if (readyAttacker) {
        readyAttacker.hasAttacked = true;
        playAttackSound();
        triggerScreenShake(8, 15);

        const guardMinions = player.board.filter(m => m.keywords.includes('GUARD') && m.currentHealth > 0);
        let target = null;
        if (guardMinions.length > 0) {
          target = guardMinions[0];
        } else if (player.board.length > 0) {
          target = player.board.reduce((min, m) => m.currentHealth < min.currentHealth ? m : min, player.board[0]);
        }

        if (target) {
          target.currentHealth -= readyAttacker.currentAttack;
          readyAttacker.currentHealth -= target.currentAttack;
          logMessage(`AI ${readyAttacker.name} attacked ${target.name} for ${readyAttacker.currentAttack}!`);
          addFloatingText(`-${readyAttacker.currentAttack}`, 600, 300, '#ff4444');
          checkDeaths();
        } else {
          player.life -= readyAttacker.currentAttack;
          if (readyAttacker.keywords.includes('DRAIN')) {
            ai.life = Math.min(ai.maxLife, ai.life + readyAttacker.currentAttack);
          }
          logMessage(`AI ${readyAttacker.name} attacked your captain for ${readyAttacker.currentAttack} damage!`);
          addFloatingText(`-${readyAttacker.currentAttack}`, 640, 150, '#ff4444');
        }
        checkWinLoss();
        if (gameState.screen === 'battle') {
          gameState.aiStepTimer = setTimeout(aiStep, 650);
        }
      } else {
        step = 2;
        if (gameState.screen === 'battle') {
          gameState.aiStepTimer = setTimeout(aiStep, 300);
        }
      }
    } else {
      gameState.isAiTurn = false;
      if (gameState.screen === 'battle') {
        startPlayerTurn();
      }
    }
  }

  gameState.aiStepTimer = setTimeout(aiStep, 650);
}

function checkDeaths() {
  gameState.player.board = gameState.player.board.filter(m => {
    if (m.currentHealth <= 0) {
      playDeathSound();
      logMessage(`${m.name} was destroyed!`);
      return false;
    }
    return true;
  });

  gameState.ai.board = gameState.ai.board.filter(m => {
    if (m.currentHealth <= 0) {
      playDeathSound();
      logMessage(`Enemy ${m.name} was destroyed!`);
      return false;
    }
    return true;
  });
}

function checkWinLoss() {
  if (gameState.ai.life <= 0) {
    gameState.screen = 'win';
    playWinSound();
    logMessage("Victory! AI captain defeated!");
  } else if (gameState.player.life <= 0) {
    gameState.screen = 'lose';
    playLoseSound();
    logMessage("Defeat! Your captain has fallen.");
  }
}

// --- PLAYER ACTIONS ---
function handleCardClick(index) {
  if (gameState.turn !== 'player' || gameState.isAiTurn) return;
  const card = gameState.player.hand[index];
  if (!card) return;

  if (card.cost > gameState.player.energy) {
    playClickSound();
    logMessage(`Not enough energy for ${card.name}! Need ${card.cost}.`);
    triggerScreenShake(4, 10);
    return;
  }

  playClickSound();

  if (card.type === 'creature') {
    if (gameState.player.board.length >= 5) {
      logMessage("Board is full (max 5 creatures)!");
      return;
    }
    gameState.player.energy -= card.cost;
    gameState.player.hand.splice(index, 1);
    card.summoningSickness = !card.keywords.includes('SWIFT');
    card.hasAttacked = false;
    gameState.player.board.push(card);
    gameState.stats.cardsPlayed++;
    playCardSound();
    logMessage(`Played creature: ${card.name}`);
    gameState.selectedCardIndex = null;
  } else if (card.type === 'spell') {
    if (card.targetType === 'none') {
      gameState.player.energy -= card.cost;
      gameState.player.hand.splice(index, 1);
      gameState.stats.cardsPlayed++;
      playSpellSound();
      if (card.id === 15) {
        for (let i = 0; i < card.value; i++) {
          if (gameState.player.deck.length > 0 && gameState.player.hand.length < 10) {
            gameState.player.hand.push(gameState.player.deck.pop());
          }
        }
        logMessage(`Cast ${card.name}: Drew ${card.value} cards.`);
      }
    } else {
      if (gameState.targeting && gameState.targeting.cardIndex === index) {
        // Toggle off targeting
        gameState.targeting = null;
        logMessage("Spell targeting cancelled.");
      } else {
        gameState.targeting = { cardIndex: index };
        logMessage(`Select target for spell: ${card.name}`);
      }
    }
  }
}

function handleBoardMinionClick(index) {
  if (gameState.turn !== 'player' || gameState.isAiTurn) return;
  const minion = gameState.player.board[index];
  if (!minion) return;

  if (gameState.targeting) {
    const card = gameState.player.hand[gameState.targeting.cardIndex];
    if (card && card.targetType === 'friendly_creature') {
      gameState.player.energy -= card.cost;
      gameState.player.hand.splice(gameState.targeting.cardIndex, 1);
      minion.currentAttack += card.value;
      minion.currentHealth += card.value;
      minion.maxHealth += card.value;
      gameState.stats.cardsPlayed++;
      playSpellSound();
      logMessage(`Cast ${card.name} on ${minion.name} (+${card.value}/+${card.value})`);
      gameState.targeting = null;
      gameState.selectedCardIndex = null;
    } else {
      logMessage("Invalid target for this spell.");
    }
    return;
  }

  if (minion.hasAttacked || minion.summoningSickness) {
    playClickSound();
    logMessage(`${minion.name} cannot attack yet (summoning sickness or already attacked).`);
    return;
  }

  playClickSound();
  if (gameState.selectedAttackerIndex === index) {
    gameState.selectedAttackerIndex = null;
    logMessage("Attacker deselected.");
  } else {
    gameState.selectedAttackerIndex = index;
    logMessage(`Selected ${minion.name} to attack. Click enemy minion or enemy captain.`);
  }
}

function handleEnemyMinionClick(index) {
  if (gameState.turn !== 'player' || gameState.isAiTurn) return;
  const enemyMinion = gameState.ai.board[index];
  if (!enemyMinion) return;

  if (gameState.targeting) {
    const card = gameState.player.hand[gameState.targeting.cardIndex];
    if (card && (card.targetType === 'any' || card.targetType === 'enemy_creature')) {
      gameState.player.energy -= card.cost;
      gameState.player.hand.splice(gameState.targeting.cardIndex, 1);
      enemyMinion.currentHealth -= card.value;
      gameState.stats.cardsPlayed++;
      gameState.stats.damageDealt += card.value;
      playSpellSound();
      logMessage(`Cast ${card.name} on ${enemyMinion.name} for ${card.value} damage!`);
      addFloatingText(`-${card.value}`, 700, 250, '#ff4444');
      checkDeaths();
      gameState.targeting = null;
      gameState.selectedCardIndex = null;
    } else {
      logMessage("Invalid target for this spell.");
    }
    return;
  }

  if (gameState.selectedAttackerIndex !== null) {
    const attacker = gameState.player.board[gameState.selectedAttackerIndex];
    if (!attacker) return;

    const enemyGuards = gameState.ai.board.filter(m => m.keywords.includes('GUARD') && m.currentHealth > 0);
    if (enemyGuards.length > 0 && !enemyMinion.keywords.includes('GUARD')) {
      logMessage("Must attack an enemy with GUARD first!");
      triggerScreenShake(5, 10);
      return;
    }

    attacker.hasAttacked = true;
    playAttackSound();
    triggerScreenShake(10, 20);

    enemyMinion.currentHealth -= attacker.currentAttack;
    attacker.currentHealth -= enemyMinion.currentAttack;
    gameState.stats.damageDealt += attacker.currentAttack;

    logMessage(`${attacker.name} attacked ${enemyMinion.name} for ${attacker.currentAttack}!`);
    addFloatingText(`-${attacker.currentAttack}`, 700, 250, '#ff4444');

    if (attacker.keywords.includes('DRAIN')) {
      gameState.player.life = Math.min(gameState.player.maxLife, gameState.player.life + attacker.currentAttack);
    }

    checkDeaths();
    checkWinLoss();

    gameState.selectedAttackerIndex = null;
  }
}

function handleEnemyCaptainClick() {
  if (gameState.turn !== 'player' || gameState.isAiTurn) return;

  if (gameState.targeting) {
    const card = gameState.player.hand[gameState.targeting.cardIndex];
    if (card && card.targetType === 'any') {
      gameState.player.energy -= card.cost;
      gameState.player.hand.splice(gameState.targeting.cardIndex, 1);
      gameState.ai.life -= card.value;
      gameState.stats.cardsPlayed++;
      gameState.stats.damageDealt += card.value;
      playSpellSound();
      logMessage(`Cast ${card.name} on enemy captain for ${card.value} damage!`);
      addFloatingText(`-${card.value}`, 640, 100, '#ff4444');
      checkWinLoss();
      gameState.targeting = null;
      gameState.selectedCardIndex = null;
    } else {
      logMessage("Invalid target for this spell.");
    }
    return;
  }

  if (gameState.selectedAttackerIndex !== null) {
    const attacker = gameState.player.board[gameState.selectedAttackerIndex];
    if (!attacker) return;

    const enemyGuards = gameState.ai.board.filter(m => m.keywords.includes('GUARD') && m.currentHealth > 0);
    if (enemyGuards.length > 0) {
      logMessage("Cannot attack captain while enemy has GUARD active!");
      triggerScreenShake(5, 10);
      return;
    }

    attacker.hasAttacked = true;
    playAttackSound();
    triggerScreenShake(12, 25);

    gameState.ai.life -= attacker.currentAttack;
    gameState.stats.damageDealt += attacker.currentAttack;
    logMessage(`${attacker.name} attacked enemy captain for ${attacker.currentAttack} damage!`);
    addFloatingText(`-${attacker.currentAttack}`, 640, 100, '#ff4444');

    if (attacker.keywords.includes('DRAIN')) {
      gameState.player.life = Math.min(gameState.player.maxLife, gameState.player.life + attacker.currentAttack);
    }

    checkWinLoss();
    gameState.selectedAttackerIndex = null;
  }
}

// --- MOUSE & KEYBOARD INPUT ---
window.addEventListener('mousemove', (e) => {
  const rect = canvas.getBoundingClientRect();
  mouseX = (e.clientX - rect.left) * (LOGICAL_WIDTH / rect.width);
  mouseY = (e.clientY - rect.top) * (LOGICAL_HEIGHT / rect.height);
});

window.addEventListener('mousedown', (e) => {
  initAudio();
  const rect = canvas.getBoundingClientRect();
  const x = (e.clientX - rect.left) * (LOGICAL_WIDTH / rect.width);
  const y = (e.clientY - rect.top) * (LOGICAL_HEIGHT / rect.height);

  handleClick(x, y);
});

window.addEventListener('keydown', (e) => {
  initAudio();
  if (e.key === 'm' || e.key === 'M') {
    toggleMute();
    logMessage(isMuted() ? "Audio muted" : "Audio unmuted");
    return;
  }

  if (gameState.screen === 'title') {
    if (e.key === 'Enter') {
      playClickSound();
      gameState.screen = 'battle';
      startPlayerTurn();
    }
  } else if (gameState.screen === 'battle') {
    if (e.key === ' ' || e.code === 'Space') {
      e.preventDefault();
      endPlayerTurn();
    } else if (e.key === 'Escape') {
      gameState.selectedCardIndex = null;
      gameState.selectedAttackerIndex = null;
      gameState.targeting = null;
      logMessage("Selection cleared.");
    } else if (e.key >= '1' && e.key <= '7') {
      const idx = parseInt(e.key) - 1;
      if (idx < gameState.player.hand.length) {
        handleCardClick(idx);
      }
    }
  } else if (gameState.screen === 'win' || gameState.screen === 'lose') {
    if (e.key === 'r' || e.key === 'R' || e.key === 'Enter') {
      playClickSound();
      initGame(currentSeed + 1);
      gameState.screen = 'battle';
      startPlayerTurn();
    }
  }
});

function handleClick(x, y) {
  if (gameState.screen === 'title') {
    if (x >= LOGICAL_WIDTH / 2 - 120 && x <= LOGICAL_WIDTH / 2 + 120 && y >= 480 && y <= 560) {
      playClickSound();
      gameState.screen = 'battle';
      startPlayerTurn();
    }
  } else if (gameState.screen === 'battle') {
    // End Turn button
    if (x >= 1100 && x <= 1250 && y >= 320 && y <= 370) {
      if (gameState.turn === 'player' && !gameState.isAiTurn) {
        endPlayerTurn();
      } else {
        logMessage("Cannot end turn during AI turn!");
      }
      return;
    }

    // Enemy Captain portrait
    if (x >= 100 && x <= 250 && y >= 40 && y <= 140) {
      handleEnemyCaptainClick();
      return;
    }

    // Enemy Board minion clicks
    const aiBoardYMin = 180;
    const aiBoardYMax = 300;
    if (y >= aiBoardYMin && y <= aiBoardYMax) {
      const minionWidth = 110;
      const spacing = 20;
      const totalWidth = gameState.ai.board.length * minionWidth + (gameState.ai.board.length - 1) * spacing;
      const startX = (LOGICAL_WIDTH - totalWidth) / 2;
      if (x >= startX && x <= startX + totalWidth) {
        const idx = Math.floor((x - startX) / (minionWidth + spacing));
        if (idx >= 0 && idx < gameState.ai.board.length) {
          handleEnemyMinionClick(idx);
          return;
        }
      }
    }

    // Player Board minion clicks
    const playerBoardYMin = 350;
    const playerBoardYMax = 470;
    if (y >= playerBoardYMin && y <= playerBoardYMax) {
      const minionWidth = 110;
      const spacing = 20;
      const totalWidth = gameState.player.board.length * minionWidth + (gameState.player.board.length - 1) * spacing;
      const startX = (LOGICAL_WIDTH - totalWidth) / 2;
      if (x >= startX && x <= startX + totalWidth) {
        const idx = Math.floor((x - startX) / (minionWidth + spacing));
        if (idx >= 0 && idx < gameState.player.board.length) {
          handleBoardMinionClick(idx);
          return;
        }
      }
    }

    // Player Hand card clicks
    if (y >= 540 && y <= 690) {
      const handLen = gameState.player.hand.length;
      if (handLen > 0) {
        const cardWidth = 110;
        const totalW = handLen * cardWidth + (handLen - 1) * 15;
        const startX = (LOGICAL_WIDTH - totalW) / 2;
        if (x >= startX && x <= startX + totalW) {
          const idx = Math.floor((x - startX) / (cardWidth + 15));
          if (idx >= 0 && idx < handLen) {
            handleCardClick(idx);
            return;
          }
        }
      }
    }

    // Clicking empty space cancels selection / targeting if not during AI turn
    if (gameState.turn === 'player' && !gameState.isAiTurn) {
      gameState.selectedAttackerIndex = null;
      gameState.targeting = null;
    }

  } else if (gameState.screen === 'win' || gameState.screen === 'lose') {
    if (x >= LOGICAL_WIDTH / 2 - 120 && x <= LOGICAL_WIDTH / 2 + 120 && y >= 480 && y <= 560) {
      playClickSound();
      initGame(currentSeed + 1);
      gameState.screen = 'battle';
      startPlayerTurn();
    }
  }
}

// --- DRAWING / RENDERING HELPERS ---
function drawEmblem(ctx, emblem, x, y, size, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = 2;

  switch (emblem) {
    case 'pup':
    case 'shark':
      ctx.beginPath();
      ctx.moveTo(-size/2, size/3);
      ctx.lineTo(0, -size/2);
      ctx.lineTo(size/2, size/3);
      ctx.closePath();
      ctx.fill();
      break;
    case 'shield':
    case 'bigcrab':
    case 'crab':
      ctx.beginPath();
      ctx.arc(0, 0, size/2, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillRect(-size/4, -size/4, size/2, size/2);
      break;
    case 'sprite':
    case 'prowler':
      ctx.beginPath();
      ctx.moveTo(0, -size/2);
      ctx.lineTo(size/2, size/2);
      ctx.lineTo(-size/2, size/2);
      ctx.closePath();
      ctx.stroke();
      break;
    case 'tentacle':
      ctx.beginPath();
      ctx.moveTo(-size/2, size/2);
      ctx.quadraticCurveTo(0, -size/2, size/2, size/2);
      ctx.stroke();
      break;
    case 'storm':
    case 'lightning':
      ctx.beginPath();
      ctx.moveTo(size/4, -size/2);
      ctx.lineTo(-size/4, 0);
      ctx.lineTo(size/6, 0);
      ctx.lineTo(-size/4, size/2);
      ctx.stroke();
      break;
    case 'elemental':
    case 'leviathan':
    case 'titan':
    case 'sovereign':
      ctx.beginPath();
      for (let i = 0; i < 5; i++) {
        const angle = (i * 2 * Math.PI) / 5 - Math.PI / 2;
        const rx = Math.cos(angle) * (size/2);
        const ry = Math.sin(angle) * (size/2);
        if (i === 0) ctx.moveTo(rx, ry);
        else ctx.lineTo(rx, ry);
      }
      ctx.closePath();
      ctx.fill();
      break;
    case 'wave':
    case 'bounty':
    case 'siren':
    case 'maelstrom':
    default:
      ctx.beginPath();
      ctx.arc(0, 0, size/3, 0, Math.PI);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(size/4, -size/4, size/4, 0, Math.PI * 2);
      ctx.stroke();
      break;
  }
  ctx.restore();
}

function getRarityColor(rarity) {
  switch (rarity) {
    case 'legendary': return '#ffaa00';
    case 'epic': return '#aa44ff';
    case 'rare': return '#4488ff';
    case 'common':
    default: return '#888888';
  }
}

function drawCard(ctx, card, x, y, width, height, isHovered, isSelected) {
  ctx.save();
  if (isHovered) {
    y -= 15;
  }

  ctx.shadowColor = 'rgba(0,0,0,0.5)';
  ctx.shadowBlur = isHovered ? 15 : 8;
  ctx.shadowOffsetY = 5;

  const rarityCol = getRarityColor(card.rarity);
  ctx.fillStyle = '#141c2e';
  ctx.strokeStyle = isSelected ? '#00ffcc' : rarityCol;
  ctx.lineWidth = isSelected ? 4 : 2;

  ctx.beginPath();
  ctx.roundRect(x, y, width, height, 10);
  ctx.fill();
  ctx.stroke();

  ctx.shadowBlur = 0;

  // Cost gem top-left
  ctx.fillStyle = '#3b82f6';
  ctx.beginPath();
  ctx.arc(x + 18, y + 18, 14, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 14px system-ui';
  ctx.textAlign = 'center';
  ctx.fillText(card.cost, x + 18, y + 23);

  // Card Name below badges centered
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 11px system-ui';
  ctx.textAlign = 'center';
  ctx.fillText(card.name, x + width / 2, y + 42, width - 24);

  // Emblem
  drawEmblem(ctx, card.emblem, x + width / 2, y + 72, 40, rarityCol);

  // Rules text box
  ctx.fillStyle = '#0f172a';
  ctx.beginPath();
  ctx.roundRect(x + 8, y + 98, width - 16, 42, 4);
  ctx.fill();

  ctx.fillStyle = '#94a3b8';
  ctx.font = '10px system-ui';
  ctx.textAlign = 'center';
  ctx.fillText(card.text, x + width / 2, y + 118, width - 20);

  if (card.type === 'creature') {
    ctx.fillStyle = '#ef4444';
    ctx.beginPath();
    ctx.arc(x + 22, y + height - 18, 14, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#ffffff';
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 13px system-ui';
    ctx.fillText(card.currentAttack ?? card.attack, x + 22, y + height - 13);

    ctx.fillStyle = '#22c55e';
    ctx.beginPath();
    ctx.arc(x + width - 22, y + height - 18, 14, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#ffffff';
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 13px system-ui';
    ctx.fillText(card.currentHealth ?? card.health, x + width - 22, y + height - 13);
  } else {
    ctx.fillStyle = '#a855f7';
    ctx.font = 'bold 11px system-ui';
    ctx.fillText("SPELL", x + width / 2, y + height - 14);
  }

  ctx.restore();
}

function drawMinionOnBoard(ctx, card, x, y, width, height, isAttacker, isGuard, isValidTarget) {
  ctx.save();

  if (isValidTarget) {
    ctx.shadowColor = '#00ffcc';
    ctx.shadowBlur = 15;
  }

  ctx.fillStyle = '#1e293b';
  ctx.strokeStyle = isAttacker ? '#00ffcc' : (isValidTarget ? '#00ffcc' : (isGuard ? '#3b82f6' : '#475569'));
  ctx.lineWidth = (isAttacker || isValidTarget) ? 3 : 2;

  ctx.beginPath();
  ctx.roundRect(x, y, width, height, 8);
  ctx.fill();
  ctx.stroke();

  ctx.shadowBlur = 0;

  if (card.summoningSickness) {
    ctx.fillStyle = 'rgba(255, 255, 255, 0.15)';
    ctx.beginPath();
    ctx.roundRect(x, y, width, height, 8);
    ctx.fill();
  }

  drawEmblem(ctx, card.emblem, x + width / 2, y + 35, 30, getRarityColor(card.rarity));

  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 11px system-ui';
  ctx.textAlign = 'center';
  ctx.fillText(card.name, x + width / 2, y + 68, width - 8);

  // Attack
  ctx.fillStyle = '#ef4444';
  ctx.beginPath();
  ctx.arc(x + 18, y + height - 16, 12, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 11px system-ui';
  ctx.fillText(card.currentAttack, x + 18, y + height - 12);

  // Health
  ctx.fillStyle = '#22c55e';
  ctx.beginPath();
  ctx.arc(x + width - 18, y + height - 16, 12, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 11px system-ui';
  ctx.fillText(card.currentHealth, x + width - 18, y + height - 12);

  if (isGuard) {
    ctx.fillStyle = '#3b82f6';
    ctx.font = 'bold 9px system-ui';
    ctx.fillText("GUARD", x + width / 2, y + height - 5);
  }

  ctx.restore();
}

function drawTitleScreen(ctx) {
  const grad = ctx.createLinearGradient(0, 0, 0, LOGICAL_HEIGHT);
  grad.addColorStop(0, '#090d16');
  grad.addColorStop(0.5, '#0f172a');
  grad.addColorStop(1, '#1e1b4b');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, LOGICAL_WIDTH, LOGICAL_HEIGHT);

  ctx.strokeStyle = 'rgba(59, 130, 246, 0.15)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 5; i++) {
    ctx.beginPath();
    const yOff = 500 + i * 40;
    for (let x = 0; x <= LOGICAL_WIDTH; x += 30) {
      const waveY = yOff + Math.sin(x * 0.01 + Date.now() * 0.002 + i) * 15;
      if (x === 0) ctx.moveTo(x, waveY);
      else ctx.lineTo(x, waveY);
    }
    ctx.stroke();
  }

  ctx.shadowColor = '#3b82f6';
  ctx.shadowBlur = 25;
  ctx.fillStyle = '#38bdf8';
  ctx.font = 'bold 64px system-ui';
  ctx.textAlign = 'center';
  ctx.fillText("TIDEBOUND DUEL", LOGICAL_WIDTH / 2, 130);
  ctx.shadowBlur = 0;

  ctx.fillStyle = '#94a3b8';
  ctx.font = '20px system-ui';
  ctx.fillText("An Epic Card Duel on a Stormy Sea-Table", LOGICAL_WIDTH / 2, 175);

  const panelX = LOGICAL_WIDTH / 2 - 380;
  const panelY = 215;
  const panelW = 760;
  const panelH = 230;

  ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
  ctx.strokeStyle = '#334155';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(panelX, panelY, panelW, panelH, 12);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#f8fafc';
  ctx.font = 'bold 18px system-ui';
  ctx.textAlign = 'center';
  ctx.fillText("HOW TO PLAY", panelX + panelW / 2, panelY + 30);

  const rules = [
    "• You and the AI Captain each start with 20 Life.",
    "• Each turn: Energy refills and grows by 1 (max 8). Draw 1 card.",
    "• Play creatures (max 5 on board) or cast spells by clicking hand cards (or keys 1-7).",
    "• Click one of your ready creatures, then an enemy creature or captain to attack.",
    "• GUARD creatures protect others. SWIFT creatures can attack the turn they are played.",
    "• Press SPACE or END TURN when done. AI responds step-by-step."
  ];

  ctx.font = '14px system-ui';
  ctx.textAlign = 'left';
  ctx.fillStyle = '#cbd5e1';
  rules.forEach((rule, idx) => {
    ctx.fillText(rule, panelX + 36, panelY + 65 + idx * 24, panelW - 72);
  });

  const btnX = LOGICAL_WIDTH / 2 - 120;
  const btnY = 480;
  const btnW = 240;
  const btnH = 60;

  const isHoveredBtn = mouseX >= btnX && mouseX <= btnX + btnW && mouseY >= btnY && mouseY <= btnY + btnH;
  ctx.fillStyle = isHoveredBtn ? '#0284c7' : '#0369a1';
  ctx.shadowColor = '#0284c7';
  ctx.shadowBlur = isHoveredBtn ? 15 : 5;
  ctx.beginPath();
  ctx.roundRect(btnX, btnY, btnW, btnH, 30);
  ctx.fill();
  ctx.shadowBlur = 0;

  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 22px system-ui';
  ctx.fillText("PLAY DUEL", LOGICAL_WIDTH / 2, btnY + 37);

  ctx.fillStyle = '#64748b';
  ctx.font = '13px system-ui';
  ctx.fillText("Press [Enter] or Click to Start | Press [M] to Mute Audio", LOGICAL_WIDTH / 2, 630);
}

function drawBattleScreen(ctx) {
  const grad = ctx.createLinearGradient(0, 0, 0, LOGICAL_HEIGHT);
  grad.addColorStop(0, '#060913');
  grad.addColorStop(0.5, '#0f172a');
  grad.addColorStop(1, '#090d16');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, LOGICAL_WIDTH, LOGICAL_HEIGHT);

  // --- ENEMY CAPTAIN (Top Left) ---
  const isEnemyCaptainValidTarget = gameState.targeting && (
    gameState.player.hand[gameState.targeting.cardIndex]?.targetType === 'any'
  ) || (gameState.selectedAttackerIndex !== null && gameState.ai.board.filter(m => m.keywords.includes('GUARD') && m.currentHealth > 0).length === 0);

  ctx.save();
  if (isEnemyCaptainValidTarget) {
    ctx.shadowColor = '#00ffcc';
    ctx.shadowBlur = 15;
  }
  ctx.fillStyle = '#1e293b';
  ctx.strokeStyle = isEnemyCaptainValidTarget ? '#00ffcc' : '#334155';
  ctx.lineWidth = isEnemyCaptainValidTarget ? 3 : 2;
  ctx.beginPath();
  ctx.roundRect(50, 30, 200, 110, 10);
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  ctx.fillStyle = '#38bdf8';
  ctx.font = 'bold 15px system-ui';
  ctx.textAlign = 'left';
  ctx.fillText("AI Captain Vane", 70, 55);

  ctx.fillStyle = '#94a3b8';
  ctx.font = '12px system-ui';
  ctx.fillText(`Hand: ${gameState.ai.hand.length}`, 70, 74);
  ctx.fillText(`Deck: ${gameState.ai.deck.length}`, 70, 92);

  // Life Orb
  ctx.fillStyle = '#ef4444';
  ctx.beginPath();
  ctx.arc(200, 85, 24, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 16px system-ui';
  ctx.textAlign = 'center';
  ctx.fillText(gameState.ai.life, 200, 91);

  // AI Energy Gems
  ctx.fillStyle = '#38bdf8';
  ctx.font = '11px system-ui';
  ctx.textAlign = 'left';
  ctx.fillText(`Energy:`, 70, 125);
  for (let i = 0; i < gameState.ai.maxEnergy; i++) {
    ctx.fillStyle = i < gameState.ai.energy ? '#0284c7' : '#334155';
    ctx.beginPath();
    ctx.arc(125 + i * 14, 122, 5, 0, Math.PI * 2);
    ctx.fill();
  }

  // --- PLAYER CAPTAIN (Bottom Left) ---
  ctx.fillStyle = '#1e293b';
  ctx.strokeStyle = '#334155';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(50, 400, 200, 110, 10);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#38bdf8';
  ctx.font = 'bold 15px system-ui';
  ctx.textAlign = 'left';
  ctx.fillText("You (Captain)", 70, 425);

  ctx.fillStyle = '#94a3b8';
  ctx.font = '12px system-ui';
  ctx.fillText(`Deck: ${gameState.player.deck.length}`, 70, 445);

  // Life Orb
  ctx.fillStyle = '#ef4444';
  ctx.beginPath();
  ctx.arc(200, 455, 24, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 16px system-ui';
  ctx.textAlign = 'center';
  ctx.fillText(gameState.player.life, 200, 461);

  // Player Energy Gems
  ctx.fillStyle = '#38bdf8';
  ctx.font = '11px system-ui';
  ctx.textAlign = 'left';
  ctx.fillText(`Energy:`, 70, 495);
  for (let i = 0; i < gameState.player.maxEnergy; i++) {
    ctx.fillStyle = i < gameState.player.energy ? '#3b82f6' : '#334155';
    ctx.beginPath();
    ctx.arc(125 + i * 14, 492, 5, 0, Math.PI * 2);
    ctx.fill();
  }

  // --- TURN BANNER & END TURN BUTTON ---
  ctx.fillStyle = 'rgba(15, 23, 42, 0.9)';
  ctx.strokeStyle = '#334155';
  ctx.beginPath();
  ctx.roundRect(LOGICAL_WIDTH / 2 - 160, 30, 320, 45, 8);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = gameState.turn === 'player' ? '#22c55e' : '#f59e0b';
  ctx.font = 'bold 15px system-ui';
  ctx.textAlign = 'center';
  ctx.fillText(gameState.turn === 'player' ? `⚔️ YOUR TURN (Turn ${gameState.turnNumber})` : `⏳ ENEMY TURN (Thinking...)`, LOGICAL_WIDTH / 2, 58);

  // End Turn Button
  const endBtnX = 1100;
  const endBtnY = 320;
  const endBtnW = 150;
  const endBtnH = 50;
  const isPlayerTurn = gameState.turn === 'player' && !gameState.isAiTurn;
  const isEndHover = isPlayerTurn && mouseX >= endBtnX && mouseX <= endBtnX + endBtnW && mouseY >= endBtnY && mouseY <= endBtnY + endBtnH;

  ctx.fillStyle = isPlayerTurn ? (isEndHover ? '#059669' : '#047857') : '#1e293b';
  ctx.strokeStyle = isPlayerTurn ? '#10b981' : '#334155';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(endBtnX, endBtnY, endBtnW, endBtnH, 8);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = isPlayerTurn ? '#ffffff' : '#64748b';
  ctx.font = 'bold 14px system-ui';
  ctx.fillText("END TURN [Space]", endBtnX + endBtnW / 2, endBtnY + 30);

  // --- SCROLLING BATTLE LOG (Right side) ---
  ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
  ctx.strokeStyle = '#334155';
  ctx.beginPath();
  ctx.roundRect(960, 40, 290, 260, 8);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#38bdf8';
  ctx.font = 'bold 12px system-ui';
  ctx.textAlign = 'left';
  ctx.fillText("BATTLE LOG", 980, 65);

  ctx.fillStyle = '#cbd5e1';
  ctx.font = '11px system-ui';
  const logLines = gameState.battleLog.slice(-7);
  logLines.forEach((line, idx) => {
    ctx.fillText(line, 980, 90 + idx * 22, 260);
  });

  // --- AI BOARD ROW ---
  const aiBoardY = 180;
  const minionW = 110;
  const minionH = 120;
  const spacing = 20;

  const aiTotalW = gameState.ai.board.length * minionW + (gameState.ai.board.length - 1) * spacing;
  const aiStartX = (LOGICAL_WIDTH - aiTotalW) / 2;
  const enemyGuards = gameState.ai.board.filter(m => m.keywords.includes('GUARD') && m.currentHealth > 0);

  gameState.ai.board.forEach((card, idx) => {
    const bx = aiStartX + idx * (minionW + spacing);
    const isGuard = card.keywords.includes('GUARD');
    
    // Determine if valid target
    let isValidTarget = false;
    if (gameState.targeting) {
      const cardType = gameState.player.hand[gameState.targeting.cardIndex]?.targetType;
      if (cardType === 'any' || cardType === 'enemy_creature') isValidTarget = true;
    } else if (gameState.selectedAttackerIndex !== null) {
      if (enemyGuards.length > 0) {
        if (isGuard) isValidTarget = true;
      } else {
        isValidTarget = true;
      }
    }

    drawMinionOnBoard(ctx, card, bx, aiBoardY, minionW, minionH, false, isGuard, isValidTarget);
  });

  // --- PLAYER BOARD ROW ---
  const playerBoardY = 350;
  const playerTotalW = gameState.player.board.length * minionW + (gameState.player.board.length - 1) * spacing;
  const playerStartX = (LOGICAL_WIDTH - playerTotalW) / 2;

  gameState.player.board.forEach((card, idx) => {
    const bx = playerStartX + idx * (minionW + spacing);
    const isAttacker = gameState.selectedAttackerIndex === idx;
    const isGuard = card.keywords.includes('GUARD');

    let isValidTarget = false;
    if (gameState.targeting) {
      const cardType = gameState.player.hand[gameState.targeting.cardIndex]?.targetType;
      if (cardType === 'friendly_creature' || cardType === 'any') isValidTarget = true;
    }

    drawMinionOnBoard(ctx, card, bx, playerBoardY, minionW, minionH, isAttacker, isGuard, isValidTarget);
  });

  // --- PLAYER HAND (Bottom Fanned) ---
  const handLen = gameState.player.hand.length;
  if (handLen > 0) {
    const cardW = 110;
    const cardH = 150;
    const handTotalW = handLen * cardW + (handLen - 1) * 15;
    const handStartX = (LOGICAL_WIDTH - handTotalW) / 2;

    gameState.player.hand.forEach((card, idx) => {
      const cx = handStartX + idx * (cardW + 15);
      const cy = 540;
      const isHovered = mouseX >= cx && mouseX <= cx + cardW && mouseY >= cy && mouseY <= cy + cardH;
      const isSelected = gameState.selectedCardIndex === idx || (gameState.targeting && gameState.targeting.cardIndex === idx);
      drawCard(ctx, card, cx, cy, cardW, cardH, isHovered, isSelected);

      ctx.fillStyle = '#38bdf8';
      ctx.beginPath();
      ctx.arc(cx + cardW - 12, cy + 12, 10, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#0f172a';
      ctx.font = 'bold 11px system-ui';
      ctx.textAlign = 'center';
      ctx.fillText(idx + 1, cx + cardW - 12, cy + 16);
    });
  }

  // Targeting mode banner
  if (gameState.targeting) {
    ctx.fillStyle = 'rgba(239, 68, 68, 0.9)';
    ctx.beginPath();
    ctx.roundRect(LOGICAL_WIDTH / 2 - 220, 500, 440, 30, 6);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 13px system-ui';
    ctx.textAlign = 'center';
    ctx.fillText("TARGETING MODE: Click a target (or Esc to cancel)", LOGICAL_WIDTH / 2, 520);
  }
}

function drawEndScreen(ctx, isWin) {
  const grad = ctx.createLinearGradient(0, 0, 0, LOGICAL_HEIGHT);
  grad.addColorStop(0, '#090d16');
  grad.addColorStop(1, '#1e1b4b');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, LOGICAL_WIDTH, LOGICAL_HEIGHT);

  ctx.shadowColor = isWin ? '#22c55e' : '#ef4444';
  ctx.shadowBlur = 30;
  ctx.fillStyle = isWin ? '#4ade80' : '#f87171';
  ctx.font = 'bold 56px system-ui';
  ctx.textAlign = 'center';
  ctx.fillText(isWin ? "VICTORY!" : "DEFEAT", LOGICAL_WIDTH / 2, 160);
  ctx.shadowBlur = 0;

  ctx.fillStyle = '#94a3b8';
  ctx.font = '20px system-ui';
  ctx.fillText(isWin ? "You have vanquished the AI Captain!" : "Your captain was overwhelmed by the storm.", LOGICAL_WIDTH / 2, 215);

  ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
  ctx.strokeStyle = '#334155';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(LOGICAL_WIDTH / 2 - 250, 260, 500, 180, 12);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#f8fafc';
  ctx.font = 'bold 18px system-ui';
  ctx.fillText("BATTLE STATISTICS", LOGICAL_WIDTH / 2, 295);

  ctx.font = '15px system-ui';
  ctx.fillStyle = '#cbd5e1';
  ctx.fillText(`Turns Survived: ${gameState.stats.turns}`, LOGICAL_WIDTH / 2, 335);
  ctx.fillText(`Cards Played: ${gameState.stats.cardsPlayed}`, LOGICAL_WIDTH / 2, 365);
  ctx.fillText(`Total Damage Dealt: ${gameState.stats.damageDealt}`, LOGICAL_WIDTH / 2, 395);

  const btnX = LOGICAL_WIDTH / 2 - 120;
  const btnY = 480;
  const btnW = 240;
  const btnH = 60;

  const isHoveredBtn = mouseX >= btnX && mouseX <= btnX + btnW && mouseY >= btnY && mouseY <= btnY + btnH;
  ctx.fillStyle = isHoveredBtn ? '#0284c7' : '#0369a1';
  ctx.shadowColor = '#0284c7';
  ctx.shadowBlur = isHoveredBtn ? 15 : 5;
  ctx.beginPath();
  ctx.roundRect(btnX, btnY, btnW, btnH, 30);
  ctx.fill();
  ctx.shadowBlur = 0;

  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 22px system-ui';
  ctx.fillText("PLAY AGAIN", LOGICAL_WIDTH / 2, btnY + 37);

  ctx.fillStyle = '#64748b';
  ctx.font = '13px system-ui';
  ctx.fillText("Press [R] or Click to Restart", LOGICAL_WIDTH / 2, 570);
}

// --- MAIN LOOP & ANIMATIONS ---
function updateAnimations() {
  for (let i = gameState.animations.length - 1; i >= 0; i--) {
    const anim = gameState.animations[i];
    anim.y += anim.vy;
    anim.life--;
    anim.alpha = anim.life / 60;
    if (anim.life <= 0) {
      gameState.animations.splice(i, 1);
    }
  }

  if (gameState.screenShake && gameState.screenShake.duration > 0) {
    gameState.screenShake.duration--;
  }
}

function render() {
  ctx.save();

  if (gameState.screenShake && gameState.screenShake.duration > 0) {
    const intensity = gameState.screenShake.intensity * (gameState.screenShake.duration / gameState.screenShake.maxDuration);
    const dx = (Math.random() - 0.5) * intensity * 2;
    const dy = (Math.random() - 0.5) * intensity * 2;
    ctx.translate(dx, dy);
  }

  ctx.clearRect(0, 0, LOGICAL_WIDTH, LOGICAL_HEIGHT);

  if (gameState.screen === 'title') {
    drawTitleScreen(ctx);
  } else if (gameState.screen === 'battle') {
    drawBattleScreen(ctx);
  } else if (gameState.screen === 'win') {
    drawEndScreen(ctx, true);
  } else if (gameState.screen === 'lose') {
    drawEndScreen(ctx, false);
  }

  gameState.animations.forEach(anim => {
    ctx.save();
    ctx.globalAlpha = Math.max(0, anim.alpha);
    ctx.fillStyle = anim.color;
    ctx.font = 'bold 20px system-ui';
    ctx.textAlign = 'center';
    ctx.fillText(anim.text, anim.x, anim.y);
    ctx.restore();
  });

  ctx.restore();
}

function gameLoop() {
  updateAnimations();
  render();

  if (gameState.shotMode && !gameState.shotReady) {
    if (gameState.screen === 'title' || gameState.screen === 'battle' || gameState.screen === 'win' || gameState.screen === 'lose') {
      gameState.shotReady = true;
      window.__shotReady = true;
    }
  }

  requestAnimationFrame(gameLoop);
}

// --- INITIALIZATION ON LOAD ---
window.addEventListener('DOMContentLoaded', () => {
  const params = new URLSearchParams(window.location.search);
  const shot = params.get('shot');
  const seedParam = parseInt(params.get('seed')) || 1;

  initGame(seedParam, shot);
  requestAnimationFrame(gameLoop);
});
