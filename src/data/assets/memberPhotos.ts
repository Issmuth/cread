/**
 * The member photos the Prototype shows (`img/iris.png` for Irisftw and `img/pixel.png` for
 * PixelPioneer), keyed as in `SHELVES` and `FRIENDS` in `design/app.js`. Seed_Data references them,
 * so they ship (8.7); every other member draws a letter avatar.
 */

const files = {
  iris: require('../../../assets/avatars/iris.png'),
  pixel: require('../../../assets/avatars/pixel.png'),
};

export type MemberPhotoKey = keyof typeof files;

export const MEMBER_PHOTOS: Readonly<Record<MemberPhotoKey, number>> = files;
