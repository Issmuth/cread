/**
 * Seed_Data: the catalogue.
 *
 * Sources:
 * - `BOOKS`: design/app.js lines 9-57 (`const BOOKS`), all 47 entries in the Prototype's order.
 * - `META`: design/app.js lines 637-685 (`const META`), all 47 entries.
 * - `READ_MINUTES`: design/index.html lines 217-226 (First book options, `<em>` minutes) and
 *   lines 504-513 (Short reads / Ghost stories index cards, `.lc-head` minutes).
 */
import { BUNDLED_BOOKS } from '@/books/manifest';
import type { CoverKey } from '@/data/assets/covers';
import { COVER_STRIPS } from '@/data/assets/coverStrips';
import { isSpineKey } from '@/data/assets/spines';
import { makeSpine } from '@/engines/bookArt';
import type { BookMeta, CatalogueBook, CoverRef, SpineSpec } from '@/domain';

type BookFields = Omit<BookMeta, 'key'>;

/** design/app.js lines 9-57. */
export const BOOKS = {
  sleepyhollow: { t: 'Sleepy Hollow', a: 'Irving', w: 34, h: 140, b: 'calf', c: ['#555442', '#b4b194'] },
  timemachine: { t: 'Time Machine', a: 'Wells', w: 28, h: 132, b: 'gilt', orn: 'c', c: ['#947b5d', '#3a2615'] },
  jekyll: { t: 'Jekyll & Hyde', a: 'Stevenson', w: 30, h: 138, b: 'pb', c: ['#faf7d6', '#89836c'] },
  carol: { t: 'Christmas Carol', a: 'Dickens', w: 32, h: 144, c: ['#7a604a', '#dec7a8'] },
  wallpaper: { t: 'Yellow Wallpaper', a: 'Gilman', w: 28, h: 146, b: 'pb', c: ['#b68545', '#413928'] },
  dracula: { t: 'Dracula', a: 'Stoker', w: 38, h: 142, b: 'gilt', orn: '0', c: ['#eaca4a', '#c62a00'] },
  janeeyre: { t: 'Jane Eyre', a: 'Brontë', w: 34, h: 130, b: 'lat', c: ['#262626', '#b1b2b6'] },
  frankenstein: { t: 'Frankenstein', a: 'Shelley', w: 34, h: 136, b: 'twin', c: ['#eaebe5', '#708445'] },
  usher: { t: 'House of Usher', a: 'Poe', w: 30, h: 144, b: 'calf', c: ['#ecedee', '#383e44'] },
  crime: { t: 'Crime and Punishment', a: 'Dostoevsky', w: 38, h: 144, c: ['#b56a46', '#f5eedc'] },
  mummy: { t: 'Green Mummy', a: 'Hume', w: 30, h: 134, b: 'gilt', orn: 'b', c: ['#1a2826', '#a0ab7d'] },
  pride: { t: 'Pride and Prejudice', a: 'Austen', w: 34, h: 140, c: ['#585c50', '#f5eedc'] },
  happyprince: { t: 'Happy Prince', a: 'Wilde', w: 24, h: 126, b: 'gilt', orn: 'b', c: ['#bf712e', '#572100'] },
  ripvanwinkle: { t: 'Rip Van Winkle', a: 'Irving', w: 26, h: 136, b: 'calf', c: ['#39342c', '#9f978b'] },
  peterrabbit: { t: 'Peter Rabbit', a: 'Potter', w: 24, h: 112, b: 'gilt', c: ['#444844', '#e4d6a8'] },
  amontillado: { t: 'Amontillado', a: 'Poe', w: 24, h: 128, b: 'twin', c: ['#f3f0f1', '#462425'] },
  reddeath: { t: 'Red Death', a: 'Poe', w: 24, h: 124, b: 'twin', orn: 'c', c: ['#f3f0ee', '#561c15'] },
  annakarenina: { t: 'Anna Karenina', a: 'Tolstoy', w: 40, h: 146, b: 'twin', orn: 'b', c: ['#3d4d6c', '#a3a59e'] },
  beetle: { t: 'The Beetle', a: 'Marsh', w: 30, h: 134, b: 'gilt', orn: '0', c: ['#77282e', '#c49257'] },
  callwild: { t: 'Call of the Wild', a: 'London', w: 26, h: 132, c: ['#545e3f', '#bcbb88'] },
  carmilla: { t: 'Carmilla', a: 'Le Fanu', w: 24, h: 130, b: 'pb', c: ['#5a5358', '#090006'] },
  dubliners: { t: 'Dubliners', a: 'Joyce', w: 28, h: 134, b: 'pb', c: ['#6b6b69', '#121708'] },
  eightydays: { t: 'Eighty Days', a: 'Verne', w: 30, h: 138, b: 'lat', c: ['#47744e', '#e3ce8c'] },
  emma: { t: 'Emma', a: 'Austen', w: 36, h: 136, b: 'hubs', c: ['#ad8ea0', '#1e1814'] },
  gatsby: { t: 'Great Gatsby', a: 'Fitzgerald', w: 26, h: 138, b: 'pb', c: ['#e7bb52', '#766d3c'] },
  heartdark: { t: 'Heart of Darkness', a: 'Conrad', w: 24, h: 140, c: ['#748c53', '#243313'] },
  hound: { t: 'Baskervilles', a: 'Doyle', w: 30, h: 136, b: 'gilt', c: ['#a4170f', '#e79b68'] },
  invisible: { t: 'Invisible Man', a: 'Wells', w: 28, h: 130, b: 'calf', c: ['#87171e', '#e0866c'] },
  junglebook: { t: 'Jungle Book', a: 'Kipling', w: 32, h: 142, b: 'lat', c: ['#514f2f', '#b7a87a'] },
  kidnapped: { t: 'Kidnapped', a: 'Stevenson', w: 30, h: 132, b: 'hubs', orn: 'c', c: ['#d3a775', '#7c4511'] },
  kinginyellow: { t: 'King in Yellow', a: 'Chambers', w: 28, h: 142, b: 'calf', c: ['#191616', '#e6b266'] },
  littlewomen: { t: 'Little Women', a: 'Alcott', w: 36, h: 138, b: 'calf', c: ['#c3c4be', '#95608f'] },
  moonstone: { t: 'The Moonstone', a: 'Collins', w: 38, h: 144, b: 'twin', c: ['#120e08', '#bb3f14'] },
  moreau: { t: 'Dr Moreau', a: 'Wells', w: 26, h: 128, b: 'gilt', orn: '0', c: ['#cb9156', '#792909'] },
  northanger: { t: 'Northanger Abbey', a: 'Austen', w: 30, h: 146, c: ['#5d5c34', '#ecaf5b'] },
  olivertwist: { t: 'Oliver Twist', a: 'Dickens', w: 38, h: 140, b: 'twin', orn: 'c', c: ['#64876e', '#c3fdd5'] },
  otranto: { t: 'Otranto', a: 'Walpole', w: 26, h: 126, b: 'hubs', orn: 'b', c: ['#684630', '#d99b72'] },
  oz: { t: 'Wizard of Oz', a: 'Baum', w: 30, h: 140, b: 'lat', c: ['#918b67', '#641f17'] },
  peterpan: { t: 'Peter Pan', a: 'Barrie', w: 28, h: 136, b: 'gilt', c: ['#4f5027', '#bba375'] },
  phantom: { t: 'The Phantom', a: 'Leroux', w: 30, h: 132, b: 'pb', c: ['#e0cba7', '#be2c30'] },
  scarlet: { t: 'Scarlet Letter', a: 'Hawthorne', w: 30, h: 142, b: 'calf', c: ['#b83447', '#f5eedc'] },
  sevenstars: { t: 'Seven Stars', a: 'Stoker', w: 30, h: 134, b: 'gilt', c: ['#656051', '#d2c27c'] },
  sherlock: { t: 'Sherlock Holmes', a: 'Doyle', w: 32, h: 144, c: ['#2d6082', '#000216'] },
  treasure: { t: 'Treasure Island', a: 'Stevenson', w: 30, h: 146, b: 'twin', c: ['#5c4025', '#e7ac4a'] },
  vampyre: { t: 'The Vampyre', a: 'Polidori', w: 22, h: 122, b: 'gilt', orn: 'c', c: ['#410806', '#9c634a'] },
  willows: { t: 'Wind in the Willows', a: 'Grahame', w: 30, h: 144, c: ['#2d3a34', '#9a8858'] },
  womanwhite: { t: 'Woman in White', a: 'Collins', w: 38, h: 142, b: 'calf', c: ['#c1955e', '#5a4222'] },
  // From the user's photographs (UI review, 27 Nov 2026): no binding of their own, the colours
  // `scripts/build-spines.py` reads from each spine, or from the cover where none is pictured.
  donquixote: { t: 'Don Quixote', a: 'Cervantes', w: 30, h: 146, c: ['#262022', '#f8d882'] },
  greatexpectations: { t: 'Great Expectations', a: 'Dickens', w: 30, h: 140, c: ['#140909', '#b2a27d'] },
  mrsdalloway: { t: 'Mrs Dalloway', a: 'Woolf', w: 30, h: 132, c: ['#cd996a', '#35302d'] },
  twocities: { t: 'Two Cities', a: 'Dickens', w: 30, h: 142, c: ['#fffffb', '#424089'] },
  ageofinnocence: { t: 'Age of Innocence', a: 'Wharton', w: 30, h: 138, c: ['#823b2d', '#d2b457'] },
  montecristo: { t: 'Monte Cristo', a: 'Dumas', w: 30, h: 148, c: ['#754256', '#caad91'] },
  huckfinn: { t: 'Huckleberry Finn', a: 'Twain', w: 30, h: 136, c: ['#284035', '#9e824a'] },
  lesmis: { t: 'Les Misérables', a: 'Hugo', w: 30, h: 148, c: ['#f6f3e0', '#3f5a7d'] },
  bovary: { t: 'Madame Bovary', a: 'Flaubert', w: 30, h: 134, c: ['#626855', '#e8dcc8'] },
  mobydick: { t: 'Moby Dick', a: 'Melville', w: 30, h: 144, c: ['#231f20', '#85b8cc'] },
  persuasion: { t: 'Persuasion', a: 'Austen', w: 30, h: 132, c: ['#d26274', '#f5eedc'] },
  sense: { t: 'Sense and Sensibility', a: 'Austen', w: 30, h: 138, c: ['#f5a3c7', '#a75585'] },
  karamazov: { t: 'Brothers Karamazov', a: 'Dostoevsky', w: 30, h: 146, c: ['#121518', '#ded5b2'] },
  musketeers: { t: 'Three Musketeers', a: 'Dumas', w: 30, h: 142, c: ['#492e41', '#97735f'] },
  tomsawyer: { t: 'Tom Sawyer', a: 'Twain', w: 30, h: 134, c: ['#d5c296', '#8e714b'] },
  warandpeace: { t: 'War and Peace', a: 'Tolstoy', w: 30, h: 148, c: ['#664137', '#b5916e'] },
  wuthering: { t: 'Wuthering Heights', a: 'Brontë', w: 30, h: 138, c: ['#015927', '#f5eedc'] },
} as const satisfies Record<CoverKey, BookFields>;

