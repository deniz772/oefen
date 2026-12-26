// Oefen — Spanish sentence generator for endless practice rounds.
// Statements, negation, numbers, time words, questions, the past (pretérito) and "que" clauses.
// Spanish usually leaves out "yo", "tú" and "nosotros", so both versions are accepted.
// Cards come out with `t` (Spanish) and `en`.

const pick = (list) => list[Math.floor(Math.random() * list.length)];
const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);

// `drop`: the pronoun can be left out (yo, tú, él, ella, nosotros, ellos); names can't.
const SUBJECTS = [
  { t: 'yo', en: 'I', p: 1, drop: true },
  { t: 'tú', en: 'you', p: 2, drop: true },
  { t: 'él', en: 'he', p: 3, drop: true },
  { t: 'ella', en: 'she', p: 3, drop: true },
  { t: 'Sam', en: 'Sam', p: 3 },
  { t: 'Emma', en: 'Emma', p: 3 },
  { t: 'mi hermano', en: 'my brother', p: 3 },
  { t: 'nosotros', en: 'we', p: 4, drop: true },
  { t: 'ellos', en: 'they', p: 6, drop: true },
  { t: 'mis padres', en: 'my parents', p: 6 },
];

// Present: yo, tú, él, nosotros, ellos · English · pretérito: yo, tú, él, nosotros, ellos
const verb = (present, base, third, past, preterite, objects, askable = true) =>
  ({ present, base, third, past, preterite, objects, askable });
const VERBS = [
  verb(['bebo', 'bebes', 'bebe', 'bebemos', 'beben'], 'drink', 'drinks', 'drank', ['bebí', 'bebiste', 'bebió', 'bebimos', 'bebieron'], ['drink']),
  verb(['como', 'comes', 'come', 'comemos', 'comen'], 'eat', 'eats', 'ate', ['comí', 'comiste', 'comió', 'comimos', 'comieron'], ['food']),
  verb(['compro', 'compras', 'compra', 'compramos', 'compran'], 'buy', 'buys', 'bought', ['compré', 'compraste', 'compró', 'compramos', 'compraron'], ['item', 'food', 'drink']),
  verb(['veo', 'ves', 've', 'vemos', 'ven'], 'see', 'sees', 'saw', ['vi', 'viste', 'vio', 'vimos', 'vieron'], ['sight'], false),
  verb(['tengo', 'tienes', 'tiene', 'tenemos', 'tienen'], 'have', 'has', 'had', null, ['item'], false),
  verb(['leo', 'lees', 'lee', 'leemos', 'leen'], 'read', 'reads', 'read', ['leí', 'leíste', 'leyó', 'leímos', 'leyeron'], ['readable']),
  verb(['busco', 'buscas', 'busca', 'buscamos', 'buscan'], 'look for', 'looks for', 'looked for', ['busqué', 'buscaste', 'buscó', 'buscamos', 'buscaron'], ['findable']),
  verb(['hago', 'haces', 'hace', 'hacemos', 'hacen'], 'make', 'makes', 'made', ['hice', 'hiciste', 'hizo', 'hicimos', 'hicieron'], ['makeable']),
  verb(['tomo', 'tomas', 'toma', 'tomamos', 'toman'], 'take', 'takes', 'took', ['tomé', 'tomaste', 'tomó', 'tomamos', 'tomaron'], ['transport'], false),
];
const TENER = VERBS[4];
const IR_PAST = ['fui', 'fuiste', 'fue', 'fuimos', 'fueron'];

const slot = (p) => (p === 1 ? 0 : p === 2 ? 1 : p === 3 ? 2 : p === 4 ? 3 : 4);
const enForm = (v, s) => (s.p === 3 ? v.third : v.base);

