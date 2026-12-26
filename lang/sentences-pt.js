// Oefen — Brazilian Portuguese sentences for endless practice (see sentences-romance.js).
// "Você" (you) uses the same verb form as ele and ela. Eu and nós may be left out.
import { romance, pick } from './sentences-romance.js';

const subjects = [
  { t: 'eu', en: 'I', p: 1, pronoun: true, drop: true }, { t: 'você', en: 'you', p: 2, pronoun: true },
  { t: 'ele', en: 'he', p: 3, pronoun: true }, { t: 'ela', en: 'she', p: 3, pronoun: true },
  { t: 'Sam', en: 'Sam', p: 3 }, { t: 'Emma', en: 'Emma', p: 3 }, { t: 'meu irmão', en: 'my brother', p: 3 },
  { t: 'nós', en: 'we', p: 4, pronoun: true, drop: true }, { t: 'eles', en: 'they', p: 6, pronoun: true },
  { t: 'meus pais', en: 'my parents', p: 6 },
];
// Present and past (pretérito perfeito): eu, você, ele/ela, nós, eles
const verb = (present, base, third, pastEn, past, objects, opts = {}) => ({ present, base, third, pastEn, past, objects, askable: true, ...opts });
const verbs = [
  verb(['bebo', 'bebe', 'bebe', 'bebemos', 'bebem'], 'drink', 'drinks', 'drank', ['bebi', 'bebeu', 'bebeu', 'bebemos', 'beberam'], ['drink']),
  verb(['como', 'come', 'come', 'comemos', 'comem'], 'eat', 'eats', 'ate', ['comi', 'comeu', 'comeu', 'comemos', 'comeram'], ['food']),
  verb(['compro', 'compra', 'compra', 'compramos', 'compram'], 'buy', 'buys', 'bought', ['comprei', 'comprou', 'comprou', 'compramos', 'compraram'], ['item', 'food', 'drink']),
  verb(['vejo', 'vê', 'vê', 'vemos', 'veem'], 'see', 'sees', 'saw', ['vi', 'viu', 'viu', 'vimos', 'viram'], ['sight'], { askable: false }),
  verb(['tenho', 'tem', 'tem', 'temos', 'têm'], 'have', 'has', 'had', null, ['item'], { askable: false, have: true }),
  verb(['leio', 'lê', 'lê', 'lemos', 'leem'], 'read', 'reads', 'read', ['li', 'leu', 'leu', 'lemos', 'leram'], ['readable']),
  verb(['procuro', 'procura', 'procura', 'procuramos', 'procuram'], 'look for', 'looks for', 'looked for', ['procurei', 'procurou', 'procurou', 'procuramos', 'procuraram'], ['findable']),
  verb(['faço', 'faz', 'faz', 'fazemos', 'fazem'], 'make', 'makes', 'made', ['fiz', 'fez', 'fez', 'fizemos', 'fizeram'], ['makeable']),
  verb(['pego', 'pega', 'pega', 'pegamos', 'pegam'], 'take', 'takes', 'took', ['peguei', 'pegou', 'pegou', 'pegamos', 'pegaram'], ['transport'], { askable: false }),
];
const IR_PAST = ['fui', 'foi', 'foi', 'fomos', 'foram'];
const idx = (p) => [1, 2, 3, 4, 6].indexOf(p);
const thing = (t, en, kinds) => ({ t, en, kinds });
const things = [
  thing('café', 'coffee', ['drink']), thing('chá', 'tea', ['drink']), thing('água', 'water', ['drink']),
  thing('leite', 'milk', ['drink']), thing('suco de laranja', 'orange juice', ['drink']), thing('uma cerveja', 'a beer', ['drink']),
  thing('uma maçã', 'an apple', ['food']), thing('uma banana', 'a banana', ['food']), thing('pão', 'bread', ['food']),
  thing('queijo', 'cheese', ['food']), thing('sopa', 'soup', ['food', 'makeable']), thing('um sanduíche', 'a sandwich', ['food', 'makeable']),
  thing('panquecas', 'pancakes', ['food', 'makeable']), thing('um bolo', 'a cake', ['food', 'makeable']),
  thing('um livro', 'a book', ['item', 'readable']), thing('uma bicicleta', 'a bike', ['item']), thing('uma passagem', 'a ticket', ['item']),
  thing('um presente', 'a present', ['item']), thing('um guarda-chuva', 'an umbrella', ['item']),
  thing('o jornal', 'the newspaper', ['readable']), thing('uma carta', 'a letter', ['readable']), thing('uma revista', 'a magazine', ['readable']),
  thing('as chaves', 'the keys', ['findable']), thing('a estação', 'the station', ['findable', 'sight']), thing('meu celular', 'my phone', ['findable']),
  thing('um hotel', 'a hotel', ['findable']), thing('o trem', 'the train', ['transport', 'sight']), thing('o ônibus', 'the bus', ['transport', 'sight']),
  thing('o metrô', 'the metro', ['transport']), thing('o mar', 'the sea', ['sight']), thing('um pássaro', 'a bird', ['sight']),
];
const lead = (s, withPronoun) => (withPronoun ? `${s.t} ` : '');

