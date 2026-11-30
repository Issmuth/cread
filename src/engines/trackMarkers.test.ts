import type { RaceReader } from '../domain/races';
import { trackMarkers } from './raceViews';

const reader = (id: string, page: number, extra: Partial<RaceReader> = {}): RaceReader =>
  ({
    reader: { id, name: id, avatar: id === 'me' ? { kind: 'self' } : { kind: 'initial', letter: id[0] } },
    furthestPage: page,
    racePosition: page,
    checkpointsPassed: 0,
    checkpointsMet: 0,
    ...extra,
  }) as unknown as RaceReader;

const markers = (...pages: number[]) => pages.map((page) => ({ page }));

describe('trackMarkers', () => {
  it('leaves off the Checkpoints every racer has passed', () => {
    const race = { readers: [reader('me', 150), reader('ann', 70)], markers: markers(20, 40, 60, 120, 200) };
    expect(trackMarkers(race)).toEqual([120, 200]);
  });

  it('keeps the Checkpoint a racer is held at', () => {
    const race = { readers: [reader('me', 150), reader('ann', 60, { heldAt: 60 })], markers: markers(20, 60, 200) };
    expect(trackMarkers(race)).toEqual([60, 200]);
  });

  it('ignores racers who finished', () => {
    const race = { readers: [reader('me', 300), reader('ann', 10, { finishedOn: '2026-11-01' as never })], markers: markers(50, 400) };
    expect(trackMarkers(race)).toEqual([400]);
  });

  it('shows each page once', () => {
    expect(trackMarkers({ readers: [reader('me', 0)], markers: markers(30, 30, 50) })).toEqual([30, 50]);
  });

  it('caps the list, keeping every racer’s next Checkpoint and the nearest ahead', () => {
    const pages = Array.from({ length: 22 }, (_, i) => 20 * (i + 1)); // 20..440
    const race = { readers: [reader('me', 100), reader('ann', 300), reader('bob', 5)], markers: markers(...pages) };
    const shown = trackMarkers(race, 10);
    expect(shown).toHaveLength(10);
    expect(shown).toEqual([...shown].sort((a, b) => a - b));
    // each racer's next one
    expect(shown).toEqual(expect.arrayContaining([120, 320, 20]));
    // the last ones, far from everyone, are left off
    expect(shown).not.toContain(440);
  });
});
