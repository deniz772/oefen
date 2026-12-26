// Oefen — Italian sentences for endless practice (see sentences-romance.js for the patterns).
// Italian usually leaves out io, tu and noi; with the pronoun is right too.
import { romance, pick } from './sentences-romance.js';

const subjects = [
  { t: 'io', en: 'I', p: 1, pronoun: true, drop: true, g: 'x' }, { t: 'tu', en: 'you', p: 2, pronoun: true, drop: true, g: 'x' },
  { t: 'lui', en: 'he', p: 3, pronoun: true, drop: true, g: 'm' }, { t: 'lei', en: 'she', p: 3, pronoun: true, drop: true, g: 'f' },
  { t: 'Sam', en: 'Sam', p: 3, g: 'm' }, { t: 'Emma', en: 'Emma', p: 3, g: 'f' }, { t: 'mio fratello', en: 'my brother', p: 3, g: 'm' },
  { t: 'noi', en: 'we', p: 4, pronoun: true, drop: true, g: 'x' }, { t: 'loro', en: 'they', p: 6, pronoun: true, drop: true, g: 'm' },
  { t: 'i miei genitori', en: 'my parents', p: 6, g: 'm' },
];
const verb = (present, base, third, pastEn, past, objects, opts = {}) => ({ present, base, third, pastEn, past, objects, askable: true, ...opts });
const verbs = [
  verb(['bevo', 'bevi', 'beve', 'beviamo', 'bevono'], 'drink', 'drinks', 'drank', 'bevuto', ['drink']),
  verb(['mangio', 'mangi', 'mangia', 'mangiamo', 'mangiano'], 'eat', 'eats', 'ate', 'mangiato', ['food']),
  verb(['compro', 'compri', 'compra', 'compriamo', 'comprano'], 'buy', 'buys', 'bought', 'comprato', ['item', 'food', 'drink']),
  verb(['vedo', 'vedi', 'vede', 'vediamo', 'vedono'], 'see', 'sees', 'saw', 'visto', ['sight'], { askable: false }),
  verb(['ho', 'hai', 'ha', 'abbiamo', 'hanno'], 'have', 'has', 'had', null, ['item'], { askable: false, have: true }),
  verb(['leggo', 'leggi', 'legge', 'leggiamo', 'leggono'], 'read', 'reads', 'read', 'letto', ['readable']),
  verb(['cerco', 'cerchi', 'cerca', 'cerchiamo', 'cercano'], 'look for', 'looks for', 'looked for', 'cercato', ['findable']),
  verb(['faccio', 'fai', 'fa', 'facciamo', 'fanno'], 'make', 'makes', 'made', 'fatto', ['makeable']),
  verb(['prendo', 'prendi', 'prende', 'prendiamo', 'prendono'], 'take', 'takes', 'took', 'preso', ['transport'], { askable: false }),
];
const AVERE = ['ho', 'hai', 'ha', 'abbiamo', 'hanno'], ESSERE = ['sono', 'sei', 'è', 'siamo', 'sono'];
const idx = (p) => [1, 2, 3, 4, 6].indexOf(p);
const thing = (t, en, kinds) => ({ t, en, kinds });
const things = [
  thing('un caffè', 'a coffee', ['drink']), thing('un tè', 'a tea', ['drink']), thing('acqua', 'water', ['drink']),
  thing('latte', 'milk', ['drink']), thing('un succo d’arancia', 'an orange juice', ['drink']), thing('una birra', 'a beer', ['drink']),
  thing('una mela', 'an apple', ['food']), thing('una banana', 'a banana', ['food']), thing('pane', 'bread', ['food']),
  thing('formaggio', 'cheese', ['food']), thing('una zuppa', 'a soup', ['food', 'makeable']), thing('un panino', 'a sandwich', ['food', 'makeable']),
  thing('una pizza', 'a pizza', ['food', 'makeable']), thing('una torta', 'a cake', ['food', 'makeable']),
  thing('un libro', 'a book', ['item', 'readable']), thing('una bicicletta', 'a bike', ['item']), thing('un biglietto', 'a ticket', ['item']),
  thing('un regalo', 'a present', ['item']), thing('un ombrello', 'an umbrella', ['item']),
  thing('il giornale', 'the newspaper', ['readable']), thing('una lettera', 'a letter', ['readable']), thing('una rivista', 'a magazine', ['readable']),
  thing('le chiavi', 'the keys', ['findable']), thing('la stazione', 'the station', ['findable', 'sight']), thing('il mio telefono', 'my phone', ['findable']),
  thing('un albergo', 'a hotel', ['findable']), thing('il treno', 'the train', ['transport', 'sight']), thing('l’autobus', 'the bus', ['transport', 'sight']),
  thing('la metro', 'the metro', ['transport']), thing('il mare', 'the sea', ['sight']), thing('un uccello', 'a bird', ['sight']),
];
const lead = (s, withPronoun) => (withPronoun ? `${s.t} ` : '');
const pp = (base, g, plural) => base.slice(0, -1) + (plural ? (g === 'f' ? 'e' : 'i') : (g === 'f' ? 'a' : 'o'));

