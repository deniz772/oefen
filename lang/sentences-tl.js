// Matuto — the sentence generator for endless practice.
//
// Tagalog puts the verb first, and the verb shows whether the action is done (kumain), going on
// (kumakain) or still to come (kakain). Word order is freer than in English, so every sentence
// comes with the other orders that are right too (`also`).

const pick = (list) => list[Math.floor(Math.random() * list.length)];
const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
const flat = (lists) => lists.flat();

// MARK: - Who
// ang: the form after an ordinary verb (ako)      ng: the form after gusto and object-focus verbs (ko)
// top: the form before "ay" (ikaw, not ka)        or:  another right translation ("we" → kami or tayo)

const KAYO = { ang: 'kayo', ng: 'ninyo', top: 'kayo' };
const TAYO = { ang: 'tayo', ng: 'natin', top: 'tayo' };
const SUBJECTS = [
  { ang: 'ako', ng: 'ko', top: 'ako', en: 'I', p: 'first', pronoun: true },
  { ang: 'ka', ng: 'mo', top: 'ikaw', en: 'you', p: 'second', pronoun: true, or: KAYO },
  { ang: 'siya', ng: 'niya', top: 'siya', en: 'he', p: 'third', pronoun: true },
  { ang: 'siya', ng: 'niya', top: 'siya', en: 'she', p: 'third', pronoun: true },
  { ang: 'si Sam', ng: 'ni Sam', top: 'si Sam', en: 'Sam', p: 'third' },
  { ang: 'si Maria', ng: 'ni Maria', top: 'si Maria', en: 'Maria', p: 'third' },
  { ang: 'ang kaibigan ko', ng: 'ng kaibigan ko', top: 'ang kaibigan ko', en: 'my friend', p: 'third' },
  { ang: 'ang nanay ko', ng: 'ng nanay ko', top: 'ang nanay ko', en: 'my mother', p: 'third' },
  { ang: 'kami', ng: 'namin', top: 'kami', en: 'we', p: 'plural', pronoun: true, or: TAYO },
  { ang: 'sila', ng: 'nila', top: 'sila', en: 'they', p: 'plural', pronoun: true },
  { ang: 'ang mga magulang ko', ng: 'ng mga magulang ko', top: 'ang mga magulang ko', en: 'my parents', p: 'plural' },
];
const NOT_FIRST = SUBJECTS.filter((s) => s.en !== 'I' && s.en !== 'we');
/** The subject, and its other translation if it has one. */
const versions = (s) => (s.or ? [s, { ...s.or, en: s.en, p: s.p, pronoun: true }] : [s]);
/** ko → kong, namin → naming, ako → akong. */
const linked = (word) => (word.endsWith('n') ? `${word}g` : `${word}ng`);

const am = (s) => (s.p === 'first' ? 'am' : s.p === 'third' ? 'is' : 'are');
const does = (s) => (s.p === 'third' ? 'does' : 'do');

// MARK: - Verbs
// base, done, ongoing, coming: kumain, kumain, kumakain, kakain (the actor is in focus)
// objDone, objOngoing: kinain, kinakain (the thing is in focus: "the fish")

const verb = (base, done, ongoing, coming, objDone, objOngoing, en, kinds, habit = true) => ({
  base, done, ongoing, coming, objDone, objOngoing, kinds, habit,
  en: en[0], third: en[1], ing: en[2], past: en[3],
});
const VERBS = [
  verb('kumain', 'kumain', 'kumakain', 'kakain', 'kinain', 'kinakain', ['eat', 'eats', 'eating', 'ate'], ['food']),
  verb('uminom', 'uminom', 'umiinom', 'iinom', 'ininom', 'iniinom', ['drink', 'drinks', 'drinking', 'drank'], ['drink']),
  verb('bumili', 'bumili', 'bumibili', 'bibili', 'binili', 'binibili', ['buy', 'buys', 'buying', 'bought'], ['item', 'food', 'drink'], false),
  verb('magluto', 'nagluto', 'nagluluto', 'magluluto', 'niluto', 'niluluto', ['cook', 'cooks', 'cooking', 'cooked'], ['cookable']),
  verb('magbasa', 'nagbasa', 'nagbabasa', 'magbabasa', 'binasa', 'binabasa', ['read', 'reads', 'reading', 'read'], ['readable']),
  verb('manood', 'nanood', 'nanonood', 'manonood', 'pinanood', 'pinapanood', ['watch', 'watches', 'watching', 'watched'], ['watchable']),
  verb('maghanap', 'naghanap', 'naghahanap', 'maghahanap', 'hinanap', 'hinahanap', ['look for', 'looks for', 'looking for', 'looked for'], ['findable'], false),
  verb('magdala', 'nagdala', 'nagdadala', 'magdadala', 'dinala', 'dinadala', ['bring', 'brings', 'bringing', 'brought'], ['portable'], false),
];

