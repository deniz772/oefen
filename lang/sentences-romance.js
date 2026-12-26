// Oefen — one sentence generator for French, Italian and Portuguese (and any language that works
// like them: subject, verb, object). Each language gives its words and a few rules (lang/sentences-fr.js…).
// Cards come out with `t` (the language) and `en`.

export const pick = (list) => list[Math.floor(Math.random() * list.length)];
export const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);

/**
 * person: 1 I, 2 you, 3 he/she/it, 4 we, 6 they. Verb forms are listed in that order:
 * [1, 2, 3, 4, 6]. A language may say "you" with the third-person form (Brazilian "você").
 */
export const slot = (p) => (p === 1 ? 0 : p === 2 ? 1 : p === 3 ? 2 : p === 4 ? 3 : 4);

export function romance(L) {
  const enThird = (s) => s.p === 3;
  const enForm = (v, s) => (enThird(s) ? v.third : v.base);

  function verbAndThing({ needsPast = false, allowHave = true } = {}) {
    const v = pick(L.verbs.filter((x) => (!needsPast || x.past) && (allowHave || !x.have)));
    const t = pick(L.things.filter((x) => x.kinds.some((k) => v.objects.includes(k))));
    return [v, t];
  }

  /** Main answer plus the version with or without the pronoun, where the language allows that. */
  function card(s, build, en, { question = false } = {}) {
    const end = (x) => L.finish(cap(x), question);
    const main = build(s, !L.dropFirst(s));
    const out = { t: end(main), en, also: [] };
    if (s.drop) {
      const other = build(s, L.dropFirst(s));
      if (other !== main) out.also.push(end(other));
    }
    return out;
  }

  const P = {
    statement() {
      const [v, t] = verbAndThing(), s = pick(L.subjects);
      return card(s, (s, withPronoun) => L.clause(s, v.present[slot(s.p)], t.t, withPronoun), `${cap(s.en)} ${enForm(v, s)} ${t.en}.`);
    },
    negation() {
      const [v, t] = verbAndThing(), s = pick(L.subjects);
      const dont = enThird(s) ? "doesn't" : "don't";
      return card(s, (s, withPronoun) => L.negative(s, v.present[slot(s.p)], t, withPronoun), `${cap(s.en)} ${dont} ${v.base} ${t.en}.`);
    },
    numbers() {
      const s = pick(L.subjects), [n, nEn] = pick(L.numbers), [pl, plEn] = pick(L.plurals);
      const have = L.verbs.find((v) => v.have);
      return card(s, (s, withPronoun) => L.clause(s, have.present[slot(s.p)], `${n} ${pl}`, withPronoun), `${cap(s.en)} ${enForm(have, s)} ${nEn} ${plEn}.`);
    },
    timeFirst() {
      const [v, t] = verbAndThing({ allowHave: false }), s = pick(L.subjects), [time, timeEn] = pick(L.presentTimes());
      const c = card(s, (s, withPronoun) => `${time}${L.timeComma ? ',' : ''} ${L.clause(s, v.present[slot(s.p)], t.t, withPronoun)}`, `${cap(timeEn)} ${s.en} ${enForm(v, s)} ${t.en}.`);
      const after = card(s, (s, withPronoun) => `${L.clause(s, v.present[slot(s.p)], t.t, withPronoun)} ${time}`, c.en);
      return { ...c, also: [...c.also, after.t, ...after.also] };
    },
    yesNoQuestion() {
      const [v, t] = verbAndThing(), s = pick(L.subjects.filter((x) => x.p !== 1));
      return card(s, (s) => L.clause(s, v.present[slot(s.p)], t.t, true), `${enThird(s) ? 'Does' : 'Do'} ${s.en} ${v.base} ${t.en}?`, { question: true });
    },
    whatQuestion() {
      const v = pick(L.verbs.filter((x) => x.askable)), s = pick(L.subjects.filter((x) => x.p !== 1 && x.pronoun));
      const answers = L.what(s, v.present[slot(s.p)]);
      return { t: L.finish(answers[0], true), en: `What ${enThird(s) ? 'does' : 'do'} ${s.en} ${v.base}?`, also: answers.slice(1).map((a) => L.finish(a, true)) };
    },
    perfect() {
      const [v, t] = verbAndThing({ needsPast: true }), s = pick(L.subjects);
      return card(s, (s, withPronoun) => L.past(s, v, t.t, withPronoun), `${cap(s.en)} ${v.pastEn} ${t.en}.`);
    },
    perfectWithTime() {
      const [v, t] = verbAndThing({ needsPast: true }), s = pick(L.subjects), [time, timeEn] = pick(L.pastTimes);
      return card(s, (s, withPronoun) => `${time}${L.timeComma ? ',' : ''} ${L.past(s, v, t.t, withPronoun)}`, `${cap(timeEn)} ${s.en} ${v.pastEn} ${t.en}.`);
    },
    wentTo() {
      const s = pick(L.subjects), [place, placeEn] = pick(L.places);
      const out = card(s, (s, withPronoun) => L.went(s, place, withPronoun), `${cap(s.en)} went ${placeEn}.`);
      // Where the ending shows who went (allé/allée, andato/andata), both are right for I, you and we.
      const other = L.wentOther?.(s, place);
      if (other) other.forEach((x) => out.also.push(L.finish(cap(x), false)));
      return out;
    },
    thatClause() {
      const [main, mainEn] = pick(L.mainClauses), s = pick(L.subjects);
      const [v, t] = verbAndThing({ needsPast: Math.random() < 0.5 });
      const usePast = v.past && Math.random() < 0.5;
      const en = `${mainEn} that ${s.en} ${usePast ? v.pastEn : enForm(v, s)} ${t.en}.`;
      return card(s, (s, withPronoun) => L.that(main, usePast ? L.past(s, v, t.t, withPronoun) : L.clause(s, v.present[slot(s.p)], t.t, withPronoun)), en);
    },
  };

  const MIX = {
    easy: ['statement', 'statement', 'negation', 'numbers'],
    medium: ['timeFirst', 'timeFirst', 'yesNoQuestion', 'whatQuestion', 'negation'],
    hard: ['perfect', 'perfectWithTime', 'wentTo', 'thatClause', 'thatClause'],
  };

  function generateSentences(difficulty, count, used = new Set()) {
    const out = [], seen = new Set(used);
    for (let attempts = 0; out.length < count && attempts < count * 40; attempts++) {
      const c = P[pick(MIX[difficulty])]();
      if (!seen.has(c.t)) { seen.add(c.t); out.push(c); }
    }
    return out;
  }

  const words = [
    ...L.subjects.map((s) => s.t), ...L.verbs.flatMap((v) => [...v.present, ...(Array.isArray(v.past) ? v.past : [v.past || ''])]),
    ...L.things.map((t) => t.t), ...L.numbers.map((n) => n[0]), ...L.plurals.map((p) => p[0]),
  ].filter(Boolean);

  return { generateSentences, GENERATOR_WORDS: words };
}
