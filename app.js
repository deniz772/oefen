// Oefen — web app for iPhone (Home Screen). Learn Dutch or Filipino from English; switch in Settings.
import {
  LEVELS, LESSONS, DIFFICULTIES, LEVEL_INFO, levelFor, ProgressStore, LessonSession, instruction, solution, targetAudio,
  solutionIsTarget, isCorrect, dayKey, shuffle, tokens, normalize, MILESTONES, parseDay,
  LANG, useLanguage, makeBackup, restoreBackup, isOefenBackup, isMatutoBackup,
} from './engine.js';
import { LANGUAGES, DEFAULT_LANGUAGE } from './lang/index.js';
import { icon } from './icons.js';
import { AVATAR_OPTIONS, avatarSVG, loadProfile, saveProfile, cleanProfile, randomAvatar } from './profile.js';
import { reminders, saveNotificationState } from './reminders.js';

// MARK: - Settings

const SETTINGS_KEY = 'oefen.settings.v1';
const DEFAULT_SETTINGS = {
  language: DEFAULT_LANGUAGE, // the course you're learning: 'nl' Dutch or 'tl' Filipino
  dailyGoal: 20, autoSpeak: true, speechRate: 0.9, speaking: true, sounds: true, haptics: true, unlockAll: false,
  ignoreSilent: true, // play sounds even when the iPhone's Ring/Silent switch is on silent
  reminder: false,     // daily streak reminder (push notification)
  reminderTime: '19:00',
  seenTips: [], // exercise types whose "how it works" tip has been shown
};
const settings = { ...DEFAULT_SETTINGS, ...readJSON(SETTINGS_KEY) };
const saveSettings = () => {
  try { localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings)); } catch { /* private mode or storage full */ }
};

function readJSON(key) {
  try { return JSON.parse(localStorage.getItem(key) || '{}') || {}; } catch { return {}; }
}

if (!LANGUAGES[settings.language]) settings.language = DEFAULT_LANGUAGE;

// One progress store per language; `store` is the course you're learning now.
const stores = Object.fromEntries(Object.keys(LANGUAGES).map((code) => [code, new ProgressStore(code)]));
let store = stores[settings.language];
useLanguage(LANGUAGES[settings.language]);
document.documentElement.dataset.lang = settings.language;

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
//   switching apps, locking the phone, a call, Siri, the voice or the microphone;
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

// MARK: - Voice (speech synthesis, works offline with the phone's built-in voices)
//
// Each language pack says which voices fit. iPhones have Dutch voices, but no Filipino one, so
// for Filipino Oefen borrows the closest voice: Indonesian, or else Malay. Those languages have
// the same five vowels, the same "ng" sound and are read as they're written, so with a few words
// respelled they come close. The stress can be off, which is why word cards show the stressed syllable.

const voice = {
  voices: [],
  real: null, // a voice for the language you're learning
  near: null, // the closest voice otherwise
  init() {
    if (!('speechSynthesis' in window)) return;
    const load = () => { this.voices = speechSynthesis.getVoices(); this.choose(); };
    load();
    speechSynthesis.addEventListener?.('voiceschanged', load);
  },
  /** Picks the voices for the current language (again after switching languages). */
  choose() {
    const find = (pattern, prefer) => {
      const list = this.voices.filter((v) => pattern.test(v.lang));
      const best = prefer ? list.filter((v) => prefer.test(v.lang)) : [];
      return best.find((v) => v.localService) || best[0] || list.find((v) => v.localService) || list[0] || null;
    };
    this.real = find(LANG.voiceLang, LANG.voicePrefer);
    this.near = null;
    for (const pattern of LANG.nearVoiceLang || []) this.near ||= find(pattern);
  },
  get isReal() { return !!this.real; },

  // Safari on iPhone sometimes swallows a sentence without a sound. The known causes, each handled
  // here: speaking right after cancel() (the new sentence gets cancelled too), the sentence being
  // cleaned up from memory before it plays, a voice object that went stale after iOS reloaded its
  // voice list, and a speech engine left paused after the app was in the background. As a last
  // safety net, a sentence that hasn't started after a moment is tried again.
  utterance: null, // the sentence playing now; kept so the browser doesn't clean it up early
  unlocked: false,

  /** The chosen voice, looked up again in the current list (a stale voice object plays nothing). */
  fresh(chosen) {
    if (!chosen) return null;
    const now = speechSynthesis.getVoices();
    return now.find((v) => v.voiceURI === chosen.voiceURI) || now.find((v) => v.name === chosen.name && v.lang === chosen.lang) || chosen;
  },

  make(text, slow, attempt) {
    const borrowed = !this.real && this.near;
    const u = new SpeechSynthesisUtterance(borrowed && LANG.respell ? LANG.respell(text) : text);
    const chosen = this.real || this.near;
    u.lang = this.real ? LANG.speechLang : chosen ? chosen.lang.replace('_', '-') : (LANG.nearSpeechLang || LANG.speechLang);
    // On the last try, leave the voice to the browser: only the language is set.
    if (chosen && attempt < 2) u.voice = this.fresh(chosen);
    u.rate = settings.speechRate * (slow ? 0.65 : 1);
    u.volume = 1;
    return u;
  },

  speak(text, slow = false, attempt = 0) {
    if (!('speechSynthesis' in window) || !text) return;
    const synth = speechSynthesis;
    const busy = synth.speaking || synth.pending;
    synth.cancel();
    const u = this.make(text, slow, attempt);
    this.utterance = u;
    let started = false;
    const retry = () => {
      if (started || this.utterance !== u || attempt >= 2) return;
      this.speak(text, slow, attempt + 1);
    };
    u.onstart = () => { started = true; };
    u.onerror = (e) => { if (e.error !== 'interrupted' && e.error !== 'canceled') retry(); };
    u.onend = () => { started = true; if (this.utterance === u) this.utterance = null; };
    const go = () => {
      if (this.utterance !== u) return; // another sentence was asked for meanwhile
      synth.resume(); // wakes an engine left paused by the background
      synth.speak(u);
      setTimeout(() => { if (!started && !synth.speaking) retry(); }, 1200);
    };
    // Straight after cancel(), Safari can drop the next sentence: give it a moment when something
    // was playing. Otherwise speak right away, inside the tap, which iPhone likes best.
    if (busy || attempt > 0) setTimeout(go, 120); else go();
  },

  /** On the first tap: an empty, silent sentence, so later ones may play without a tap. */
  unlock() {
    if (this.unlocked || !('speechSynthesis' in window)) return;
    this.unlocked = true;
    if (speechSynthesis.speaking || speechSynthesis.pending) return;
    const u = new SpeechSynthesisUtterance(' ');
    u.volume = 0;
    speechSynthesis.speak(u);
  },

  stop() {
    this.utterance = null;
    if ('speechSynthesis' in window) speechSynthesis.cancel();
  },
};
voice.init();

// MARK: - Speaking exercises
//
// Two ways, with the same screen:
// - 'recognize': the browser writes down what you say and checks it (iPhone dictation knows Dutch;
//   Chrome and Android know Filipino too).
// - 'compare': you record yourself, play it next to the example and judge it. Used for Filipino on
//   iPhone, where speech recognition has no Filipino, and wherever recognition turns out not to work.

const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition;
const isApple = /Apple/.test(navigator.vendor || '');
// Japanese: recognition writes kanji where the course uses kana, so you compare yourself instead.
const defaultSpeakingMode = () => (Recognition && !LANG.compareOnly && (LANG.recognitionOnApple || !isApple) ? 'recognize' : 'compare');
let speakingMode = defaultSpeakingMode();
const speakingEnabled = () => settings.speaking;
const canRecord = () => !!(navigator.mediaDevices?.getUserMedia && window.MediaRecorder);

// MARK: - Language

/** Switches the course: lessons, progress, voice, colours and texts. Streak, goal and profile stay. */
function applyLanguage(code) {
  if (!LANGUAGES[code]) code = DEFAULT_LANGUAGE;
  if (settings.language !== code) { settings.language = code; saveSettings(); }
  useLanguage(LANGUAGES[code]);
  store = stores[code];
  document.documentElement.dataset.lang = code;
  voice.stop();
  voice.choose();
  speakingMode = defaultSpeakingMode();
  render();
}

function chooseLanguage(code) {
  if (code === store.code) return;
  applyLanguage(code);
  haptic();
}

