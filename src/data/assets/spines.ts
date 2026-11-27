/**
 * The photographed spine of each Catalogue_Book that has one (UI review, 27 Nov 2026), cut by
 * `scripts/build-spines.py` from the user's images in `../book covers` and keyed like `COVERS`. A book
 * missing here has its title printed over a strip of its cover instead.
 */

const files = {
  ageofinnocence: require('../../../assets/spines/ageofinnocence.jpg'),
  annakarenina: require('../../../assets/spines/annakarenina.jpg'),
  crime: require('../../../assets/spines/crime.jpg'),
  emma: require('../../../assets/spines/emma.jpg'),
  gatsby: require('../../../assets/spines/gatsby.jpg'),
  greatexpectations: require('../../../assets/spines/greatexpectations.jpg'),
  huckfinn: require('../../../assets/spines/huckfinn.jpg'),
  janeeyre: require('../../../assets/spines/janeeyre.jpg'),
  karamazov: require('../../../assets/spines/karamazov.jpg'),
  lesmis: require('../../../assets/spines/lesmis.jpg'),
  littlewomen: require('../../../assets/spines/littlewomen.jpg'),
  mobydick: require('../../../assets/spines/mobydick.jpg'),
  montecristo: require('../../../assets/spines/montecristo.jpg'),
  mrsdalloway: require('../../../assets/spines/mrsdalloway.jpg'),
  musketeers: require('../../../assets/spines/musketeers.jpg'),
  persuasion: require('../../../assets/spines/persuasion.jpg'),
  pride: require('../../../assets/spines/pride.jpg'),
  sense: require('../../../assets/spines/sense.jpg'),
  tomsawyer: require('../../../assets/spines/tomsawyer.jpg'),
  twocities: require('../../../assets/spines/twocities.jpg'),
  warandpeace: require('../../../assets/spines/warandpeace.jpg'),
  wuthering: require('../../../assets/spines/wuthering.jpg'),
};

export type SpineKey = keyof typeof files;

/** Metro asset id of each spine image. */
export const SPINES: Readonly<Record<SpineKey, number>> = files;

export function isSpineKey(key: string): key is SpineKey {
  return Object.prototype.hasOwnProperty.call(files, key);
}
