/**
 * The real cover image of every Catalogue_Book (35.7), keyed by the book's key in `BOOKS` in
 * `design/app.js`, in the same order. Each file is `design/img/<key>.jpg` copied unchanged into
 * `assets/covers/`, or the front cover `scripts/build-spines.py` cuts from the user's photographs in
 * `../book covers` (UI review, 27 Nov 2026), which also gave the books after `womanwhite`.
 */

const files = {
  sleepyhollow: require('../../../assets/covers/sleepyhollow.jpg'),
  timemachine: require('../../../assets/covers/timemachine.jpg'),
  jekyll: require('../../../assets/covers/jekyll.jpg'),
  carol: require('../../../assets/covers/carol.jpg'),
  wallpaper: require('../../../assets/covers/wallpaper.jpg'),
  dracula: require('../../../assets/covers/dracula.jpg'),
  janeeyre: require('../../../assets/covers/janeeyre.jpg'),
  frankenstein: require('../../../assets/covers/frankenstein.jpg'),
  usher: require('../../../assets/covers/usher.jpg'),
  crime: require('../../../assets/covers/crime.jpg'),
  mummy: require('../../../assets/covers/mummy.jpg'),
  pride: require('../../../assets/covers/pride.jpg'),
  happyprince: require('../../../assets/covers/happyprince.jpg'),
  ripvanwinkle: require('../../../assets/covers/ripvanwinkle.jpg'),
  peterrabbit: require('../../../assets/covers/peterrabbit.jpg'),
  amontillado: require('../../../assets/covers/amontillado.jpg'),
  reddeath: require('../../../assets/covers/reddeath.jpg'),
  annakarenina: require('../../../assets/covers/annakarenina.jpg'),
  beetle: require('../../../assets/covers/beetle.jpg'),
  callwild: require('../../../assets/covers/callwild.jpg'),
  carmilla: require('../../../assets/covers/carmilla.jpg'),
  dubliners: require('../../../assets/covers/dubliners.jpg'),
  eightydays: require('../../../assets/covers/eightydays.jpg'),
  emma: require('../../../assets/covers/emma.jpg'),
  gatsby: require('../../../assets/covers/gatsby.jpg'),
  heartdark: require('../../../assets/covers/heartdark.jpg'),
  hound: require('../../../assets/covers/hound.jpg'),
  invisible: require('../../../assets/covers/invisible.jpg'),
  junglebook: require('../../../assets/covers/junglebook.jpg'),
  kidnapped: require('../../../assets/covers/kidnapped.jpg'),
  kinginyellow: require('../../../assets/covers/kinginyellow.jpg'),
  littlewomen: require('../../../assets/covers/littlewomen.jpg'),
  moonstone: require('../../../assets/covers/moonstone.jpg'),
  moreau: require('../../../assets/covers/moreau.jpg'),
  northanger: require('../../../assets/covers/northanger.jpg'),
  olivertwist: require('../../../assets/covers/olivertwist.jpg'),
  otranto: require('../../../assets/covers/otranto.jpg'),
  oz: require('../../../assets/covers/oz.jpg'),
  peterpan: require('../../../assets/covers/peterpan.jpg'),
  phantom: require('../../../assets/covers/phantom.jpg'),
  scarlet: require('../../../assets/covers/scarlet.jpg'),
  sevenstars: require('../../../assets/covers/sevenstars.jpg'),
  sherlock: require('../../../assets/covers/sherlock.jpg'),
  treasure: require('../../../assets/covers/treasure.jpg'),
  vampyre: require('../../../assets/covers/vampyre.jpg'),
  willows: require('../../../assets/covers/willows.jpg'),
  womanwhite: require('../../../assets/covers/womanwhite.jpg'),
  donquixote: require('../../../assets/covers/donquixote.jpg'),
  greatexpectations: require('../../../assets/covers/greatexpectations.jpg'),
  mrsdalloway: require('../../../assets/covers/mrsdalloway.jpg'),
  twocities: require('../../../assets/covers/twocities.jpg'),
  ageofinnocence: require('../../../assets/covers/ageofinnocence.jpg'),
  montecristo: require('../../../assets/covers/montecristo.jpg'),
  huckfinn: require('../../../assets/covers/huckfinn.jpg'),
  lesmis: require('../../../assets/covers/lesmis.jpg'),
  bovary: require('../../../assets/covers/bovary.jpg'),
  mobydick: require('../../../assets/covers/mobydick.jpg'),
  persuasion: require('../../../assets/covers/persuasion.jpg'),
  sense: require('../../../assets/covers/sense.jpg'),
  karamazov: require('../../../assets/covers/karamazov.jpg'),
  musketeers: require('../../../assets/covers/musketeers.jpg'),
  tomsawyer: require('../../../assets/covers/tomsawyer.jpg'),
  warandpeace: require('../../../assets/covers/warandpeace.jpg'),
  wuthering: require('../../../assets/covers/wuthering.jpg'),
};

/** Key of a Catalogue_Book's cover, the same as its key in the Prototype's `BOOKS`. */
export type CoverKey = keyof typeof files;

/** Metro asset id of each cover image, usable as an `Image` / `expo-image` source. */
export const COVERS: Readonly<Record<CoverKey, number>> = files;

export const COVER_KEYS = Object.keys(files) as readonly CoverKey[];

export function isCoverKey(key: string): key is CoverKey {
  return Object.prototype.hasOwnProperty.call(files, key);
}
