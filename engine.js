// Oefen — lesson logic, ported from the iOS app (Models/ and Services/ProgressStore.swift).
import { LESSONS } from './course.js';

// MARK: - Course

export const DIFFICULTIES = ['easy', 'medium', 'hard'];

export const LEVEL_INFO = {
  easy: { title: 'Beginner', dutch: 'Makkelijk', tint: 'green', icon: 'leaf' },
  medium: { title: 'Intermediate', dutch: 'Gemiddeld', tint: 'blue', icon: 'flame' },
  hard: { title: 'Advanced', dutch: 'Moeilijk', tint: 'purple', icon: 'mountain' },
};

export const LEVELS = DIFFICULTIES.map((d) => ({ difficulty: d, lessons: LESSONS.filter((l) => l.difficulty === d) }));
export const levelFor = (d) => LEVELS[DIFFICULTIES.indexOf(d)];
export const acceptedDutch = (card) => [card.nl, ...(card.also || [])];
export { LESSONS };

const CARD_KEYS = new Set(LESSONS.flatMap((l) => [...l.words, ...l.phrases]).map((c) => normalize(c.nl)));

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
const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
let idCounter = 0;
const newId = () => `x${Date.now().toString(36)}${(idCounter++).toString(36)}`;

// MARK: - Answer checking

/** Lowercases, removes accents and punctuation, and collapses whitespace. */
export function normalize(text) {
  return text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim();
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

/** Short words must be exact; longer answers allow one or two slips. */
const allowedTypos = (length) => (length < 5 ? 0 : length < 16 ? 1 : 2);

/** Result: { kind: 'correct' | 'typo' | 'wrong', spelling? } */
export function checkTyped(input, accepted) {
  const given = normalize(input);
  if (!given) return { kind: 'wrong' };
  let closest = null;
  for (const answer of accepted) {
    const target = normalize(answer);
    if (given === target) return { kind: 'correct' };
    const distance = levenshtein(given, target);
    if (!closest || distance < closest.distance) closest = { answer, distance };
  }
  if (closest && closest.distance <= allowedTypos(normalize(closest.answer).length)) {
    return { kind: 'typo', spelling: closest.answer };
  }
  return { kind: 'wrong' };
}

export const isCorrect = (result) => result.kind !== 'wrong';

// MARK: - Pronunciation

const NUMBER_WORDS = { 0: 'nul', 1: 'een', 2: 'twee', 3: 'drie', 4: 'vier', 5: 'vijf', 6: 'zes', 7: 'zeven', 8: 'acht', 9: 'negen', 10: 'tien' };
const spokenWords = (text) => normalize(text).split(' ').filter(Boolean).map((w) => NUMBER_WORDS[w] || w);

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
  const score = pronunciationScore(spoken, target);
  if (score >= 0.85) return { kind: 'correct' };
  if (score >= 0.6 && spokenWords(target).length >= 4) return { kind: 'typo', spelling: target };
  return { kind: 'wrong' };
}

// MARK: - Exercises

/** Splits a sentence into word tiles, dropping punctuation at the edges of each word. */
export function tokens(sentence) {
  return sentence
    .split(' ')
    .map((w) => w.replace(/^[.,!?;:"“”]+|[.,!?;:"“”]+$/g, ''))
    .filter(Boolean);
}