const thing = (t, en, kinds) => ({ t, en, kinds });
const THINGS = [
  thing('café', 'coffee', ['drink']), thing('té', 'tea', ['drink']), thing('agua', 'water', ['drink']),
  thing('leche', 'milk', ['drink']), thing('zumo de naranja', 'orange juice', ['drink']), thing('una cerveza', 'a beer', ['drink']),
  thing('una manzana', 'an apple', ['food']), thing('un plátano', 'a banana', ['food']), thing('pan', 'bread', ['food']),
  thing('queso', 'cheese', ['food']), thing('sopa', 'soup', ['food', 'makeable']), thing('un bocadillo', 'a sandwich', ['food', 'makeable']),
  thing('una tortilla', 'an omelette', ['food', 'makeable']), thing('un pastel', 'a cake', ['food', 'makeable']),
  thing('un libro', 'a book', ['item', 'readable']), thing('una bicicleta', 'a bike', ['item']), thing('un billete', 'a ticket', ['item']),
  thing('zapatos nuevos', 'new shoes', ['item']), thing('un regalo', 'a present', ['item']), thing('un paraguas', 'an umbrella', ['item']),
  thing('el periódico', 'the newspaper', ['readable']), thing('una carta', 'a letter', ['readable']), thing('una revista', 'a magazine', ['readable']),
  thing('las llaves', 'the keys', ['findable']), thing('la estación', 'the station', ['findable', 'sight']),
  thing('mi móvil', 'my phone', ['findable']), thing('un hotel', 'a hotel', ['findable']), thing('el tren', 'the train', ['transport', 'sight']),
  thing('el autobús', 'the bus', ['transport', 'sight']), thing('el metro', 'the metro', ['transport']),
  thing('el mar', 'the sea', ['sight']), thing('un pájaro', 'a bird', ['sight']),
];

const NUMBERS = [['dos', 'two'], ['tres', 'three'], ['cuatro', 'four'], ['cinco', 'five'], ['seis', 'six'],
  ['siete', 'seven'], ['ocho', 'eight'], ['nueve', 'nine'], ['diez', 'ten']];
const PLURALS = [['gatos', 'cats'], ['perros', 'dogs'], ['libros', 'books'], ['bicicletas', 'bikes'], ['hijos', 'children'],
  ['hermanos', 'brothers'], ['hermanas', 'sisters'], ['manzanas', 'apples'], ['habitaciones', 'rooms']];
const PAST_TIMES = [['ayer', 'yesterday'], ['la semana pasada', 'last week'], ['anoche', 'last night'],
  ['esta mañana', 'this morning'], ['el viernes', 'on Friday']];
const PLACES = [['al mercado', 'to the market'], ['a la playa', 'to the beach'], ['al supermercado', 'to the supermarket'],
  ['al museo', 'to the museum'], ['a Madrid', 'to Madrid'], ['a Sevilla', 'to Seville'], ['a la escuela', 'to school'], ['al parque', 'to the park']];
const MAIN_CLAUSES = [['Creo', 'I think'], ['Sé', 'I know'], ['Pienso', 'I think'], ['Ella dice', 'She says'], ['Él cree', 'He thinks']];

function presentTimes() {
  const [hourEs, hourEn] = pick(NUMBERS);
  return [['hoy', 'today'], ['el sábado', 'on Saturday'], ['el domingo', 'on Sunday'], ['cada mañana', 'every morning'],
    ['a veces', 'sometimes'], ['después del trabajo', 'after work'], [`a las ${hourEs}`, `at ${hourEn} o'clock`]];
}

function verbAndThing({ needsPast = false, allowHave = true } = {}) {
  const v = pick(VERBS.filter((x) => (!needsPast || x.preterite) && (allowHave || x !== TENER)));
  const t = pick(THINGS.filter((x) => x.kinds.some((k) => v.objects.includes(k))));
  return [v, t];
}

/**
 * A sentence built from "subject + rest". The main answer leaves out yo, tú and nosotros, as
 * Spanish speakers do; with the pronoun is right too. For él, ella and ellos the pronoun stays
 * in the main answer (it says who), and leaving it out is accepted.
 */
function card(s, rest, en, { before = '', question = false } = {}) {
  const start = before ? `${before} ` : '';
  const withPronoun = `${start}${s.t} ${rest}`;
  const without = `${start}${rest}`;
  const finish = (x) => (question ? `¿${cap(x)}?` : `${cap(x)}.`);
  const main = s.drop && s.p !== 3 && s.p !== 6 ? without : withPronoun;
  const other = main === without ? withPronoun : without;
  return { t: finish(main), en, also: s.drop ? [finish(other)] : [] };
}

