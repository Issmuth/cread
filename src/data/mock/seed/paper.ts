/**
 * Seed_Data: Paper_Shelves.
 *
 * Sources:
 * - Other members' paper books: design/app.js lines 427-441 (`const PAPER`: title, "author ·
 *   year", "condition · edition"; the fourth field, "On your Up next", is derived from the User's
 *   Up next and not stored).
 * - The User's paper shelf: design/index.html line 1230 (#exchange niche: Dracula, Jane Eyre,
 *   Sherlock Holmes, Treasure Island, Little Women closed to swaps, The Great Gatsby) and
 *   design/app.js line 782 (`EDITIONS`, "on your shelf since March"). Dracula's condition is
 *   "Good" (design/index.html line 1354, #swapoffer); the Prototype gives no condition for the
 *   other five, so they take the Add_Paper_Screen's default, "Good".
 * - Swaps done: design/app.js lines 716-718 (`SHELVES[*].sub`).
 */
import type { PaperBook, PaperCondition, ReaderId } from '@/domain';
import type { PaperOwnerRecord } from '../graph';
import { coverOf, META, spineOf, type CatalogueKey } from './books';
import { paperId } from './ids';
import { R, USER_ID } from './readers';
import type { SeedTime } from './seedTime';

/** `[full title, 'author · year', 'condition · edition']`, design/app.js lines 427-441. */
type PaperRow = readonly [title: string, by: string, copy: string];

export const PAPER: Readonly<Record<string, Readonly<Partial<Record<CatalogueKey, PaperRow>>>>> = {
  [R.iris]: {
    emma: ['Emma', 'Jane Austen · 1815', 'Good · Everyman, 1991'],
    olivertwist: ['Oliver Twist', 'Charles Dickens · 1838', 'Worn · Penguin, 1985'],
    moonstone: ['The Moonstone', 'Wilkie Collins · 1868', 'Good · Oxford, 2008'],
    annakarenina: ['Anna Karenina', 'Leo Tolstoy · 1878', 'Well loved · Vintage, 2001'],
    hound: ['The Hound of the Baskervilles', 'Arthur Conan Doyle · 1902', 'Good · Penguin, 2012'],
    womanwhite: ['The Woman in White', 'Wilkie Collins · 1860', 'Worn · Wordsworth, 1993'],
    junglebook: ['The Jungle Book', 'Rudyard Kipling · 1894', 'Good · Puffin, 1987'],
  },
  [R.marlow]: {
    beetle: ['The Beetle', 'Richard Marsh · 1897', 'Worn · Valancourt, 2008'],
    otranto: ['The Castle of Otranto', 'Horace Walpole · 1764', 'Good · Oxford, 2014'],
    vampyre: ['The Vampyre', 'John Polidori · 1819', 'Good · Penguin, 2005'],
    carmilla: ['Carmilla', 'J. Sheridan Le Fanu · 1872', 'Well loved · Dover, 1990'],
    kinginyellow: ['The King in Yellow', 'Robert W. Chambers · 1895', 'Good · Dover, 2010'],
    phantom: ['The Phantom of the Opera', 'Gaston Leroux · 1910', 'Worn · Penguin, 2012'],
    scarlet: ['The Scarlet Letter', 'Nathaniel Hawthorne · 1850', 'Good · Bantam, 1986'],
  },
  [R.ishmael]: {
    kidnapped: ['Kidnapped', 'Robert Louis Stevenson · 1886', 'Good · Puffin, 1994'],
    eightydays: ['Around the World in Eighty Days', 'Jules Verne · 1873', 'Worn · Penguin, 2004'],
    sevenstars: ['The Jewel of Seven Stars', 'Bram Stoker · 1903', 'Good · Penguin, 2008'],
    peterpan: ['Peter Pan and Wendy', 'J. M. Barrie · 1911', 'Well loved · Puffin, 1995'],
  },
  [R.pixel]: {
    willows: ['The Wind in the Willows', 'Kenneth Grahame · 1908', 'Worn · Methuen, 1971'],
    invisible: ['The Invisible Man', 'H. G. Wells · 1897', 'Good · Penguin, 2005'],
    moreau: ['The Island of Doctor Moreau', 'H. G. Wells · 1896', 'Well loved · Signet, 1988'],
    callwild: ['The Call of the Wild', 'Jack London · 1903', 'Good · Puffin, 1994'],
    heartdark: ['Heart of Darkness', 'Joseph Conrad · 1899', 'Worn · Penguin, 1995'],
  },
};

/** design/app.js line 782. */
export const EDITIONS: Readonly<Partial<Record<CatalogueKey, string>>> = {
  dracula: 'Penguin Classics, 2003',
  janeeyre: 'Oxford, 2008',
  sherlock: 'Wordsworth, 1992',
  treasure: 'Puffin, 1994',
  littlewomen: 'Vintage, 2012',
  gatsby: 'Penguin, 2000',
};

/** design/index.html line 1230, in shelf order, with whether each is open to swap. */
const MY_SHELF: readonly (readonly [CatalogueKey, boolean])[] = [
  ['dracula', true],
  ['janeeyre', true],
  ['sherlock', true],
  ['treasure', true],
  ['littlewomen', false],
  ['gatsby', true],
];

const CONDITIONS: readonly PaperCondition[] = ['Good', 'Worn', 'Well loved'];

function parseCondition(text: string): PaperCondition {
  const found = CONDITIONS.find((c) => c === text);
  if (!found) throw new Error(`Unknown paper condition "${text}"`);
  return found;
}

function paperBook(
  owner: ReaderId,
  key: CatalogueKey,
  fields: Pick<PaperBook, 'title' | 'author' | 'year' | 'condition' | 'edition' | 'openToSwap' | 'addedOn'>
): PaperBook {
  return {
    id: paperId(owner, key),
    owner,
    catalogueId: key,
    ...fields,
    spine: spineOf(key),
    cover: coverOf(key),
  };
}

/**
 * Every Paper_Shelf book. Other members' books are all open to swap (#theirshelf counts them all
 * as open, design/app.js line 740 "7 books open to swap"); the Prototype gives no date they were
 * shelved, so they count as shelved on 1 April. The User's books have been on the shelf "since
 * March": since the day the User was admitted, 30 March.
 */
export function seedPaperBooks(time: SeedTime): PaperBook[] {
  const mine = MY_SHELF.map(([key, open]) => {
    const [title, author, year] = META[key];
    return paperBook(USER_ID, key, {
      title,
      author,
      year,
      condition: 'Good',
      edition: EDITIONS[key],
      openToSwap: open,
      addedOn: time.shift('2027-03-30'),
    });
  });
  const theirs = Object.entries(PAPER).flatMap(([owner, books]) =>
    (Object.entries(books) as [CatalogueKey, PaperRow][]).map(([key, [title, by, copy]]) => {
      const [author, year] = by.split(' · ');
      const [condition, edition] = copy.split(' · ');
      return paperBook(owner, key, {
        title,
        author,
        year: Number(year),
        condition: parseCondition(condition),
        edition,
        openToSwap: true,
        addedOn: time.shift('2027-04-01'),
      });
    })
  );
  return [...mine, ...theirs];
}

/** design/app.js lines 716-718; PixelPioneer has no `SHELVES` entry and no swap done. */
export const PAPER_OWNERS: readonly PaperOwnerRecord[] = [
  { readerId: R.iris, swapsDone: 3 },
  { readerId: R.marlow, swapsDone: 1 },
  { readerId: R.ishmael, swapsDone: 0 },
  { readerId: R.pixel, swapsDone: 0 },
];
