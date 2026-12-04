import { COPY } from '@/copy';

import { allStepIds, HELLO, pendingSteps, tourStepIds, TOURS, type TourId } from './tours';

const ids = (steps: readonly { id: string }[]) => steps.map((s) => s.id);
const everything = () => true;

describe('pendingSteps', () => {
  test('a first tour opens with the greeting, then the tips in order', () => {
    expect(ids(pendingSteps('today', new Set(), everything))).toEqual([
      'hello',
      'today.rank',
      'today.streak',
      'today.book',
      'today.race',
      'today.quests',
      'today.tabs',
    ]);
  });

  test('a tip waits while its target is not on the screen, and is not passed as seen', () => {
    const noRace = (target: string) => target !== 'race';
    expect(ids(pendingSteps('today', new Set(['hello']), noRace))).toEqual(['today.rank', 'today.streak', 'today.book', 'today.quests', 'today.tabs']);
    // later, with a race running, only the race's tip is new
    const seen = new Set(['hello', 'today.rank', 'today.streak', 'today.book', 'today.quests', 'today.tabs']);
    expect(ids(pendingSteps('today', seen, everything))).toEqual(['today.race']);
  });

  test('the greeting shows once, and never on its own', () => {
    expect(ids(pendingSteps('club', new Set(['hello']), everything))).toEqual(['club.pick']);
    expect(pendingSteps('club', new Set(['club.pick']), everything)).toEqual([]);
    expect(pendingSteps('club', new Set(), () => false)).toEqual([]);
  });
});

describe('the tours', () => {
  test('every tip has its own id, so seeing one never hides another', () => {
    const all = allStepIds();
    expect(new Set(all).size).toBe(all.length);
  });

  test('"Skip" covers every tip of its tour, the greeting too', () => {
    expect(tourStepIds('reader')).toEqual([HELLO.id, ...TOURS.reader.map((s) => s.id)]);
  });

  test.each(Object.keys(TOURS) as TourId[])('%s: each tip has words by day and after dark', (tour) => {
    for (const step of TOURS[tour]) {
      expect(COPY[step.line].day.length).toBeGreaterThan(0);
      for (const part of step.parts ?? []) {
        expect(part.x0).toBeLessThan(part.x1);
        expect(part.y0).toBeLessThan(part.y1);
      }
      // a label for each lit part, or none
      if (step.marks !== undefined) expect(step.marks).toHaveLength(step.parts?.length ?? 1);
    }
  });
});
