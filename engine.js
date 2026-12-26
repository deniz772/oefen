// Oefen — lesson logic: exercises, answer checking, spaced repetition, XP and streaks.
// One engine for every language. The language you're learning comes from a language pack
// (lang/dutch.js, lang/filipino.js), switched with useLanguage(). Cards have `t` (the word or
// sentence in that language) and `en` (English).

// MARK: - Course

export const DIFFICULTIES = ['easy', 'medium', 'hard'];

/** `native`: the level's name in the language you're learning. */
export const LEVEL_INFO = {
  easy: { title: 'Beginner', native: '', tint: 'green', icon: 'leaf' },
  medium: { title: 'Intermediate', native: '', tint: 'blue', icon: 'flame' },
  hard: { title: 'Advanced', native: '', tint: 'purple', icon: 'mountain' },
};

/** The active language pack. */
export let LANG = null;
export let LESSONS = [];
export let LEVELS = [];
let CARD_KEYS = new Set();
let KNOWN_WORDS = new Set();
let NUMBER_WORDS = {};

/** Switches the whole engine to another language. */
export function useLanguage(pack) {
  LANG = pack;
  LESSONS = pack.lessons;
  LEVELS = DIFFICULTIES.map((d) => ({ difficulty: d, lessons: LESSONS.filter((l) => l.difficulty === d) }));
  for (const d of DIFFICULTIES) LEVEL_INFO[d].native = pack.levelNames[d];
  NUMBER_WORDS = pack.numberWords;
  const cards = LESSONS.flatMap((l) => [...l.words, ...l.phrases]);
  CARD_KEYS = new Set(cards.map((c) => normalize(c.t)));
  KNOWN_WORDS = new Set([...cards.flatMap((c) => [c.t, ...(c.also || [])]), ...(pack.generatorWords || [])]
    .flatMap((text) => normalize(text, true).split(' ')));
}

export const levelFor = (d) => LEVELS[DIFFICULTIES.indexOf(d)];
export const acceptedTarget = (card) => [card.t, ...(card.also || [])];
/** What you may type: also the Latin spelling (romaji, romanized Korean) where the language has its own script. */
export const typedTarget = (card) => [...acceptedTarget(card), ...(card.accept || [])];

// MARK: - Small helpers

const pick = (list) => list[Math.floor(Math.random() * list.length)];
export const shuffle = (list) => {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};
let idCounter = 0;
const newId = () => `x${Date.now().toString(36)}${(idCounter++).toString(36)}`;

// MARK: - Answer checking

/**
 * Lowercases, removes accents and punctuation, and collapses whitespace. In languages where they
 * join words (Filipino: mag-aral = magaral), hyphens and apostrophes are simply left out.
 */
