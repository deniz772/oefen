// Oefen — German sentence generator for endless practice rounds.
// Same patterns as the Dutch one: statements, negation, numbers, word order, questions, the past
// (Perfekt) and "dass" clauses. Cards come out with `t` (German) and `en`.

const pick = (list) => list[Math.floor(Math.random() * list.length)];
const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);

const SUBJECTS = [
  { t: 'ich', en: 'I', p: 'first' },
  { t: 'du', en: 'you', p: 'second' },
  { t: 'er', en: 'he', p: 'third' },
  { t: 'sie', en: 'she', p: 'third' },
  { t: 'Sam', en: 'Sam', p: 'third' },
  { t: 'Emma', en: 'Emma', p: 'third' },
  { t: 'mein Bruder', en: 'my brother', p: 'third' },
  { t: 'wir', en: 'we', p: 'plural' },
  { t: 'sie', en: 'they', p: 'plural' },
  { t: 'meine Eltern', en: 'my parents', p: 'plural' },
];

// ich, du, er/sie, wir/sie · English base, third person, past · Partizip · what it goes with
const verb = (ich, du, er, plural, base, third, past, participle, objects, askable = true) =>
  ({ ich, du, er, plural, base, third, past, participle, objects, askable });

const VERBS = [
  verb('trinke', 'trinkst', 'trinkt', 'trinken', 'drink', 'drinks', 'drank', 'getrunken', ['drink']),
  verb('esse', 'isst', 'isst', 'essen', 'eat', 'eats', 'ate', 'gegessen', ['food']),
  verb('kaufe', 'kaufst', 'kauft', 'kaufen', 'buy', 'buys', 'bought', 'gekauft', ['item', 'food', 'drink']),
  verb('sehe', 'siehst', 'sieht', 'sehen', 'see', 'sees', 'saw', 'gesehen', ['sight'], false),
  verb('habe', 'hast', 'hat', 'haben', 'have', 'has', 'had', null, ['item'], false),
  verb('lese', 'liest', 'liest', 'lesen', 'read', 'reads', 'read', 'gelesen', ['readable']),
  verb('suche', 'suchst', 'sucht', 'suchen', 'look for', 'looks for', 'looked for', 'gesucht', ['findable']),
  verb('mache', 'machst', 'macht', 'machen', 'make', 'makes', 'made', 'gemacht', ['makeable']),
  verb('nehme', 'nimmst', 'nimmt', 'nehmen', 'take', 'takes', 'took', 'genommen', ['transport'], false),
];
const HABEN = VERBS[4];
const SEIN = verb('bin', 'bist', 'ist', 'sind', 'be', 'is', 'was', 'gewesen', []);

const form = (v, p) => (p === 'first' ? v.ich : p === 'second' ? v.du : p === 'third' ? v.er : v.plural);
const enForm = (v, p) => (p === 'third' ? v.third : v.base);

// Objects in the accusative, and how they're said with "not": einen Apfel → keinen Apfel.
const thing = (t, en, kinds, neg) => ({ t, en, kinds, neg });
const THINGS = [
  thing('Kaffee', 'coffee', ['drink'], 'keinen Kaffee'), thing('Tee', 'tea', ['drink'], 'keinen Tee'),
  thing('Wasser', 'water', ['drink'], 'kein Wasser'), thing('Milch', 'milk', ['drink'], 'keine Milch'),
  thing('Orangensaft', 'orange juice', ['drink'], 'keinen Orangensaft'), thing('ein Bier', 'a beer', ['drink'], 'kein Bier'),
  thing('einen Apfel', 'an apple', ['food'], 'keinen Apfel'), thing('eine Banane', 'a banana', ['food'], 'keine Banane'),
  thing('Brot', 'bread', ['food'], 'kein Brot'), thing('Käse', 'cheese', ['food'], 'keinen Käse'),
  thing('Suppe', 'soup', ['food', 'makeable'], 'keine Suppe'), thing('ein Brötchen', 'a bread roll', ['food'], 'kein Brötchen'),
  thing('Pfannkuchen', 'pancakes', ['food', 'makeable'], 'keine Pfannkuchen'), thing('einen Kuchen', 'a cake', ['food', 'makeable'], 'keinen Kuchen'),
  thing('ein Buch', 'a book', ['item', 'readable'], 'kein Buch'), thing('ein Fahrrad', 'a bike', ['item'], 'kein Fahrrad'),
  thing('eine Fahrkarte', 'a ticket', ['item'], 'keine Fahrkarte'), thing('neue Schuhe', 'new shoes', ['item'], 'keine neuen Schuhe'),
  thing('ein Geschenk', 'a present', ['item'], 'kein Geschenk'), thing('einen Regenschirm', 'an umbrella', ['item'], 'keinen Regenschirm'),
  thing('die Zeitung', 'the newspaper', ['readable'], 'die Zeitung nicht'), thing('einen Brief', 'a letter', ['readable'], 'keinen Brief'),
  thing('eine Zeitschrift', 'a magazine', ['readable'], 'keine Zeitschrift'), thing('die Schlüssel', 'the keys', ['findable'], 'die Schlüssel nicht'),
  thing('den Bahnhof', 'the station', ['findable', 'sight'], 'den Bahnhof nicht'), thing('mein Handy', 'my phone', ['findable'], 'mein Handy nicht'),
  thing('ein Hotel', 'a hotel', ['findable'], 'kein Hotel'), thing('den Zug', 'the train', ['transport', 'sight'], 'den Zug nicht'),
  thing('den Bus', 'the bus', ['transport', 'sight'], 'den Bus nicht'), thing('die Straßenbahn', 'the tram', ['transport'], 'die Straßenbahn nicht'),
  thing('das Meer', 'the sea', ['sight'], 'das Meer nicht'), thing('einen Vogel', 'a bird', ['sight'], 'keinen Vogel'),
];

