/**
 * The saved typeface and spacing as the Settings_Screen's "Reading aids" row shows them (42.8,
 * index.html:1575): "Literata, normal".
 */
import { useCopy } from '@/copy';
import { useAidsStore } from '@/state/aids';

export function useAidsSummary(): string {
  const t = useCopy();
  const typeface = useAidsStore((s) => s.typeface);
  const spacing = useAidsStore((s) => s.spacing);
  return t('readingAids.summary', { face: t(`readingAids.${typeface}`), spacing: t(`readingAids.spacingWord.${spacing}`) });
}