/** "Level 2": the level of the next lesson in that language's course. */
function courseLevel(code) {
  const L = LANGUAGES[code];
  const next = L.lessons.find((l) => !stores[code].isCompleted(l));
  return DIFFICULTIES.indexOf(next ? next.difficulty : DIFFICULTIES[DIFFICULTIES.length - 1]) + 1;
}

/**
 * The language switcher on the Learn tab: a panel that slides in from the left over a dimmed
 * screen. Tap a language to switch, or tap the dimmed part, swipe left or press Escape to close.
 */
function languageDrawer() {
  if (document.querySelector('.drawer-wrap')) return;
  const wrap = document.createElement('div');
  wrap.className = 'drawer-wrap';
  wrap.innerHTML = `
    <div class="drawer" role="dialog" aria-modal="true" aria-labelledby="drawer-title">
      <h2 class="drawer-title" id="drawer-title">Languages</h2>
      <div class="drawer-list">${Object.values(LANGUAGES).map((L) => `
        <button class="drawer-row ${L.code === store.code ? 'current' : ''}" data-code="${L.code}" aria-pressed="${L.code === store.code}">
          <span class="round-flag large" aria-hidden="true">${L.flag}</span>
          <span class="text"><div class="title">${L.name}</div><div class="subtitle">Level ${courseLevel(L.code)}</div></span>
        </button>`).join('')}
      </div>
    </div>
    <button class="drawer-scrim" aria-label="Close"></button>`;
  let closed = false;
  const close = () => {
    if (closed) return;
    closed = true;
    document.removeEventListener('keydown', onKey);
    wrap.classList.remove('open');
    const gone = () => wrap.remove();
    wrap.addEventListener('transitionend', gone, { once: true });
    setTimeout(gone, 400); // in case the animation is off (Reduce Motion)
    $('.flag-btn')?.focus();
  };
  const onKey = (e) => { if (e.key === 'Escape') close(); };
  wrap.addEventListener('click', (e) => {
    const row = e.target.closest('.drawer-row');
    if (row) { chooseLanguage(row.dataset.code); close(); return; }
    if (e.target.closest('.drawer-scrim')) close();
  });
  // Swipe the panel to the left to close it.
  let startX = null;
  wrap.addEventListener('touchstart', (e) => { startX = e.touches[0].clientX; }, { passive: true });
  wrap.addEventListener('touchend', (e) => {
    if (startX !== null && startX - e.changedTouches[0].clientX > 60) close();
    startX = null;
  }, { passive: true });
  document.addEventListener('keydown', onKey);
  document.body.append(wrap);
  requestAnimationFrame(() => requestAnimationFrame(() => wrap.classList.add('open')));
  wrap.querySelector('.drawer-row.current')?.focus({ preventScroll: true });
}

/** "Dutch", or "Dutch and Filipino" once you've practised both. */
const learningNames = () => Object.values(LANGUAGES).filter((L) => L.code === store.code || stores[L.code].started).map((L) => L.name).join(' and ');

/** "Lesson 4 of 15 · 120 XP" or "Not started yet". */
function courseSummary(code) {
  const s = stores[code];
  if (!s.started) return 'Not started yet';
  const done = LANGUAGES[code].lessons.filter((l) => s.isCompleted(l)).length;
  return `${done} of ${LANGUAGES[code].lessons.length} lessons · ${s.courseXP} XP`;
}

// MARK: - Tabs

let currentTab = 'learn';

function render() {
  renderLearn();
  renderProgress();
  renderProfile();
  renderSettings();
  document.querySelectorAll('.tabbar button').forEach((b) => b.setAttribute('aria-selected', String(b.dataset.tab === currentTab)));
  document.querySelectorAll('.page').forEach((p) => { p.hidden = p.id !== currentTab; });
}

function nextUp() {
  const lesson = store.nextLesson(settings.unlockAll);
  if (lesson) return { kind: 'lesson', lesson, title: lesson.title, subtitle: `${LEVEL_INFO[lesson.difficulty].title} · ${lesson.nativeTitle}` };
  const level = store.bestPracticeLevel(settings.unlockAll);
  if (level) {
    const round = store.practiceRounds(level.difficulty) + 1;
    return { kind: 'practice', difficulty: level.difficulty, title: `Practice Round ${round}`, subtitle: `${LEVEL_INFO[level.difficulty].title} · new sentences and review` };
  }
  return null;
}

// MARK: - Profile and streak days

let profile = loadProfile();
if (!profile.joined) {
  profile.joined = store.streaks.first || dayKey();
  saveProfile(profile);
}

function greeting() {
  const hour = new Date().getHours();
  return LANG.greeting(hour);
}

/** The line under the greeting: done today, streak at risk, or start one. */
function streakStatus() {
  const { current, practisedToday } = store.streaks;
  if (practisedToday) return { tone: 'good', text: `You practised today. ${current}-day streak!` };
  if (current > 0) return { tone: 'risk', text: `Practise today to keep your ${current}-day streak.` };
  return { tone: '', text: 'Practise today to start a streak.' };
}

const WEEKDAY = new Intl.DateTimeFormat('en', { weekday: 'narrow' });

function weekRow() {
  return `<div class="week" role="list" aria-label="This week">${store.weekDays().map((d) => `
    <div class="wd ${d.done ? 'done' : ''} ${d.today ? 'today' : ''} ${d.future ? 'future' : ''}" role="listitem"
      aria-label="${d.date.toLocaleDateString('en-GB', { weekday: 'long' })}: ${d.done ? 'practised' : d.future ? 'coming up' : 'not practised'}">
      <span class="dot">${d.done ? icon('flame', { size: 15, fill: true, stroke: 0 }) : ''}</span>
      <small>${WEEKDAY.format(d.date)}</small></div>`).join('')}</div>`;
}

let calendarMonth = (() => { const d = new Date(); return new Date(d.getFullYear(), d.getMonth(), 1); })();

