/**
 * Seed_Data: this week's global ranking (UI review: one league of every reader, no tiers).
 *
 * Source: design/index.html lines 966-982 (#league) and 886-888 (#race league block): Thornfield
 * 904, Ishmael_at_sea 861, PixelPioneer 790, Quillon 412, the User 388, Irisftw 371, Marlow_reads
 * 340, Clerval 322, Bartleby 96 and Havisham 71 XP at ranks 1, 2, 3, 6, 7, 8, 10, 11, 25 and 26;
 * "The week ends Monday at 09:00".
 *
 * The sample ranks 30 readers but the Prototype shows only these ten. The other twenty
 * ranks (4, 5, 9, 12 to 24, 27 to 30) are placeholder readers whose XP is spaced evenly between
 * the ranks the Prototype shows, so every printed rank and XP is kept. Their names are
 * placeholders and should be replaced if the design adds them.
 */
import type { LeagueRecord, LeagueRowRecord, ReaderRecord } from '../graph';
import { R, USER_ID } from './readers';
import type { SeedTime } from './seedTime';

/** The ranks and XP the Prototype prints. */
const SHOWN: readonly (readonly [rank: number, readerId: string, xp: number])[] = [
  [1, R.thornfield, 904],
  [2, R.ishmael, 861],
  [3, R.pixel, 790],
  [6, R.quillon, 412],
  [7, USER_ID, 388],
  [8, R.iris, 371],
  [10, R.marlow, 340],
  [11, R.clerval, 322],
  [25, R.bartleby, 96],
  [26, R.havisham, 71],
];

export const LEAGUE_SIZE = 30;

const fillerId = (rank: number) => `league-filler-${String(rank).padStart(2, '0')}`;

/** XP for an unshown rank, spaced evenly between the shown ranks around it (0 below the last). */
function fillerXp(rank: number): number {
  const above = [...SHOWN].reverse().find(([r]) => r < rank);
  const below = SHOWN.find(([r]) => r > rank) ?? [LEAGUE_SIZE + 1, '', 0];
  if (!above) throw new Error(`No shown rank above ${rank}`);
  const [r0, , x0] = above;
  const [r1, , x1] = below;
  return Math.round(x0 - ((x0 - x1) * (rank - r0)) / (r1 - r0));
}

const UNSHOWN = Array.from({ length: LEAGUE_SIZE }, (_, i) => i + 1).filter((r) => !SHOWN.some(([s]) => s === r));

/** The placeholder readers of the unshown ranks. */
export function leagueFillerReaders(): ReaderRecord[] {
  return UNSHOWN.map((rank) => ({
    id: fillerId(rank),
    name: `reader_${String(rank).padStart(2, '0')}`,
    avatar: { kind: 'letter', letter: 'R' },
  }));
}

export function seedLeague(time: SeedTime): LeagueRecord {
  const rows: LeagueRowRecord[] = Array.from({ length: LEAGUE_SIZE }, (_, i) => {
    const rank = i + 1;
    const shown = SHOWN.find(([r]) => r === rank);
    return shown ? { readerId: shown[1], xp: shown[2] } : { readerId: fillerId(rank), xp: fillerXp(rank) };
  });
  return { weekEndsAt: time.at(time.next(1), '09:00'), rows };
}