export const { generateSentences, GENERATOR_WORDS } = romance({
  subjects, verbs, things,
  numbers: [['dois', 'two'], ['três', 'three'], ['quatro', 'four'], ['cinco', 'five'], ['seis', 'six'], ['sete', 'seven'], ['oito', 'eight'], ['nove', 'nine'], ['dez', 'ten']],
  plurals: [['gatos', 'cats'], ['cachorros', 'dogs'], ['livros', 'books'], ['bicicletas', 'bikes'], ['filhos', 'children'], ['irmãos', 'brothers'], ['carros', 'cars'], ['maçãs', 'apples'], ['quartos', 'rooms']],
  pastTimes: [['ontem', 'yesterday'], ['semana passada', 'last week'], ['ontem à noite', 'last night'], ['hoje de manhã', 'this morning'], ['na sexta', 'on Friday']],
  places: [['ao mercado', 'to the market'], ['à praia', 'to the beach'], ['ao supermercado', 'to the supermarket'], ['ao museu', 'to the museum'],
    ['a Lisboa', 'to Lisbon'], ['a São Paulo', 'to São Paulo'], ['à escola', 'to school'], ['ao parque', 'to the park']],
  mainClauses: [['Eu acho que', 'I think'], ['Eu sei que', 'I know'], ['Ela diz que', 'She says'], ['Ele acha que', 'He thinks']],
  presentTimes: () => {
    const [h, hEn] = pick([['duas', 'two'], ['três', 'three'], ['quatro', 'four'], ['cinco', 'five'], ['seis', 'six'], ['sete', 'seven'], ['oito', 'eight']]);
    return [['hoje', 'today'], ['no sábado', 'on Saturday'], ['no domingo', 'on Sunday'], ['toda manhã', 'every morning'],
      ['às vezes', 'sometimes'], ['depois do trabalho', 'after work'], [`às ${h}`, `at ${hEn} o'clock`]];
  },
  dropFirst: () => false,
  finish: (x, question) => (question ? `${x}?` : `${x}.`),
  clause: (s, verbForm, object, withPronoun) => `${lead(s, withPronoun)}${verbForm} ${object}`,
  negative: (s, verbForm, t, withPronoun) => `${lead(s, withPronoun)}não ${verbForm} ${t.t}`,
  past: (s, v, object, withPronoun) => `${lead(s, withPronoun)}${v.past[idx(s.p)]} ${object}`,
  went: (s, place, withPronoun) => `${lead(s, withPronoun)}${IR_PAST[idx(s.p)]} ${place}`,
  what: (s, verbForm) => [`O que ${s.t} ${verbForm}`, `Que ${s.t} ${verbForm}`],
  that: (main, clause) => `${main} ${clause}`,
});