/** A catalogue key: a key of `BOOKS`, the same as the cover file's name. */
export type CatalogueKey = keyof typeof BOOKS;

/** `[full title, author, year, Canonical_Pages, about]`, design/app.js lines 637-685. */
type MetaRow = readonly [title: string, author: string, year: number, pages: number, about: string];

export const META: Readonly<Record<CatalogueKey, MetaRow>> = {
  sleepyhollow: ['The Legend of Sleepy Hollow', 'Washington Irving', 1820, 42, "A schoolmaster courts a farmer's daughter in a Dutch valley, then rides home past the place where the Headless Horseman is seen."],
  timemachine: ['The Time Machine', 'H. G. Wells', 1895, 104, 'A Victorian inventor travels to the year 802,701 and finds the human race split in two.'],
  jekyll: ['Strange Case of Dr Jekyll and Mr Hyde', 'Robert Louis Stevenson', 1886, 92, 'A London lawyer asks why his respectable friend has left everything to a brute called Hyde.'],
  carol: ['A Christmas Carol', 'Charles Dickens', 1843, 104, 'A miser is visited by three spirits on Christmas Eve and given one night to change.'],
  wallpaper: ['The Yellow Wallpaper', 'Charlotte Perkins Gilman', 1892, 28, 'A woman confined to a rented nursery for a rest cure begins to see someone moving behind the wallpaper.'],
  dracula: ['Dracula', 'Bram Stoker', 1897, 418, "Told in diaries and letters: a solicitor's visit to a Transylvanian count, and what follows him back to England."],
  janeeyre: ['Jane Eyre', 'Charlotte Brontë', 1847, 532, 'An orphan becomes governess at Thornfield Hall, where the master keeps something on the third floor.'],
  frankenstein: ['Frankenstein', 'Mary Shelley', 1818, 280, 'A student builds a living man from the dead and runs from what he has made.'],
  usher: ['The Fall of the House of Usher', 'Edgar Allan Poe', 1839, 24, 'A man visits a sick childhood friend in a cracked and failing house.'],
  crime: ['Crime and Punishment', 'Fyodor Dostoevsky', 1866, 430, 'A poor former student in St Petersburg kills a pawnbroker to prove a theory, then cannot live with it.'],
  mummy: ['The Green Mummy', 'Fergus Hume', 1908, 295, 'A mummy bought for a museum arrives in its case with a freshly murdered man inside.'],
  pride: ['Pride and Prejudice', 'Jane Austen', 1813, 476, 'The five Bennet sisters need husbands and their mother lets nobody forget it. Elizabeth, the second, would rather be right than married.'],
  happyprince: ['The Happy Prince and Other Tales', 'Oscar Wilde', 1888, 64, 'A gilded statue asks a swallow to strip him of his gold and give it to the poor of the city.'],
  ripvanwinkle: ['Rip Van Winkle', 'Washington Irving', 1819, 40, 'A villager falls asleep in the Catskills and wakes twenty years later in a different country.'],
  peterrabbit: ['The Tale of Peter Rabbit', 'Beatrix Potter', 1902, 58, "A disobedient rabbit goes into Mr McGregor's garden and only just gets out."],
  amontillado: ['The Cask of Amontillado', 'Edgar Allan Poe', 1846, 12, 'At carnival a man leads the friend who insulted him into the family vaults, promising rare wine.'],
  reddeath: ['The Masque of the Red Death', 'Edgar Allan Poe', 1842, 10, 'A prince shuts his court inside an abbey to wait out a plague, and gives a masked ball.'],
  annakarenina: ['Anna Karenina', 'Leo Tolstoy', 1878, 864, 'A married woman in St Petersburg falls for a cavalry officer, and society closes against her.'],
  beetle: ['The Beetle', 'Richard Marsh', 1897, 352, 'A shape-changing creature from Egypt stalks a London politician. It outsold Dracula the year both came out.'],
  callwild: ['The Call of the Wild', 'Jack London', 1903, 120, 'A house dog is stolen and sold as a sled dog in the Klondike gold rush.'],
  carmilla: ['Carmilla', 'J. Sheridan Le Fanu', 1872, 108, 'A lonely girl in a Styrian castle befriends a guest who sleeps all day.'],
  dubliners: ['Dubliners', 'James Joyce', 1914, 224, 'Fifteen stories of ordinary Dublin lives, each ending on a small moment of seeing clearly.'],
  eightydays: ['Around the World in Eighty Days', 'Jules Verne', 1873, 240, 'A London gentleman bets his fortune that he can circle the globe in eighty days.'],
  emma: ['Emma', 'Jane Austen', 1815, 474, "A rich young woman in a country village arranges other people's marriages and gets every one wrong."],
  gatsby: ['The Great Gatsby', 'F. Scott Fitzgerald', 1925, 180, 'A summer on Long Island with a millionaire who throws his parties for one woman across the bay.'],
  heartdark: ['Heart of Darkness', 'Joseph Conrad', 1899, 96, 'A riverboat captain goes up the Congo to bring back a trader who has gone too far.'],
  hound: ['The Hound of the Baskervilles', 'Arthur Conan Doyle', 1902, 256, 'Holmes and Watson look into a family curse and a giant hound on Dartmoor.'],
  invisible: ['The Invisible Man', 'H. G. Wells', 1897, 160, 'A scientist who has made himself invisible cannot find a way back.'],
  junglebook: ['The Jungle Book', 'Rudyard Kipling', 1894, 212, 'A boy raised by wolves in the Indian jungle, and other animal tales.'],
  kidnapped: ['Kidnapped', 'Robert Louis Stevenson', 1886, 288, 'A young Scot is sold onto a ship by his uncle and escapes across the Highlands with a Jacobite.'],
  kinginyellow: ['The King in Yellow', 'Robert W. Chambers', 1895, 256, 'Stories about a play that drives everyone who reads it mad.'],
  littlewomen: ['Little Women', 'Louisa May Alcott', 1868, 528, 'Four sisters grow up in Massachusetts while their father is away at war.'],
  moonstone: ['The Moonstone', 'Wilkie Collins', 1868, 528, 'A sacred Indian diamond vanishes from a Yorkshire house the night after a birthday party.'],
  moreau: ['The Island of Doctor Moreau', 'H. G. Wells', 1896, 144, 'A shipwrecked man lands on an island where a surgeon is making animals into men.'],
  northanger: ['Northanger Abbey', 'Jane Austen', 1817, 256, 'A young reader of Gothic novels is invited to an abbey and expects the worst of it.'],
  olivertwist: ['Oliver Twist', 'Charles Dickens', 1838, 554, 'A workhouse orphan runs away to London and falls in with a gang of pickpockets.'],
  otranto: ['The Castle of Otranto', 'Horace Walpole', 1764, 112, 'A giant helmet falls from the sky and kills a prince on his wedding day. The first Gothic novel.'],
  oz: ['The Wonderful Wizard of Oz', 'L. Frank Baum', 1900, 154, 'A Kansas girl is carried by a cyclone to a land of witches and walks to the Emerald City to ask the way home.'],
  peterpan: ['Peter Pan and Wendy', 'J. M. Barrie', 1911, 208, 'Three London children fly to Neverland with a boy who will not grow up.'],
  phantom: ['The Phantom of the Opera', 'Gaston Leroux', 1910, 304, 'Something lives under the Paris Opera, and it is teaching a young singer.'],
  scarlet: ['The Scarlet Letter', 'Nathaniel Hawthorne', 1850, 272, 'A woman in Puritan Boston is made to wear a red A, and will not name the father.'],
  sevenstars: ['The Jewel of Seven Stars', 'Bram Stoker', 1903, 288, 'An Egyptologist falls into a trance while trying to wake an ancient queen.'],
  sherlock: ['The Adventures of Sherlock Holmes', 'Arthur Conan Doyle', 1892, 307, "Twelve cases for the detective of Baker Street, from a king's blackmail to a speckled band."],
  treasure: ['Treasure Island', 'Robert Louis Stevenson', 1883, 292, "A boy finds a pirate's map and sails for the treasure with a one-legged cook."],
  vampyre: ['The Vampyre', 'John Polidori', 1819, 32, 'A young Englishman travels with a cold, charming lord. The first vampire story in English.'],
  willows: ['The Wind in the Willows', 'Kenneth Grahame', 1908, 302, 'A mole, a water rat, a badger and a reckless toad along an English river.'],
  womanwhite: ['The Woman in White', 'Wilkie Collins', 1860, 672, 'A drawing master meets a woman dressed in white on a moonlit road, newly escaped from an asylum.'],
  donquixote: ['Don Quixote', 'Miguel de Cervantes', 1605, 1072, 'A country gentleman reads so many romances of chivalry that he rides out as a knight, with a farmer for his squire.'],
  greatexpectations: ['Great Expectations', 'Charles Dickens', 1861, 544, "A blacksmith's boy is given money from an unnamed patron and sent to London to become a gentleman."],
  mrsdalloway: ['Mrs Dalloway', 'Virginia Woolf', 1925, 194, 'One June day in London as a society hostess prepares for her party, and a shell-shocked soldier crosses the same streets.'],
  twocities: ['A Tale of Two Cities', 'Charles Dickens', 1859, 448, 'A French aristocrat who gave up his name, the woman he loves and a dissolute lawyer, between London and revolutionary Paris.'],
  ageofinnocence: ['The Age of Innocence', 'Edith Wharton', 1920, 368, 'A New York lawyer engaged to the right young woman falls for her scandalous cousin back from Europe.'],
  montecristo: ['The Count of Monte Cristo', 'Alexandre Dumas', 1844, 1276, 'A sailor betrayed on his wedding day escapes from an island prison after fourteen years, rich and patient.'],
  huckfinn: ['Adventures of Huckleberry Finn', 'Mark Twain', 1884, 366, 'A boy fakes his own death and rafts down the Mississippi with Jim, a man escaping slavery.'],
  lesmis: ['Les Misérables', 'Victor Hugo', 1862, 1463, 'A convict released after nineteen years breaks parole, becomes a mayor, and is hunted by a policeman who never forgets.'],
  bovary: ['Madame Bovary', 'Gustave Flaubert', 1857, 384, "A doctor's wife in a Normandy town wants the life the novels promised her, and borrows to pay for it."],
  mobydick: ['Moby-Dick', 'Herman Melville', 1851, 635, 'Ishmael ships on the Pequod, whose captain means to hunt down the white whale that took his leg.'],
  persuasion: ['Persuasion', 'Jane Austen', 1817, 272, 'Eight years after she was talked out of marrying a sailor, Anne Elliot meets him again, now a rich captain.'],
  sense: ['Sense and Sensibility', 'Jane Austen', 1811, 409, 'Two sisters, one guarded and one headlong, lose their home and fall in love on very different terms.'],
  karamazov: ['The Brothers Karamazov', 'Fyodor Dostoevsky', 1880, 824, 'Three brothers and a hated father in a provincial town, and the murder that tests what each believes.'],
  musketeers: ['The Three Musketeers', 'Alexandre Dumas', 1844, 625, "A Gascon youth comes to Paris to join the King's Musketeers and duels three of them on his first day."],
  tomsawyer: ['The Adventures of Tom Sawyer', 'Mark Twain', 1876, 274, 'A boy on the Mississippi whitewashes a fence, runs off to be a pirate and witnesses a murder in a graveyard.'],
  warandpeace: ['War and Peace', 'Leo Tolstoy', 1869, 1225, "Five aristocratic families through Napoleon's invasion of Russia, from the ballroom to Borodino."],
  wuthering: ['Wuthering Heights', 'Emily Brontë', 1847, 416, 'A foundling taken in at a farmhouse on the Yorkshire moors, and the love for Catherine that outlasts them both.'],
};