const MIXES = {
  easy: {
    recognition: ['chooseDutch', 'chooseDutch', 'chooseEnglish', 'chooseEnglish', 'listenWord', 'buildEnglish', 'buildEnglish', 'choosePhraseMeaning'],
    recognitionCount: 6,
    production: ['buildDutch', 'buildDutch', 'typeWord', 'typeWord', 'listenWord'],
    productionCount: 3,
    speakCount: 1,
  },
  medium: {
    recognition: ['chooseDutch', 'chooseEnglish', 'choosePhraseMeaning', 'choosePhraseMeaning', 'listenWord', 'buildEnglish', 'buildEnglish'],
    recognitionCount: 4,
    production: ['buildDutch', 'buildDutch', 'typeWord', 'typePhrase', 'listenPhrase', 'listenPhrase'],
    productionCount: 5,
    speakCount: 1,
  },
  hard: {
    recognition: ['choosePhraseMeaning', 'choosePhraseMeaning', 'chooseEnglish', 'buildEnglish'],
    recognitionCount: 3,
    production: ['buildDutch', 'buildDutch', 'typePhrase', 'typePhrase', 'listenPhrase', 'typeWord'],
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

function choices(answer, pool) {
  const seen = new Set([answer.toLowerCase()]);
  const others = [];
  for (const option of pool) {
    if (!seen.has(option.toLowerCase())) { seen.add(option.toLowerCase()); others.push(option); }
  }
  return shuffle([...shuffle(others.slice(0, 8)).slice(0, 3), answer]);
}

/** Extra tiles from other sentences; first words are skipped so a capital letter doesn't give them away. */
function distractors(excluding, sentences) {
  const used = new Set(excluding.map((w) => w.toLowerCase()));
  const candidates = [...new Set(sentences.flatMap((s) => tokens(s).slice(1)).filter((w) => !used.has(w.toLowerCase())))];
  return shuffle(candidates).slice(0, excluding.length <= 3 ? 2 : 3);
}

function uniquePairs(cards, limit) {
  const nl = new Set(), en = new Set(), out = [];
  for (const c of cards) {
    if (out.length >= limit) break;
    const a = c.nl.toLowerCase(), b = c.en.toLowerCase();
    if (nl.has(a) || en.has(b)) continue;
    nl.add(a); en.add(b); out.push(c);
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
  const spoken = new Cycler(prioritize(lesson.phrases).filter((c) => tokens(c.nl).length <= 9));

  const make = (kind, fields, cards) => ({ id: newId(), kind, ...fields, cards });

  return plan(lesson.difficulty, speaking).map((step) => {
    let card;
    switch (step) {
      case 'match': {
        const pairs = uniquePairs(shuffle(lesson.words), 4);
        return pairs.length >= 3 ? make('match', { pairs }, pairs) : null;
      }
      case 'chooseDutch':
        if (!(card = words.next())) return null;
        return make('choice', { prompt: card.en, promptIsDutch: false, answer: card.nl,
          options: choices(card.nl, [...lesson.words.map((c) => c.nl), ...levelWords.map((c) => c.nl)]) }, [card]);
      case 'chooseEnglish':
        if (!(card = words.next())) return null;
        return make('choice', { prompt: card.nl, promptIsDutch: true, answer: card.en,
          options: choices(card.en, [...lesson.words.map((c) => c.en), ...levelWords.map((c) => c.en)]) }, [card]);
      case 'choosePhraseMeaning':
        if (!(card = phrases.next())) return null;
        return make('choice', { prompt: card.nl, promptIsDutch: true, answer: card.en,
          options: choices(card.en, [...lesson.phrases.map((c) => c.en), ...levelPhrases.map((c) => c.en)]) }, [card]);
      case 'listenWord':
        if (!(card = words.next())) return null;
        return make('listen', { dutch: card.nl }, [card]);
      case 'listenPhrase':
        if (!(card = phrases.next())) return null;
        return make('listen', { dutch: card.nl }, [card]);
      case 'buildEnglish': {
        if (!(card = phrases.next())) return null;
        const answer = tokens(card.en);
        const extra = distractors(answer, levelPhrases.map((c) => c.en));
        return make('build', { prompt: card.nl, promptIsDutch: true, tiles: tilesFor([...answer, ...extra]), answers: [answer] }, [card]);
      }
      case 'buildDutch': {
        if (!(card = phrases.next())) return null;
        const answers = acceptedDutch(card).map(tokens);
        const answer = answers[0];
        const extra = distractors(answers.flat(), levelPhrases.map((c) => c.nl));
        const key = answer.map((w) => w.toLowerCase()).sort().join(' ');
        const buildable = answers.filter((a) => a.map((w) => w.toLowerCase()).sort().join(' ') === key);
        return make('build', { prompt: card.en, promptIsDutch: false, tiles: tilesFor([...answer, ...extra]), answers: buildable }, [card]);
      }
      case 'typeWord':
        if (!(card = words.next())) return null;
        return make('translate', { english: card.en, accepted: acceptedDutch(card) }, [card]);
      case 'typePhrase':
        if (!(card = phrases.next())) return null;
        return make('translate', { english: card.en, accepted: acceptedDutch(card) }, [card]);
      case 'speak':
        if (!(card = spoken.next())) return null;
        return make('speak', { dutch: card.nl, english: card.en }, [card]);
      default:
        return null;
    }
  }).filter(Boolean);
}

export function instruction(ex) {
  switch (ex.kind) {
    case 'choice': return ex.promptIsDutch ? 'What does this mean?' : 'Select the Dutch translation';
    case 'translate': return 'Write this in Dutch';
    case 'build': return ex.promptIsDutch ? 'Translate into English' : 'Translate into Dutch';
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
      if (card) return ex.promptIsDutch ? card.en : card.nl;
      return (ex.answers[0] || []).join(' ');
    }
    case 'listen': case 'speak': return ex.dutch;
  }
  return '';
}

/** Dutch text that can be read aloud for this exercise. */
export function dutchAudio(ex) {
  if (ex.kind === 'choice' || ex.kind === 'build') return ex.promptIsDutch ? ex.prompt : null;
  if (ex.kind === 'listen' || ex.kind === 'speak') return ex.dutch;
  return null;
}

export function solutionIsDutch(ex) {
  if (ex.kind === 'choice' || ex.kind === 'build') return !ex.promptIsDutch;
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
    case 'translate': case 'listen': case 'speak': return draft.text.trim().length > 0;
    case 'build': return draft.built.length > 0;
  }
  return false;
}

export function evaluate(ex, draft) {
  switch (ex.kind) {
    case 'choice': return { kind: draft.choice === ex.answer ? 'correct' : 'wrong' };
    case 'translate': return checkTyped(draft.text, ex.accepted);
    case 'listen': return checkTyped(draft.text, [ex.dutch]);
    case 'speak': return checkSpoken(draft.text, ex.dutch);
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

export const emptyDraft = () => ({ choice: null, text: '', built: [] });

// MARK: - Sentence generator (endless practice)
// Same word banks and grammar patterns as SentenceGenerator.swift.

const SUBJECTS = [
  { nl: 'ik', en: 'I', p: 'first' },
  { nl: 'jij', en: 'you', p: 'second', short: 'je' },
  { nl: 'hij', en: 'he', p: 'third' },
  { nl: 'zij', en: 'she', p: 'third', short: 'ze' },
  { nl: 'Sam', en: 'Sam', p: 'third' },
  { nl: 'Emma', en: 'Emma', p: 'third' },
  { nl: 'mijn broer', en: 'my brother', p: 'third' },
  { nl: 'wij', en: 'we', p: 'plural', short: 'we' },
  { nl: 'zij', en: 'they', p: 'plural', short: 'ze' },
  { nl: 'mijn ouders', en: 'my parents', p: 'plural' },
];

const verb = (ik, jij, hij, plural, base, third, past, participle, objects, askable = true) =>
  ({ ik, jij, hij, plural, base, third, past, participle, objects, askable });

const VERBS = [
  verb('drink', 'drinkt', 'drinkt', 'drinken', 'drink', 'drinks', 'drank', 'gedronken', ['drink']),
  verb('eet', 'eet', 'eet', 'eten', 'eat', 'eats', 'ate', 'gegeten', ['food']),
  verb('koop', 'koopt', 'koopt', 'kopen', 'buy', 'buys', 'bought', 'gekocht', ['item', 'food', 'drink']),
  verb('zie', 'ziet', 'ziet', 'zien', 'see', 'sees', 'saw', 'gezien', ['sight'], false),
  verb('heb', 'hebt', 'heeft', 'hebben', 'have', 'has', 'had', null, ['item'], false),
  verb('wil', 'wilt', 'wil', 'willen', 'want', 'wants', 'wanted', null, ['drink', 'food', 'item']),
  verb('lees', 'leest', 'leest', 'lezen', 'read', 'reads', 'read', 'gelezen', ['readable']),
  verb('zoek', 'zoekt', 'zoekt', 'zoeken', 'look for', 'looks for', 'looked for', 'gezocht', ['findable']),
  verb('maak', 'maakt', 'maakt', 'maken', 'make', 'makes', 'made', 'gemaakt', ['makeable']),
  verb('neem', 'neemt', 'neemt', 'nemen', 'take', 'takes', 'took', 'genomen', ['transport'], false),
];
const HEBBEN = VERBS[4];
const ZIJN = verb('ben', 'bent', 'is', 'zijn', 'be', 'is', 'was', 'geweest', []);

const nlForm = (v, p) => (p === 'first' ? v.ik : p === 'second' ? v.jij : p === 'third' ? v.hij : v.plural);
/** Verb before the subject: jij loses the -t ("drink jij?", "heb jij?"). */
const inverted = (v, p) => (p === 'second' ? v.ik : nlForm(v, p));
const enForm = (v, p) => (p === 'third' ? v.third : v.base);
const subjectNl = (s, short) => (short && s.short ? s.short : s.nl);

const thing = (nl, en, kinds) => ({ nl, en, kinds });
const THINGS = [
  thing('koffie', 'coffee', ['drink']), thing('thee', 'tea', ['drink']), thing('water', 'water', ['drink']),
  thing('melk', 'milk', ['drink']), thing('sinaasappelsap', 'orange juice', ['drink']), thing('een biertje', 'a beer', ['drink']),
  thing('een appel', 'an apple', ['food']), thing('een banaan', 'a banana', ['food']), thing('brood', 'bread', ['food']),
  thing('kaas', 'cheese', ['food']), thing('soep', 'soup', ['food', 'makeable']), thing('een broodje', 'a sandwich', ['food', 'makeable']),
  thing('pannenkoeken', 'pancakes', ['food', 'makeable']), thing('stroopwafels', 'stroopwafels', ['food']),
  thing('een taart', 'a cake', ['food', 'makeable']), thing('een boek', 'a book', ['item', 'readable']),
  thing('een fiets', 'a bike', ['item']), thing('een kaartje', 'a ticket', ['item']), thing('nieuwe schoenen', 'new shoes', ['item']),
  thing('een cadeau', 'a present', ['item']), thing('een paraplu', 'an umbrella', ['item']), thing('de krant', 'the newspaper', ['readable']),
  thing('een brief', 'a letter', ['readable']), thing('een tijdschrift', 'a magazine', ['readable']),
  thing('de sleutels', 'the keys', ['findable']), thing('het station', 'the station', ['findable', 'sight']),
  thing('mijn telefoon', 'my phone', ['findable']), thing('een hotel', 'a hotel', ['findable']),
  thing('de trein', 'the train', ['transport', 'sight']), thing('de bus', 'the bus', ['transport', 'sight']),
  thing('de tram', 'the tram', ['transport']), thing('de zee', 'the sea', ['sight']),
  thing('de molen', 'the windmill', ['sight']), thing('een vogel', 'a bird', ['sight']),
];

/** "een fiets" → "geen fiets", "koffie" → "geen koffie"; "de krant" → "de krant niet". */
const negated = (t) =>
  t.nl.startsWith('een ') ? 'g' + t.nl
    : /^(de|het|mijn) /.test(t.nl) ? t.nl + ' niet'
      : 'geen ' + t.nl;

const NUMBERS = [['één', 'one'], ['twee', 'two'], ['drie', 'three'], ['vier', 'four'], ['vijf', 'five'],
  ['zes', 'six'], ['zeven', 'seven'], ['acht', 'eight'], ['negen', 'nine'], ['tien', 'ten']];
const PLURALS = [['katten', 'cats'], ['honden', 'dogs'], ['boeken', 'books'], ['fietsen', 'bikes'], ['kinderen', 'children'],
  ['broers', 'brothers'], ['zussen', 'sisters'], ['appels', 'apples'], ['kamers', 'rooms']];
const PAST_TIMES = [['gisteren', 'yesterday'], ['vorige week', 'last week'], ['gisteravond', 'last night'],
  ['vanochtend', 'this morning'], ['op vrijdag', 'on Friday']];
const PLACES = [['de markt', 'the market'], ['het strand', 'the beach'], ['de supermarkt', 'the supermarket'],
  ['het museum', 'the museum'], ['Amsterdam', 'Amsterdam'], ['Utrecht', 'Utrecht'], ['school', 'school'], ['het park', 'the park']];
const MAIN_CLAUSES = [['Ik denk', 'I think'], ['Ik weet', 'I know'], ['Ik hoop', 'I hope'], ['Zij zegt', 'She says'], ['Hij denkt', 'He thinks']];

function presentTimes() {
  const [hourNl, hourEn] = pick(NUMBERS);
  return [['vandaag', 'today'], ['op zaterdag', 'on Saturday'], ['op zondag', 'on Sunday'], ['elke ochtend', 'every morning'],
    ['soms', 'sometimes'], ['na het werk', 'after work'], [`om ${hourNl} uur`, `at ${hourEn} o'clock`]];
}

/** A verb and something that makes sense with it ("drink" + "coffee", never "drink" + "a bike"). */
function verbAndThing({ needsParticiple = false, allowHave = true } = {}) {
  const v = pick(VERBS.filter((x) => (!needsParticiple || x.participle) && (allowHave || x.ik !== 'heb')));
  const t = pick(THINGS.filter((x) => x.kinds.some((k) => v.objects.includes(k))));
  return [v, t];
}

/** If the subject has a short form (je, ze, we), that version is accepted too. */
const card = (s, dutch, en) => ({ nl: dutch(false), en, also: s.short ? [dutch(true)] : [] });

const PATTERNS = {
  statement() {
    const [v, t] = verbAndThing(), s = pick(SUBJECTS);
    return card(s, (sh) => `${cap(subjectNl(s, sh))} ${nlForm(v, s.p)} ${t.nl}.`, `${cap(s.en)} ${enForm(v, s.p)} ${t.en}.`);
  },
  negation() {
    const [v, t] = verbAndThing(), s = pick(SUBJECTS);
    const dont = s.p === 'third' ? "doesn't" : "don't";
    return card(s, (sh) => `${cap(subjectNl(s, sh))} ${nlForm(v, s.p)} ${negated(t)}.`, `${cap(s.en)} ${dont} ${v.base} ${t.en}.`);
  },
  numbers() {
    const s = pick(SUBJECTS), [nNl, nEn] = pick(NUMBERS.slice(1)), [pNl, pEn] = pick(PLURALS);
    return card(s, (sh) => `${cap(subjectNl(s, sh))} ${nlForm(HEBBEN, s.p)} ${nNl} ${pNl}.`, `${cap(s.en)} ${enForm(HEBBEN, s.p)} ${nEn} ${pEn}.`);
  },
  timeFirst() {
    const [v, t] = verbAndThing({ allowHave: false }), s = pick(SUBJECTS), [tNl, tEn] = pick(presentTimes());
    return card(s, (sh) => `${cap(tNl)} ${inverted(v, s.p)} ${subjectNl(s, sh)} ${t.nl}.`, `${cap(tEn)} ${s.en} ${enForm(v, s.p)} ${t.en}.`);
  },
  yesNoQuestion() {
    const [v, t] = verbAndThing(), s = pick(SUBJECTS.filter((x) => x.p !== 'first'));
    return card(s, (sh) => `${cap(inverted(v, s.p))} ${subjectNl(s, sh)} ${t.nl}?`, `${s.p === 'third' ? 'Does' : 'Do'} ${s.en} ${v.base} ${t.en}?`);
  },
  whatQuestion() {
    const v = pick(VERBS.filter((x) => x.askable)), s = pick(SUBJECTS.filter((x) => x.p !== 'first'));
    return card(s, (sh) => `Wat ${inverted(v, s.p)} ${subjectNl(s, sh)}?`, `What ${s.p === 'third' ? 'does' : 'do'} ${s.en} ${v.base}?`);
  },
  perfect() {
    const [v, t] = verbAndThing({ needsParticiple: true }), s = pick(SUBJECTS);
    return card(s, (sh) => `${cap(subjectNl(s, sh))} ${nlForm(HEBBEN, s.p)} ${t.nl} ${v.participle}.`, `${cap(s.en)} ${v.past} ${t.en}.`);
  },
  perfectWithTime() {
    const [v, t] = verbAndThing({ needsParticiple: true }), s = pick(SUBJECTS), [tNl, tEn] = pick(PAST_TIMES);
    return card(s, (sh) => `${cap(tNl)} ${inverted(HEBBEN, s.p)} ${subjectNl(s, sh)} ${t.nl} ${v.participle}.`, `${cap(tEn)} ${s.en} ${v.past} ${t.en}.`);
  },
  wentTo() {
    const s = pick(SUBJECTS), [pNl, pEn] = pick(PLACES);
    if (Math.random() < 0.5) {
      return card(s, (sh) => `${cap(subjectNl(s, sh))} ${nlForm(ZIJN, s.p)} naar ${pNl} gegaan.`, `${cap(s.en)} went to ${pEn}.`);
    }
    const [tNl, tEn] = pick(PAST_TIMES);
    return card(s, (sh) => `${cap(tNl)} ${inverted(ZIJN, s.p)} ${subjectNl(s, sh)} naar ${pNl} gegaan.`, `${cap(tEn)} ${s.en} went to ${pEn}.`);
  },
  thatClause() {
    const [mNl, mEn] = pick(MAIN_CLAUSES), s = pick(SUBJECTS);
    const [v, t] = verbAndThing({ needsParticiple: Math.random() < 0.5 });
    if (!v.participle || Math.random() < 0.5) {
      return card(s, (sh) => `${mNl} dat ${subjectNl(s, sh)} ${t.nl} ${nlForm(v, s.p)}.`, `${mEn} that ${s.en} ${enForm(v, s.p)} ${t.en}.`);
    }
    // Both verb orders at the end are correct Dutch.
    const aux = nlForm(HEBBEN, s.p), en = `${mEn} that ${s.en} ${v.past} ${t.en}.`;
    const a = card(s, (sh) => `${mNl} dat ${subjectNl(s, sh)} ${t.nl} ${v.participle} ${aux}.`, en);
    const b = card(s, (sh) => `${mNl} dat ${subjectNl(s, sh)} ${t.nl} ${aux} ${v.participle}.`, en);
    return { nl: a.nl, en, also: [...a.also, b.nl, ...b.also] };
  },
};

const PATTERN_MIX = {
  easy: ['statement', 'statement', 'negation', 'numbers'],
  medium: ['timeFirst', 'timeFirst', 'yesNoQuestion', 'whatQuestion', 'negation'],
  hard: ['perfect', 'perfectWithTime', 'wentTo', 'thatClause', 'thatClause'],
};

/** `count` new sentences for a level, skipping any Dutch sentence in `used`. */
export function generateSentences(difficulty, count, used = new Set()) {
  const out = [], seen = new Set(used);
  for (let attempts = 0; out.length < count && attempts < count * 40; attempts++) {
    const c = PATTERNS[pick(PATTERN_MIX[difficulty])]();
    if (!seen.has(c.nl)) { seen.add(c.nl); out.push(c); }
  }
  return out;
}

// MARK: - Progress (saved on the phone in localStorage)

const STORAGE_KEY = 'oefen.progress.v1';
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

export class ProgressStore {
  constructor() {
    this.snapshot = emptySnapshot();
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null');
      if (saved) this.snapshot = cleanSnapshot(saved);
    } catch { /* corrupt save: start fresh */ }
    this.listeners = new Set();
  }

  onChange(fn) { this.listeners.add(fn); }

  save() {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(this.snapshot)); } catch { /* storage full */ }
    this.listeners.forEach((fn) => fn());
  }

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
      .filter((c) => !levelWords.some((w) => w.nl === c.nl)).slice(0, 2);
    const review = this.prioritized([...levelLessons, ...earlier].flatMap((l) => l.phrases)).slice(0, 3);
    const fresh = generateSentences(difficulty, 6, new Set(this.snapshot.recentGenerated));
    this.snapshot.recentGenerated = [...this.snapshot.recentGenerated, ...fresh.map((c) => c.nl)].slice(-RECENT_LIMIT);
    this.save();
    return {
      id: `practice.${difficulty}.${round}.${newId()}`,
      title: `Practice Round ${round}`,
      dutchTitle: `Oefenronde ${round}`,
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
      const m = this.snapshot.memory[normalize(c.nl)];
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
    const key = normalize(card.nl);
    return !CARD_KEYS.has(key) || !this.snapshot.memory[key];
  }

  recordAnswer(cards, correct) {
    for (const c of cards) {
      const key = normalize(c.nl);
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

  // XP and streak
  xpOn(day) { return Object.values(this.snapshot.xp).reduce((sum, days) => sum + (days[day] || 0), 0); }
  get totalXP() { return Object.values(this.snapshot.xp).flatMap((d) => Object.values(d)).reduce((a, b) => a + b, 0); }
  get todayXP() { return this.xpOn(dayKey()); }

  /** Every day with practice (any XP earned), as a Set of "yyyy-mm-dd". */
  get practiceDays() {
    const days = new Set();
    for (const perDevice of Object.values(this.snapshot.xp)) {
      for (const [day, xp] of Object.entries(perDevice)) if (xp > 0) days.add(day);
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

  // Backup file
  backup(settings, profile) {
    return { app: 'Oefen', format: 1, exportedAt: new Date().toISOString(), progress: this.snapshot, settings, profile };
  }

  /**
   * Replaces progress with a backup. Throws if the file isn't an Oefen backup.
   * Works with backups from every version so far (format 1): anything missing gets its
   * default, and anything damaged is left out instead of breaking the app.
   */
  restore(data) {
    if (!data || data.app !== 'Oefen' || !isObject(data.progress)) {
      throw new Error('This file isn’t an Oefen backup.');
    }
    this.snapshot = cleanSnapshot(data.progress);
    this.save();
  }
}
