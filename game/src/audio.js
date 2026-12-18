// WebAudio Synth for TIDEBOUND DUEL
let audioCtx = null;
let muted = false;

function getContext() {
  if (!audioCtx) {
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (AudioContextClass) {
      audioCtx = new AudioContextClass();
    }
  }
  if (audioCtx && audioCtx.state === 'suspended') {
    audioCtx.resume();
  }
  return audioCtx;
}

export function initAudio() {
  getContext();
}

export function toggleMute() {
  muted = !muted;
  return muted;
}

export function isMuted() {
  return muted;
}

function playTone(freq, type, duration, gainValue = 0.1, freqEnd = null) {
  if (muted) return;
  const ctx = getContext();
  if (!ctx) return;
  try {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, ctx.currentTime);
    if (freqEnd !== null) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(10, freqEnd), ctx.currentTime + duration);
    }
    gain.gain.setValueAtTime(gainValue, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + duration);
  } catch (e) {
    // Ignore audio errors if blocked
  }
}

export function playCardSound() {
  if (muted) return;
  const ctx = getContext();
  if (!ctx) return;
  playTone(300, 'sine', 0.15, 0.12, 600);
}

export function playAttackSound() {
  if (muted) return;
  const ctx = getContext();
  if (!ctx) return;
  // Noise-like thud
  playTone(120, 'sawtooth', 0.2, 0.15, 40);
}

export function playSpellSound() {
  if (muted) return;
  const ctx = getContext();
  if (!ctx) return;
  playTone(440, 'triangle', 0.25, 0.1, 880);
}

export function playDeathSound() {
  if (muted) return;
  const ctx = getContext();
  if (!ctx) return;
  playTone(180, 'sawtooth', 0.3, 0.15, 50);
}

export function playTurnSound() {
  if (muted) return;
  const ctx = getContext();
  if (!ctx) return;
  playTone(523.25, 'sine', 0.1, 0.1);
  setTimeout(() => playTone(659.25, 'sine', 0.15, 0.1), 100);
}

export function playWinSound() {
  if (muted) return;
  const ctx = getContext();
  if (!ctx) return;
  const notes = [523.25, 659.25, 783.99, 1046.50];
  notes.forEach((freq, i) => {
    setTimeout(() => playTone(freq, 'triangle', 0.25, 0.15), i * 150);
  });
}

export function playLoseSound() {
  if (muted) return;
  const ctx = getContext();
  if (!ctx) return;
  const notes = [300, 250, 200, 150];
  notes.forEach((freq, i) => {
    setTimeout(() => playTone(freq, 'sawtooth', 0.3, 0.15), i * 200);
  });
}

export function playClickSound() {
  if (muted) return;
  const ctx = getContext();
  if (!ctx) return;
  playTone(600, 'sine', 0.05, 0.05, 400);
}
