// Oefen — Dutch sentence generator for endless practice rounds.
// Same word banks and grammar patterns as SentenceGenerator.swift in the iOS app.
// Cards come out with `nl` (Dutch); lang/dutch.js turns that into the app's `t`.

const pick = (list) => list[Math.floor(Math.random() * list.length)];
const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);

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
