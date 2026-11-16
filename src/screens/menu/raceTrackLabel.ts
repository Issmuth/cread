/** The race Track's accessibility label on the Reader_Menu_Screen (index.html:608). */
import type { CopyLookup } from '@/copy';
import type { RaceReader } from '@/domain';

/** "A", "A and B", "A, B and C". */
export function joinNames(t: CopyLookup, names: readonly string[]): string {
  if (names.length <= 1) return names[0] ?? '';
  const head = names.slice(0, -1).reduce((a, b) => t('reading.list', { a, b }));
  return t('reading.and', { a: head, b: names[names.length - 1] });
}

/** "Race positions: Irisftw ahead of you, PixelPioneer and Marlow_reads behind". */
export function raceTrackLabel(t: CopyLookup, others: readonly RaceReader[], page: number): string {
  const ordered = [...others].sort((a, b) => b.furthestPage - a.furthestPage);
  const ahead = ordered.filter((r) => r.furthestPage > page).map((r) => r.reader.name);
  const behind = ordered.filter((r) => r.furthestPage <= page).map((r) => r.reader.name);
  if (ahead.length > 0 && behind.length > 0) {
    return t('readerMenu.trackBoth', { ahead: joinNames(t, ahead), behind: joinNames(t, behind) });
  }
  if (ahead.length > 0) return t('readerMenu.trackAhead', { ahead: joinNames(t, ahead) });
  return t('readerMenu.trackBehind', { behind: joinNames(t, behind) });
}