function renderProfile() {
  const s = store.streaks;
  const days = store.practiceDays;
  const todayKey = dayKey();
  const first = new Date(calendarMonth);
  const lead = (first.getDay() + 6) % 7; // Monday first
  const inMonth = new Date(first.getFullYear(), first.getMonth() + 1, 0).getDate();
  const cells = [];
  for (let i = 0; i < lead; i++) cells.push('<span class="cd empty"></span>');
  for (let d = 1; d <= inMonth; d++) {
    const key = dayKey(new Date(first.getFullYear(), first.getMonth(), d));
    const done = days.has(key);
    cells.push(`<span class="cd ${done ? 'done' : ''} ${key === todayKey ? 'today' : ''} ${key > todayKey ? 'future' : ''}"
      aria-label="${d}${done ? ', practised' : ''}">${d}</span>`);
  }
  const now = new Date();
  const atCurrentMonth = first.getFullYear() === now.getFullYear() && first.getMonth() === now.getMonth();
  const joined = profile.joined ? parseDay(profile.joined).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' }) : '';
  const monthName = first.toLocaleDateString('en-GB', { month: 'long', year: 'numeric' });
  const next = MILESTONES.find((m) => m > s.longest);
  const tile = (value, label, name, color, fill = true) => `<div class="tile">
      <span style="color:var(--${color})">${icon(name, { size: 22, fill })}</span>
      <div class="value">${value}</div><div class="label">${label}</div></div>`;

  // This course in numbers
  const lessonsDone = LESSONS.filter((l) => store.isCompleted(l)).length;
  const coursePct = Math.round((lessonsDone / LESSONS.length) * 100);
  const nextLesson = store.nextLesson(settings.unlockAll);
  const level = LEVELS.find((l) => l.difficulty === (nextLesson?.difficulty || DIFFICULTIES[DIFFICULTIES.length - 1]));
  const levelNumber = LEVELS.indexOf(level) + 1;
  const levelPct = Math.round((store.completedCount(level) / level.lessons.length) * 100);
  const reached = MILESTONES.filter((m) => s.longest >= m).length;

  $('#profile').innerHTML = `
    <header class="profile-top">
      <button class="icon-btn" data-action="edit-profile" aria-label="Edit profile">${icon('pencil', { size: 20 })}</button>
      <div class="nav-title">Profile</div>
      <button class="icon-btn" data-tab="settings" aria-label="Settings">${icon('settings', { size: 21 })}</button>
    </header>
    ${profile.name ? '' : `<button class="card setup-card" data-action="edit-profile">
        ${avatarSVG(profile.avatar, { size: 56 })}
        <span><strong>Make Oefen yours</strong><span>Pick a name and design your avatar.</span></span>
        <span class="chevron" aria-hidden="true">›</span></button>`}
    <div class="profile-id">
      <button class="hero-avatar" data-action="poke" aria-label="Your avatar">${avatarSVG(profile.avatar, { size: 76 })}</button>
      <div><h1>${profile.name ? esc(profile.name) : 'Learner'}</h1>
        <p>${LEVEL_INFO[level.difficulty].title}${joined ? ` · since ${joined}` : ''}</p></div>
    </div>
    <nav class="course-tabs" role="tablist" aria-label="Languages">${Object.values(LANGUAGES).map((L) => `
      <button role="tab" data-action="language" data-code="${L.code}" aria-selected="${L.code === store.code}">${L.name}</button>`).join('')}</nav>
    <div class="stat-list">
      <div class="stat"><span class="round-flag" aria-hidden="true">${LANG.flag}</span>
        <span class="text">${coursePct}% of ${LANG.name} completed<div class="progress-track"><i style="width:${coursePct}%"></i></div></span></div>
      <div class="stat"><span class="stat-num" aria-hidden="true">${levelNumber}</span>
        <span class="text">${levelPct}% of Level ${levelNumber} completed<div class="progress-track"><i style="width:${levelPct}%"></i></div></span></div>
      <div class="stat"><span class="stat-icon" style="color:var(--blue)">${icon('book', { size: 22 })}</span>
        <span class="text">${plural(lessonsDone, 'lesson', 'lessons')} completed</span></div>
      <div class="stat"><span class="stat-icon" style="color:var(--yellow)">${icon('medal', { size: 22 })}</span>
        <span class="text">${plural(reached, 'milestone', 'milestones')} reached</span></div>
      <div class="stat"><span class="stat-icon" style="color:var(--green)">${icon('checkCircle', { size: 22 })}</span>
        <span class="text">${plural(store.itemsMastered, 'word', 'words')} mastered</span></div>
    </div>
    <section class="section">
      <div class="card streak-card ${s.practisedToday ? 'kept' : s.current ? 'risk' : ''}">
        <div class="streak-top">
          <span class="big-flame">${icon('flame', { size: 44, fill: true, stroke: 0 })}</span>
          <div><div class="streak-number">${plural(s.current, 'day', 'days')}</div>
            <div class="streak-text">${s.practisedToday ? 'Streak kept today. See you tomorrow!' : s.current ? 'Practise today to keep it going.' : 'Practise today to start a new streak.'}</div></div>
        </div>
        ${weekRow()}
      </div>
    </section>
    <section class="section">
      <div class="tiles">
        ${tile(s.longest, 'Longest streak', 'flame', 'orange')}
        ${tile(s.total, 'Days practised', 'calendar', 'accent', false)}
        ${tile(store.totalXP, 'Total XP', 'bolt', 'yellow')}
      </div>
    </section>
    <section class="section">
      <div class="month-head">
        <h2 class="section-header plain" style="margin:0">${monthName}</h2>
        <span>
          <button class="month-nav" data-action="month" data-step="-1" aria-label="Previous month">‹</button>
          <button class="month-nav" data-action="month" data-step="1" ${atCurrentMonth ? 'disabled' : ''} aria-label="Next month">›</button>
        </span>
      </div>
      <div class="group calendar">
        <div class="cal-grid head">${['M', 'T', 'W', 'T', 'F', 'S', 'S'].map((d) => `<span>${d}</span>`).join('')}</div>
        <div class="cal-grid">${cells.join('')}</div>
      </div>
    </section>
    <section class="section">
      <h2 class="section-header">Streak milestones</h2>
      <div class="group milestones">${MILESTONES.map((m) => `
        <div class="ms ${s.longest >= m ? 'got' : ''}" aria-label="${m}-day streak${s.longest >= m ? ', reached' : ''}">
          <span class="ms-badge">${icon('flame', { size: 22, fill: true, stroke: 0 })}<b>${m}</b></span>
          <small>${m} days</small></div>`).join('')}</div>
      <p class="section-footer">${next ? `Next milestone: a ${next}-day streak. ${next - s.current > 0 && s.current > 0 ? `${plural(next - s.current, 'day', 'days')} to go.` : ''}` : `You reached every milestone. ${LANG.everyMilestone}`}</p>
    </section>`;
}

// MARK: - Profile editor

let editing = null; // a copy of the profile while the editor is open

function openEditor() {
  editing = cleanProfile(profile);
  const el = document.createElement('div');
  el.className = 'lesson editor';
  el.id = 'editor';
  el.setAttribute('role', 'dialog');
  el.setAttribute('aria-label', 'Edit profile');
  document.body.append(el);
  renderEditor(true);
}

function renderEditor(first = false) {
  const el = $('#editor');
  if (!el) return;
  const a = editing.avatar;
  const swatches = (key) => AVATAR_OPTIONS[key].map(([value, hex]) => `
    <button class="swatch ${a[key] === value ? 'on' : ''}" data-action="pick" data-key="${key}" data-value="${value}"
      style="background:${hex}" aria-label="${value}" aria-pressed="${a[key] === value}"></button>`).join('');
  const previews = (key) => AVATAR_OPTIONS[key].map(([value, label]) => `
    <button class="choice ${a[key] === value ? 'on' : ''}" data-action="pick" data-key="${key}" data-value="${value}" aria-pressed="${a[key] === value}">
      ${avatarSVG({ ...a, [key]: value }, { size: 56, still: true, label })}<small>${label}</small></button>`).join('');
  const keepName = $('#profile-name', el)?.value;
  el.innerHTML = `
    <div class="editor-bar">
      <button class="text-button secondary" data-action="editor-cancel">Cancel</button>
      <strong>Edit Profile</strong>
      <button class="text-button" data-action="editor-done">Done</button>
    </div>
    <div class="lesson-body">
      <div class="editor-preview">${avatarSVG(a, { size: 140, mood: first ? 'idle' : 'cheer' })}
        <button class="pill" data-action="shuffle-avatar">${icon('arrows', { size: 16 })}Surprise Me</button></div>
      <label class="field-label" for="profile-name">Name</label>
      <input class="field" id="profile-name" type="text" maxlength="24" placeholder="Your name" autocomplete="given-name"
        value="${esc(keepName ?? editing.name)}" enterkeyhint="done">
      <h3 class="editor-h">Colour</h3><div class="swatches">${swatches('color')}</div>
      <h3 class="editor-h">Background</h3><div class="swatches">${swatches('background')}</div>
      <h3 class="editor-h">Eyes</h3><div class="choices">${previews('eyes')}</div>
      <h3 class="editor-h">Mouth</h3><div class="choices">${previews('mouth')}</div>
      <h3 class="editor-h">Accessory</h3><div class="choices">${previews('accessory')}</div>
    </div>`;
  if (!first) $('.lesson-body', el).scrollTop = editorScroll;
}

let editorScroll = 0;

function closeEditor(save) {
  const el = $('#editor');
  if (save && editing) {
    editing.name = ($('#profile-name', el)?.value || '').trim().slice(0, 24);
    profile = cleanProfile({ ...editing, joined: profile.joined });
    saveProfile(profile);
    syncReminders();
  }
  editing = null;
  render();
  if (!el) return;
  el.classList.add('closing');
  el.addEventListener('animationend', () => el.remove(), { once: true });
  setTimeout(() => el.remove(), 400);
}

// MARK: - Reminders

/** What the reminder server and the notification need to know. */
function reminderState() {
  const s = store.streaks;
  return {
    time: settings.reminderTime,
    lastPracticeDay: s.practisedToday ? dayKey() : null,
    streak: s.current,
    name: profile.name,
    language: LANG.name,       // the notification says "a few minutes of Dutch/Filipino"
    praise: LANG.doneToday,    // "Goed gedaan!" or "Magaling!"
    title: LANG.reminderTitle, // "Tijd om te oefenen!" or "Oras na para magsanay!"
  };
}

/** The server only needs the time and whether you practised; the words stay on the phone. */
const serverState = ({ time, lastPracticeDay, streak }) => ({ time, lastPracticeDay, streak });