export function normalize(text, keepSpaces = false) {
  const plain = (LANG?.fold ? LANG.fold(text) : text) // e.g. German ß = ss
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .normalize('NFC') // puts Japanese が back together (か + ゛) and Korean syllables too
    .toLowerCase();
  const words = (LANG?.joinHyphens ? plain.replace(/[-'’‘]/g, '') : plain)
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim();
  // Japanese and Korean: spaces between words are optional.
  return LANG?.joinSpaces && !keepSpaces ? words.replace(/ /g, '') : words;
}

export function levenshtein(a, b) {
  if (!a.length) return b.length;
  if (!b.length) return a.length;
  let prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const cur = [i];
    for (let j = 1; j <= b.length; j++) {
      cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    }
    prev = cur;
  }
  return prev[b.length];
}

/**
 * Filipino needs a stricter typo check than Dutch: one letter or syllable can change the meaning
 * (ng/ang, kumain/kumakain, nagluto/magluto). So there a slip is only forgiven inside a word of
 * four letters or more, one letter at a time, and never when it makes another word the app knows.
 */
function strictSlips(given, target) {
  if (given.replace(/ /g, '') === target.replace(/ /g, '')) return 1; // only a space too many or too few
  const a = given.split(' '), b = target.split(' ');
  if (a.length !== b.length) return null;
  let total = 0;
  for (let i = 0; i < b.length; i++) {
    if (a[i] === b[i]) continue;
    if (b[i].length < 4 || KNOWN_WORDS.has(a[i]) || levenshtein(a[i], b[i]) > 1) return null;
    total += 1;
  }
  return total <= (b.length > 3 ? 2 : 1) ? total : null;
}

/** Dutch: short words must be exact; longer answers allow one or two slips. */
function lenientSlips(given, target) {
  const allowed = target.length < 5 ? 0 : target.length < 16 ? 1 : 2;
  const distance = levenshtein(given, target);
  return distance <= allowed ? distance : null;
}

const slips = (given, target) => (LANG?.strictTypos ? strictSlips : lenientSlips)(given, target);

/** Result: { kind: 'correct' | 'typo' | 'wrong', spelling? } */
export function checkTyped(input, accepted) {
  const given = normalize(input);
  if (!given) return { kind: 'wrong' };
  if (accepted.some((answer) => normalize(answer) === given)) return { kind: 'correct' };
  let closest = null;
  for (const answer of accepted) {
    const n = slips(given, normalize(answer));
    if (n !== null && (!closest || n < closest.n)) closest = { answer, n };
  }
  return closest ? { kind: 'typo', spelling: closest.answer } : { kind: 'wrong' };
}

export const isCorrect = (result) => result.kind !== 'wrong';

// MARK: - Pronunciation

const spokenWords = (text) => normalize(text, true).split(' ').filter(Boolean).map((w) => NUMBER_WORDS[w] || w);

/** Fraction of the target's words that were said, in order. */
export function pronunciationScore(spoken, target) {
  const said = spokenWords(spoken), goal = spokenWords(target);
  if (!goal.length || !said.length) return 0;
  const match = (e, h) => e === h || (e.length >= 5 && levenshtein(e, h) <= 1);
  const t = Array.from({ length: goal.length + 1 }, () => new Array(said.length + 1).fill(0));
  for (let i = 1; i <= goal.length; i++) {
    for (let j = 1; j <= said.length; j++) {
      t[i][j] = match(goal[i - 1], said[j - 1]) ? t[i - 1][j - 1] + 1 : Math.max(t[i - 1][j], t[i][j - 1]);
    }
  }
  return t[goal.length][said.length] / goal.length;
}

/** 85%+ passes; 60–84% on sentences of 4+ words is "almost" (passes, plays the sentence again). */
export function checkSpoken(spoken, target) {
  // Speech recognition sometimes joins or splits words, so compare without spaces too.
  const a = spokenWords(spoken).join(''), b = spokenWords(target).join('');
  const letters = a && b ? 1 - levenshtein(a, b) / Math.max(a.length, b.length) : 0;
  const score = Math.max(pronunciationScore(spoken, target), letters >= 0.9 ? letters : 0);
  if (score >= 0.85) return { kind: 'correct' };
  if (score >= 0.6 && spokenWords(target).length >= 4) return { kind: 'typo', spelling: target };
  return { kind: 'wrong' };
}

// MARK: - Exercises

/** Splits a sentence into word tiles, dropping punctuation at the edges of each word. */
export function tokens(sentence) {
  return sentence
    .split(' ')
    .map((w) => w.replace(/^[.,!?;:"“”¿¡«»。、？！]+|[.,!?;:"“”¿¡«»。、？！]+$/g, ''))
    .filter(Boolean);
}

const MIXES = {
  easy: {
    recognition: ['chooseTarget', 'chooseTarget', 'chooseEnglish', 'chooseEnglish', 'listenWord', 'buildEnglish', 'buildEnglish', 'choosePhraseMeaning'],
    recognitionCount: 6,
    production: ['buildTarget', 'buildTarget', 'typeWord', 'typeWord', 'listenWord'],
    productionCount: 3,
    speakCount: 1,
  },
  medium: {
    recognition: ['chooseTarget', 'chooseEnglish', 'choosePhraseMeaning', 'choosePhraseMeaning', 'listenWord', 'buildEnglish', 'buildEnglish'],
    recognitionCount: 4,
    production: ['buildTarget', 'buildTarget', 'typeWord', 'typePhrase', 'listenPhrase', 'listenPhrase'],
    productionCount: 5,
    speakCount: 1,
  },
  hard: {
    recognition: ['choosePhraseMeaning', 'choosePhraseMeaning', 'chooseEnglish', 'buildEnglish'],
    recognitionCount: 3,
    production: ['buildTarget', 'buildTarget', 'typePhrase', 'typePhrase', 'listenPhrase', 'typeWord'],
    productionCount: 5,
    speakCount: 2,
  },
};

/** A random plan: matching (usually) first, then recognition, then production with speaking mixed in. */
function plan(difficulty, speaking) {
  const mix = MIXES[difficulty];
  const steps = Math.random() < 0.75 ? ['match'] : [];
  for (let i = 0; i < mix.recognitionCount; i++) steps.push(pick(mix.recognition));
  const production = [];
  for (let i = 0; i < mix.productionCount; i++) production.push(pick(mix.production));
  if (speaking) {
    for (let i = 0; i < mix.speakCount; i++) production.splice(Math.floor(Math.random() * (production.length + 1)), 0, 'speak');
  }
  return [...steps, ...production];
}

class Cycler {
  constructor(items) { this.items = items; this.i = 0; }
  next() { return this.items.length ? this.items[this.i++ % this.items.length] : null; }
}

/** Answers that mean the same in this language never appear as rivals ("he eats"/"she eats" in Filipino). */
const meaning = (text) => (LANG?.sameMeaning ? LANG.sameMeaning(normalize(text)) : normalize(text));

/** Three wrong options and the answer. `avoid`: other right answers, which can't be wrong options. */
function choices(answer, pool, avoid = []) {
  const seen = new Set([answer, ...avoid].map(meaning));
  const others = [];
  for (const option of pool) {
    if (!seen.has(meaning(option))) { seen.add(meaning(option)); others.push(option); }
  }
  return shuffle([...shuffle(others.slice(0, 8)).slice(0, 3), answer]);
}

// Extra tiles must be clearly wrong. The language pack lists words that would often be right too:
// little particles you can add freely, and words that the language or English doesn't tell apart.
/** Extra tiles from other sentences; first words are skipped so a capital letter doesn't give them away. */
function distractors(excluding, sentences) {
  const used = new Set(excluding.map((w) => w.toLowerCase()));
  for (const group of LANG.lookalikes || []) if (group.some((w) => used.has(w))) group.forEach((w) => used.add(w));
  const candidates = [...new Set(sentences.flatMap((s) => tokens(s).slice(1)).filter((w) => {
    const word = w.toLowerCase();
    return !used.has(word) && !(LANG.particles || []).includes(word) && !word.includes("'");
  }))];
  return shuffle(candidates).slice(0, new Set(excluding).size <= 3 ? 2 : 3);
}

function uniquePairs(cards, limit) {
  const tt = new Set(), en = new Set(), out = [];
  for (const c of cards) {
    if (out.length >= limit) break;
    const a = c.t.toLowerCase(), b = c.en.toLowerCase();
    if (tt.has(a) || en.has(b)) continue;
    tt.add(a); en.add(b); out.push(c);
  }
  return out;
}

const tilesFor = (words) => shuffle(words.map((text) => ({ id: newId(), text })));

/** Builds a fresh, random set of exercises for a lesson. */
export function makeExercises(lesson, { prioritize = shuffle, speaking = false } = {}) {
  const levelLessons = levelFor(lesson.difficulty).lessons;
  const levelWords = levelLessons.flatMap((l) => l.words);
  const levelPhrases = levelLessons.flatMap((l) => l.phrases);

  const words = new Cycler(prioritize(lesson.words));
  const phrases = new Cycler(prioritize(lesson.phrases));
  const spoken = new Cycler(prioritize(lesson.phrases).filter((c) => tokens(c.t).length <= 9));

  const make = (kind, fields, cards) => ({ id: newId(), kind, ...fields, cards });

  return plan(lesson.difficulty, speaking).map((step) => {
    let card;
    switch (step) {
      case 'match': {
        const pairs = uniquePairs(shuffle(lesson.words), 4);
        return pairs.length >= 3 ? make('match', { pairs }, pairs) : null;
      }
      case 'chooseTarget':
        if (!(card = words.next())) return null;
        return make('choice', { prompt: card.en, promptIsTarget: false, answer: card.t,
          options: choices(card.t, [...lesson.words.map((c) => c.t), ...levelWords.map((c) => c.t)], card.also) }, [card]);
      case 'chooseEnglish':
        if (!(card = words.next())) return null;
        return make('choice', { prompt: card.t, promptIsTarget: true, answer: card.en,
          options: choices(card.en, [...lesson.words.map((c) => c.en), ...levelWords.map((c) => c.en)]) }, [card]);
      case 'choosePhraseMeaning':
        if (!(card = phrases.next())) return null;
        return make('choice', { prompt: card.t, promptIsTarget: true, answer: card.en,
          options: choices(card.en, [...lesson.phrases.map((c) => c.en), ...levelPhrases.map((c) => c.en)]) }, [card]);
      case 'listenWord':
        if (!(card = words.next())) return null;
        return make('listen', { target: card.t }, [card]);
      case 'listenPhrase':
        if (!(card = phrases.next())) return null;
        return make('listen', { target: card.t }, [card]);
      case 'buildEnglish': {
        if (!(card = phrases.next())) return null;
        const answer = tokens(card.en);
        const extra = distractors(answer, levelPhrases.map((c) => c.en));
        return make('build', { prompt: card.t, promptIsTarget: true, tiles: tilesFor([...answer, ...extra]), answers: [answer] }, [card]);
      }
      case 'buildTarget': {
        if (!(card = phrases.next())) return null;
        const answers = acceptedTarget(card).map(tokens);
        const answer = answers[0];
        const extra = distractors(answers.flat(), levelPhrases.map((c) => c.t));
        const key = answer.map((w) => w.toLowerCase()).sort().join(' ');
        const buildable = answers.filter((a) => a.map((w) => w.toLowerCase()).sort().join(' ') === key);
        return make('build', { prompt: card.en, promptIsTarget: false, tiles: tilesFor([...answer, ...extra]), answers: buildable }, [card]);
      }
      case 'typeWord':
        if (!(card = words.next())) return null;
        return make('translate', { english: card.en, accepted: typedTarget(card) }, [card]);
      case 'typePhrase':
        if (!(card = phrases.next())) return null;
        return make('translate', { english: card.en, accepted: typedTarget(card) }, [card]);
      case 'speak':
        if (!(card = spoken.next())) return null;
        return make('speak', { target: card.t, english: card.en }, [card]);
      default:
        return null;
    }
  }).filter(Boolean);
}

export function instruction(ex) {
  switch (ex.kind) {
    case 'choice': return ex.promptIsTarget ? 'What does this mean?' : `Select the ${LANG.name} translation`;
    case 'translate': return `Write this in ${LANG.name}`;
    case 'build': return ex.promptIsTarget ? 'Translate into English' : `Translate into ${LANG.name}`;
    case 'listen': return 'Type what you hear';
    case 'match': return 'Tap the matching pairs';
    case 'speak': return 'Say this sentence';
  }
  return '';
}

/** The answer shown after a wrong attempt. */
export function solution(ex) {
  switch (ex.kind) {
    case 'choice': return ex.answer;
    case 'translate': return ex.accepted[0];
    case 'build': {
      // Show the sentence with its punctuation ("See you tomorrow!"), not just the tiles.
      const card = ex.cards?.[0];
      if (card) return ex.promptIsTarget ? card.en : card.t;
      return (ex.answers[0] || []).join(' ');
    }
    case 'listen': case 'speak': return ex.target;
  }
  return '';
}

/** Text in the language you're learning that can be read aloud for this exercise. */
export function targetAudio(ex) {
  if (ex.kind === 'choice' || ex.kind === 'build') return ex.promptIsTarget ? ex.prompt : null;
  if (ex.kind === 'listen' || ex.kind === 'speak') return ex.target;
  return null;
}

export function solutionIsTarget(ex) {
  if (ex.kind === 'choice' || ex.kind === 'build') return !ex.promptIsTarget;
  return ex.kind === 'translate' || ex.kind === 'listen' || ex.kind === 'speak';
}

/** A fresh copy used when a missed exercise comes back later. */
export function renewed(ex) {
  const copy = { ...ex, id: newId() };
  if (ex.kind === 'choice') copy.options = shuffle(ex.options);
  if (ex.kind === 'build') copy.tiles = tilesFor(ex.tiles.map((t) => t.text));
  return copy;
}

export function isReady(ex, draft) {
  switch (ex.kind) {
    case 'choice': return draft.choice != null;
    case 'speak': return draft.selfRated || draft.text.trim().length > 0;
    case 'translate': case 'listen': return draft.text.trim().length > 0;
    case 'build': return draft.built.length > 0;
  }
  return false;
}

export function evaluate(ex, draft) {
  switch (ex.kind) {
    case 'choice': return { kind: draft.choice === ex.answer ? 'correct' : 'wrong' };
    case 'translate': return checkTyped(draft.text, ex.accepted);
    case 'listen': return checkTyped(draft.text, [ex.target, ...(ex.cards?.[0]?.accept || [])]);
    // Without speech recognition, you compare yourself with the voice and decide.
    case 'speak': return draft.selfRated ? { kind: 'correct' } : checkSpoken(draft.text, ex.target);
    case 'build': {
      const built = normalize(draft.built.map((t) => t.text).join(' '));
      return { kind: ex.answers.some((a) => normalize(a.join(' ')) === built) ? 'correct' : 'wrong' };
    }
    case 'match': return { kind: 'correct' };
  }
  return { kind: 'wrong' };
}

// MARK: - Lesson session

/**
 * Phases: intro → teach (new words and sentences, one card each) → answering ⇄ feedback → finished.
 * After the lesson, wrong answers can be reviewed (review) and tried again in a retry round
 * (answering ⇄ feedback → retryDone), as often as needed until they're all right.
 * `options.teach` holds the cards to teach before the exercises (new ones only).
 */
export class LessonSession {
  constructor(lesson, options = {}) {
    this.lesson = lesson;
    this.queue = makeExercises(lesson, options);
    this.total = Math.max(this.queue.length, 1);
    this.completed = 0;
    this.mistakes = 0;
    this.teach = options.teach || [];
    this.teachIndex = 0;
    this.round = 'lesson';      // 'lesson', then 'retry' for each go at the mistakes
    this.reviewItems = [];      // wrong answers of the current round: { exercise, given, confused? }
    this.retryCount = 0;        // exercises in the current retry round
    this.fixed = 0;             // answered right in the current retry round
    this.phase = this.queue.length ? 'intro' : 'finished';
    this.result = null;
    this.draft = emptyDraft();
  }

  /** Every word and sentence in the lesson, words first — for "Review the words". */
  get allCards() { return [...this.lesson.words, ...this.lesson.phrases]; }
  get teachCard() { return this.phase === 'teach' ? this.teach[this.teachIndex] : null; }

  get current() { return this.queue[0] || null; }
  get progress() { return this.completed / this.total; }
  get canCheck() { return this.phase === 'answering' && !!this.current && isReady(this.current, this.draft); }
  get stars() { return this.mistakes === 0 ? 3 : this.mistakes <= 2 ? 2 : 1; }
  get xpEarned() { return 10 + (this.stars === 3 ? 5 : 0); }
  get accuracy() { return Math.max(0, this.total - this.mistakes) / this.total; }
  get endPhase() { return this.round === 'lesson' ? 'finished' : 'retryDone'; }

  /** From the intro: learn the new cards first, or go straight to the exercises if there are none. */
  begin() {
    this.teachIndex = 0;
    this.phase = this.teach.length ? 'teach' : 'answering';
  }

  /** From the intro: go through every word and sentence again, even known ones. */
  review() {
    this.teach = this.allCards;
    this.teachIndex = 0;
    this.phase = 'teach';
  }

  nextCard() {
    if (this.phase !== 'teach') return;
    if (this.teachIndex < this.teach.length - 1) this.teachIndex += 1;
    else this.phase = 'answering';
  }

  previousCard() {
    if (this.phase === 'teach' && this.teachIndex > 0) this.teachIndex -= 1;
  }

  skipTeaching() {
    if (this.phase === 'teach') this.phase = 'answering';
  }

  check() {
    if (!this.canCheck) return null;
    this.result = evaluate(this.current, this.draft);
    if (isCorrect(this.result)) {
      if (this.round === 'retry') this.fixed += 1;
    } else {
      if (this.round === 'lesson') this.mistakes += 1;
      this.reviewItems.push({ exercise: this.current, given: givenAnswer(this.current, this.draft) });
    }
    this.phase = 'feedback';
    return this.result;
  }

  /** Matching checks itself; any wrong taps count as one mistake. */
  /** `confused`: the cards whose pairs were mixed up, for the review. */
  finishMatch(wrongTaps, confused = []) {
    if (this.phase !== 'answering') return;
    if (wrongTaps > 0) {
      if (this.round === 'lesson') this.mistakes += 1;
      this.reviewItems.push({ exercise: this.current, given: null, confused });
    } else if (this.round === 'retry') {
      this.fixed += 1;
    }
    this.result = { kind: 'correct' };
    this.phase = 'feedback';
  }

  /** "Can't speak now": skips every speaking exercise left in this lesson, without a mistake. */
  skipSpeaking() {
    if (this.phase !== 'answering') return;
    const before = this.queue.length;
    this.queue = this.queue.filter((ex) => ex.kind !== 'speak');
    this.completed = Math.min(this.total, this.completed + (before - this.queue.length));
    this.draft = emptyDraft();
    this.phase = this.queue.length ? 'answering' : this.endPhase;
  }

  advance() {
    if (this.phase !== 'feedback' || !this.queue.length) return;
    this.queue.shift();
    this.completed += 1;
    this.draft = emptyDraft();
    this.result = null;
    this.phase = this.queue.length ? 'answering' : this.endPhase;
  }

  /** Shows the list of wrong answers with the right ones. */
  openReview() {
    if (this.reviewItems.length) this.phase = 'review';
  }

  /** Tries every wrong answer again, as fresh copies. Mistakes in this round can be retried too. */
  startRetry() {
    const items = this.reviewItems;
    if (!items.length) return;
    this.reviewItems = [];
    this.queue = items.map((item) => renewed(item.exercise));
    this.total = this.retryCount = this.queue.length;
    this.completed = 0;
    this.fixed = 0;
    this.round = 'retry';
    this.retryRound = (this.retryRound || 0) + 1;
    this.result = null;
    this.draft = emptyDraft();
    this.phase = 'answering';
  }
}

/** What the learner answered, in words, for the review list. */
export function givenAnswer(ex, draft) {
  switch (ex.kind) {
    case 'choice': return draft.choice;
    case 'build': return draft.built.map((t) => t.text).join(' ');
    default: return draft.text.trim();
  }
}

export const emptyDraft = () => ({ choice: null, text: '', built: [], selfRated: false });

// MARK: - Progress (saved on the phone in localStorage)

// Each language keeps its own progress. Dutch keeps the key it always had, so nothing is lost.
// Every other language gets oefen.progress.<code>.v1.
const STORAGE_KEYS = { nl: 'oefen.progress.v1', tl: 'oefen.progress.tl.v1' };
const storageKey = (code) => STORAGE_KEYS[code] || `oefen.progress.${code}.v1`;
// Filipino progress from Matuto (first called Sanay), if it ran on the same site.
const EARLIER_KEYS = { tl: ['matuto.progress.v1', 'sanay.progress.v1'] };
/** Backup files from Matuto or Sanay can be restored into the Filipino course. */
export const isMatutoBackup = (data) => data?.app === 'Matuto' || data?.app === 'Sanay';
export const isOefenBackup = (data) => data?.app === 'Oefen';
const INTERVALS = [0, 1, 2, 4, 7, 15, 30]; // days until a word comes back, by box
const MASTERED_BOX = 4;
const RECENT_LIMIT = 600;

export const MILESTONES = [3, 7, 14, 30, 50, 100, 200, 365];

/** "2026-12-18" → a local Date at midnight. */
export function parseDay(key) {
  const [y, m, d] = key.split('-').map(Number);
  return new Date(y, m - 1, d);
}

export function dayKey(date = new Date()) {
  const pad = (n) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}
const addDays = (date, days) => { const d = new Date(date); d.setDate(d.getDate() + days); return d; };

const isObject = (v) => typeof v === 'object' && v !== null && !Array.isArray(v);
const count = (v) => (Number.isFinite(v) && v >= 0 ? Math.floor(v) : 0);
const DAY = /^\d{4}-\d{2}-\d{2}$/;

/** Keeps only well-formed values from saved or restored progress. */
function cleanSnapshot(raw) {
  const s = emptySnapshot();
  if (!isObject(raw)) return s;
  const each = (obj, fn) => { if (isObject(obj)) for (const [k, v] of Object.entries(obj)) fn(k, v); };
  each(raw.stars, (id, n) => { if (count(n) > 0) s.stars[id] = Math.min(count(n), 3); });
  each(raw.xp, (device, days) => {
    const clean = {};
    each(days, (day, n) => { if (DAY.test(day) && count(n)) clean[day] = count(n); });
    if (Object.keys(clean).length) s.xp[device] = clean;
  });
  // Very old saves kept one XP list for the whole app.
  each(raw.xpByDay, (day, n) => { if (DAY.test(day) && count(n)) (s.xp.legacy ||= {})[day] = count(n); });
  s.streak = count(raw.streak);
  s.lastPracticeDay = typeof raw.lastPracticeDay === 'string' && DAY.test(raw.lastPracticeDay) ? raw.lastPracticeDay : null;
  each(raw.memory, (key, m) => {
    if (!isObject(m)) return;
    s.memory[key] = {
      box: Math.min(count(m.box), INTERVALS.length - 1),
      dueDay: typeof m.dueDay === 'string' && DAY.test(m.dueDay) ? m.dueDay : '',
      seen: count(m.seen),
      lastSeenTick: count(m.lastSeenTick),
    };
  });
  s.tick = Math.max(count(raw.tick), ...Object.values(s.memory).map((m) => m.lastSeenTick));
  each(raw.practiceRounds, (d, n) => { if (DIFFICULTIES.includes(d) && count(n)) s.practiceRounds[d] = count(n); });
  if (Array.isArray(raw.recentGenerated)) {
    s.recentGenerated = raw.recentGenerated.filter((x) => typeof x === 'string').slice(-RECENT_LIMIT);
  }
  return s;
}

const emptySnapshot = () => ({
  stars: {}, xp: {}, streak: 0, lastPracticeDay: null, memory: {}, tick: 0, practiceRounds: {}, recentGenerated: [],
});

/** Every course's progress, by language code. Streaks and the daily goal count all of them. */
const STORES = new Map();

export class ProgressStore {
  constructor(code) {
    this.code = code;
    this.key = storageKey(code);
    this.snapshot = emptySnapshot();
    try {
      let saved = localStorage.getItem(this.key);
      if (saved === null) {
        const earlier = (EARLIER_KEYS[code] || []).find((k) => localStorage.getItem(k) !== null);
        if (earlier) saved = localStorage.getItem(earlier);
      }
      if (saved) this.snapshot = cleanSnapshot(JSON.parse(saved));
    } catch { /* corrupt save: start fresh */ }
    this.listeners = new Set();
    STORES.set(code, this);
  }

  onChange(fn) { this.listeners.add(fn); }

  save() {
    try { localStorage.setItem(this.key, JSON.stringify(this.snapshot)); } catch { /* storage full */ }
    this.listeners.forEach((fn) => fn());
  }

  /** Whether anything was ever practised in this course. */
  get started() { return Object.keys(this.snapshot.memory).length > 0 || this.courseXP > 0; }

  // Lessons
  stars(lesson) { return this.snapshot.stars[lesson.id] || 0; }
  isCompleted(lesson) { return this.stars(lesson) > 0; }
  completedCount(level) { return level.lessons.filter((l) => this.isCompleted(l)).length; }

  isLevelUnlocked(level, unlockAll) {
    const i = DIFFICULTIES.indexOf(level.difficulty);
    if (unlockAll || i === 0) return true;
    return LEVELS[i - 1].lessons.every((l) => this.isCompleted(l));
  }

  isLessonUnlocked(lesson, unlockAll) {
    if (unlockAll) return true;
    const level = levelFor(lesson.difficulty);
    if (!this.isLevelUnlocked(level, false)) return false;
    const i = level.lessons.indexOf(lesson);
    return i === 0 || this.isCompleted(level.lessons[i - 1]);
  }

  nextLesson(unlockAll) {
    return LESSONS.find((l) => !this.isCompleted(l) && this.isLessonUnlocked(l, unlockAll)) || null;
  }

  // Endless practice
  isPracticeUnlocked(level, unlockAll) { return unlockAll || level.lessons.every((l) => this.isCompleted(l)); }
  practiceRounds(difficulty) { return this.snapshot.practiceRounds[difficulty] || 0; }
  get totalPracticeRounds() { return Object.values(this.snapshot.practiceRounds).reduce((a, b) => a + b, 0); }
  bestPracticeLevel(unlockAll) { return [...LEVELS].reverse().find((l) => this.isPracticeUnlocked(l, unlockAll)) || null; }

  /** New generated sentences plus the words and sentences you're due to review or tend to get wrong. */
  makePracticeRound(difficulty) {
    const round = this.practiceRounds(difficulty) + 1;
    const levelLessons = levelFor(difficulty).lessons;
    const earlier = LESSONS.filter((l) => DIFFICULTIES.indexOf(l.difficulty) < DIFFICULTIES.indexOf(difficulty));
    const levelWords = this.prioritized(levelLessons.flatMap((l) => l.words)).slice(0, 6);
    const earlierWords = this.prioritized(earlier.flatMap((l) => l.words))
      .filter((c) => !levelWords.some((w) => w.t === c.t)).slice(0, 2);
    const review = this.prioritized([...levelLessons, ...earlier].flatMap((l) => l.phrases)).slice(0, 3);
    const fresh = LANG.generateSentences(difficulty, 6, new Set(this.snapshot.recentGenerated));
    this.snapshot.recentGenerated = [...this.snapshot.recentGenerated, ...fresh.map((c) => c.t)].slice(-RECENT_LIMIT);
    this.save();
    return {
      id: `practice.${difficulty}.${round}.${newId()}`,
      title: `Practice Round ${round}`,
      nativeTitle: LANG.practiceTitle(round),
      symbol: 'infinity',
      difficulty,
      tip: "Brand-new sentences, mixed with the words and sentences you're due to review or tend to get wrong.",
      words: [...levelWords, ...earlierWords],
      phrases: [...fresh, ...review],
      practiceRound: round,
    };
  }

  // Spaced repetition
  /** New first, then due (weakest first), then the rest — least recently seen first, with a little shuffle. */
  prioritized(cards) {
    const today = dayKey();
    const priority = (c) => {
      const m = this.snapshot.memory[normalize(c.t)];
      if (!m) return 0;
      const recency = Math.max(Math.min(m.lastSeenTick, this.snapshot.tick) - this.snapshot.tick, -99);
      return (m.dueDay <= today ? 1000 : 10000) + m.box * 100 + recency;
    };
    return shuffle(cards).map((c) => [c, priority(c)]).sort((a, b) => a[1] - b[1]).map((x) => x[0]);
  }

  /**
   * Whether a card should be taught before the exercises: course words and sentences you
   * haven't practised yet, and every generated practice sentence (they're new each round).
   */
  isNew(card) {
    const key = normalize(card.t);
    return !CARD_KEYS.has(key) || !this.snapshot.memory[key];
  }

  recordAnswer(cards, correct) {
    for (const c of cards) {
      const key = normalize(c.t);
      if (!CARD_KEYS.has(key)) continue; // generated sentences aren't tracked
      const m = this.snapshot.memory[key] || { box: 0, dueDay: '', seen: 0, lastSeenTick: 0 };
      m.box = correct ? Math.min(m.box + 1, INTERVALS.length - 1) : 0;
      m.dueDay = dayKey(addDays(new Date(), INTERVALS[m.box]));
      m.seen += 1;
      m.lastSeenTick = ++this.snapshot.tick;
      this.snapshot.memory[key] = m;
    }
    this.save();
  }

  get itemsMastered() { return Object.values(this.snapshot.memory).filter((m) => m.box >= MASTERED_BOX).length; }
  get itemsSeen() { return Object.keys(this.snapshot.memory).length; }
  get itemsDue() { const t = dayKey(); return Object.values(this.snapshot.memory).filter((m) => m.dueDay <= t).length; }

  // XP and streak. XP, the daily goal and streaks add up every course: practising either language counts.
  ownXPOn(day) { return Object.values(this.snapshot.xp).reduce((sum, days) => sum + (days[day] || 0), 0); }
  xpOn(day) { return [...STORES.values()].reduce((sum, store) => sum + store.ownXPOn(day), 0); }
  /** XP earned in this course. */
  get courseXP() { return Object.values(this.snapshot.xp).flatMap((d) => Object.values(d)).reduce((a, b) => a + b, 0); }
  /** XP earned in every course together. */
  get totalXP() { return [...STORES.values()].reduce((sum, store) => sum + store.courseXP, 0); }
  get todayXP() { return this.xpOn(dayKey()); }

  /** Every day with practice in any course (any XP earned), as a Set of "yyyy-mm-dd". */
  get practiceDays() {
    const days = new Set();
    for (const store of STORES.values()) {
      for (const perDevice of Object.values(store.snapshot.xp)) {
        for (const [day, xp] of Object.entries(perDevice)) if (xp > 0) days.add(day);
      }
    }
    return days;
  }

  /** Current streak (ending today, or yesterday if today isn't done yet), longest streak, days practised. */
  get streaks() {
    const days = this.practiceDays;
    let cursor = new Date();
    const practisedToday = days.has(dayKey(cursor));
    if (!practisedToday) cursor = addDays(cursor, -1);
    let current = 0;
    while (days.has(dayKey(cursor))) { current += 1; cursor = addDays(cursor, -1); }
    let longest = 0, run = 0, previous = null;
    for (const day of [...days].sort()) {
      run = previous && dayKey(addDays(parseDay(previous), 1)) === day ? run + 1 : 1;
      longest = Math.max(longest, run);
      previous = day;
    }
    const first = [...days].sort()[0] || null;
    return { current, longest, total: days.size, practisedToday, first };
  }

  get currentStreak() { return this.streaks.current; }
  get practicedToday() { return this.practiceDays.has(dayKey()); }

  /** Monday-to-Sunday of this week: { date, key, done, today, future }. */
  weekDays() {
    const today = new Date();
    const monday = addDays(today, -((today.getDay() + 6) % 7));
    const days = this.practiceDays, todayKey = dayKey(today);
    return Array.from({ length: 7 }, (_, i) => {
      const date = addDays(monday, i), key = dayKey(date);
      return { date, key, done: days.has(key), today: key === todayKey, future: key > todayKey };
    });
  }

  recentXP(days = 7) {
    return Array.from({ length: days }, (_, i) => {
      const date = addDays(new Date(), i - days + 1);
      return { date, xp: this.xpOn(dayKey(date)) };
    });
  }

  recordLesson(lesson, stars, xp) {
    if (lesson.practiceRound) {
      this.snapshot.practiceRounds[lesson.difficulty] = this.practiceRounds(lesson.difficulty) + 1;
    } else {
      this.snapshot.stars[lesson.id] = Math.max(stars, this.stars(lesson));
    }
    this.addXP(xp);
  }

  /** XP for today; also counts as practising today for the streak. */
  addXP(xp) {
    const today = dayKey();
    const device = (this.snapshot.xp.web ||= {});
    device[today] = (device[today] || 0) + xp;
    this.snapshot.streak = this.currentStreak; // kept for older versions of the app
    this.snapshot.lastPracticeDay = today;
    this.save();
  }

  reset() {
    this.snapshot = emptySnapshot();
    this.save();
  }

  /** Replaces this course's progress with progress from a backup file. */
  replaceWith(progress) {
    this.snapshot = cleanSnapshot(progress);
    this.save();
  }
}

// MARK: - Backup file

/**
 * One file with every course. `progress` stays the Dutch progress, so the file still works in
 * older versions of Oefen (they restore Dutch and skip the rest); `courses` has every language.
 */
export function makeBackup(settings, profile) {
  const courses = Object.fromEntries([...STORES].map(([code, store]) => [code, store.snapshot]));
  return { app: 'Oefen', format: 1, exportedAt: new Date().toISOString(), progress: courses.nl, courses, settings, profile };
}

/**
 * Restores progress from an Oefen backup (any version so far) or a Matuto backup (Filipino).
 * Courses that aren't in the file keep their progress. Returns the language codes restored.
 * Anything missing gets its default, and anything damaged is left out instead of breaking the app.
 */
export function restoreBackup(data) {
  const restored = [];
  const put = (code, progress) => {
    const store = STORES.get(code);
    if (store && isObject(progress)) { store.replaceWith(progress); restored.push(code); }
  };
  if (isOefenBackup(data)) {
    const courses = isObject(data.courses) ? data.courses : {};
    put('nl', isObject(courses.nl) ? courses.nl : data.progress);
    for (const code of Object.keys(courses)) if (code !== 'nl') put(code, courses[code]);
  } else if (isMatutoBackup(data)) {
    put('tl', data.progress);
  }
  if (!restored.length) throw new Error('This file isn’t an Oefen backup.');
  return restored;
}