const PATTERNS = {
  statement() {
    const [v, t] = verbAndThing(), s = pick(SUBJECTS);
    return card(s, `${v.present[slot(s.p)]} ${t.t}`, `${cap(s.en)} ${enForm(v, s)} ${t.en}.`);
  },
  negation() {
    const [v, t] = verbAndThing(), s = pick(SUBJECTS);
    const dont = s.p === 3 ? "doesn't" : "don't";
    return card(s, `no ${v.present[slot(s.p)]} ${t.t}`, `${cap(s.en)} ${dont} ${v.base} ${t.en}.`);
  },
  numbers() {
    const s = pick(SUBJECTS), [nEs, nEn] = pick(NUMBERS), [pEs, pEn] = pick(PLURALS);
    return card(s, `${TENER.present[slot(s.p)]} ${nEs} ${pEs}`, `${cap(s.en)} ${enForm(TENER, s)} ${nEn} ${pEn}.`);
  },
  timeFirst() {
    const [v, t] = verbAndThing({ allowHave: false }), s = pick(SUBJECTS), [tEs, tEn] = pick(presentTimes());
    const c = card(s, `${v.present[slot(s.p)]} ${t.t}`, `${cap(tEn)} ${s.en} ${enForm(v, s)} ${t.en}.`, { before: tEs });
    // The time word at the end is right too.
    const end = card(s, `${v.present[slot(s.p)]} ${t.t} ${tEs}`, c.en);
    return { ...c, also: [...c.also, end.t, ...end.also] };
  },
  yesNoQuestion() {
    const [v, t] = verbAndThing(), s = pick(SUBJECTS.filter((x) => x.p !== 1));
    return card(s, `${v.present[slot(s.p)]} ${t.t}`, `${s.p === 3 ? 'Does' : 'Do'} ${s.en} ${v.base} ${t.en}?`, { question: true });
  },
  whatQuestion() {
    const v = pick(VERBS.filter((x) => x.askable)), s = pick(SUBJECTS.filter((x) => x.p !== 1 && x.drop));
    // "¿Qué bebes?", "¿Qué bebe él?"
    const form = v.present[slot(s.p)];
    const en = `What ${s.p === 3 ? 'does' : 'do'} ${s.en} ${v.base}?`;
    const short = `¿Qué ${form}?`, long = `¿Qué ${form} ${s.t}?`;
    return s.p === 2 || s.p === 4 ? { t: short, en, also: [long] } : { t: long, en, also: [short] };
  },
  perfect() {
    const [v, t] = verbAndThing({ needsPast: true }), s = pick(SUBJECTS);
    return card(s, `${v.preterite[slot(s.p)]} ${t.t}`, `${cap(s.en)} ${v.past} ${t.en}.`);
  },
  perfectWithTime() {
    const [v, t] = verbAndThing({ needsPast: true }), s = pick(SUBJECTS), [tEs, tEn] = pick(PAST_TIMES);
    return card(s, `${v.preterite[slot(s.p)]} ${t.t}`, `${cap(tEn)} ${s.en} ${v.past} ${t.en}.`, { before: tEs });
  },
  wentTo() {
    const s = pick(SUBJECTS), [pEs, pEn] = pick(PLACES);
    if (Math.random() < 0.5) return card(s, `${IR_PAST[slot(s.p)]} ${pEs}`, `${cap(s.en)} went ${pEn}.`);
    const [tEs, tEn] = pick(PAST_TIMES);
    return card(s, `${IR_PAST[slot(s.p)]} ${pEs}`, `${cap(tEn)} ${s.en} went ${pEn}.`, { before: tEs });
  },
  thatClause() {
    const [mEs, mEn] = pick(MAIN_CLAUSES), s = pick(SUBJECTS);
    const [v, t] = verbAndThing({ needsPast: Math.random() < 0.5 });
    const past = v.preterite && Math.random() < 0.5;
    const rest = `${(past ? v.preterite : v.present)[slot(s.p)]} ${t.t}`;
    const en = `${mEn} that ${s.en} ${past ? v.past : enForm(v, s)} ${t.en}.`;
    return card(s, rest, en, { before: `${mEs} que` });
  },
};

const PATTERN_MIX = {
  easy: ['statement', 'statement', 'negation', 'numbers'],
  medium: ['timeFirst', 'timeFirst', 'yesNoQuestion', 'whatQuestion', 'negation'],
  hard: ['perfect', 'perfectWithTime', 'wentTo', 'thatClause', 'thatClause'],
};

/** Every Spanish word the generator can use (for the typo check). */
export const GENERATOR_WORDS = [
  ...SUBJECTS.map((s) => s.t), ...VERBS.flatMap((v) => [...v.present, ...(v.preterite || [])]), ...IR_PAST,
  ...THINGS.map((t) => t.t), ...NUMBERS.map((n) => n[0]), ...PLURALS.map((p) => p[0]),
];

/** `count` new sentences for a level, skipping any Spanish sentence in `used`. */
export function generateSentences(difficulty, count, used = new Set()) {
  const out = [], seen = new Set(used);
  for (let attempts = 0; out.length < count && attempts < count * 40; attempts++) {
    const c = PATTERNS[pick(PATTERN_MIX[difficulty])]();
    if (!seen.has(c.t)) { seen.add(c.t); out.push(c); }
  }
  return out;
}