/** After practice, a change or opening the app: update the server and the notification text, and clear any badge. */
function syncReminders() {
  const state = reminderState();
  saveNotificationState({ ...state, today: dayKey() });
  if (settings.reminder) reminders.sync(serverState(state));
  // Older versions put a badge on the icon with each reminder; remove any that's left.
  navigator.clearAppBadge?.()?.catch?.(() => {});
}

async function toggleReminder(on) {
  if (!on) {
    settings.reminder = false;
    saveSettings();
    render();
    await reminders.disable().catch(() => {});
    toast('Reminders turned off');
    return;
  }
  try {
    await reminders.enable(serverState(reminderState()));
    settings.reminder = true;
    saveSettings();
    toast(`Reminder set for ${settings.reminderTime}`);
  } catch (error) {
    settings.reminder = false;
    saveSettings();
    toast(error.message === 'denied'
      ? 'Notifications are off for Oefen. Turn them on in Settings › Notifications › Oefen.'
      : `Couldn’t turn on reminders. ${error.message}`);
  }
  render();
}

function reminderFooter() {
  if (!reminders.configured) return 'To get streak reminders, set up your free reminder server first. The README explains how, under “Reminder server”.';
  if (!reminders.supported || !reminders.standalone) return 'Open Oefen from its Home Screen icon to turn on reminders.';
  if (reminders.permission === 'denied') return 'Notifications are off for Oefen. Turn them on in Settings › Notifications › Oefen.';
  return settings.reminder
    ? `Oefen sends a reminder at ${settings.reminderTime} on days you haven’t practised yet. On days you have, it stays quiet.`
    : 'Get a nudge at your chosen time on days you haven’t practised yet, so you don’t lose your streak.';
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
    // Each lesson: a round icon (with a check once done), its stars as "2/3" and a thin bar.
    const rows = level.lessons.map((lesson) => {
      const open = store.isLessonUnlocked(lesson, settings.unlockAll);
      const s = store.stars(lesson);
      return `<button class="topic" data-action="lesson" data-id="${lesson.id}" ${open ? '' : 'disabled'}
          aria-label="${esc(lesson.title)}${open ? `, ${s} of 3 stars` : ', locked'}">
        <span class="topic-icon tint-${open ? info.tint : 'gray'}">${icon(lesson.symbol, { size: 22 })}
          ${s > 0 ? `<span class="done-badge">${icon('check', { size: 11, stroke: 3.4 })}</span>` : ''}</span>
        <span class="text"><div class="title">${esc(lesson.title)}</div><div class="subtitle">${esc(lesson.nativeTitle)}</div></span>
        <span class="topic-count">${open ? `${s}/3` : icon('lock', { size: 16 })}</span>
        <span class="vbar" aria-hidden="true"><i style="height:${(s / 3) * 100}%"></i></span></button>`;
    }).join('');
    const roundsText = rounds === 0 ? 'New sentences every round' : rounds === 1 ? '1 round done' : `${rounds} rounds done`;
    const practice = `<button class="topic" data-action="practice" data-difficulty="${level.difficulty}" ${practiceOpen ? '' : 'disabled'}>
        <span class="topic-icon tint-${practiceOpen ? info.tint : 'gray'}">${icon('infinity', { size: 24 })}</span>
        <span class="text"><div class="title">Endless Practice</div><div class="subtitle">${roundsText}</div></span>
        <span class="topic-count">${practiceOpen ? `<span class="start-link">Round ${rounds + 1}</span>` : icon('lock', { size: 16, label: 'Locked' })}</span></button>`;
    const previous = LEVELS[LEVELS.indexOf(level) - 1];
    const footer = !levelOpen && previous ? `Finish all ${LEVEL_INFO[previous.difficulty].title} lessons to unlock this level.`
      : !practiceOpen ? 'Finish every lesson in this level to unlock endless practice with new sentences.' : '';
    return `<section class="section">
      <div class="topics-head"><h2>${info.title}<span>${info.native}</span></h2><span class="count">${store.completedCount(level)}/${level.lessons.length}</span></div>
      <div class="topics">${rows}${practice}</div>
      ${footer ? `<p class="section-footer">${footer}</p>` : ''}
    </section>`;
  }).join('');

  // "Dutch  Level 1": the level of the next lesson (or the last level once everything is done).
  const nextDifficulty = next?.lesson?.difficulty || next?.difficulty || DIFFICULTIES[DIFFICULTIES.length - 1];
  const levelNumber = DIFFICULTIES.indexOf(nextDifficulty) + 1;

  $('#learn').innerHTML = `
    <header class="navbar">
      <button class="flag-btn" data-action="language-sheet" aria-label="Learning ${LANG.name}. Change language">
        <span class="round-flag small" aria-hidden="true">${LANG.flag}</span>${icon('chevronRight', { size: 14, stroke: 2.4 })}</button>
      <span class="wordmark nav-logo" role="img" aria-label="${LANG.brand}">${LANG.brand}<span class="dot">.</span></span>
      <span class="right left-group">
        <span class="streak ${store.practicedToday ? 'active' : ''}" aria-label="${streak} day streak">${icon('flame', { size: 17, fill: true, stroke: 0 })}${streak}</span>
        <span class="nav-avatar-wrap">
          <button class="nav-avatar" data-tab="profile" aria-label="${profile.name ? 'Your profile' : 'Your profile: pick a name and design your avatar'}">${avatarSVG(profile.avatar, { size: 32, still: true, label: 'Your profile' })}</button>
          ${profile.name ? '' : `<span class="avatar-hint" aria-hidden="true">${icon('arrowUp', { size: 18, stroke: 2.6 })}</span>`}
        </span>
      </span>
    </header>
    <h1 class="course-title">${LANG.name}<span>Level ${levelNumber}</span></h1>
    <section class="section">
      <div class="card">
        <div class="hello">
          <button class="hello-avatar" data-tab="profile" aria-label="Your profile">${avatarSVG(profile.avatar, { size: 52 })}</button>
          <div><div class="hello-title">${greeting()}${profile.name ? `, ${esc(profile.name)}` : ''}!</div>
            <div class="hello-sub ${streakStatus().tone}">${streakStatus().text}</div></div>
        </div>
        ${weekRow()}
        <div class="divider"></div>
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
      <h2 class="section-header">I’m Learning</h2>
      <div class="group lang-select">
        <button class="row with-icon lang-current" data-action="language-menu" aria-expanded="false" aria-controls="lang-options">
          <span class="round-flag" aria-hidden="true">${LANG.flag}</span>
          <span class="text"><div class="title">${LANG.name}</div><div class="subtitle">${courseSummary(store.code)}</div></span>
          <span class="lang-chevron" aria-hidden="true">${icon('chevronDown', { size: 20, stroke: 2.4 })}</span></button>
        <div class="lang-options" id="lang-options" inert><div class="lang-options-inner">${Object.values(LANGUAGES).filter((L) => L.code !== store.code).map((L) => `
          <button class="row with-icon" data-action="language" data-code="${L.code}">
            <span class="round-flag" aria-hidden="true">${L.flag}</span>
            <span class="text"><div class="title">${L.name}</div><div class="subtitle">${courseSummary(L.code)}</div></span></button>`).join('')}
        </div></div>
      </div>
      <p class="section-footer">Each language keeps its own lessons and progress. Your streak, daily goal and profile count them all.</p>
    </section>
    <section class="section">
      <div class="group"><label class="row"><span class="text">Daily Goal</span>
        <select class="picker" data-setting="dailyGoal">${goals.map(([xp, name]) =>
          `<option value="${xp}" ${settings.dailyGoal === xp ? 'selected' : ''}>${name} · ${xp} XP</option>`).join('')}</select></label></div>
      <p class="section-footer">A lesson earns 10 XP, or 15 XP with no mistakes.</p>
    </section>
    <section class="section">
      <div class="group">
        <button class="row with-icon" data-action="edit-profile">${avatarSVG(profile.avatar, { size: 36, still: true })}
          <span class="text"><div class="title">${profile.name ? esc(profile.name) : 'Your Profile'}</div><div class="subtitle">Name and avatar</div></span>
          <span class="lock" aria-hidden="true">›</span></button>
      </div>
    </section>
    <section class="section">
      <h2 class="section-header">Reminders</h2>
      <div class="group">
        <label class="row"><span class="text">Daily Streak Reminder</span>
          <input type="checkbox" class="switch" switch data-setting="reminder" ${settings.reminder ? 'checked' : ''}
            ${reminders.configured && reminders.supported && reminders.standalone ? '' : 'disabled'}></label>
        <label class="row"><span class="text">Time</span>
          <input type="time" class="time-picker" data-setting="reminderTime" value="${settings.reminderTime}"></label>
        ${settings.reminder ? '<button class="row action" data-action="test-reminder">Send Test Notification</button>' : ''}
      </div>
      <p class="section-footer">${reminderFooter()}</p>
    </section>
    <section class="section">
      <h2 class="section-header">Audio</h2>
      <div class="group">
        ${toggleRow(`Read ${LANG.name} Aloud`, 'autoSpeak')}
        <div class="row slider-row"><div>Speaking Speed</div>
          <div class="line">${icon('slow', { size: 20 })}<input type="range" min="0.6" max="1.1" step="0.05" value="${settings.speechRate}" data-setting="speechRate" aria-label="Speaking speed">${icon('bolt', { size: 18 })}</div></div>
        <button class="row action" data-action="test-voice">Test Voice</button>
      </div>
      ${voice.isReal || !('speechSynthesis' in window) ? '' : `<p class="section-footer">${esc(LANG.voiceTip)}</p>`}
    </section>
    <section class="section">
      <h2 class="section-header">Speaking</h2>
      <div class="group">${toggleRow('Speaking Exercises', 'speaking')}</div>
      <p class="section-footer">${speakingMode === 'recognize'
        ? esc(LANG.speakingTip)
        : `Read ${LANG.name} sentences aloud, then play your recording next to the example. Recordings stay on this device and are gone after the exercise.${LANG.recognitionOnApple && Recognition ? ' For automatic feedback, turn on Dictation in Settings › General › Keyboard.' : ''}`}</p>
    </section>
    <section class="section">
      <h2 class="section-header">Feedback</h2>
      <div class="group">${toggleRow('Sound Effects', 'sounds')}
        ${toggleRow('Play in Silent Mode', 'ignoreSilent')}
        <button class="row action" data-action="test-sound">Test Sound Effects</button>
        ${toggleRow('Haptics', 'haptics')}</div>
      <p class="section-footer">${settings.ignoreSilent
        ? 'Sounds and the voice play even when your iPhone is on silent, at media volume (the side buttons). Music from other apps may pause while you practise.'
        : 'Sound effects stay quiet when your iPhone is on silent, and mix with music from other apps.'}</p>
    </section>
    <section class="section">
      <h2 class="section-header">Lessons</h2>
      <div class="group">${toggleRow('Unlock All Lessons', 'unlockAll')}
        <button class="row action" data-action="show-tips">Show Exercise Tips Again</button></div>
      <p class="section-footer">Already know some ${LANG.name}? Skip ahead to any level. Each exercise type explains itself the first time you see it.</p>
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
      <div class="group"><button class="row destructive" data-action="reset">Reset ${LANG.name} Progress</button></div>
    </section>
    <section class="section">
      <div class="group"><div class="row"><span class="text">Version</span><span class="detail">1.0 (web)</span></div></div>
    </section>
    <div class="footer-mark"><span class="wordmark" style="font-size:18px">${LANG.brand}<span class="dot">.</span></span></div>
    <input type="file" id="restore-file" accept=".json,application/json" hidden>`;
}

