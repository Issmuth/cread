import { BLANK, checkpointPassage, makeQuestion, makeQuestions, placeCheckpoints, sentencesIn, verifyQuestion } from './checkpoints';
import { canonicalise, locate } from './pagination';
import { CHECKPOINT_XP, passCheckpoint, raceGate, racePosition } from './raceGating';

const SENTENCES = [
  'The student climbed the narrow staircase to his garret under the roof.',
  'His landlady waited below with the samovar and an unpaid bill.',
  'Razumikhin offered him translations from the German for money.',
  'The stone in the courtyard hid the purse and the trinkets well.',
  'Nobody in the tavern noticed the feverish young man at the window.',
  'Sonia read the story of Lazarus aloud by the light of a candle.',
];
function makeBook(pages: number) {
  const text = Array.from({ length: 30 }, (_, i) =>
    Array.from({ length: 3 }, (_, j) => SENTENCES[(i * 3 + j) % SENTENCES.length]).join(' ')
  ).join('\n');
  return { id: 'crime', text, canonicalOffsets: canonicalise(text, pages) };
}

describe('placeCheckpoints', () => {
  it('places max(1, round(P / 20)) Checkpoints at min(20k, P), halves up', () => {
    expect(placeCheckpoints(1)).toEqual([1]);
    expect(placeCheckpoints(29)).toEqual([20]);
    expect(placeCheckpoints(30)).toEqual([20, 30]);
    expect(placeCheckpoints(50)).toEqual([20, 40, 50]);
    expect(placeCheckpoints(0)).toEqual([]);
    expect(checkpointPassage(50, 3)).toEqual({ from: 41, to: 50 });
    expect(checkpointPassage(50, 4)).toBeNull();
  });
});

describe('makeQuestion', () => {
  const book = makeBook(45);

  it('blanks a long word of a sentence in the Checkpoint pages, deterministically', () => {
    const res = makeQuestion(book, 2);
    if (!res.ok) throw new Error(res.reason);
    const { checkpoint: cp, sentence, blank } = res.question;
    const right = cp.answers[cp.rightIndex];
    expect(book.text.slice(blank.start, blank.end)).toBe(right);
    expect(right.length).toBeGreaterThanOrEqual(5);
    expect(cp.question).toBe(book.text.slice(sentence.start, blank.start) + BLANK + book.text.slice(blank.end, sentence.end));
    expect(new Set(cp.answers.map((a) => a.toLowerCase())).size).toBe(3);
    expect(cp.page).toBe(40);
    expect(cp.answerPage).toBe(locate(book.canonicalOffsets, sentence.start));
    expect(cp.answerPage).toBeGreaterThanOrEqual(21);
    expect(cp.answerPage).toBeLessThanOrEqual(40);
    expect(makeQuestion(makeBook(45), 2)).toEqual(res);
    expect(makeQuestions(book)).toHaveLength(2);
    expect(makeQuestion(book, 3)).toEqual({ ok: false, reason: 'no_such_checkpoint' });
  });
});

describe('verifyQuestion', () => {
  const book = makeBook(45);
  const draft = (rightAnswer: string, wrongAnswers: [string, string]) => ({ rightAnswer, wrongAnswers });

  it('finds an answer whose long words are in the passage and only it', () => {
    const res = verifyQuestion(draft('The narrow staircase', ['Behind the wallpaper', 'In the canal']), { from: 3, to: 7 }, book);
    expect(res.found).toBe(true);
    if (res.found) {
      expect(res.page).toBeGreaterThanOrEqual(3);
      expect(res.page).toBeLessThanOrEqual(7);
      const page = book.text.slice(book.canonicalOffsets[res.page - 1], book.canonicalOffsets[res.page]).toLowerCase();
      expect(page).toMatch(/\bnarrow\b/);
      expect(page).toMatch(/\bstaircase\b/);
    }
  });

  it('fails when the answer is missing or a wrong answer also matches', () => {
    expect(verifyQuestion(draft('In the canal', ['Under the stone', 'Up a tree']), { from: 1, to: 5 }, book)).toEqual({ found: false });
    expect(verifyQuestion(draft('Under the stone', ['The candle', 'Up a tree']), { from: 1, to: 5 }, book)).toEqual({ found: false });
    expect(verifyQuestion(draft('Under the stone', ['x', 'y']), { from: 9, to: 99 }, book)).toEqual({ found: false });
  });
});

describe('raceGating', () => {
  const cps = [20, 40, 60, 120];

  it('holds the race position at the first unpassed Checkpoint reached', () => {
    expect(racePosition(10, cps, [])).toBe(10);
    expect(racePosition(128, cps, [20, 40, 60])).toBe(120);
    expect(raceGate(70, cps, [20, 40])).toEqual({
      furthestPage: 70,
      racePosition: 60,
      checkpointsPassed: 2,
      checkpointsMet: 3,
      heldAt: 60,
    });
  });

  it('counts the pages past a passed Checkpoint and gives 30 XP', () => {
    const res = passCheckpoint(128, cps, [20, 40, 60], 120);
    expect(res).toMatchObject({ ok: true, pagesGained: 8, xp: CHECKPOINT_XP, passed: [20, 40, 60, 120] });
    expect(passCheckpoint(128, cps, [20], 130)).toEqual({ ok: false, reason: 'not_a_checkpoint' });
    expect(passCheckpoint(30, cps, [20], 40)).toEqual({ ok: false, reason: 'not_reached' });
    expect(passCheckpoint(30, cps, [20], 20)).toEqual({ ok: false, reason: 'already_passed' });
  });
});

describe('sentencesIn', () => {
  it('runs a sentence on past a title or an initial, but not past "I."', () => {
    const text = "'Now my dears,' said old Mrs. Rabbit, 'keep out of Mr. McGregor's garden.' J. Watson came. Taller than I. Then home.";
    const spans = sentencesIn(text, 0, text.length).map((s) => text.slice(s.start, s.end));
    expect(spans).toEqual([
      "'Now my dears,' said old Mrs. Rabbit, 'keep out of Mr. McGregor's garden.'",
      'J. Watson came.',
      'Taller than I.',
      'Then home.',
    ]);
  });
});