/** Minutes the Prototype prints for a book (First book options and index cards). */
export const READ_MINUTES: Readonly<Partial<Record<CatalogueKey, number>>> = {
  happyprince: 20,
  ripvanwinkle: 35,
  peterrabbit: 5,
  amontillado: 10,
  reddeath: 12,
  wallpaper: 25,
};

/**
 * Minutes for a book the Prototype prints no minutes for: its pages at the default Reading_Pace of
 * 1.5 minutes a page (Glossary, Reading_Pace).
 */
export const DEFAULT_MINUTES_PER_PAGE = 1.5;

export const CATALOGUE_KEYS = Object.keys(BOOKS) as readonly CatalogueKey[];

/** The `BOOKS` table as `BookMeta` records, in the Prototype's order. */
export function bookMetas(): BookMeta[] {
  return CATALOGUE_KEYS.map((key) => ({ key, ...(BOOKS[key] as BookFields) }));
}

/**
 * The Spine of a catalogue book, made by `makeSpine` like any book's: its `BOOKS` height and colours,
 * its pages, its spine image where one is bundled, else its cover and the strip worked out for it.
 */
export function spineOf(key: CatalogueKey): SpineSpec {
  const b: BookFields = BOOKS[key];
  return makeSpine({
    title: b.t,
    pages: META[key][3],
    h: b.h,
    colours: b.c,
    ...(isSpineKey(key) ? { spine: { kind: 'catalogue', key } } : {}),
    cover: coverOf(key),
    ...(COVER_STRIPS[key] !== undefined ? { strip: COVER_STRIPS[key] } : {}),
  });
}