export const { generateSentences, GENERATOR_WORDS } = romance({
  subjects, verbs, things,
  numbers: [['due', 'two'], ['tre', 'three'], ['quattro', 'four'], ['cinque', 'five'], ['sei', 'six'], ['sette', 'seven'], ['otto', 'eight'], ['nove', 'nine'], ['dieci', 'ten']],
  plurals: [['gatti', 'cats'], ['cani', 'dogs'], ['libri', 'books'], ['biciclette', 'bikes'], ['figli', 'children'], ['fratelli', 'brothers'], ['sorelle', 'sisters'], ['mele', 'apples'], ['camere', 'rooms']],
  pastTimes: [['ieri', 'yesterday'], ['la settimana scorsa', 'last week'], ['ieri sera', 'last night'], ['stamattina', 'this morning'], ['venerdì', 'on Friday']],
  places: [['al mercato', 'to the market'], ['in spiaggia', 'to the beach'], ['al supermercato', 'to the supermarket'], ['al museo', 'to the museum'],
    ['a Roma', 'to Rome'], ['a Milano', 'to Milan'], ['a scuola', 'to school'], ['al parco', 'to the park']],
  mainClauses: [['So che', 'I know'], ['Lei dice che', 'She says'], ['Lui sa che', 'He knows'], ['Ho sentito che', 'I heard']],
  presentTimes: () => {
    const [h, hEn] = pick([['due', 'two'], ['tre', 'three'], ['quattro', 'four'], ['cinque', 'five'], ['sei', 'six'], ['sette', 'seven'], ['otto', 'eight']]);
    return [['oggi', 'today'], ['sabato', 'on Saturday'], ['domenica', 'on Sunday'], ['ogni mattina', 'every morning'],
      ['a volte', 'sometimes'], ['dopo il lavoro', 'after work'], [`alle ${h}`, `at ${hEn} o'clock`]];
  },
  dropFirst: (s) => s.drop && (s.p === 1 || s.p === 2 || s.p === 4),
  finish: (x, question) => (question ? `${x}?` : `${x}.`),
  clause: (s, verbForm, object, withPronoun) => `${lead(s, withPronoun)}${verbForm} ${object}`,
  negative: (s, verbForm, t, withPronoun) => `${lead(s, withPronoun)}non ${verbForm} ${t.t}`,
  past: (s, v, object, withPronoun) => `${lead(s, withPronoun)}${AVERE[idx(s.p)]} ${v.past} ${object}`,
  went: (s, place, withPronoun) => `${lead(s, withPronoun)}${ESSERE[idx(s.p)]} ${pp('andato', s.g === 'f' ? 'f' : 'm', s.p >= 4)} ${place}`,
  wentOther: (s, place) => (s.g === 'x' ? [`${ESSERE[idx(s.p)]} ${pp('andato', 'f', s.p >= 4)} ${place}`, `${s.t} ${ESSERE[idx(s.p)]} ${pp('andato', 'f', s.p >= 4)} ${place}`] : null),
  what: (s, verbForm) => (s.p === 2 || s.p === 4
    ? [`Che cosa ${verbForm}`, `Cosa ${verbForm}`, `Che cosa ${verbForm} ${s.t}`]
    : [`Che cosa ${verbForm} ${s.t}`, `Cosa ${verbForm} ${s.t}`, `Che cosa ${verbForm}`, `Cosa ${verbForm}`]),
  that: (main, clause) => `${main} ${clause}`,
});
