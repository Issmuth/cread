/**
 * The Screen_Gallery's table (Requirement 84.1, 84.2): the 52 screens in the Prototype's eight groups,
 * and for each the route params, or the step, that gives the Seed_Data state the Prototype shows.
 *
 * - The Friend_Screen and Their_Shelf_Screen show Irisftw (`frWho='iris'`, `tsWho='iris'`,
 *   app.js:446, 742); the Margin note is Dracula page 78 from Night Shift (index.html:1142).
 * - The Swap_Done_Screen and Swap_Chat_Screen need a Swap: PixelPioneer's request for Dracula is
 *   agreed with The Wind in the Willows picked (index.html:1387) unless a Swap is already under way.
 */
import type { Repositories } from '@/data/repositories';
import { CLUB_NIGHT_SHIFT, paperId, READ_ALONG_DRACULA, REQUEST_PIXEL_DRACULA } from '@/data/mock/seed/ids';
import { SCREEN_IDS, type ScreenId } from '@/navigation';

export type GalleryGroup = 'start' | 'today' | 'library' | 'reading' | 'races' | 'club' | 'exchange' | 'you';

/** Each group's first screen number (`.group` sections of index.html). */
const GROUP_STARTS: readonly (readonly [GalleryGroup, number])[] = [
  ['start', 1],
  ['today', 10],
  ['library', 15],
  ['reading', 19],
  ['races', 29],
  ['club', 33],
  ['exchange', 40],
  ['you', 47],
];

export interface GallerySection {
  readonly group: GalleryGroup;
  readonly title: `gallery.group.${GalleryGroup}`;
  readonly screens: readonly ScreenId[];
}

/** The 52 screens, by group, in the Prototype's order. */
export const GALLERY_SECTIONS: readonly GallerySection[] = GROUP_STARTS.map(([group, first], i) => {
  const next = GROUP_STARTS[i + 1]?.[1] ?? SCREEN_IDS.length + 1;
  return {
    group,
    title: `gallery.group.${group}`,
    screens: SCREEN_IDS.slice(first - 1, next - 1),
  };
});

type Params = Readonly<Record<string, string>>;

const PIXEL = 'pixel';
const WILLOWS = paperId(PIXEL, 'willows');

/** The Swap the Prototype's slip and chat show: one under way, else Dracula for the Willows agreed now. */
async function prototypeSwap(repos: Repositories): Promise<Params> {
  const under = (await repos.swap.list()).find((v) => v.swap.state === 'open');
  if (under !== undefined) return { swap: under.swap.id };
  const theirs = await repos.exchange.theirShelf(PIXEL);
  const pick = theirs.books.find((b) => b.id === WILLOWS && b.openToSwap) ?? theirs.books.find((b) => b.openToSwap);
  const swap = pick === undefined ? null : await repos.exchange.answer(REQUEST_PIXEL_DRACULA, { accept: true, pickedBookId: pick.id });
  if (swap === null) throw new Error('No Swap could be agreed for the gallery');
  return { swap: swap.id };
}

const FIXED: Partial<Record<ScreenId, Params>> = {
  // index.html:798-805 shows "You finished it" for Crime and Punishment, which the User is still
  // reading; opening the screen finishes nothing, so the gallery shows a book already finished.
  finished: { book: 'timemachine' },
  note: { book: 'dracula', page: '78', club: CLUB_NIGHT_SHIFT },
  club: { club: CLUB_NIGHT_SHIFT },
  members: { club: CLUB_NIGHT_SHIFT },
  readalong: { readalong: READ_ALONG_DRACULA },
  friend: { who: 'iris' },
  theirshelf: { who: 'iris' },
  swapoffer: { request: REQUEST_PIXEL_DRACULA },
};

/** The route params that open `id` as the Prototype shows it, after any step that state needs. */
export async function galleryParams(id: ScreenId, repos: Repositories): Promise<Params | undefined> {
  if (id === 'swapdone' || id === 'swapchat') return prototypeSwap(repos);
  return FIXED[id];
}