// MARK: - Backup and restore

async function backup() {
  const name = `Oefen backup ${dayKey()}.json`;
  const json = JSON.stringify(makeBackup(settings, profile));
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
  // Backups from before Filipino was added don't say which language: keep the one you're learning.
  if (!LANGUAGES[saved.language]) settings.language = store.code;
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
      if (!(isOefenBackup(data) || isMatutoBackup(data)) || !data.progress) throw new Error();
      if (data.format > 1) {
        toast(`This backup is from a newer version of ${data.app}. Update the app first.`);
        return;
      }
    } catch {
      toast('That file isn’t an Oefen or Matuto backup.');
      return;
    }
    const when = data.exportedAt ? new Date(data.exportedAt).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' }) : 'an earlier date';
    const matuto = isMatutoBackup(data);
    // Which courses the file has: a Matuto backup is Filipino; older Oefen backups are only Dutch.
    const codes = matuto ? ['tl'] : data.courses && typeof data.courses === 'object' ? Object.keys(data.courses).filter((c) => LANGUAGES[c]) : ['nl'];
    if (!codes.includes('nl') && !matuto) codes.unshift('nl');
    const names = codes.map((c) => LANGUAGES[c].name);
    const kept = Object.keys(LANGUAGES).filter((c) => !codes.includes(c)).map((c) => LANGUAGES[c].name);
    const message = kept.length
      ? `Your ${names.join(' and ')} progress will be replaced with the ${matuto ? 'Matuto ' : ''}backup from ${when}. Your ${kept.join(' and ')} progress stays as it is.`
      : `Your current progress will be replaced with the backup from ${when}.`;
    sheet({
      title: 'Restore this backup?',
      message,
      actions: [{
        label: 'Restore', destructive: true,
        handler: () => {
          let restored;
          try { restored = restoreBackup(data); } catch { toast('That file isn’t an Oefen or Matuto backup.'); return; }
          if (matuto) {
            // Only the Filipino progress comes from Matuto; your settings and profile stay. Switch to it to see it.
            settings.language = 'tl';
            saveSettings();
          } else {
            restoreSettings(data.settings);
            if (data.profile) { profile = cleanProfile(data.profile); if (!profile.joined) profile.joined = store.streaks.first || dayKey(); saveProfile(profile); }
          }
          applyLanguage(settings.language);
          syncReminders();
          toast(restored.length === Object.keys(LANGUAGES).length ? 'Progress restored' : `${restored.map((c) => LANGUAGES[c].name).join(' and ')} progress restored`);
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
  dropRecording();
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
      ${session.round === 'retry' ? '<span class="round-label">Mistakes</span>' : `<span class="lcount">${session.completed}/${session.total}</span>`}
    </div>`;

  if (session.phase === 'intro') {
    const l = session.lesson;
    el.innerHTML = `${header}
      <div class="center-screen intro">
        <span class="badge bg-${tintFor(l.difficulty)}">${icon(l.symbol, { size: 34 })}</span>
        <div><h1>${esc(l.title)}</h1><div class="sub">${esc(l.nativeTitle)}</div></div>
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
    const cheer = session.stars === 3 ? LANG.cheerPerfect : session.stars === 2 ? LANG.cheerGood : 'Lesson complete — keep going!';
    const streak = store.currentStreak;
    el.innerHTML = `
      <div class="center-screen done">
        <div class="done-circle"><span>${icon(session.lesson.symbol, { size: 64 })}</span></div>
        <span class="done-check">${icon('check', { size: 46, stroke: 2.6 })}</span>
        <div><h1>${esc(session.lesson.title)} completed!</h1><div class="cheer">${cheer}</div></div>
        ${stars(session.stars, 40)}
        ${lesson.streakNews ? `<div class="streak-news">${icon('flame', { size: 26, fill: true, stroke: 0 })}
          <span><strong>${lesson.streakNews.streak}-day streak!</strong>${lesson.streakNews.milestone
            ? ` New milestone reached.` : lesson.streakNews.streak === 1 ? ' Come back tomorrow to keep it going.' : ' See you tomorrow.'}</span></div>` : ''}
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

/** A sentence has its own word order to learn; "de krant" or "magandang umaga" is a word. */
const isSentence = (card) => /[.?!。？！]$/.test(card.t.trim()) || card.t.split(' ').length > 3;
/** "sa-LA-mat" → sa·LA·mat with the strong syllable in bold. */
const syllables = (say) => say.split(' ').map((w) => w.split('-').map((x) => (x.length && x === x.toUpperCase() ? `<b>${esc(x)}</b>` : esc(x))).join('·')).join(' ');

function teachScreen(session) {
  const card = session.teachCard;
  const i = session.teachIndex, n = session.teach.length;
  const sentence = isSentence(card);
  const last = i === n - 1;
  const words = sentence ? tokens(card.t) : [];
  // Learn the article with the word (de/het, der/die/das, el/la). Alternatives that only drop it are covered by that note.
  const ARTICLE = LANG.articles?.pattern;
  const article = ARTICLE && !sentence && ARTICLE.test(card.t) ? card.t.split(' ')[0].toLowerCase() : null;
  const plain = article ? card.t.replace(ARTICLE, '') : card.t;
  // A couple of alternatives are enough to show; the exercises accept them all.
  const also = (card.also || []).filter((a) => ![card.t, plain].some((x) => normalize(x) === normalize(a))).slice(0, 3);

  return `<div class="lesson-header">
      <button class="close" data-action="quit" aria-label="Close lesson">${icon('x', { size: 22, stroke: 2.6 })}</button>
      <div class="teach-count" aria-live="polite">Learn · ${i + 1} of ${n}</div>
      <button class="text-button secondary" data-action="skip-teaching">Skip</button>
    </div>
    <div class="dots" aria-hidden="true">${session.teach.map((_, k) => `<i class="${k === i ? 'on' : k < i ? 'done' : ''}"></i>`).join('')}</div>
    <div class="lesson-body"><div class="teach-card" data-swipe>
      <div class="eyebrow">${sentence ? 'New sentence' : 'New word'}</div>
      <div class="teach-t">
        <button class="speak-btn medium" data-action="say" data-text="${esc(card.t)}" aria-label="Play audio">${icon('speaker', { size: 26 })}</button>
        <span lang="${LANG.code}">${esc(card.t)}${card.rom ? `<small class="rom">${esc(card.rom)}</small>` : ''}</span>
      </div>
      ${card.say ? `<div class="teach-say" aria-label="Say: ${esc(card.say)}">${syllables(card.say)}</div>` : ''}
      <div class="teach-en">${esc(card.en)}</div>
      ${sentence ? `<div class="teach-section">
          <div class="teach-label">Tap a word to hear it</div>
          <div class="bank">${words.map((w) => `<button class="tile-word" data-action="say" data-text="${esc(w)}" lang="${LANG.code}">${esc(w)}</button>`).join('')}</div>
        </div>` : `<div class="teach-section"><button class="text-button" data-action="say-slow" data-text="${esc(card.t)}">${icon('slow', { size: 20 })}Hear it slowly</button></div>`}
      ${article ? `<p class="teach-note">${icon('bulb', { size: 16 })}<span>Learn <strong>${article}</strong> together with the word. ${LANG.articles.note}</span></p>` : ''}
      ${card.lit ? `<p class="teach-note">${icon('quote', { size: 16 })}<span>Word for word: “${esc(card.lit)}”</span></p>` : ''}
      ${also.length ? `<p class="teach-note">${icon('check', { size: 16 })}<span>Also correct: ${also.map((a) => `<em>${esc(a.replace(/\.$/, ''))}</em>`).join(', ')}</span></p>` : ''}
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
        ${cards.map((c) => `<div class="pair">${say(c.t)}<span lang="${LANG.code}"><strong>${esc(c.t)}</strong></span><span class="eq">=</span><span>${esc(c.en)}</span></div>`).join('')}
      </li>`;
  }
  let question;
  if (ex.kind === 'choice' || ex.kind === 'build') {
    question = ex.promptIsTarget ? `<div class="q">${say(ex.prompt)}<span lang="${LANG.code}">${esc(ex.prompt)}</span></div>` : `<div class="q">“${esc(ex.prompt)}”</div>`;
  } else if (ex.kind === 'translate') {
    question = `<div class="q">“${esc(ex.english)}”</div>`;
  } else {
    question = `<div class="q">${say(ex.target)}<span>${ex.kind === 'listen' ? 'Listen again' : esc(ex.english)}</span></div>`;
  }
  const right = solution(ex);
  return `<li class="review-item">
      <div class="eyebrow">${instruction(ex)}</div>
      ${question}
      <div class="answer-row wrong">${icon('xCircle', { size: 18 })}<span><small>Your answer</small>${given ? `<s>${esc(given)}</s>` : '<em>(nothing)</em>'}</span></div>
      <div class="answer-row right">${icon('checkCircle', { size: 18 })}<span><small>Correct answer</small>${esc(right)}</span>${solutionIsTarget(ex) ? say(right) : ''}</div>
    </li>`;
}

function retryDoneScreen(session) {
  const left = session.reviewItems.length;
  const all = session.retryCount;
  if (!left) {
    return `<div class="center-screen done">
        <span class="seal">${icon('seal', { size: 100, stroke: 1.6 })}</span>
        <div><h1>All Fixed</h1><div class="cheer">${LANG.allFixed} You got ${all === 1 ? 'it' : `all ${all}`} right this time.</div></div>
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
  choice: 'Pick the answer that means the same. Tap the speaker to hear it read aloud.',
  get translate() { return LANG.translateTip; },
  build: 'Tap the words in the right order. Tap a word in your answer to send it back.',
  listen: 'Listen and type exactly what you hear. Tap the tortoise to hear it slowly.',
  get match() { return `Tap a ${LANG.name} word, then the English word with the same meaning.`; },
  speak: 'Hear the sentence, then tap the microphone and say it out loud.',
};

function coachTip(ex) {
  return `<div class="coach" role="note">${icon('bulb', { size: 18 })}<span><strong>How this works:</strong> ${TIPS[ex.kind]}</span></div>`;
}

/** The Latin spelling under Japanese or Korean text (empty for other languages). */
const romOf = (text) => (LANG.romanize ? LANG.romanize(text) : '');
const romHTML = (text) => { const r = romOf(text); return r ? `<small class="rom" lang="${LANG.code}-Latn">${esc(r)}</small>` : ''; };

/** "in English" (or "in Dutch"): the language the answer is in. */
const inLang = (name) => `<div class="in-lang">in ${name}</div>`;

function promptCard(text, isTarget) {
  const long = text.length > 24;
  return `<div class="prompt ${long ? 'long' : ''}">${isTarget ? `<button class="speak-btn" data-action="say" data-text="${esc(text)}" aria-label="Play audio">${icon('speaker', { size: 20 })}</button>` : ''}
    <span class="t">${isTarget ? `${esc(text)}${romHTML(text)}` : `“${esc(text)}”`}</span></div>`;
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
          <span class="t">${esc(option)}${ex.promptIsTarget ? '' : romHTML(option)}</span>${mark}</button>`;
      }).join('');
      const short = ex.options.every((o) => o.length <= 16);
      return `${promptCard(ex.prompt, ex.promptIsTarget)}${inLang(ex.promptIsTarget ? 'English' : LANG.name)}
        <div class="options ${short ? 'grid' : ''}">${options}</div>`;
    }
    case 'translate':
    case 'listen': {
      const top = ex.kind === 'translate' ? promptCard(ex.english, false)
        : `<div class="listen-buttons">
            <button class="speak-btn big" data-action="say" data-text="${esc(ex.target)}" aria-label="Play audio">${icon('speaker', { size: 36 })}</button>
            <button class="speak-btn medium" data-action="say-slow" data-text="${esc(ex.target)}" aria-label="Play slowly">${icon('slow', { size: 26 })}</button></div>`;
      return `${top}${inLang(LANG.name)}
        <input class="field" id="answer" type="text" placeholder="Type in ${LANG.name}" value="${esc(draft.text)}" ${locked ? 'disabled' : ''}
          autocomplete="off" autocorrect="off" autocapitalize="none" spellcheck="false" enterkeyhint="done" lang="${LANG.code}">
        <p class="note">${LANG.typingNote}</p>`;
    }
    case 'build': {
      const builtIds = new Set(draft.built.map((t) => t.id));
      const built = draft.built.map((t) => `<button class="tile-word" data-action="unbuild" data-id="${t.id}" ${locked ? 'disabled' : ''}>${esc(t.text)}</button>`).join('');
      const bank = ex.tiles.map((t) => builtIds.has(t.id)
        ? `<span class="tile-word used" aria-hidden="true">${esc(t.text)}</span>`
        : `<button class="tile-word" data-action="build" data-id="${t.id}" ${locked ? 'disabled' : ''}>${esc(t.text)}${ex.promptIsTarget ? '' : romHTML(t.text)}</button>`).join('');
      return `${promptCard(ex.prompt, ex.promptIsTarget)}${inLang(ex.promptIsTarget ? 'English' : LANG.name)}
        <div class="answer-area" aria-label="Your answer">${built}${draft.built.length ? '' : '<span class="hint">Tap the words below</span>'}</div>
        <div class="bank">${bank}</div>`;
    }
    case 'match': {
      const m = lesson.match ||= { target: shuffle(ex.pairs), english: shuffle(ex.pairs), selTarget: null, selEnglish: null, matched: new Set(), wrong: null, wrongTaps: 0, confused: new Set() };
      const item = (card, side) => {
        const key = card.t;
        let state = '';
        if (m.matched.has(key)) state = 'matched';
        else if (m.wrong && m.wrong[side] === key) state = 'wrong';
        else if ((side === 't' ? m.selTarget : m.selEnglish) === key) state = 'selected';
        return `<button class="match-item ${state}" data-action="match" data-side="${side}" data-key="${esc(key)}" ${state === 'matched' || locked ? 'disabled' : ''}>${side === 't' ? `${esc(card.t)}${romHTML(card.t)}` : esc(card.en)}</button>`;
      };
      return `<div class="match"><div class="col">${m.target.map((c) => item(c, 't')).join('')}</div>
        <div class="col">${m.english.map((c) => item(c, 'en')).join('')}</div></div>`;
    }
    case 'speak': return speakBody(ex, locked, draft);
  }
  return '';
}

function speakBody(ex, locked, draft) {
  const rec = lesson.rec;
  const recording = rec.state === 'recording';
  const compare = speakingMode === 'compare';
  const hint = {
    unavailable: 'That didn’t work. Try again, or skip for now.',
    offline: 'Speech recognition needs an internet connection. Try again, or skip for now.',
    nomic: 'Oefen can’t use the microphone here. Say the sentence out loud after the voice, then judge it yourself.',
  }[rec.state];
  let heard;
  if (recording) {
    heard = `<div class="label live">Listening…</div><div class="text ${draft.text ? '' : 'placeholder'}">${esc(draft.text || (compare ? 'Tap again when you’re done.' : '…'))}</div>`;
  } else if (rec.url) {
    heard = `<div class="compare">
        <button class="pill" data-action="say" data-text="${esc(ex.target)}">${icon('speaker', { size: 18 })}Example</button>
        <button class="pill" data-action="play-recording">${icon('person', { size: 18 })}You</button></div>
      <div class="text placeholder">Do they sound alike?</div>`;
  } else if (draft.text) {
    heard = `<div class="label">You said</div><div class="text">${esc(draft.text)}</div>`;
  } else {
    heard = `<div class="text placeholder">${hint || 'Tap the microphone and read the sentence aloud.'}</div>`;
  }
  return `${promptCard(ex.target, true)}<p class="prompt-sub">${esc(ex.english)}</p>
    <div class="speak-area">
      ${rec.state === 'nomic' ? '' : `<button class="mic ${recording ? 'recording' : ''}" data-action="mic" ${locked || rec.state === 'starting' ? 'disabled' : ''} aria-label="${recording ? 'Stop recording' : rec.url ? 'Record again' : 'Start recording'}">
        <span>${icon(recording ? 'wave' : 'mic', { size: 38, stroke: 2.2 })}</span></button>`}
      <div class="heard" aria-live="polite">${heard}</div>
      <button class="text-button secondary" data-action="skip-speaking" ${locked ? 'disabled' : ''}>Can’t speak now</button>
    </div>`;
}


function footer(ex) {
  const { session } = lesson;
  if (session.phase === 'feedback') {
    const r = session.result;
    const kind = r.kind;
    const hash = [...ex.id].reduce((a, c) => a + c.charCodeAt(0), 0);
    const title = kind === 'correct' ? LANG.praise[hash % LANG.praise.length]
      : kind === 'typo' ? (ex.kind === 'speak' ? 'Almost — listen once more' : 'Almost — watch the spelling')
        : 'Not quite';
    const answer = kind === 'typo' ? r.spelling : kind === 'wrong' ? solution(ex) : null;
    const symbol = kind === 'correct' ? 'check' : kind === 'typo' ? 'exclaim' : 'x'; // drawn in a round coloured badge
    const buttonClass = kind === 'correct' ? 'green' : kind === 'typo' ? 'orange' : 'red';
    return `<div class="feedback ${kind}" role="status">
      <div class="head">${icon(symbol, { size: 26, stroke: 3 })}${title}</div>
      ${answer ? `<div class="answer-label">Correct answer</div><div class="answer">${esc(answer)}${solutionIsTarget(ex) ? romHTML(answer) : ''}</div>` : ''}
      <button class="primary ${buttonClass}" data-action="continue">Continue</button></div>`;
  }
  if (ex.kind === 'match') return '';
  if (ex.kind === 'speak' && speakingMode === 'compare') {
    const ready = !!lesson.rec.url || lesson.rec.state === 'nomic';
    return `<div class="lesson-footer teach-footer">
      <button class="text-button secondary" data-action="speak-again" ${ready ? '' : 'disabled'}>Not Yet</button>
      <button class="primary" data-action="speak-good" ${ready ? '' : 'disabled'}>Sounds Good</button></div>`;
  }
  return `<div class="lesson-footer"><button class="primary" data-action="check" ${session.canCheck ? '' : 'disabled'}>Check</button></div>`;
}

function updateCheckButton() {
  const button = $('#lesson [data-action="check"]');
  if (button) button.disabled = !lesson.session.canCheck;
}

/** Clears the state of the previous exercise (matching board, microphone). */
function resetExerciseState() {
  stopRecognition();
  dropRecording();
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
  if (session.phase === 'teach' && settings.autoSpeak) voice.speak(session.teachCard.t);
}

/** Called once each time a new exercise appears: reads the sentence aloud and raises the keyboard. */
function exerciseShown() {
  const ex = lesson.session.current;
  if (!ex) return;
  const audio = targetAudio(ex);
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

/** Sound, haptic, memory and (after a miss) the correct answer read aloud. */
function answered(result) {
  const ex = lesson.session.current;
  const right = isCorrect(result);
  voice.stop(); // a word still being read aloud can drown or block the sound on iPhone
  sfx.play(right ? 'correct' : 'wrong');
  haptic(right ? 'success' : 'error');
  store.recordAnswer(ex.cards, right);
  if (settings.autoSpeak && result.kind !== 'correct' && solutionIsTarget(ex)) {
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
  if (session.fixed > 0) { store.addXP(session.fixed * 2); syncReminders(); }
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
  const firstToday = !store.practicedToday;
  store.recordLesson(session.lesson, session.stars, session.xpEarned);
  if (firstToday) {
    const streak = store.currentStreak;
    lesson.streakNews = { streak, milestone: MILESTONES.includes(streak) };
  }
  syncReminders();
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
  const card = lesson.session.current.pairs.find((c) => c.t === key);
  if (!card || m.matched.has(key)) return;
  if (side === 't') { m.selTarget = key; if (settings.autoSpeak) voice.speak(card.t); } else { m.selEnglish = key; }
  haptic();
  if (m.selTarget && m.selEnglish) {
    if (m.selTarget === m.selEnglish) {
      m.matched.add(key);
      m.selTarget = m.selEnglish = null;
      if (m.matched.size === lesson.session.current.pairs.length) {
        const pairs = lesson.session.current.pairs;
        lesson.session.finishMatch(m.wrongTaps, pairs.filter((c) => m.confused.has(c.t)));
        answered({ kind: 'correct' });
      } else {
        sfx.play('pair');
      }
    } else {
      m.wrongTaps += 1;
      m.wrong = { tl: m.selTarget, en: m.selEnglish };
      m.confused.add(m.selTarget).add(m.selEnglish);
      m.selTarget = m.selEnglish = null;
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
function toggleSpeaking() {
  if (lesson.rec.state === 'recording') { stopRecognition(); return; }
  voice.stop();
  if (speakingMode === 'recognize') startRecognition(); else startRecording();
}

/** Speech recognition doesn't work here after all: record and compare instead, from now on. */
function switchToCompare(rec) {
  speakingMode = 'compare';
  if (lesson?.rec !== rec) return;
  rec.recognizer = null;
  rec.state = 'idle';
  lesson.session.draft.text = '';
  renderLesson();
}

function startRecognition() {
  const rec = lesson.rec;
  if (!navigator.onLine) { rec.state = 'offline'; renderLesson(); return; }
  let recognizer;
  try { recognizer = new Recognition(); } catch { switchToCompare(rec); return; }
  recognizer.lang = LANG.recognitionLang;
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
    if (['not-allowed', 'service-not-allowed', 'language-not-supported'].includes(event.error)) rec.failed = true;
    rec.state = event.error === 'network' ? 'offline'
      : event.error === 'no-speech' || event.error === 'aborted' ? 'idle' : 'unavailable';
  };
  recognizer.onend = () => {
    applyAudioSession(); // the microphone switched the audio session; switch it back
    if (lesson?.rec !== rec) return;
    if (rec.failed) { rec.failed = false; switchToCompare(rec); return; }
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
    switchToCompare(rec);
    return;
  }
  renderLesson();
}

/** Records your voice, only in memory, to play it back next to the example. */
async function startRecording() {
  const rec = lesson.rec;
  dropRecording();
  if (!canRecord()) { rec.state = 'nomic'; renderLesson(); return; }
  rec.state = 'starting';
  let stream;
  try {
    // The audio session has to allow recording first, or iPhone records silence.
    if (navigator.audioSession) navigator.audioSession.type = 'play-and-record';
    stream = await navigator.mediaDevices.getUserMedia({ audio: true });
  } catch {
    applyAudioSession();
    if (lesson?.rec === rec) { rec.state = 'nomic'; renderLesson(); }
    return;
  }
  const release = () => {
    stream.getTracks().forEach((t) => t.stop());
    sfx.stale = true; // after the microphone, iOS may route web audio to the earpiece
    applyAudioSession();
  };
  if (lesson?.rec !== rec) { release(); return; } // the exercise was closed while asking
  let recorder;
  try {
    recorder = new MediaRecorder(stream);
  } catch {
    release();
    rec.state = 'nomic';
    renderLesson();
    return;
  }
  const chunks = [];
  recorder.ondataavailable = (e) => { if (e.data.size) chunks.push(e.data); };
  recorder.onstop = () => {
    clearTimeout(rec.limit);
    release();
    if (lesson?.rec !== rec) return;
    rec.recorder = null;
    rec.state = chunks.length ? 'idle' : 'unavailable';
    if (chunks.length) rec.url = URL.createObjectURL(new Blob(chunks, { type: recorder.mimeType || 'audio/mp4' }));
    haptic();
    renderLesson();
  };
  recorder.start();
  rec.recorder = recorder;
  rec.state = 'recording';
  rec.limit = setTimeout(stopRecognition, 15000);
  haptic();
  renderLesson();
}

function playRecording() {
  const rec = lesson.rec;
  if (!rec.url) return;
  voice.stop();
  rec.player?.pause();
  rec.player = new Audio(rec.url);
  rec.player.play().catch(() => toast('Couldn’t play the recording. Try recording again.'));
}

/** Forgets the recording of this exercise. */
function dropRecording() {
  const rec = lesson?.rec;
  if (!rec) return;
  rec.player?.pause();
  if (rec.url) URL.revokeObjectURL(rec.url);
  rec.url = rec.player = null;
}

/** Stops listening or recording. */
function stopRecognition() {
  const rec = lesson?.rec;
  try { rec?.recognizer?.stop(); } catch { /* already stopped */ }
  try { if (rec?.recorder?.state === 'recording') rec.recorder.stop(); } catch { /* already stopped */ }
}

// MARK: - Events

// iPhone only allows audio to start during a completed tap, so wake it on every tap.
for (const type of ['touchend', 'click']) {
  document.addEventListener(type, () => { if (settings.sounds) sfx.wake(); voice.unlock(); }, { capture: true, passive: true });
}

document.addEventListener('click', (event) => {
  // Turning reminders on asks for notification permission, which iPhone only allows during a tap.
  if (event.target.matches?.('input[data-setting="reminder"]')) {
    toggleReminder(event.target.checked);
    return;
  }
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
    case 'edit-profile': openEditor(); haptic(); break;
    case 'editor-cancel': closeEditor(false); break;
    case 'editor-done': closeEditor(true); haptic('success'); break;
    case 'pick':
      editorScroll = $('#editor .lesson-body')?.scrollTop || 0;
      editing.name = $('#profile-name')?.value ?? editing.name;
      editing.avatar = { ...editing.avatar, [target.dataset.key]: target.dataset.value };
      renderEditor();
      haptic();
      break;
    case 'shuffle-avatar':
      editorScroll = $('#editor .lesson-body')?.scrollTop || 0;
      editing.name = $('#profile-name')?.value ?? editing.name;
      editing.avatar = randomAvatar();
      renderEditor();
      haptic();
      break;
    case 'poke': {
      const av = target.querySelector('.avatar');
      av?.classList.remove('tap'); void av?.offsetWidth; av?.classList.add('tap');
      haptic();
      break;
    }
    case 'month':
      calendarMonth = new Date(calendarMonth.getFullYear(), calendarMonth.getMonth() + +target.dataset.step, 1);
      renderProfile();
      haptic();
      break;
    case 'test-reminder':
      reminders.test().then(() => toast('Test sent. It can take a few seconds to arrive.'), (e) => toast(e.message));
      break;
    case 'show-tips': settings.seenTips = []; saveSettings(); toast('Tips will show again'); break;
    case 'quit': quit(); break;
    case 'done': closeLesson(); break;
    case 'say': lesson?.rec.player?.pause(); voice.speak(target.dataset.text); break;
    case 'say-slow': voice.speak(target.dataset.text, true); break;
    case 'choose': {
      const option = session.current.options[+target.dataset.i];
      session.draft.choice = option;
      if (!session.current.promptIsTarget && settings.autoSpeak) voice.speak(option);
      haptic();
      renderLesson();
      break;
    }
    case 'build': {
      const tile = session.current.tiles.find((t) => t.id === target.dataset.id);
      if (tile && !session.draft.built.includes(tile)) session.draft.built.push(tile);
      if (tile && !session.current.promptIsTarget && settings.autoSpeak) voice.speak(tile.text);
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
    case 'mic': toggleSpeaking(); break;
    case 'play-recording': playRecording(); break;
    case 'speak-good': session.draft.selfRated = true; check(); break;
    case 'speak-again': // no mistake: hear it slowly once more and have another go
      dropRecording();
      if (lesson.rec.state !== 'nomic') lesson.rec.state = 'idle';
      renderLesson();
      voice.speak(session.current.target, true);
      haptic();
      break;
    case 'skip-speaking':
      session.skipSpeaking();
      showPhase();
      break;
    case 'check': check(); break;
    case 'continue': advance(); break;
    case 'test-voice': voice.speak(LANG.testPhrase); break;
    case 'language': chooseLanguage(target.dataset.code); break;
    case 'language-sheet': languageDrawer(); break;
    case 'language-menu': {
      const open = target.getAttribute('aria-expanded') !== 'true';
      target.setAttribute('aria-expanded', String(open));
      target.closest('.lang-select').classList.toggle('open', open);
      document.getElementById('lang-options').inert = !open;
      haptic();
      break;
    }
    case 'test-sound': sfx.play('correct'); setTimeout(() => sfx.play('wrong'), 900); break;
    case 'backup': backup(); break;
    case 'restore': $('#restore-file').click(); break;
    case 'reset':
      sheet({
        title: `Reset your ${LANG.name} progress?`,
        message: `Your ${LANG.name} stars, XP and review schedule will be erased, and days you only practised ${LANG.name} no longer count for your streak. Other languages stay as they are. This can’t be undone.`,
        actions: [{ label: `Reset ${LANG.name} Progress`, destructive: true, handler: () => { store.reset(); render(); syncReminders(); toast(`${LANG.name} progress reset`); } }],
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
  if (!key || key === 'speechRate' || key === 'reminder') return; // the reminder switch is handled on click
  if (key === 'reminderTime') {
    if (/^\d{2}:\d{2}$/.test(t.value)) {
      settings.reminderTime = t.value;
      saveSettings();
      syncReminders();
      render();
    }
    return;
  }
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
  if (event.key === 'Enter' && event.target.id === 'profile-name') event.target.blur();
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
document.addEventListener('visibilitychange', () => {
  // Leaving the app can leave Safari's speech engine stuck; a clean stop resets it.
  if (document.visibilityState === 'hidden') { voice.stop(); return; }
  if (document.visibilityState !== 'visible') return;
  if (!lesson && !editing) render();
  syncReminders();
});

// MARK: - Start


// Safari draws <input switch> as a real iOS switch; other browsers get a look-alike.
if (!('switch' in HTMLInputElement.prototype)) document.documentElement.classList.add('no-native-switch');

render();
syncReminders();

if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) {
  navigator.serviceWorker.register('sw.js').catch(() => {});
}
// Ask Safari to keep this app's data even when the phone runs low on space.
navigator.storage?.persist?.().catch(() => {});