// MARK: - Things ("the" is the word after "the")

const thing = (tl, en, the, kinds) => ({ tl, en, the, kinds });
const THINGS = [
  thing('kape', 'coffee', 'coffee', ['drink']), thing('tsaa', 'tea', 'tea', ['drink']), thing('tubig', 'water', 'water', ['drink', 'portable']),
  thing('gatas', 'milk', 'milk', ['drink']),
  thing('kanin', 'rice', 'rice', ['food']), thing('isda', 'fish', 'fish', ['food', 'cookable']), thing('manok', 'chicken', 'chicken', ['food', 'cookable']),
  thing('tinapay', 'bread', 'bread', ['food', 'portable']), thing('mangga', 'a mango', 'mango', ['food']), thing('saging', 'a banana', 'banana', ['food']),
  thing('gulay', 'vegetables', 'vegetables', ['food', 'cookable']), thing('adobo', 'adobo', 'adobo', ['food', 'cookable']), thing('pansit', 'noodles', 'noodles', ['food', 'cookable']),
  thing('libro', 'a book', 'book', ['item', 'readable', 'portable']), thing('payong', 'an umbrella', 'umbrella', ['item', 'findable', 'portable']),
  thing('sapatos', 'shoes', 'shoes', ['item', 'findable']), thing('tiket', 'a ticket', 'ticket', ['item', 'findable']), thing('regalo', 'a gift', 'gift', ['item', 'portable']),
  thing('bulaklak', 'flowers', 'flowers', ['item', 'portable']), thing('bisikleta', 'a bike', 'bike', ['item']),
  thing('diyaryo', 'a newspaper', 'newspaper', ['item', 'readable']), thing('liham', 'a letter', 'letter', ['readable']),
  thing('pelikula', 'a movie', 'movie', ['watchable']), thing('palabas', 'a show', 'show', ['watchable']),
  thing('taksi', 'a taxi', 'taxi', ['findable']), thing('restawran', 'a restaurant', 'restaurant', ['findable']), thing('hotel', 'a hotel', 'hotel', ['findable']),
];

const NUMBERS = [['dalawang', 'two'], ['tatlong', 'three'], ['apat na', 'four'], ['limang', 'five'], ['anim na', 'six'],
  ['pitong', 'seven'], ['walong', 'eight'], ['siyam na', 'nine'], ['sampung', 'ten']];
const COUNTED = [['pusa', 'cats'], ['aso', 'dogs'], ['libro', 'books'], ['anak', 'children'], ['kapatid', 'siblings'],
  ['mangga', 'mangoes'], ['kaibigan', 'friends'], ['payong', 'umbrellas'], ['bisikleta', 'bikes']];
const HABIT_TIMES = [['tuwing umaga', 'every morning'], ['tuwing gabi', 'every night'], ['araw-araw', 'every day'],
  ['tuwing Sabado', 'every Saturday'], ['tuwing Linggo', 'every Sunday']];
const COMING_TIMES = [['bukas', 'tomorrow'], ['mamaya', 'later'], ['mamayang gabi', 'tonight'], ['sa Sabado', 'on Saturday'],
  ['sa Lunes', 'on Monday'], ['sa susunod na linggo', 'next week']];
const PAST_TIMES = [['kahapon', 'yesterday'], ['kagabi', 'last night'], ['kaninang umaga', 'this morning'],
  ['noong Biyernes', 'on Friday'], ['noong nakaraang linggo', 'last week']];
const PLACES = [['palengke', 'the market'], ['simbahan', 'church'], ['paaralan', 'school'], ['ospital', 'the hospital'],
  ['parke', 'the park'], ['dagat', 'the sea'], ['paliparan', 'the airport'], ['Maynila', 'Manila'], ['Cebu', 'Cebu']];
const MAIN_CLAUSES = [['alam ko na', 'alam kong', 'I know that'], ['narinig ko na', 'narinig kong', 'I heard that'],
  ['sinabi niya na', 'sinabi niyang', 'she said that'], ['sinabi ni Sam na', null, 'Sam said that'], ['naniniwala ako na', 'naniniwala akong', 'I believe that']];

/** Every Tagalog word the generator knows, so a real word is never mistaken for a typo of another. */
export const GENERATOR_WORDS = flat([
  flat(SUBJECTS.flatMap(versions).map((s) => [s.ang, s.ng, s.top])),
  flat(VERBS.map((v) => [v.base, v.done, v.ongoing, v.coming, v.objDone, v.objOngoing])),
  THINGS.map((t) => t.tl), flat([NUMBERS, COUNTED, HABIT_TIMES, COMING_TIMES, PAST_TIMES, PLACES].map((l) => l.map((x) => x[0]))),
]);

// MARK: - Putting sentences together

