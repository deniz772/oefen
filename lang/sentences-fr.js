// Oefen — French sentences for endless practice (see sentences-romance.js for the patterns).
import { romance, pick } from './sentences-romance.js';

const vowel = (w) => /^[aeiouyhâàéèêîïôûœ]/i.test(w);
/** je + achète → j'achète, que + il → qu'il, ne + ai → n'ai */
const el = (word, next) => (vowel(next) ? `${word.slice(0, -1)}’${next}` : `${word} ${next}`);

const subjects = [
  { t: 'je', en: 'I', p: 1, pronoun: true, g: 'x' }, { t: 'tu', en: 'you', p: 2, pronoun: true, g: 'x' },
  { t: 'il', en: 'he', p: 3, pronoun: true, g: 'm' }, { t: 'elle', en: 'she', p: 3, pronoun: true, g: 'f' },
  { t: 'Sam', en: 'Sam', p: 3, g: 'm' }, { t: 'Emma', en: 'Emma', p: 3, g: 'f' }, { t: 'mon frère', en: 'my brother', p: 3, g: 'm' },
  { t: 'nous', en: 'we', p: 4, pronoun: true, g: 'x' }, { t: 'ils', en: 'they', p: 6, pronoun: true, g: 'm' },
  { t: 'mes parents', en: 'my parents', p: 6, g: 'm' },
];
const verb = (present, base, third, pastEn, past, objects, opts = {}) => ({ present, base, third, pastEn, past, objects, askable: true, ...opts });
const verbs = [
  verb(['bois', 'bois', 'boit', 'buvons', 'boivent'], 'drink', 'drinks', 'drank', 'bu', ['drink']),
  verb(['mange', 'manges', 'mange', 'mangeons', 'mangent'], 'eat', 'eats', 'ate', 'mangé', ['food']),
  verb(['achète', 'achètes', 'achète', 'achetons', 'achètent'], 'buy', 'buys', 'bought', 'acheté', ['item', 'food', 'drink']),
  verb(['vois', 'vois', 'voit', 'voyons', 'voient'], 'see', 'sees', 'saw', 'vu', ['sight'], { askable: false }),
  verb(['ai', 'as', 'a', 'avons', 'ont'], 'have', 'has', 'had', null, ['item'], { askable: false, have: true }),
  verb(['lis', 'lis', 'lit', 'lisons', 'lisent'], 'read', 'reads', 'read', 'lu', ['readable']),
  verb(['cherche', 'cherches', 'cherche', 'cherchons', 'cherchent'], 'look for', 'looks for', 'looked for', 'cherché', ['findable']),
  verb(['fais', 'fais', 'fait', 'faisons', 'font'], 'make', 'makes', 'made', 'fait', ['makeable']),
  verb(['prends', 'prends', 'prend', 'prenons', 'prennent'], 'take', 'takes', 'took', 'pris', ['transport'], { askable: false }),
];
const AVOIR = ['ai', 'as', 'a', 'avons', 'ont'], ETRE = ['suis', 'es', 'est', 'sommes', 'sont'];
const thing = (t, en, kinds) => ({ t, en, kinds });
const things = [
  thing('du café', 'coffee', ['drink']), thing('du thé', 'tea', ['drink']), thing('de l’eau', 'water', ['drink']),
  thing('du lait', 'milk', ['drink']), thing('du jus d’orange', 'orange juice', ['drink']), thing('une bière', 'a beer', ['drink']),
  thing('une pomme', 'an apple', ['food']), thing('une banane', 'a banana', ['food']), thing('du pain', 'bread', ['food']),
  thing('du fromage', 'cheese', ['food']), thing('de la soupe', 'soup', ['food', 'makeable']), thing('un sandwich', 'a sandwich', ['food', 'makeable']),
  thing('des crêpes', 'pancakes', ['food', 'makeable']), thing('un gâteau', 'a cake', ['food', 'makeable']),
  thing('un livre', 'a book', ['item', 'readable']), thing('un vélo', 'a bike', ['item']), thing('un billet', 'a ticket', ['item']),
  thing('un cadeau', 'a present', ['item']), thing('un parapluie', 'an umbrella', ['item']),
  thing('le journal', 'the newspaper', ['readable']), thing('une lettre', 'a letter', ['readable']), thing('un magazine', 'a magazine', ['readable']),
  thing('les clés', 'the keys', ['findable']), thing('la gare', 'the station', ['findable', 'sight']), thing('mon téléphone', 'my phone', ['findable']),
  thing('un hôtel', 'a hotel', ['findable']), thing('le train', 'the train', ['transport', 'sight']), thing('le bus', 'the bus', ['transport', 'sight']),
  thing('le métro', 'the metro', ['transport']), thing('la mer', 'the sea', ['sight']), thing('un oiseau', 'a bird', ['sight']),
];
/** After "ne … pas", du/de la/un/une/des become de: "je ne bois pas de café". */
const negObject = (t) => {
  const m = t.match(/^(du|de la|de l’|des|un|une) ?(.*)$/);
  if (!m) return t;
  return vowel(m[2]) ? `d’${m[2]}` : `de ${m[2]}`;
};
const subj = (s, verbForm) => (s.t === 'je' ? el('je', verbForm) : `${s.t} ${verbForm}`);

