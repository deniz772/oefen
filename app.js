// Oefen — web app for iPhone (Home Screen). Same lessons, rules and design as the iOS app.
import {
  LEVELS, LEVEL_INFO, levelFor, ProgressStore, LessonSession, instruction, solution, dutchAudio,
  solutionIsDutch, isCorrect, dayKey, shuffle, tokens, normalize,
} from './engine.js';
import { icon } from './icons.js';

// MARK: - Settings

const SETTINGS_KEY = 'oefen.settings.v1';
const DEFAULT_SETTINGS = {
  dailyGoal: 20, autoSpeak: true, speechRate: 0.9, speaking: true, sounds: true, haptics: true, unlockAll: false,
  ignoreSilent: true, // play sounds even when the iPhone's Ring/Silent switch is on silent
  seenTips: [], // exercise types whose "how it works" tip has been shown
};
const settings = { ...DEFAULT_SETTINGS, ...readJSON(SETTINGS_KEY) };
const saveSettings = () => {
  try { localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings)); } catch { /* private mode or storage full */ }
};

function readJSON(key) {
  try { return JSON.parse(localStorage.getItem(key) || '{}') || {}; } catch { return {}; }
}

const store = new ProgressStore();

// MARK: - Helpers

const $ = (selector, root = document) => root.querySelector(selector);
const esc = (text) => String(text).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
/** Tips use *italic* and **bold** like the iOS app's Markdown. */
const markdown = (text) => esc(text).replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>').replace(/\*(.+?)\*/g, '<em>$1</em>');
const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`;

function stars(count, size = 13) {
  return `<span class="stars" role="img" aria-label="${count} of 3 stars">${[0, 1, 2]
    .map((i) => `<span class="${i < count ? '' : 'off'}">${icon('star', { size, fill: true, stroke: 1 })}</span>`).join('')}</span>`;
}

function toast(message) {
  document.querySelectorAll('.toast').forEach((t) => t.remove());
  const el = document.createElement('div');
  el.className = 'toast';
  el.setAttribute('role', 'status');
  el.textContent = message;
  document.body.append(el);
  setTimeout(() => el.remove(), 2600);
}

/** An iOS-style action sheet. */
function sheet({ title, message, actions }) {
  const backdrop = document.createElement('div');
  backdrop.className = 'sheet-backdrop';
  backdrop.innerHTML = `
    <div class="sheet" role="dialog" aria-modal="true" aria-label="${esc(title)}">
      <div class="group">
        <div class="msg"><strong>${esc(title)}</strong>${message ? esc(message) : ''}</div>
        ${actions.map((a, i) => `<button data-i="${i}" class="${a.destructive ? 'destructive' : ''}">${esc(a.label)}</button>`).join('')}
      </div>
      <div class="group cancel"><button data-i="cancel">Cancel</button></div>
    </div>`;
  const close = () => backdrop.remove();
  backdrop.addEventListener('click', (e) => {
    const button = e.target.closest('button');
    if (!button && e.target !== backdrop) return;
    close();
    if (button && button.dataset.i !== 'cancel') actions[+button.dataset.i].handler();
  });
  document.body.append(backdrop);
  backdrop.querySelector('button').focus();
}

// MARK: - Sound effects (Web Audio; with "Play in Silent Mode" they ignore the Ring/Silent switch)
//
// Safari on iPhone is strict about web audio, so this:
// - loads the sounds when the app opens (not on the first tap), and tries again if one fails;
// - only starts or wakes audio during a tap (touchend/click), on every tap, not just the first;
// - wakes audio from both "suspended" and Safari's own "interrupted" state, which it enters after
//   switching apps, locking the phone, a call, Siri, the Dutch voice or the microphone;
// - starts a fresh audio context when waking fails, or after the microphone was used
//   (iOS can otherwise keep playing through the quiet earpiece);
// - keeps the decoded sounds, so a fresh context plays them straight away.

const SOUND_NAMES = ['correct', 'wrong', 'pair', 'pair-wrong', 'complete'];

/**
 * Silent switch. Safari's Audio Session API (iOS 17 and later) decides how the app's audio behaves:
 * "playback" plays like a music or video app, even on silent; "ambient" stays quiet on silent and
 * mixes with music from other apps. Set again after the microphone, which changes it.
 */
function applyAudioSession() {
  if (!navigator.audioSession) return;
  try {
    navigator.audioSession.type = settings.ignoreSilent ? 'playback' : 'ambient';
  } catch { /* not allowed right now; tried again on the next change */ }
}
applyAudioSession();
const AudioCtx = window.AudioContext || window.webkitAudioContext;
const sfx = {
  ctx: null,
  gain: null,
  encoded: {},   // name → ArrayBuffer (the mp3 file, kept to decode again for a new context)
  buffers: {},   // name → AudioBuffer (decoded)
  pending: null, // { name, at } — a sound asked for before it was decoded
  stale: false,  // true after the microphone: use a new context next time

  preload() {
    for (const name of SOUND_NAMES) this.fetch(name);
  },

  fetch(name, attempt = 1) {
    if (this.encoded[name]) return;
    fetch(`sounds/${name}.mp3`)
      .then((r) => { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); })
      .then((data) => { this.encoded[name] = data; if (this.ctx) this.decode(name); })
      .catch(() => { if (attempt < 3) setTimeout(() => this.fetch(name, attempt + 1), 1500 * attempt); });
  },

  decode(name) {
    const data = this.encoded[name];
    if (!data || !this.ctx) return;
    const ctx = this.ctx;
    // slice(): decoding uses up the buffer it's given, so decode a copy.
    ctx.decodeAudioData(data.slice(0)).then((buffer) => {
      if (ctx !== this.ctx) return;
      this.buffers[name] = buffer;
      if (this.pending?.name === name && performance.now() - this.pending.at < 600) {
        this.pending = null;
        this.play(name);
      }
    }, () => {});
  },

  /** Call during a tap: creates or wakes the audio context. */
  wake() {
    if (!AudioCtx) return;
    // Waking an "interrupted" context can hang on iPhone, so start a new one instead.
    if (this.stale || !this.ctx || this.ctx.state === 'closed' || this.ctx.state === 'interrupted') this.newContext();
    else if (this.ctx.state !== 'running') this.ctx.resume().catch(() => this.newContext());
  },

  newContext() {
    this.stale = false;
    try { this.ctx?.close(); } catch { /* already closed */ }
    this.ctx = new AudioCtx();
    this.gain = this.ctx.createGain();
    this.gain.gain.value = 0.9;
    this.gain.connect(this.ctx.destination);
    // A silent blip unlocks output on older iPhones.
    const blip = this.ctx.createBuffer(1, 1, 22050);
    const source = this.ctx.createBufferSource();
    source.buffer = blip;
    source.connect(this.ctx.destination);
    source.start(0);
    if (this.ctx.state !== 'running') this.ctx.resume().catch(() => {});
    // Decode again for this context; the old decoded sounds keep working meanwhile.
    for (const name of Object.keys(this.encoded)) this.decode(name);
  },

  play(name) {
    if (!settings.sounds || !AudioCtx) return;
    this.wake();
    const buffer = this.buffers[name];
    if (!buffer) {
      this.pending = { name, at: performance.now() };
      this.fetch(name);
      return;
    }
    const start = () => {
      try {
        const source = this.ctx.createBufferSource();
        source.buffer = buffer;
        source.connect(this.gain);
        source.start(0);
      } catch {
        this.pending = { name, at: performance.now() };
        this.decode(name);
      }
    };
    if (this.ctx.state === 'running') {
      start();
    } else {
      // Still waking up: play as soon as it's running; if waking fails, use a new context.
      this.ctx.resume().then(start, () => { this.newContext(); start(); });
    }
  },
};
sfx.preload();

// MARK: - Haptics
// iPhone gives web pages no vibration API. Toggling a hidden iOS switch control
// produces the system's light "tick", so that's used for taps; errors get two ticks.

const hapticSwitch = (() => {
  const label = document.createElement('label');
  label.className = 'sr-only';
  label.setAttribute('aria-hidden', 'true');
  const input = document.createElement('input');
  input.type = 'checkbox';
  input.setAttribute('switch', '');
  input.tabIndex = -1;
  label.append(input);
  document.body.append(label);
  return label;
})();

function haptic(kind = 'tap') {
  if (!settings.haptics) return;
  if (navigator.vibrate) {
    navigator.vibrate(kind === 'error' ? [25, 70, 25] : kind === 'success' ? [12, 50, 18] : 10);
    return;
  }
  hapticSwitch.click();
  if (kind === 'error' || kind === 'success') setTimeout(() => hapticSwitch.click(), kind === 'error' ? 110 : 80);
}

// MARK: - Dutch voice (speech synthesis, works offline with the iPhone's built-in voices)

const voice = {
  dutch: null,
  init() {
    if (!('speechSynthesis' in window)) return;
    const choose = () => {
      const voices = speechSynthesis.getVoices();
      const nl = voices.filter((v) => /^nl([-_]|$)/i.test(v.lang));
      this.dutch = nl.find((v) => /nl[-_]NL/i.test(v.lang) && v.localService) || nl.find((v) => /nl[-_]NL/i.test(v.lang)) || nl[0] || null;
    };
    choose();
    speechSynthesis.addEventListener?.('voiceschanged', choose);
  },
  speak(text, slow = false) {
    if (!('speechSynthesis' in window) || !text) return;
    speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = 'nl-NL';
    if (this.dutch) u.voice = this.dutch;
    u.rate = settings.speechRate * (slow ? 0.65 : 1);
    speechSynthesis.speak(u);
  },
  stop() { if ('speechSynthesis' in window) speechSynthesis.cancel(); },
};
voice.init();

// MARK: - Speech recognition (speaking exercises)

const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition;
const speakingAvailable = !!Recognition;
const speakingEnabled = () => settings.speaking && speakingAvailable;

// MARK: - Tabs

let currentTab = 'learn';

function render() {
  renderLearn();
  renderProgress();
  renderSettings();
  document.querySelectorAll('.tabbar button').forEach((b) => b.setAttribute('aria-selected', String(b.dataset.tab === currentTab)));
  document.querySelectorAll('.page').forEach((p) => { p.hidden = p.id !== currentTab; });
}

function nextUp() {
  const lesson = store.nextLesson(settings.unlockAll);
  if (lesson) return { kind: 'lesson', lesson, title: lesson.title, subtitle: `${LEVEL_INFO[lesson.difficulty].title} · ${lesson.dutchTitle}` };
  const level = store.bestPracticeLevel(settings.unlockAll);
  if (level) {
    const round = store.practiceRounds(level.difficulty) + 1;
    return { kind: 'practice', difficulty: level.difficulty, title: `Practice Round ${round}`, subtitle: `${LEVEL_INFO[level.difficulty].title} · new sentences and review` };
  }
  return null;
}

function renderLearn() {
  const goal = Math.min(store.todayXP / Math.max(settings.dailyGoal, 1), 1);
  const circumference = 2 * Math.PI * 23;
  const next = nextUp();
  const streak = store.currentStreak;

  const levels = LEVELS.map((level) => {
    const info = LEVEL_INFO[level.difficulty];
    const levelOpen = store.isLevelUnlocked(level, settings.unlockAll);
    const practiceOpen = store.isPracticeUnlocked(level, settings.unlockAll);
    const rounds = store.practiceRounds(level.difficulty);
    const rows = level.lessons.map((lesson) => {
      const open = store.isLessonUnlocked(lesson, settings.unlockAll);
      const s = store.stars(lesson);
      const trailing = !open ? `<span class="lock">${icon('lock', { size: 18, label: 'Locked' })}</span>`
        : s > 0 ? stars(s) : '<span class="start-link">Start</span>';
      return `<button class="row with-icon" data-action="lesson" data-id="${lesson.id}" ${open ? '' : 'disabled'}>
        <span class="badge bg-${open ? info.tint : 'gray'}">${icon(lesson.symbol, { size: 20 })}</span>
        <span class="text"><div class="title">${esc(lesson.title)}</div><div class="subtitle">${esc(lesson.dutchTitle)}</div></span>
        ${trailing}</button>`;
    }).join('');
    const roundsText = rounds === 0 ? 'New sentences every round' : rounds === 1 ? '1 round done' : `${rounds} rounds done`;
    const practice = `<button class="row with-icon" data-action="practice" data-difficulty="${level.difficulty}" ${practiceOpen ? '' : 'disabled'}>
        <span class="badge bg-${practiceOpen ? info.tint : 'gray'}">${icon('infinity', { size: 22 })}</span>
        <span class="text"><div class="title">Endless Practice</div><div class="subtitle">${roundsText}</div></span>
        ${practiceOpen ? `<span class="start-link">Round ${rounds + 1}</span>` : `<span class="lock">${icon('lock', { size: 18, label: 'Locked' })}</span>`}</button>`;
    const previous = LEVELS[LEVELS.indexOf(level) - 1];
    const footer = !levelOpen && previous ? `Finish all ${LEVEL_INFO[previous.difficulty].title} lessons to unlock this level.`
      : !practiceOpen ? 'Finish every lesson in this level to unlock endless practice with new sentences.' : '';
    return `<section class="section">
      <h2 class="section-header plain"><span class="c-${info.tint}" style="display:inline-flex;gap:5px;align-items:center">${icon(info.icon, { size: 15, stroke: 2.4 })}${info.title}</span>
        <span>${info.dutch}</span><span class="count">${store.completedCount(level)}/${level.lessons.length}</span></h2>
      <div class="group">${rows}${practice}</div>
      ${footer ? `<p class="section-footer">${footer}</p>` : ''}
    </section>`;
  }).join('');

  $('#learn').innerHTML = `
    <header class="navbar">
      <span></span>
      <h1 class="wordmark" style="margin:0;font-size:24px">oefen<span class="dot">.</span></h1>
      <span class="right streak ${store.practicedToday ? 'active' : ''}" aria-label="${streak} day streak">${icon('flame', { size: 17, fill: true, stroke: 0 })}${streak}</span>
    </header>
    <section class="section">
      <div class="card">
        <div class="goal">
          <div class="ring">
            <svg class="track" viewBox="0 0 52 52" aria-hidden="true">
              <circle cx="26" cy="26" r="23" fill="none" stroke="var(--fill)" stroke-width="6"/>
              <circle cx="26" cy="26" r="23" fill="none" stroke="currentColor" stroke-width="6" stroke-linecap="round"
                stroke-dasharray="${circumference}" stroke-dashoffset="${circumference * (1 - goal)}" style="transition:stroke-dashoffset .6s"/>
            </svg>
            <span class="center">${icon(goal >= 1 ? 'check' : 'bolt', { size: 20, stroke: 2.6, fill: goal < 1 })}</span>
          </div>
          <div><div class="t1">${goal >= 1 ? 'Daily goal reached' : 'Daily goal'}</div>
            <div class="t2">${store.todayXP} of ${settings.dailyGoal} XP today</div></div>
        </div>
        ${next ? `<div class="divider"></div>
          <div class="eyebrow">Up next</div>
          <div class="upnext-title">${esc(next.title)}</div>
          <div class="upnext-sub">${esc(next.subtitle)}</div>
          <button class="primary" data-action="upnext">Start</button>` : ''}
      </div>
    </section>
    ${levels}`;
}

function renderProgress() {
  const week = store.recentXP(7);
  const max = Math.max(settings.dailyGoal + 10, ...week.map((d) => d.xp));
  const plot = 100; // px of bar height for `max` XP
  const weekday = new Intl.DateTimeFormat('en', { weekday: 'short' });
  const bars = week.map((d) => `<div class="bar" aria-label="${weekday.format(d.date)}: ${d.xp} XP">
      <i class="${d.xp >= settings.dailyGoal ? 'met' : ''}" style="height:${Math.round((d.xp / max) * plot)}px"></i>
      <small>${weekday.format(d.date)}</small></div>`).join('');
  const tile = (value, label, name, color) => `<div class="tile">
      <span style="color:var(--${color})">${icon(name, { size: 22, fill: name !== 'medal' })}</span>
      <div class="value">${value}</div><div class="label">${label}</div></div>`;

  $('#progress').innerHTML = `
    <h1 class="large-title">Progress</h1>
    <section class="section" style="margin-top:8px">
      <div class="tiles">
        ${tile(store.currentStreak, 'Day streak', 'flame', 'orange')}
        ${tile(store.totalXP, 'Total XP', 'bolt', 'yellow')}
        ${tile(store.itemsMastered, 'Mastered', 'medal', 'purple')}
      </div>
    </section>
    <section class="section">
      <h2 class="section-header">This week</h2>
      <div class="group"><div class="chart" role="img" aria-label="XP earned in the last seven days">
        <div class="goal-line" style="bottom:${8 + 19 + Math.round((settings.dailyGoal / max) * plot)}px"><span>Goal</span></div>${bars}</div></div>
    </section>
    <section class="section">
      <h2 class="section-header">Levels</h2>
      <div class="group">${LEVELS.map((level) => {
        const info = LEVEL_INFO[level.difficulty];
        const done = store.completedCount(level);
        const rounds = store.practiceRounds(level.difficulty);
        return `<div class="row with-icon">
          <span class="badge bg-${info.tint}">${icon(info.icon, { size: 20 })}</span>
          <span class="text"><div style="display:flex;justify-content:space-between"><span class="title">${info.title}</span>
            <span class="detail" style="font-size:15px">${done} of ${level.lessons.length}${rounds ? ` · ${plural(rounds, 'round', 'rounds')}` : ''}</span></div>
            <div class="progress-track"><i class="bg-${info.tint}" style="width:${(done / level.lessons.length) * 100}%"></i></div></span></div>`;
      }).join('')}</div>
    </section>
    <section class="section">
      <h2 class="section-header">Memory</h2>
      <div class="group">
        <div class="row"><span class="text">Words and sentences practised</span><span class="detail">${store.itemsSeen}</span></div>
        <div class="row"><span class="text">Mastered</span><span class="detail">${store.itemsMastered}</span></div>
        <div class="row"><span class="text">Due for review</span><span class="detail">${store.itemsDue}</span></div>
        <div class="row"><span class="text">Practice rounds</span><span class="detail">${store.totalPracticeRounds}</span></div>
      </div>
      <p class="section-footer">Words you get right come back after longer and longer breaks. Words you miss come back soon. Something counts as mastered after four correct answers in a row.</p>
    </section>`;
}

function toggleRow(label, key) {
  return `<label class="row"><span class="text">${label}</span>
    <input type="checkbox" class="switch" switch data-setting="${key}" ${settings[key] ? 'checked' : ''}></label>`;
}

function renderSettings() {
  const goals = [[10, 'Casual'], [20, 'Regular'], [30, 'Serious'], [50, 'Intense']];
  $('#settings').innerHTML = `
    <h1 class="large-title">Settings</h1>
    <section class="section" style="margin-top:8px">
      <div class="group"><label class="row"><span class="text">Daily Goal</span>
        <select class="picker" data-setting="dailyGoal">${goals.map(([xp, name]) =>
          `<option value="${xp}" ${settings.dailyGoal === xp ? 'selected' : ''}>${name} · ${xp} XP</option>`).join('')}</select></label></div>
      <p class="section-footer">A lesson earns 10 XP, or 15 XP with no mistakes.</p>
    </section>
    <section class="section">
      <h2 class="section-header">Audio</h2>
      <div class="group">
        ${toggleRow('Read Dutch Aloud', 'autoSpeak')}
        <div class="row slider-row"><div>Speaking Speed</div>
          <div class="line">${icon('slow', { size: 20 })}<input type="range" min="0.6" max="1.1" step="0.05" value="${settings.speechRate}" data-setting="speechRate" aria-label="Speaking speed">${icon('bolt', { size: 18 })}</div></div>
        <button class="row action" data-action="test-voice">Test Voice</button>
      </div>
      ${voice.dutch || !('speechSynthesis' in window) ? '' : '<p class="section-footer">For a nicer Dutch voice, download one in Settings › Accessibility › Spoken Content › Voices › Dutch.</p>'}
    </section>
    <section class="section">
      <h2 class="section-header">Speaking</h2>
      <div class="group">${toggleRow('Speaking Exercises', 'speaking')}</div>
      <p class="section-footer">${speakingAvailable
        ? 'Read Dutch sentences aloud and get feedback on your pronunciation. Needs an internet connection and Dictation turned on (Settings › General › Keyboard).'
        : 'Speech recognition isn’t available here, so speaking exercises are left out.'}</p>
    </section>
    <section class="section">
      <h2 class="section-header">Feedback</h2>
      <div class="group">${toggleRow('Sound Effects', 'sounds')}
        ${toggleRow('Play in Silent Mode', 'ignoreSilent')}
        <button class="row action" data-action="test-sound">Test Sound Effects</button>
        ${toggleRow('Haptics', 'haptics')}</div>
      <p class="section-footer">${settings.ignoreSilent
        ? 'Sounds and the Dutch voice play even when your iPhone is on silent, at media volume (the side buttons). Music from other apps may pause while you practise.'
        : 'Sound effects stay quiet when your iPhone is on silent, and mix with music from other apps.'}</p>
    </section>
    <section class="section">
      <h2 class="section-header">Lessons</h2>
      <div class="group">${toggleRow('Unlock All Lessons', 'unlockAll')}
        <button class="row action" data-action="show-tips">Show Exercise Tips Again</button></div>
      <p class="section-footer">Already know some Dutch? Skip ahead to any level. Each exercise type explains itself the first time you see it.</p>
    </section>
    <section class="section">
      <h2 class="section-header">Backup</h2>
      <div class="group">
        <button class="row action" data-action="backup">${icon('share', { size: 20 })}<span class="text">Back Up Progress</span></button>
        <button class="row action" data-action="restore">${icon('restore', { size: 20 })}<span class="text">Restore from Backup</span></button>
      </div>
      <p class="section-footer">Your progress is saved on this iPhone. A backup is one small file. Save it to Files or iCloud Drive now and then, so you can restore it if you remove the app or switch phones.</p>
    </section>
    <section class="section">
      <div class="group"><button class="row destructive" data-action="reset">Reset Progress</button></div>
    </section>
    <section class="section">
      <div class="group"><div class="row"><span class="text">Version</span><span class="detail">1.0 (web)</span></div></div>
    </section>
    <div class="footer-mark"><span class="wordmark" style="font-size:18px">oefen<span class="dot">.</span></span></div>
    <input type="file" id="restore-file" accept=".json,application/json" hidden>`;
}

// MARK: - Backup and restore

async function backup() {
  const name = `Oefen backup ${dayKey()}.json`;
  const json = JSON.stringify(store.backup(settings));
  const file = new File([json], name, { type: 'application/json' });
  if (navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file] });
      return;
    } catch (error) {
      if (error.name === 'AbortError') return;
    }
  }
  const link = document.createElement('a');
  link.href = URL.createObjectURL(file);
  link.download = name;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(link.href), 10000);
}

/** Takes the settings from a backup; ones it doesn't have (added in later versions) get their default. */
function restoreSettings(saved) {
  if (!saved || typeof saved !== 'object') return;
  for (const [key, fallback] of Object.entries(DEFAULT_SETTINGS)) {
    const value = saved[key];
    const ok = Array.isArray(fallback) ? Array.isArray(value) : typeof value === typeof fallback;
    settings[key] = ok ? value : fallback;
  }
  if (![10, 20, 30, 50].includes(settings.dailyGoal)) settings.dailyGoal = DEFAULT_SETTINGS.dailyGoal;
  settings.speechRate = Math.min(1.1, Math.max(0.6, settings.speechRate));
  saveSettings();
  applyAudioSession(); // silent mode from the backup takes effect right away
  sfx.stale = true;
}

function restoreFrom(file) {
  const reader = new FileReader();
  reader.onload = () => {
    let data;
    try {
      data = JSON.parse(reader.result);
      if (data?.app !== 'Oefen' || !data.progress) throw new Error();
      if (data.format > 1) {
        toast('This backup is from a newer version of Oefen. Update the app first.');
        return;
      }
    } catch {
      toast('That file isn’t an Oefen backup.');
      return;
    }
    const when = data.exportedAt ? new Date(data.exportedAt).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' }) : 'an earlier date';
    sheet({
      title: 'Restore this backup?',
      message: `Your current progress will be replaced with the backup from ${when}.`,
      actions: [{
        label: 'Restore', destructive: true,
        handler: () => {
          store.restore(data);
          restoreSettings(data.settings);
          render();
          toast('Progress restored');
        },
      }],
    });
  };
  reader.readAsText(file);
}

// MARK: - Lesson screen

let lesson = null; // { session, shownId, match, rec, enteredId }

function startLesson(lessonData) {
  sfx.wake();
  const teach = [...lessonData.words, ...lessonData.phrases].filter((card) => store.isNew(card));
  const session = new LessonSession(lessonData, { prioritize: (cards) => store.prioritized(cards), speaking: speakingEnabled(), teach });
  lesson = { session, enteredId: null, match: null, rec: { state: 'idle', recognizer: null }, didSave: false, tipFor: null };
  const el = document.createElement('div');
  el.className = 'lesson';
  el.id = 'lesson';
  el.setAttribute('role', 'dialog');
  el.setAttribute('aria-label', lessonData.title);
  document.body.append(el);
  showPhase();
}

function closeLesson() {
  stopRecognition();
  voice.stop();
  const el = $('#lesson');
  lesson = null;
  render();
  if (!el) return;
  el.classList.add('closing');
  el.addEventListener('animationend', () => el.remove(), { once: true });
  setTimeout(() => el.remove(), 400);
}

function tintFor(difficulty) { return LEVEL_INFO[difficulty].tint; }

function renderLesson() {
  const el = $('#lesson');
  if (!el || !lesson) return;
  const { session } = lesson;
  const header = `<div class="lesson-header">
      <button class="close" data-action="quit" aria-label="Close lesson">${icon('x', { size: 22, stroke: 2.6 })}</button>
      <div class="lbar" role="progressbar" aria-label="Lesson progress" aria-valuenow="${Math.round(session.progress * 100)}" aria-valuemin="0" aria-valuemax="100">
        <i class="bg-${session.round === 'retry' ? 'orange' : tintFor(session.lesson.difficulty)}" style="width:${Math.max(session.progress * 100, session.progress > 0 ? 6 : 0)}%"></i></div>
      ${session.round === 'retry' ? '<span class="round-label">Mistakes</span>' : ''}
    </div>`;

  if (session.phase === 'intro') {
    const l = session.lesson;
    el.innerHTML = `${header}
      <div class="center-screen intro">
        <span class="badge bg-${tintFor(l.difficulty)}">${icon(l.symbol, { size: 34 })}</span>
        <div><h1>${esc(l.title)}</h1><div class="sub">${esc(l.dutchTitle)}</div></div>
        ${l.tip ? `<div class="tip"><div class="tip-head">${icon('bulb', { size: 18 })}Tip</div>${markdown(l.tip)}</div>` : ''}
        ${introPlan(session)}
      </div>
      <div class="bottom">
        <button class="primary" data-action="begin">${session.teach.length ? 'Start Learning' : 'Start'}</button>
        ${session.teach.length ? '' : '<button class="text-button review" data-action="review">Review the words first</button>'}
      </div>`;
    return;
  }

  if (session.phase === 'teach') {
    el.innerHTML = teachScreen(session);
    return;
  }

  if (session.phase === 'finished') {
    const cheer = session.stars === 3 ? 'Perfect! Uitstekend!' : session.stars === 2 ? 'Goed gedaan!' : 'Lesson complete — keep going!';
    const streak = store.currentStreak;
    el.innerHTML = `
      <div class="center-screen done">
        <span class="seal">${icon('seal', { size: 100, stroke: 1.6 })}</span>
        <div><h1>Lesson Complete</h1><div class="cheer">${cheer}</div></div>
        ${stars(session.stars, 40)}
        <div class="tiles">
          <div class="tile"><span style="color:var(--yellow)">${icon('bolt', { size: 22, fill: true })}</span><div class="value">+${session.xpEarned}</div><div class="label">XP</div></div>
          <div class="tile"><span style="color:var(--green)">${icon('target', { size: 22 })}</span><div class="value">${Math.round(session.accuracy * 100)}%</div><div class="label">Accuracy</div></div>
          <div class="tile"><span style="color:var(--orange)">${icon('flame', { size: 22, fill: true })}</span><div class="value">${streak}</div><div class="label">${streak === 1 ? 'Day streak' : 'Days streak'}</div></div>
        </div>
        ${session.reviewItems.length ? `<p class="mistake-note">${icon('alertCircle', { size: 18 })}<span>You got ${plural(session.reviewItems.length, 'question', 'questions')} wrong. Go over ${session.reviewItems.length === 1 ? 'it' : 'them'} now, so ${session.reviewItems.length === 1 ? 'it sticks' : 'they stick'}.</span></p>` : ''}
      </div>
      <div class="bottom">${session.reviewItems.length
        ? `<button class="primary" data-action="review-mistakes">Review Mistakes</button>
           <button class="text-button secondary wide" data-action="done">Not now</button>`
        : '<button class="primary" data-action="done">Continue</button>'}</div>`;
    return;
  }

  if (session.phase === 'review') {
    el.innerHTML = reviewScreen(session);
    return;
  }

  if (session.phase === 'retryDone') {
    el.innerHTML = retryDoneScreen(session);
    return;
  }

  const ex = session.current;
  const entering = lesson.enteredId !== ex.id;
  lesson.enteredId = ex.id;
  const scroller = $('.lesson-body', el);
  const scrollTop = entering ? 0 : scroller?.scrollTop || 0;
  el.innerHTML = `${header}
    <div class="lesson-body"><div class="exercise ${entering ? '' : 'no-anim'}" ${entering ? '' : 'style="animation:none"'}>
      <h2 class="instruction">${instruction(ex)}</h2>${lesson.tipFor === ex.id ? coachTip(ex) : ''}${exerciseBody(ex)}</div></div>
    ${footer(ex)}`;
  $('.lesson-body', el).scrollTop = scrollTop;
}

// MARK: - Learning new words before the exercises

function introPlan(session) {
  const n = session.teach.length;
  if (!n) {
    return `<div class="meta">${icon('clock', { size: 16 })}${session.total} exercises · about 3 minutes</div>`;
  }
  const words = session.teach.filter((c) => !isSentence(c)).length;
  const sentences = n - words;
  const parts = [words && plural(words, 'new word', 'new words'), sentences && plural(sentences, 'sentence', 'sentences')].filter(Boolean);
  return `<ol class="plan">
      <li><span class="step">1</span><span><strong>Learn</strong> ${parts.join(' and ')}: hear them, see what they mean.</span></li>
      <li><span class="step">2</span><span><strong>Practise</strong> them in ${session.total} short exercises.</span></li>
    </ol>`;
}

/** A sentence has its own word order to learn; "de krant" or "dank je wel" is a word. */
const isSentence = (card) => /[.?!]$/.test(card.nl.trim()) || card.nl.split(' ').length > 3;
const ARTICLE = /^(de|het) /i;

function teachScreen(session) {
  const card = session.teachCard;
  const i = session.teachIndex, n = session.teach.length;
  const sentence = isSentence(card);
  const last = i === n - 1;
  const article = !sentence && ARTICLE.test(card.nl) ? card.nl.split(' ')[0].toLowerCase() : null;
  const words = sentence ? tokens(card.nl) : [];
  // Leave out alternatives that only drop the article ("de naam" → "naam"): the article note covers that.
  const also = (card.also || []).filter((a) => ![card.nl, card.nl.replace(ARTICLE, '')].some((x) => normalize(x) === normalize(a)));

  return `<div class="lesson-header">
      <button class="close" data-action="quit" aria-label="Close lesson">${icon('x', { size: 22, stroke: 2.6 })}</button>
      <div class="teach-count" aria-live="polite">Learn · ${i + 1} of ${n}</div>
      <button class="text-button secondary" data-action="skip-teaching">Skip</button>
    </div>
    <div class="dots" aria-hidden="true">${session.teach.map((_, k) => `<i class="${k === i ? 'on' : k < i ? 'done' : ''}"></i>`).join('')}</div>
    <div class="lesson-body"><div class="teach-card" data-swipe>
      <div class="eyebrow">${sentence ? 'New sentence' : 'New word'}</div>
      <div class="teach-nl">
        <button class="speak-btn medium" data-action="say" data-text="${esc(card.nl)}" aria-label="Play audio">${icon('speaker', { size: 26 })}</button>
        <span lang="nl">${esc(card.nl)}</span>
      </div>
      <div class="teach-en">${esc(card.en)}</div>
      ${sentence ? `<div class="teach-section">
          <div class="teach-label">Tap a word to hear it</div>
          <div class="bank">${words.map((w) => `<button class="tile-word" data-action="say" data-text="${esc(w)}" lang="nl">${esc(w)}</button>`).join('')}</div>
        </div>` : `<div class="teach-section"><button class="text-button" data-action="say-slow" data-text="${esc(card.nl)}">${icon('slow', { size: 20 })}Hear it slowly</button></div>`}
      ${article ? `<p class="teach-note">${icon('bulb', { size: 16 })}<span>Learn <strong>${article}</strong> together with the word. Dutch nouns take either <em>de</em> or <em>het</em>, and there's no rule that always works.</span></p>` : ''}
      ${also.length ? `<p class="teach-note">${icon('check', { size: 16 })}<span>Also correct: ${also.map((a) => `<em>${esc(a)}</em>`).join(', ')}</span></p>` : ''}
    </div></div>
    <div class="lesson-footer teach-footer">
      ${i > 0 ? '<button class="text-button secondary" data-action="previous-card">Back</button>' : ''}
      <button class="primary" data-action="next-card">${last ? 'Start Practising' : 'Next'}</button>
    </div>`;
}

// MARK: - Reviewing mistakes after the lesson

function reviewScreen(session) {
  const items = session.reviewItems;
  return `<div class="lesson-header">
      <button class="close" data-action="quit" aria-label="Close">${icon('x', { size: 22, stroke: 2.6 })}</button>
      <div class="teach-count">Review</div>
      <span style="width:44px"></span>
    </div>
    <div class="lesson-body">
      <div class="review-intro">
        <h1>Let’s fix ${items.length === 1 ? 'this one' : `these ${items.length}`}</h1>
        <p>Read the right answer and listen to it. Then try ${items.length === 1 ? 'it' : 'them'} again.</p>
      </div>
      <ol class="review-list">${items.map(reviewItem).join('')}</ol>
    </div>
    <div class="lesson-footer teach-footer">
      <button class="text-button secondary" data-action="done">Done</button>
      <button class="primary" data-action="retry">Try ${items.length === 1 ? 'It' : 'Them'} Again</button>
    </div>`;
}

function reviewItem({ exercise: ex, given, confused }) {
  const say = (text) => `<button class="speak-btn small" data-action="say" data-text="${esc(text)}" aria-label="Play ${esc(text)}">${icon('speaker', { size: 16 })}</button>`;
  if (ex.kind === 'match') {
    const cards = confused?.length ? confused : ex.pairs;
    return `<li class="review-item">
        <div class="eyebrow">Matching pairs · you mixed these up</div>
        ${cards.map((c) => `<div class="pair">${say(c.nl)}<span lang="nl"><strong>${esc(c.nl)}</strong></span><span class="eq">=</span><span>${esc(c.en)}</span></div>`).join('')}
      </li>`;
  }
  let question;
  if (ex.kind === 'choice' || ex.kind === 'build') {
    question = ex.promptIsDutch ? `<div class="q">${say(ex.prompt)}<span lang="nl">${esc(ex.prompt)}</span></div>` : `<div class="q">“${esc(ex.prompt)}”</div>`;
  } else if (ex.kind === 'translate') {
    question = `<div class="q">“${esc(ex.english)}”</div>`;
  } else {
    question = `<div class="q">${say(ex.dutch)}<span>${ex.kind === 'listen' ? 'Listen again' : esc(ex.english)}</span></div>`;
  }
  const right = solution(ex);
  return `<li class="review-item">
      <div class="eyebrow">${instruction(ex)}</div>
      ${question}
      <div class="answer-row wrong">${icon('xCircle', { size: 18 })}<span><small>Your answer</small>${given ? `<s>${esc(given)}</s>` : '<em>(nothing)</em>'}</span></div>
      <div class="answer-row right">${icon('checkCircle', { size: 18 })}<span><small>Correct answer</small>${esc(right)}</span>${solutionIsDutch(ex) ? say(right) : ''}</div>
    </li>`;
}

function retryDoneScreen(session) {
  const left = session.reviewItems.length;
  const all = session.retryCount;
  if (!left) {
    return `<div class="center-screen done">
        <span class="seal">${icon('seal', { size: 100, stroke: 1.6 })}</span>
        <div><h1>All Fixed</h1><div class="cheer">Uitstekend! You got ${all === 1 ? 'it' : `all ${all}`} right this time.</div></div>
        <div class="tiles single"><div class="tile"><span style="color:var(--yellow)">${icon('bolt', { size: 22, fill: true })}</span><div class="value">+${session.fixed * 2}</div><div class="label">XP</div></div></div>
      </div>
      <div class="bottom"><button class="primary" data-action="done">Continue</button></div>`;
  }
  return `<div class="center-screen done">
      <span class="seal retry">${icon('history', { size: 84, stroke: 1.8 })}</span>
      <div><h1>Almost There</h1><div class="cheer">${session.fixed} of ${all} right. ${plural(left, 'question', 'questions')} still to fix.</div></div>
      ${session.fixed ? `<div class="tiles single"><div class="tile"><span style="color:var(--yellow)">${icon('bolt', { size: 22, fill: true })}</span><div class="value">+${session.fixed * 2}</div><div class="label">XP</div></div></div>` : ''}
    </div>
    <div class="bottom">
      <button class="primary" data-action="review-mistakes">Review Again</button>
      <button class="text-button secondary wide" data-action="done">Done for now</button>
    </div>`;
}

const TIPS = {
  choice: 'Pick the answer that means the same. Tap the speaker to hear the Dutch.',
  translate: 'Type it in Dutch. Small typos are forgiven, and accents are optional.',
  build: 'Tap the words in the right order. Tap a word in your answer to send it back.',
  listen: 'Listen and type exactly what you hear. Tap the tortoise to hear it slowly.',
  match: 'Tap a Dutch word, then the English word with the same meaning.',
  speak: 'Tap the speaker to hear the sentence, then tap the microphone and say it out loud.',
};

function coachTip(ex) {
  return `<div class="coach" role="note">${icon('bulb', { size: 18 })}<span><strong>How this works:</strong> ${TIPS[ex.kind]}</span></div>`;
}

function promptCard(text, isDutch) {
  return `<div class="prompt">${isDutch ? `<button class="speak-btn" data-action="say" data-text="${esc(text)}" aria-label="Play audio">${icon('speaker', { size: 20 })}</button>` : ''}
    <span class="t">${isDutch ? esc(text) : `“${esc(text)}”`}</span></div>`;
}

function exerciseBody(ex) {
  const { session } = lesson;
  const locked = session.phase !== 'answering';
  const draft = session.draft;
  switch (ex.kind) {
    case 'choice': {
      const options = ex.options.map((option, i) => {
        let state = '';
        if (locked) state = option === ex.answer ? 'correct' : option === draft.choice ? 'wrong' : '';
        else if (option === draft.choice) state = 'selected';
        const mark = state === 'correct' ? icon('checkCircle', { size: 22 }) : state === 'wrong' ? icon('xCircle', { size: 22 }) : '';
        return `<button class="option ${state}" data-action="choose" data-i="${i}" ${locked ? 'disabled' : ''} aria-pressed="${option === draft.choice}">
          <span class="t">${esc(option)}</span>${mark}</button>`;
      }).join('');
      return `${promptCard(ex.prompt, ex.promptIsDutch)}<div class="options">${options}</div>`;
    }
    case 'translate':
    case 'listen': {
      const top = ex.kind === 'translate' ? promptCard(ex.english, false)
        : `<div class="listen-buttons">
            <button class="speak-btn big" data-action="say" data-text="${esc(ex.dutch)}" aria-label="Play audio">${icon('speaker', { size: 36 })}</button>
            <button class="speak-btn medium" data-action="say-slow" data-text="${esc(ex.dutch)}" aria-label="Play slowly">${icon('slow', { size: 26 })}</button></div>`;
      return `${top}
        <input class="field" id="answer" type="text" placeholder="Type in Dutch" value="${esc(draft.text)}" ${locked ? 'disabled' : ''}
          autocomplete="off" autocorrect="off" autocapitalize="none" spellcheck="false" enterkeyhint="done" lang="nl">
        <p class="note">Accents and capital letters are optional.</p>`;
    }
    case 'build': {
      const builtIds = new Set(draft.built.map((t) => t.id));
      const built = draft.built.map((t) => `<button class="tile-word" data-action="unbuild" data-id="${t.id}" ${locked ? 'disabled' : ''}>${esc(t.text)}</button>`).join('');
      const bank = ex.tiles.map((t) => builtIds.has(t.id)
        ? `<span class="tile-word used" aria-hidden="true">${esc(t.text)}</span>`
        : `<button class="tile-word" data-action="build" data-id="${t.id}" ${locked ? 'disabled' : ''}>${esc(t.text)}</button>`).join('');
      return `${promptCard(ex.prompt, ex.promptIsDutch)}
        <div class="answer-area" aria-label="Your answer">${built}${draft.built.length ? '' : '<span class="hint">Tap the words below</span>'}</div>
        <div class="bank">${bank}</div>`;
    }
    case 'match': {
      const m = lesson.match ||= { dutch: shuffle(ex.pairs), english: shuffle(ex.pairs), selDutch: null, selEnglish: null, matched: new Set(), wrong: null, wrongTaps: 0, confused: new Set() };
      const item = (card, side) => {
        const key = card.nl;
        let state = '';
        if (m.matched.has(key)) state = 'matched';
        else if (m.wrong && m.wrong[side] === key) state = 'wrong';
        else if ((side === 'nl' ? m.selDutch : m.selEnglish) === key) state = 'selected';
        return `<button class="match-item ${state}" data-action="match" data-side="${side}" data-key="${esc(key)}" ${state === 'matched' || locked ? 'disabled' : ''}>${esc(side === 'nl' ? card.nl : card.en)}</button>`;
      };
      return `<div class="match"><div class="col">${m.dutch.map((c) => item(c, 'nl')).join('')}</div>
        <div class="col">${m.english.map((c) => item(c, 'en')).join('')}</div></div>`;
    }
    case 'speak': {
      const rec = lesson.rec;
      const recording = rec.state === 'recording';
      const blocked = rec.state === 'denied';
      const placeholder = {
        unavailable: 'Speech recognition isn’t available right now. Try again, or skip for now.',
        offline: 'Speaking exercises need an internet connection. Try again, or skip for now.',
        denied: 'Allow the microphone for Oefen, and turn on Dictation in Settings › General › Keyboard, to practise speaking.',
      }[rec.state] || (recording ? '…' : 'Tap the microphone and read the sentence aloud.');
      return `${promptCard(ex.dutch, true)}<p class="prompt-sub">${esc(ex.english)}</p>
        <div class="speak-area">
          <button class="mic ${recording ? 'recording' : ''}" data-action="mic" ${locked || blocked ? 'disabled' : ''} aria-label="${recording ? 'Stop recording' : 'Start recording'}">
            <span>${icon(recording ? 'wave' : 'mic', { size: 38, stroke: 2.2 })}</span></button>
          <div class="heard" aria-live="polite">
            ${recording || draft.text ? `<div class="label ${recording ? 'live' : ''}">${recording ? 'Listening…' : 'You said'}</div>` : ''}
            <div class="text ${draft.text ? '' : 'placeholder'}">${esc(draft.text || placeholder)}</div></div>
          <button class="text-button secondary" data-action="skip-speaking" ${locked ? 'disabled' : ''}>Can’t speak now</button>
        </div>`;
    }
  }
  return '';
}

const PRAISE = ['Nice!', 'Goed zo!', 'Great job!', 'Uitstekend!', 'Perfect!', 'Heel goed!'];

function footer(ex) {
  const { session } = lesson;
  if (session.phase === 'feedback') {
    const r = session.result;
    const kind = r.kind;
    const hash = [...ex.id].reduce((a, c) => a + c.charCodeAt(0), 0);
    const title = kind === 'correct' ? PRAISE[hash % PRAISE.length]
      : kind === 'typo' ? (ex.kind === 'speak' ? 'Almost — listen once more' : 'Almost — watch the spelling')
        : 'Not quite';
    const answer = kind === 'typo' ? r.spelling : kind === 'wrong' ? solution(ex) : null;
    const symbol = kind === 'correct' ? 'checkCircle' : kind === 'typo' ? 'alertCircle' : 'xCircle';
    const buttonClass = kind === 'correct' ? 'green' : kind === 'typo' ? 'orange' : 'red';
    return `<div class="feedback ${kind}" role="status">
      <div class="head">${icon(symbol, { size: 26, stroke: 2.4 })}${title}</div>
      ${answer ? `<div class="answer-label">Correct answer</div><div class="answer">${esc(answer)}</div>` : ''}
      <button class="primary ${buttonClass}" data-action="continue">Continue</button></div>`;
  }
  if (ex.kind === 'match') return '';
  return `<div class="lesson-footer"><button class="primary" data-action="check" ${session.canCheck ? '' : 'disabled'}>Check</button></div>`;
}

function updateCheckButton() {
  const button = $('#lesson [data-action="check"]');
  if (button) button.disabled = !lesson.session.canCheck;
}

/** Clears the state of the previous exercise (matching board, microphone). */
function resetExerciseState() {
  stopRecognition();
  lesson.match = null;
  lesson.rec = { state: 'idle', recognizer: null };
  // The first time an exercise type appears, explain how it works.
  const ex = lesson.session.phase === 'answering' ? lesson.session.current : null;
  if (ex && !settings.seenTips.includes(ex.kind)) {
    lesson.tipFor = ex.id;
    settings.seenTips = [...settings.seenTips, ex.kind];
    saveSettings();
  }
}

/** Draws whatever the lesson shows now, after any change of phase or exercise. */
function showPhase() {
  const { session } = lesson;
  resetExerciseState();
  if (session.phase === 'finished') finishLesson();
  if (session.phase === 'retryDone') finishRetry();
  renderLesson();
  if (session.phase === 'answering') exerciseShown();
  if (session.phase === 'teach' && settings.autoSpeak) voice.speak(session.teachCard.nl);
}

/** Called once each time a new exercise appears: reads the Dutch aloud and raises the keyboard. */
function exerciseShown() {
  const ex = lesson.session.current;
  if (!ex) return;
  const audio = dutchAudio(ex);
  if (audio && (ex.kind === 'listen' || settings.autoSpeak)) voice.speak(audio);
  const field = $('#answer');
  if (field) field.focus({ preventScroll: true });
}

function check() {
  const { session } = lesson;
  $('#answer')?.blur();
  stopRecognition();
  const result = session.check();
  if (!result) return;
  answered(result);
  renderLesson();
}

/** Sound, haptic, memory and (after a miss) the correct Dutch read aloud. */
function answered(result) {
  const ex = lesson.session.current;
  const right = isCorrect(result);
  voice.stop(); // a word still being read aloud can drown or block the sound on iPhone
  sfx.play(right ? 'correct' : 'wrong');
  haptic(right ? 'success' : 'error');
  store.recordAnswer(ex.cards, right);
  if (settings.autoSpeak && result.kind !== 'correct' && solutionIsDutch(ex)) {
    const id = ex.id, session = lesson.session;
    setTimeout(() => {
      if (lesson?.session === session && session.current?.id === id && session.phase === 'feedback') voice.speak(solution(ex));
    }, 600);
  }
}

function advance() {
  const { session } = lesson;
  voice.stop();
  session.advance();
  showPhase();
}

/** End of a round of mistakes: 2 XP for each one put right. */
function finishRetry() {
  const { session } = lesson;
  if (session.rewarded === session.retryRound) return;
  session.rewarded = session.retryRound;
  if (session.fixed > 0) store.addXP(session.fixed * 2);
  voice.stop();
  if (!session.reviewItems.length) {
    sfx.play('complete');
    haptic('success');
  } else {
    sfx.play('pair');
    haptic();
  }
}

function finishLesson() {
  if (lesson.didSave) return;
  lesson.didSave = true;
  const { session } = lesson;
  store.recordLesson(session.lesson, session.stars, session.xpEarned);
  voice.stop();
  sfx.play('complete');
  haptic('success');
}

function quit() {
  const s = lesson.session;
  // Once the lesson itself is done (and saved), reviewing mistakes can be left at any time.
  if (s.round === 'lesson' && s.completed > 0 && s.phase !== 'finished') {
    sheet({
      title: 'Quit this lesson?',
      message: 'Your progress in this lesson won’t be saved.',
      actions: [{ label: 'Quit Lesson', destructive: true, handler: closeLesson }],
    });
  } else {
    closeLesson();
  }
}

// Matching pairs
function tapMatch(side, key) {
  const m = lesson.match;
  const card = lesson.session.current.pairs.find((c) => c.nl === key);
  if (!card || m.matched.has(key)) return;
  if (side === 'nl') { m.selDutch = key; if (settings.autoSpeak) voice.speak(card.nl); } else { m.selEnglish = key; }
  haptic();
  if (m.selDutch && m.selEnglish) {
    if (m.selDutch === m.selEnglish) {
      m.matched.add(key);
      m.selDutch = m.selEnglish = null;
      if (m.matched.size === lesson.session.current.pairs.length) {
        const pairs = lesson.session.current.pairs;
        lesson.session.finishMatch(m.wrongTaps, pairs.filter((c) => m.confused.has(c.nl)));
        answered({ kind: 'correct' });
      } else {
        sfx.play('pair');
      }
    } else {
      m.wrongTaps += 1;
      m.wrong = { nl: m.selDutch, en: m.selEnglish };
      m.confused.add(m.selDutch).add(m.selEnglish);
      m.selDutch = m.selEnglish = null;
      sfx.play('pair-wrong');
      haptic('error');
      const session = lesson.session;
      setTimeout(() => {
        if (lesson?.session === session && lesson.match === m) { m.wrong = null; renderLesson(); }
      }, 500);
    }
  }
  renderLesson();
}

// Speaking
function toggleRecognition() {
  const rec = lesson.rec;
  if (rec.state === 'recording') { stopRecognition(); return; }
  if (!navigator.onLine) { rec.state = 'offline'; renderLesson(); return; }
  voice.stop();
  let recognizer;
  try {
    recognizer = new Recognition();
  } catch {
    rec.state = 'unavailable'; renderLesson(); return;
  }
  recognizer.lang = 'nl-NL';
  recognizer.interimResults = true;
  recognizer.continuous = false;
  recognizer.maxAlternatives = 1;
  const session = lesson.session;
  recognizer.onresult = (event) => {
    if (lesson?.session !== session || session.phase !== 'answering') return;
    session.draft.text = [...event.results].map((r) => r[0].transcript).join(' ').trim();
    const heard = $('#lesson .heard');
    if (heard) heard.innerHTML = `<div class="label live">Listening…</div><div class="text">${esc(session.draft.text)}</div>`;
    updateCheckButton();
  };
  recognizer.onerror = (event) => {
    if (lesson?.rec !== rec) return;
    rec.state = event.error === 'not-allowed' || event.error === 'service-not-allowed' ? 'denied'
      : event.error === 'network' ? 'offline'
        : event.error === 'no-speech' || event.error === 'aborted' ? 'idle' : 'unavailable';
  };
  recognizer.onend = () => {
    applyAudioSession(); // the microphone switched the audio session; switch it back
    if (lesson?.rec !== rec) return;
    if (rec.state === 'recording') rec.state = 'idle';
    rec.recognizer = null;
    haptic();
    renderLesson();
  };
  try {
    recognizer.start();
    sfx.stale = true; // after the microphone, iOS may route web audio to the earpiece
    rec.state = 'recording';
    rec.recognizer = recognizer;
    session.draft.text = '';
    haptic();
  } catch {
    rec.state = 'unavailable';
  }
  renderLesson();
}

function stopRecognition() {
  const rec = lesson?.rec;
  if (rec?.recognizer) {
    try { rec.recognizer.stop(); } catch { /* already stopped */ }
  }
}

// MARK: - Events

// iPhone only allows audio to start during a completed tap, so wake it on every tap.
for (const type of ['touchend', 'click']) {
  document.addEventListener(type, () => { if (settings.sounds) sfx.wake(); }, { capture: true, passive: true });
}

document.addEventListener('click', (event) => {
  const target = event.target.closest('[data-action], [data-tab]');
  if (!target || target.disabled) return;

  if (target.dataset.tab) {
    currentTab = target.dataset.tab;
    render();
    haptic();
    return;
  }

  const action = target.dataset.action;
  const session = lesson?.session;
  switch (action) {
    case 'lesson': startLesson(LEVELS.flatMap((l) => l.lessons).find((l) => l.id === target.dataset.id)); break;
    case 'practice': startLesson(store.makePracticeRound(target.dataset.difficulty)); break;
    case 'upnext': {
      const next = nextUp();
      if (next?.kind === 'lesson') startLesson(next.lesson);
      else if (next?.kind === 'practice') startLesson(store.makePracticeRound(next.difficulty));
      break;
    }
    case 'begin': session.begin(); showPhase(); haptic(); break;
    case 'review': session.review(); showPhase(); haptic(); break;
    case 'next-card': voice.stop(); session.nextCard(); showPhase(); haptic(); break;
    case 'previous-card': voice.stop(); session.previousCard(); showPhase(); haptic(); break;
    case 'skip-teaching': voice.stop(); session.skipTeaching(); showPhase(); break;
    case 'review-mistakes': voice.stop(); session.openReview(); showPhase(); haptic(); break;
    case 'retry': voice.stop(); session.startRetry(); showPhase(); haptic(); break;
    case 'show-tips': settings.seenTips = []; saveSettings(); toast('Tips will show again'); break;
    case 'quit': quit(); break;
    case 'done': closeLesson(); break;
    case 'say': voice.speak(target.dataset.text); break;
    case 'say-slow': voice.speak(target.dataset.text, true); break;
    case 'choose': {
      const option = session.current.options[+target.dataset.i];
      session.draft.choice = option;
      if (!session.current.promptIsDutch && settings.autoSpeak) voice.speak(option);
      haptic();
      renderLesson();
      break;
    }
    case 'build': {
      const tile = session.current.tiles.find((t) => t.id === target.dataset.id);
      if (tile && !session.draft.built.includes(tile)) session.draft.built.push(tile);
      if (tile && !session.current.promptIsDutch && settings.autoSpeak) voice.speak(tile.text);
      haptic();
      renderLesson();
      break;
    }
    case 'unbuild':
      session.draft.built = session.draft.built.filter((t) => t.id !== target.dataset.id);
      haptic();
      renderLesson();
      break;
    case 'match': tapMatch(target.dataset.side, target.dataset.key); break;
    case 'mic': toggleRecognition(); break;
    case 'skip-speaking':
      session.skipSpeaking();
      showPhase();
      break;
    case 'check': check(); break;
    case 'continue': advance(); break;
    case 'test-voice': voice.speak('Goedemorgen! Hoe gaat het met je?'); break;
    case 'test-sound': sfx.play('correct'); setTimeout(() => sfx.play('wrong'), 900); break;
    case 'backup': backup(); break;
    case 'restore': $('#restore-file').click(); break;
    case 'reset':
      sheet({
        title: 'Reset all progress?',
        message: 'Your stars, XP, streak and review schedule will be erased. This can’t be undone.',
        actions: [{ label: 'Reset Progress', destructive: true, handler: () => { store.reset(); render(); toast('Progress reset'); } }],
      });
      break;
  }
});

document.addEventListener('input', (event) => {
  const t = event.target;
  if (t.id === 'answer' && lesson) {
    lesson.session.draft.text = t.value;
    updateCheckButton();
  } else if (t.dataset.setting === 'speechRate') {
    settings.speechRate = +t.value;
    saveSettings();
  }
});

document.addEventListener('change', (event) => {
  const t = event.target;
  if (t.id === 'restore-file' && t.files?.[0]) {
    restoreFrom(t.files[0]);
    t.value = '';
    return;
  }
  const key = t.dataset.setting;
  if (!key || key === 'speechRate') return;
  settings[key] = t.type === 'checkbox' ? t.checked : +t.value;
  saveSettings();
  if (key === 'ignoreSilent') {
    applyAudioSession();
    sfx.stale = true; // use a fresh audio context with the new behaviour
    if (settings.sounds) sfx.play('correct');
  }
  haptic();
  render();
});

document.addEventListener('keydown', (event) => {
  if (event.key === 'Enter' && event.target.id === 'answer') {
    event.preventDefault();
    check();
  }
});

// Swipe left or right between the cards when learning new words.
let swipeStart = null;
document.addEventListener('touchstart', (e) => {
  swipeStart = e.target.closest('[data-swipe]') ? { x: e.touches[0].clientX, y: e.touches[0].clientY } : null;
}, { passive: true });
document.addEventListener('touchend', (e) => {
  if (!swipeStart || lesson?.session.phase !== 'teach') return;
  const dx = e.changedTouches[0].clientX - swipeStart.x, dy = e.changedTouches[0].clientY - swipeStart.y;
  swipeStart = null;
  if (Math.abs(dx) < 60 || Math.abs(dx) < Math.abs(dy) * 1.5) return;
  voice.stop();
  if (dx < 0) lesson.session.nextCard(); else lesson.session.previousCard();
  showPhase();
  haptic();
});

// Keep the home screen fresh (streak, daily goal) when coming back to the app.
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && !lesson) render(); });

// MARK: - Start


// Safari draws <input switch> as a real iOS switch; other browsers get a look-alike.
if (!('switch' in HTMLInputElement.prototype)) document.documentElement.classList.add('no-native-switch');

render();

if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) {
  navigator.serviceWorker.register('sw.js').catch(() => {});
}
// Ask Safari to keep this app's data even when the phone runs low on space.
navigator.storage?.persist?.().catch(() => {});