/** The cover of a catalogue book: `img/<key>.<x || 'jpg'>` (`coverOf` in design/app.js line 382). */
export function coverOf(key: CatalogueKey): CoverRef {
  const b: BookFields = BOOKS[key];
  return { kind: 'catalogue', key, ext: b.x ?? 'jpg' };
}

const BUNDLED = new Set<string>(BUNDLED_BOOKS.map((b) => b.id));

/**
 * Chapter counts of books with no bundled text, where the Prototype states one: Frankenstein's
 * 24 chapters behind "A chapter a day · Done in 24 days" (design/index.html line 1131).
 */
const CHAPTERS: Readonly<Partial<Record<CatalogueKey, number>>> = { frankenstein: 24 };

/** Every Catalogue_Book, from `BOOKS` and `META`. */
export function catalogue(): CatalogueBook[] {
  return CATALOGUE_KEYS.map((key) => {
    const b: BookFields = BOOKS[key];
    const [title, author, year, pages, description] = META[key];
    return {
      id: key,
      title,
      author,
      surname: b.a,
      year,
      pages,
      readMinutes: READ_MINUTES[key] ?? Math.round(pages * DEFAULT_MINUTES_PER_PAGE),
      cover: coverOf(key),
      spine: spineOf(key),
      bundled: BUNDLED.has(key),
      description,
      ...(CHAPTERS[key] !== undefined ? { chapters: CHAPTERS[key] } : {}),
    };
  });
}
