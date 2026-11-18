/**
 * The readers a written Checkpoint is for, as the Write_Screen and the Races_Screen name them
 * (44.1, 44.8): "PixelPioneer", "PixelPioneer and Marlow_reads", "A, B and C".
 */
import type { useCopy } from '@/copy';

type Translate = ReturnType<typeof useCopy>;

export function readerList(names: readonly string[], t: Translate): string {
  if (names.length <= 1) return names[0] ?? '';
  const head = names.slice(0, -1).reduce((a, b) => t('write.list', { a, b }));
  return t('write.and', { a: head, b: names[names.length - 1] });
}