const NUMBERS = [['zwei', 'two'], ['drei', 'three'], ['vier', 'four'], ['fünf', 'five'], ['sechs', 'six'],
  ['sieben', 'seven'], ['acht', 'eight'], ['neun', 'nine'], ['zehn', 'ten']];
const PLURALS = [['Katzen', 'cats'], ['Hunde', 'dogs'], ['Bücher', 'books'], ['Fahrräder', 'bikes'], ['Kinder', 'children'],
  ['Brüder', 'brothers'], ['Schwestern', 'sisters'], ['Äpfel', 'apples'], ['Zimmer', 'rooms']];
const PAST_TIMES = [['gestern', 'yesterday'], ['letzte Woche', 'last week'], ['gestern Abend', 'last night'],
  ['heute Morgen', 'this morning'], ['am Freitag', 'on Friday']];
const PLACES = [['zum Markt', 'to the market'], ['zum Strand', 'to the beach'], ['zum Supermarkt', 'to the supermarket'],
  ['ins Museum', 'to the museum'], ['nach Berlin', 'to Berlin'], ['nach München', 'to Munich'], ['zur Schule', 'to school'], ['in den Park', 'to the park']];
const MAIN_CLAUSES = [['Ich denke', 'I think'], ['Ich weiß', 'I know'], ['Ich hoffe', 'I hope'], ['Sie sagt', 'She says'], ['Er denkt', 'He thinks']];

function presentTimes() {
  const [hourDe, hourEn] = pick(NUMBERS);
  return [['heute', 'today'], ['am Samstag', 'on Saturday'], ['am Sonntag', 'on Sunday'], ['jeden Morgen', 'every morning'],
    ['manchmal', 'sometimes'], ['nach der Arbeit', 'after work'], [`um ${hourDe} Uhr`, `at ${hourEn} o'clock`]];
}

function verbAndThing({ needsParticiple = false, allowHave = true } = {}) {
  const v = pick(VERBS.filter((x) => (!needsParticiple || x.participle) && (allowHave || x !== HABEN)));
  const t = pick(THINGS.filter((x) => x.kinds.some((k) => v.objects.includes(k))));
  return [v, t];
}

const card = (t, en, also = []) => ({ t, en, also });

