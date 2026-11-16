/**
 * Where the Reader_Screen's line focus band stands (42.5): on a line of the shown page, three lines
 * tall (`--h`), first at the line nearest the Prototype's `--y: 158px`, then at the line under the
 * finger while the band is dragged. Positions are in the screen's box.
 */
import { useCallback, useState } from 'react';

import type { ScreenLine } from '@/engines/pagination';
import { FOCUS_LINES } from '@/theme/readingPaper';

import type { ReaderFit } from './pagination/usePageFit';

/** `.focus { --y: 158px }`. */
const FOCUS_Y = 158;

/** The line whose box holds `y`, else the line whose top is nearest to it. */
function lineAt(lines: readonly ScreenLine[], top: number, lineHeight: number, y: number): number {
  const under = lines.findIndex((line) => y >= top + line.top && y < top + line.top + lineHeight);
  if (under >= 0) return under;
  let best = 0;
  lines.forEach((line, i) => {
    if (Math.abs(top + line.top - y) < Math.abs(top + lines[best].top - y)) best = i;
  });
  return best;
}

export function useFocusBand(lines: readonly ScreenLine[], fit: ReaderFit, enabled: boolean) {
  const [chosen, setChosen] = useState<number | null>(null);
  const areaTop = fit.top;
  const lineHeight = fit.lineHeight;
  const index = Math.min(chosen ?? lineAt(lines, areaTop, lineHeight, FOCUS_Y), Math.max(0, lines.length - 1));
  const top = areaTop + (lines[index]?.top ?? 0);
  const height = FOCUS_LINES * lineHeight;

  const onBand = useCallback((y: number) => enabled && y >= top && y <= top + height, [enabled, top, height]);
  const moveTo = useCallback(
    (y: number) => {
      if (lines.length > 0) setChosen(lineAt(lines, areaTop, lineHeight, y));
    },
    [lines, areaTop, lineHeight],
  );
  return { top, height, onBand, moveTo };
}