export const { generateSentences, GENERATOR_WORDS } = romance({
  subjects, verbs, things,
  numbers: [['deux', 'two'], ['trois', 'three'], ['quatre', 'four'], ['cinq', 'five'], ['six', 'six'], ['sept', 'seven'], ['huit', 'eight'], ['neuf', 'nine'], ['dix', 'ten']],
  plurals: [['chats', 'cats'], ['chiens', 'dogs'], ['livres', 'books'], ['vélos', 'bikes'], ['enfants', 'children'], ['frères', 'brothers'], ['sœurs', 'sisters'], ['pommes', 'apples'], ['chambres', 'rooms']],
  pastTimes: [['hier', 'yesterday'], ['la semaine dernière', 'last week'], ['hier soir', 'last night'], ['ce matin', 'this morning'], ['vendredi', 'on Friday']],
  places: [['au marché', 'to the market'], ['à la plage', 'to the beach'], ['au supermarché', 'to the supermarket'], ['au musée', 'to the museum'],
    ['à Paris', 'to Paris'], ['à Lyon', 'to Lyon'], ['à l’école', 'to school'], ['au parc', 'to the park']],
  mainClauses: [['Je pense que', 'I think'], ['Je sais que', 'I know'], ['J’espère que', 'I hope'], ['Elle dit que', 'She says'], ['Il pense que', 'He thinks']],
  presentTimes: () => {
    const [h, hEn] = pick([['deux', 'two'], ['trois', 'three'], ['quatre', 'four'], ['cinq', 'five'], ['six', 'six'], ['sept', 'seven'], ['huit', 'eight']]);
    return [['aujourd’hui', 'today'], ['samedi', 'on Saturday'], ['dimanche', 'on Sunday'], ['chaque matin', 'every morning'],
      ['parfois', 'sometimes'], ['après le travail', 'after work'], [`à ${h} heures`, `at ${hEn} o'clock`]];
  },
  timeComma: true,
  dropFirst: () => false,
  finish: (x, question) => (question ? `${x} ?` : `${x}.`),
  clause: (s, verbForm, object) => `${subj(s, verbForm)} ${object}`,
  negative: (s, verbForm, t) => `${s.t === 'je' ? 'je' : s.t} ${el('ne', verbForm)} pas ${negObject(t.t)}`,
  past: (s, v, object) => `${subj(s, AVOIR[[1, 2, 3, 4, 6].indexOf(s.p)])} ${v.past} ${object}`,
  went: (s, place) => {
    const i = [1, 2, 3, 4, 6].indexOf(s.p), plural = s.p >= 4;
    const ending = (s.g === 'f' ? 'e' : '') + (plural ? 's' : '');
    return `${subj(s, ETRE[i])} allé${ending} ${place}`;
  },
  wentOther: (s, place) => (s.g === 'x' ? [`${subj(s, ETRE[[1, 2, 3, 4, 6].indexOf(s.p)])} allée${s.p >= 4 ? 's' : ''} ${place}`] : null),
  what: (s, verbForm) => [`${el('Qu’est-ce que', `${s.t} ${verbForm}`)}`, `${s.t[0].toUpperCase() + s.t.slice(1)} ${verbForm} quoi`],
  that: (main, clause) => (vowel(clause) ? `${main.slice(0, -1)}’${clause}` : `${main} ${clause}`),
});