const PATTERNS = {
  statement() {
    const [v, t] = verbAndThing(), s = pick(SUBJECTS);
    return card(`${cap(s.t)} ${form(v, s.p)} ${t.t}.`, `${cap(s.en)} ${enForm(v, s.p)} ${t.en}.`);
  },
  negation() {
    const [v, t] = verbAndThing(), s = pick(SUBJECTS);
    const dont = s.p === 'third' ? "doesn't" : "don't";
    return card(`${cap(s.t)} ${form(v, s.p)} ${t.neg}.`, `${cap(s.en)} ${dont} ${v.base} ${t.en}.`);
  },
  numbers() {
    const s = pick(SUBJECTS), [nDe, nEn] = pick(NUMBERS), [pDe, pEn] = pick(PLURALS);
    return card(`${cap(s.t)} ${form(HABEN, s.p)} ${nDe} ${pDe}.`, `${cap(s.en)} ${enForm(HABEN, s.p)} ${nEn} ${pEn}.`);
  },
  timeFirst() {
    // The verb stays second, so the subject moves behind it. The normal order is right too.
    const [v, t] = verbAndThing({ allowHave: false }), s = pick(SUBJECTS), [tDe, tEn] = pick(presentTimes());
    return card(`${cap(tDe)} ${form(v, s.p)} ${s.t} ${t.t}.`, `${cap(tEn)} ${s.en} ${enForm(v, s.p)} ${t.en}.`,
      [`${cap(s.t)} ${form(v, s.p)} ${tDe} ${t.t}.`]);
  },
  yesNoQuestion() {
    const [v, t] = verbAndThing(), s = pick(SUBJECTS.filter((x) => x.p !== 'first'));
    return card(`${cap(form(v, s.p))} ${s.t} ${t.t}?`, `${s.p === 'third' ? 'Does' : 'Do'} ${s.en} ${v.base} ${t.en}?`);
  },
  whatQuestion() {
    const v = pick(VERBS.filter((x) => x.askable)), s = pick(SUBJECTS.filter((x) => x.p !== 'first'));
    return card(`Was ${form(v, s.p)} ${s.t}?`, `What ${s.p === 'third' ? 'does' : 'do'} ${s.en} ${v.base}?`);
  },
  perfect() {
    const [v, t] = verbAndThing({ needsParticiple: true }), s = pick(SUBJECTS);
    return card(`${cap(s.t)} ${form(HABEN, s.p)} ${t.t} ${v.participle}.`, `${cap(s.en)} ${v.past} ${t.en}.`);
  },
  perfectWithTime() {
    const [v, t] = verbAndThing({ needsParticiple: true }), s = pick(SUBJECTS), [tDe, tEn] = pick(PAST_TIMES);
    return card(`${cap(tDe)} ${form(HABEN, s.p)} ${s.t} ${t.t} ${v.participle}.`, `${cap(tEn)} ${s.en} ${v.past} ${t.en}.`,
      [`${cap(s.t)} ${form(HABEN, s.p)} ${tDe} ${t.t} ${v.participle}.`]);
  },
  wentTo() {
    const s = pick(SUBJECTS), [pDe, pEn] = pick(PLACES);
    if (Math.random() < 0.5) return card(`${cap(s.t)} ${form(SEIN, s.p)} ${pDe} gegangen.`, `${cap(s.en)} went ${pEn}.`);
    const [tDe, tEn] = pick(PAST_TIMES);
    return card(`${cap(tDe)} ${form(SEIN, s.p)} ${s.t} ${pDe} gegangen.`, `${cap(tEn)} ${s.en} went ${pEn}.`,
      [`${cap(s.t)} ${form(SEIN, s.p)} ${tDe} ${pDe} gegangen.`]);
  },
  thatClause() {
    // After "dass" the verb goes to the end.
    const [mDe, mEn] = pick(MAIN_CLAUSES), s = pick(SUBJECTS);
    const [v, t] = verbAndThing({ needsParticiple: Math.random() < 0.5 });
    if (!v.participle || Math.random() < 0.5) {
      return card(`${mDe}, dass ${s.t} ${t.t} ${form(v, s.p)}.`, `${mEn} that ${s.en} ${enForm(v, s.p)} ${t.en}.`,
        [`${mDe} dass ${s.t} ${t.t} ${form(v, s.p)}.`]);
    }
    return card(`${mDe}, dass ${s.t} ${t.t} ${v.participle} ${form(HABEN, s.p)}.`, `${mEn} that ${s.en} ${v.past} ${t.en}.`,
      [`${mDe} dass ${s.t} ${t.t} ${v.participle} ${form(HABEN, s.p)}.`]);
  },
};

const PATTERN_MIX = {
  easy: ['statement', 'statement', 'negation', 'numbers'],
  medium: ['timeFirst', 'timeFirst', 'yesNoQuestion', 'whatQuestion', 'negation'],
  hard: ['perfect', 'perfectWithTime', 'wentTo', 'thatClause', 'thatClause'],
};

/** Every German word the generator can use (for the typo check). */
export const GENERATOR_WORDS = [
  ...SUBJECTS.map((s) => s.t), ...VERBS.flatMap((v) => [v.ich, v.du, v.er, v.plural, v.participle || '']),
  ...THINGS.flatMap((t) => [t.t, t.neg]), ...NUMBERS.map((n) => n[0]), ...PLURALS.map((p) => p[0]),
].filter(Boolean);

/** `count` new sentences for a level, skipping any German sentence in `used`. */
export function generateSentences(difficulty, count, used = new Set()) {
  const out = [], seen = new Set(used);
  for (let attempts = 0; out.length < count && attempts < count * 40; attempts++) {
    const c = PATTERNS[pick(PATTERN_MIX[difficulty])]();
    if (!seen.has(c.t)) { seen.add(c.t); out.push(c); }
  }
  return out;
}
