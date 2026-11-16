/**
 * The catalogue drawers' names (index.html:466-471, the Drawer_Screen heading at 501) and the drawer a
 * Drawer_Screen shows. The add slot and the "Add a book" buttons open Short reads (31.9).
 */
import { DRAWER_IDS, type DrawerId } from '@/domain';

export const DRAWER_NAME = {
  short: 'library.drawer.shortReads',
  gothic: 'library.drawer.gothic',
  russian: 'library.drawer.russianNovels',
  mystery: 'library.drawer.mystery',
  adventure: 'library.drawer.adventure',
  poetry: 'library.drawer.poetry',
} as const satisfies Readonly<Record<DrawerId, string>>;

/** The drawer the add slot opens. */
export const ADD_DRAWER: DrawerId = 'short';

export function isDrawerId(value: string | undefined): value is DrawerId {
  return value !== undefined && (DRAWER_IDS as readonly string[]).includes(value);
}
