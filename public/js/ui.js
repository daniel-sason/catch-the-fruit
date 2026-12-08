// DOM helpers: screen switching, HUD, game-over and leaderboard rendering.
// User-provided text (nicknames) is always inserted with textContent, never innerHTML.

import { drawItem, RULES } from './game.js';

const $ = (sel) => document.querySelector(sel);

const screens = {
  start: $('#screen-start'),
  game: $('#screen-game'),
  over: $('#screen-over'),
  board: $('#screen-board'),
};

let current = 'start';

export function showScreen(name) {
  for (const [key, el] of Object.entries(screens)) {
    el.classList.toggle('screen--active', key === name);
  }
  current = name;
  // Move focus to the new screen's main action for keyboard and screen-reader users.
  if (name !== 'game') {
    const target = screens[name].querySelector('input, .btn--primary');
    target?.focus({ preventScroll: true });
  }
}

export function currentScreen() {
  return current;
}

/* ---------- Start screen ---------- */

export function drawLegendIcons() {
  document.querySelectorAll('canvas[data-icon]').forEach((canvas) => {
    const dpr = window.devicePixelRatio || 1;
    const size = 44;
    canvas.width = size * dpr;
    canvas.height = size * dpr;
    const ctx = canvas.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const type = canvas.dataset.icon;
    // The gold halo reaches ~2.2r, so draw it smaller to keep the glow inside the icon.
    drawItem(ctx, type, 'apple', size / 2, size / 2 + 3, type === 'gold' ? 9.5 : 13, 0.3);
  });
}

export function setNicknameError(message) {
  const input = $('#nickname');
  const error = $('#nickname-error');
  error.textContent = message || '';
  error.hidden = !message;
  input.setAttribute('aria-invalid', message ? 'true' : 'false');
}

/** state: 'connecting' | 'online' | 'offline' */
export function setConnection(state) {
  const el = $('#conn-status');
  el.dataset.state = state;
  el.textContent = {
    connecting: 'מתחבר לשרת…',
    online: 'מחובר. התוצאות יישמרו בלוח המובילים.',
    offline: 'אין חיבור לשרת. אפשר לשחק, אבל התוצאה לא תישמר.',
  }[state];
}

/* ---------- HUD ---------- */

const HEART = '<svg class="heart" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21s-7.5-4.6-9.6-9.2C.9 8.4 3 4.5 6.7 4.5c2.1 0 3.6 1.2 4.4 2.5.8-1.3 2.3-2.5 4.4-2.5 3.7 0 5.8 3.9 4.3 7.3C19.5 16.4 12 21 12 21z"/></svg>';

export function initHud() {
  $('#hud-lives').innerHTML = HEART.repeat(RULES.lives); // static markup, no user data
}

export function setScore(score) {
  $('#hud-score').textContent = String(score);
}

export function setLives(lives) {
  const hearts = $('#hud-lives').querySelectorAll('.heart');
  hearts.forEach((h, i) => h.classList.toggle('heart--lost', i >= lives));
  $('#hud-lives').setAttribute('aria-label', `${Math.max(0, lives)} חיים`);
}

export function setLevel(level, announce = false) {
  $('#hud-level').textContent = String(level);
  if (announce) {
    const toast = $('#level-toast');
    toast.textContent = `רמה ${level}`;
    toast.classList.remove('show');
    void toast.offsetWidth; // restart the animation
    toast.classList.add('show');
  }
}

export function setMuteButton(muted) {
  const btn = document.querySelector('[data-action="toggle-mute"]');
  btn.setAttribute('aria-pressed', muted ? 'true' : 'false');
  btn.setAttribute('aria-label', muted ? 'ביטול השתקה' : 'השתקה');
}

export function showPause(visible) {
  $('#overlay-pause').hidden = !visible;
  if (visible) $('#overlay-pause .btn--primary').focus({ preventScroll: true });
}

/* ---------- Game over ---------- */

export function showGameOver({ score, reason }) {
  $('#over-title').textContent = reason === 'bomb' ? 'בום! תפסת פצצה' : 'נגמרו החיים';
  $('#over-reason').textContent = reason === 'bomb'
    ? 'פצצה מסיימת את המשחק מיד.'
    : 'שלושה פירות נפלו לרצפה.';
  $('#over-score').textContent = String(score);
  $('#over-best').textContent = '—';
  $('#over-record').hidden = true;
  setSaveStatus('pending');
  showScreen('over');
}

export function setBest(best, isRecord) {
  $('#over-best').textContent = String(best);
  $('#over-record').hidden = !isRecord;
}

/** state: 'pending' | 'saved' | 'not-best' | 'zero' | 'error' */
export function setSaveStatus(state) {
  const el = $('#over-save');
  const text = {
    pending: 'שומר את התוצאה…',
    saved: 'התוצאה נשמרה בלוח המובילים.',
    'not-best': 'התוצאה לא עקפה את השיא האישי, לכן היא לא נשמרה.',
    zero: 'נסו שוב כדי להיכנס ללוח המובילים.',
    error: 'לא הצלחנו לשמור את התוצאה (אין חיבור לשרת).',
  }[state];
  el.textContent = text;
  el.dataset.state = state === 'saved' ? 'ok' : state === 'error' ? 'error' : '';
}

/* ---------- Leaderboard ---------- */

/** state: 'loading' | 'error' | 'ready' */
export function renderBoard(state, rows = [], myUid = null) {
  const status = $('#board-status');
  const list = $('#board-list');
  list.replaceChildren();

  if (state === 'loading') {
    status.textContent = 'טוען…';
    return;
  }
  if (state === 'error') {
    status.textContent = 'לא הצלחנו לטעון את לוח המובילים. בדקו את החיבור ונסו שוב.';
    return;
  }
  if (rows.length === 0) {
    status.textContent = 'עדיין אין תוצאות. היו הראשונים!';
    return;
  }

  status.textContent = '';
  for (const row of rows) {
    const li = document.createElement('li');
    li.className = 'board__row';

    const player = document.createElement('span');
    player.className = 'board__player';

    const name = document.createElement('span');
    name.className = 'board__name';
    name.textContent = row.nickname;
    player.append(name);

    if (row.uid === myUid) {
      li.classList.add('board__row--me');
      const tag = document.createElement('span');
      tag.className = 'board__me-tag';
      tag.textContent = '(את/ה)';
      player.append(tag);
    }

    const score = document.createElement('span');
    score.className = 'board__score';
    score.textContent = String(row.score);

    li.append(player, score);
    list.append(li);
  }
}