/** A verb and something that makes sense with it ("drink" + "coffee", never "drink" + "a bike"). */
function verbAndThing(only = () => true) {
  const v = pick(VERBS.filter(only));
  return [v, pick(THINGS.filter((t) => t.kinds.some((k) => v.kinds.includes(k))))];
}

/** The first version is the one shown; the others are accepted. */
function card(list, en, end = '.') {
  const all = [...new Set(list.map((s) => cap(s) + end))];
  return { tl: all[0], en: cap(en) + end, also: all.slice(1) };
}

/** "kumain si Sam ng isda" and the other right orders. Short pronouns (ako, ka, siya…) stay right behind the verb. */
function clause(form, s, t) {
  return s.pronoun
    ? [`${form} ${s.ang} ng ${t.tl}`]
    : [`${form} ${s.ang} ng ${t.tl}`, `${form} ng ${t.tl} ${s.ang}`];
}
const withAy = (form, s, t) => `${s.top} ay ${form} ng ${t.tl}`;

/** A time goes at the end, or first with a comma or "ay", or right behind the subject. */
function timed(form, s, t, time) {
  const orders = clause(form, s, t);
  return [
    ...orders.map((o) => `${o} ${time}`),
    ...orders.map((o) => `${time}, ${o}`),
    ...orders.map((o) => `${time} ay ${o}`),
    `${form} ${s.ang} ${time} ng ${t.tl}`,
    `${withAy(form, s, t)} ${time}`,
  ];
}

