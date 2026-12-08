// Entry point: wires the screens, the game, input, sound and Firebase together.

import * as fb from './firebase.js';
import * as audio from './audio.js';
import * as ui from './ui.js';
import { Game } from './game.js';
import { Input } from './input.js';

const NICK_KEY = 'ctf.nickname';
const BEST_KEY = 'ctf.best'; // local fallback when the server is unreachable

const canvas = document.getElementById('game-canvas');
const nicknameInput = document.getElementById('nickname');

let nickname = '';
let gameId = 0;   // guards async results from an older game
let boardId = 0;  // guards async results from an older leaderboard request

const input = new Input(canvas, {
  onPause: () => togglePause(),
  onMute: () => toggleMute(),
});

const game = new Game(canvas, input, {
  onScore: ui.setScore,
  onLives: ui.setLives,
  onLevel: (level) => ui.setLevel(level, level > 1),
  sound: audio.play,
  onGameOver: handleGameOver,
});

// Local testing only (http://localhost:PORT/?debug): expose the game for automated tests.
if (['localhost', '127.0.0.1'].includes(location.hostname) && new URLSearchParams(location.search).has('debug')) {
  window.__ctf = { game, input };
}

/* ---------- Startup ---------- */

ui.initHud();
ui.drawLegendIcons();
ui.setMuteButton(audio.isMuted());
nicknameInput.value = localStorage.getItem(NICK_KEY) || '';

ui.setConnection('connecting');
fb.connect()
  .then(() => ui.setConnection('online'))
  .catch(() => ui.setConnection('offline'));

/* ---------- Start form ---------- */

document.getElementById('start-form').addEventListener('submit', (e) => {
  e.preventDefault();
  const nick = fb.cleanNickname(nicknameInput.value);
  if (!fb.isValidNickname(nick)) {
    ui.setNicknameError(`הכינוי צריך להכיל ${fb.NICKNAME_MIN}–${fb.NICKNAME_MAX} תווים.`);
    nicknameInput.focus();
    return;
  }
  ui.setNicknameError('');
  nickname = nick;
  nicknameInput.value = nick;
  localStorage.setItem(NICK_KEY, nick);
  audio.unlockAudio();
  startGame();
});

nicknameInput.addEventListener('input', () => ui.setNicknameError(''));

/* ---------- Game flow ---------- */

function startGame() {
  gameId += 1;
  ui.showPause(false);
  ui.showScreen('game'); // the canvas needs its real size before the game starts
  game.start();
}

function togglePause() {
  if (ui.currentScreen() !== 'game' || !game.running) return;
  if (game.paused) {
    ui.showPause(false);
    game.resume();
  } else if (game.pause()) {
    ui.showPause(true);
  }
}

function toggleMute() {
  audio.unlockAudio();
  ui.setMuteButton(audio.toggleMuted());
}

async function handleGameOver({ score, reason }) {
  const id = gameId;
  if (reason === 'lives') audio.play('over');
  ui.showGameOver({ score, reason });

  const localBest = Math.max(Number(localStorage.getItem(BEST_KEY)) || 0, score);
  localStorage.setItem(BEST_KEY, String(localBest));

  try {
    const result = await fb.saveScore(nickname, score);
    if (id !== gameId) return;
    ui.setBest(result.best, result.saved);
    ui.setSaveStatus(result.saved ? 'saved' : score === 0 ? 'zero' : 'not-best');
  } catch (err) {
    if (id !== gameId) return;
    console.warn('Saving the score failed:', err);
    ui.setBest(localBest, false);
    ui.setSaveStatus('error');
  }
}

async function openBoard() {
  const id = ++boardId;
  ui.showScreen('board');
  ui.renderBoard('loading');
  try {
    const [rows, uid] = await Promise.all([fb.getLeaderboard(), fb.currentUid()]);
    if (id === boardId) ui.renderBoard('ready', rows, uid);
  } catch (err) {
    console.warn('Loading the leaderboard failed:', err);
    if (id === boardId) ui.renderBoard('error');
  }
}

/* ---------- Buttons (event delegation) ---------- */

const actions = {
  'show-board': openBoard,
  'refresh-board': openBoard,
  'play-again': () => {
    if (fb.isValidNickname(nickname)) {
      audio.unlockAudio();
      startGame();
    } else {
      ui.showScreen('start');
    }
  },
  home: () => ui.showScreen('start'),
  'toggle-mute': toggleMute,
  pause: togglePause,
  resume: togglePause,
  quit: () => {
    game.stop();
    ui.showPause(false);
    ui.showScreen('start');
  },
};

document.addEventListener('click', (e) => {
  const btn = e.target.closest('[data-action]');
  if (!btn) return;
  actions[btn.dataset.action]?.();
  // Keep keyboard focus off in-game buttons so Space/Enter don't re-trigger them.
  if (ui.currentScreen() === 'game' && !game.paused) btn.blur();
});

/* ---------- Auto-pause when the tab is hidden ---------- */

document.addEventListener('visibilitychange', () => {
  if (document.hidden && ui.currentScreen() === 'game' && game.running && !game.paused) {
    togglePause();
  }
});
