/**
 * Author portraits for the Checkpoint_Screen (35.8), keyed by the author name that `BOOKS` in
 * `design/app.js` gives the book (`a`). The Prototype has one portrait, `design/img/dostoevsky.png`,
 * shown for Crime and Punishment. A Bundled_Book whose author has no entry here draws its name
 * plate on an empty stage (35.9).
 */

const files = {
  Dostoevsky: require('../../../assets/portraits/dostoevsky.png'),
};

export type PortraitAuthor = keyof typeof files;

export const PORTRAITS: Readonly<Record<PortraitAuthor, number>> = files;

/** The portrait asset for an author, or `undefined` when none ships (35.9). */
export function portraitOf(author: string): number | undefined {
  return Object.prototype.hasOwnProperty.call(files, author) ? PORTRAITS[author as PortraitAuthor] : undefined;
}