const PATTERNS = {
  ongoing() {
    const [v, t] = verbAndThing(), s = pick(SUBJECTS);
    const vs = versions(s);
    return card([...vs.flatMap((x) => clause(v.ongoing, x, t)), ...vs.map((x) => withAy(v.ongoing, x, t))],
      `${s.en} ${am(s)} ${v.ing} ${t.en}`);
  },
  want() {
    const t = pick(THINGS.filter((x) => ['drink', 'food', 'item'].some((k) => x.kinds.includes(k)))), s = pick(SUBJECTS);
    return card(versions(s).map((x) => `gusto ${x.ng} ng ${t.tl}`), `${s.en} want${s.p === 'third' ? 's' : ''} ${t.en}`);
  },
  dontWant() {
    const t = pick(THINGS.filter((x) => ['drink', 'food', 'item'].some((k) => x.kinds.includes(k)))), s = pick(SUBJECTS);
    const list = versions(s).flatMap((x) => [`ayaw ${x.ng} ng ${t.tl}`, x.pronoun ? `hindi ${x.ng} gusto ng ${t.tl}` : `hindi gusto ${x.ng} ng ${t.tl}`]);
    if (s.ng === 'ko') list.push(`ayoko ng ${t.tl}`);
    return card(list, `${s.en} ${does(s)}n't want ${t.en}`);
  },
  numbers() {
    const s = pick(SUBJECTS), [n, nEn] = pick(NUMBERS), [c, cEn] = pick(COUNTED);
    const vs = versions(s);
    return card([
      ...vs.map((x) => `may ${n} ${c} ${x.ang}`),
      ...vs.flatMap((x) => ['mayroon', 'meron'].map((m) => (x.pronoun ? `${m} ${linked(x.ang)} ${n} ${c}` : `${m}g ${n} ${c} ${x.ang}`))),
      ...vs.map((x) => `${x.top} ay may ${n} ${c}`),
    ], `${s.en} ${s.p === 'third' ? 'has' : 'have'} ${nEn} ${cEn}`);
  },
  habit() {
    const [v, t] = verbAndThing((x) => x.habit), s = pick(SUBJECTS), [time, timeEn] = pick(HABIT_TIMES);
    return card(versions(s).flatMap((x) => timed(v.ongoing, x, t, time)), `${s.en} ${s.p === 'third' ? v.third : v.en} ${t.en} ${timeEn}`);
  },
  coming() {
    const [v, t] = verbAndThing(), s = pick(SUBJECTS), [time, timeEn] = pick(COMING_TIMES);
    return card(versions(s).flatMap((x) => timed(v.coming, x, t, time)), `${s.en} will ${v.en} ${t.en} ${timeEn}`);
  },
  yesNoQuestion() {
    const [v, t] = verbAndThing(), s = pick(NOT_FIRST);
    // "ka" comes before "ba"; longer words come after it: Kumakain ka ba…? Kumakain ba siya…?
    const ask = (x) => (x.ang === 'ka' ? [`${v.ongoing} ka ba ng ${t.tl}`]
      : x.pronoun ? [`${v.ongoing} ba ${x.ang} ng ${t.tl}`]
        : [`${v.ongoing} ba ${x.ang} ng ${t.tl}`, `${v.ongoing} ba ng ${t.tl} ${x.ang}`]);
    return card(versions(s).flatMap(ask), `${am(s)} ${s.en} ${v.ing} ${t.en}`, '?');
  },
  whatQuestion() {
    const v = pick(VERBS), s = pick(NOT_FIRST);
    return card(versions(s).flatMap((x) => [`ano ang ${v.objOngoing} ${x.ng}`, `anong ${v.objOngoing} ${x.ng}`]), `what ${am(s)} ${s.en} ${v.ing}`, '?');
  },
  wantTo() {
    const [v, t] = verbAndThing(), s = pick(SUBJECTS);
    const list = versions(s).flatMap((x) => (x.pronoun ? [`gusto ${linked(x.ng)} ${v.base} ng ${t.tl}`]
      : [`gusto ${x.ng} na ${v.base} ng ${t.tl}`, `gustong ${v.base} ${x.ng} ng ${t.tl}`, `gustong ${v.base} ng ${t.tl} ${x.ng}`,
        ...(x.ng.endsWith(' ko') ? [`gusto ${x.ng}ng ${v.base} ng ${t.tl}`] : [])]));
    return card(list, `${s.en} want${s.p === 'third' ? 's' : ''} to ${v.en} ${t.en}`);
  },
  past() {
    const [v, t] = verbAndThing(), s = pick(SUBJECTS), [time, timeEn] = pick(PAST_TIMES);
    return card(versions(s).flatMap((x) => timed(v.done, x, t, time)), `${s.en} ${v.past} ${t.en} ${timeEn}`);
  },
  didnt() {
    const [v, t] = verbAndThing(), s = pick(SUBJECTS), [time, timeEn] = pick(PAST_TIMES);
    const list = versions(s).flatMap((x) => {
      const core = x.pronoun ? [`hindi ${x.ang} ${v.done} ng ${t.tl}`] : clause(`hindi ${v.done}`, x, t);
      return [...core.map((c) => `${c} ${time}`), ...core.map((c) => `${time}, ${c}`), ...core.map((c) => `${time} ay ${c}`), `${x.top} ay hindi ${v.done} ng ${t.tl} ${time}`];
    });
    return card(list, `${s.en} didn't ${v.en} ${t.en} ${timeEn}`);
  },
  /** Object focus: "I ate the fish" → Kinain ko ang isda. */
  theThing() {
    const [v, t] = verbAndThing(), s = pick(SUBJECTS);
    const vs = versions(s);
    return card([...vs.map((x) => `${v.objDone} ${x.ng} ang ${t.tl}`), ...vs.map((x) => `ang ${t.tl} ay ${v.objDone} ${x.ng}`)],
      `${s.en} ${v.past} the ${t.the}`);
  },
  wentTo() {
    const s = pick(SUBJECTS), [p, pEn] = pick(PLACES), [time, timeEn] = pick(PAST_TIMES);
    const list = versions(s).flatMap((x) => {
      const core = [`pumunta ${x.ang} sa ${p}`, ...(x.pronoun ? [] : [`pumunta sa ${p} ${x.ang}`])];
      return [...core.map((c) => `${c} ${time}`), ...core.map((c) => `${time}, ${c}`), ...core.map((c) => `${time} ay ${c}`),
        `pumunta ${x.ang} ${time} sa ${p}`, `${x.top} ay pumunta sa ${p} ${time}`];
    });
    return card(list, `${s.en} went to ${pEn} ${timeEn}`);
  },
  thatClause() {
    const [na, short, mainEn] = pick(MAIN_CLAUSES), s = pick(NOT_FIRST.filter((x) => x.en !== 'Sam'));
    const [v, t] = verbAndThing();
    const past = Math.random() < 0.5;
    const parts = versions(s).flatMap((x) => clause(past ? v.done : v.coming, x, t));
    const list = [...parts.map((c) => `${na} ${c}`), ...(short ? parts.map((c) => `${short} ${c}`) : [])];
    return card(list, `${mainEn} ${s.en} ${past ? v.past : `will ${v.en}`} ${t.en}`);
  },
};

const PATTERN_MIX = {
  easy: ['ongoing', 'ongoing', 'want', 'dontWant', 'numbers'],
  medium: ['habit', 'coming', 'yesNoQuestion', 'whatQuestion', 'wantTo'],
  hard: ['past', 'didnt', 'theThing', 'theThing', 'wentTo', 'thatClause'],
};
export const PATTERN_NAMES = Object.keys(PATTERNS);
export const makeSentence = (name) => PATTERNS[name]();

/** `count` new sentences for a level, skipping any Tagalog sentence in `used`. */
export function generateSentences(difficulty, count, used = new Set()) {
  const out = [], seen = new Set(used);
  for (let attempts = 0; out.length < count && attempts < count * 40; attempts++) {
    const c = makeSentence(pick(PATTERN_MIX[difficulty]));
    if (!seen.has(c.tl)) { seen.add(c.tl); out.push(c); }
  }
  return out;
}
