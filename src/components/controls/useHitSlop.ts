/**
 * Touch areas of at least 44 × 44 pt (9.7): where the drawn shape is smaller, the area is extended
 * equally on each side beyond it, for example 3 pt above and below a 38 pt segment.
 */
import { useMemo } from 'react';
import type { Insets } from 'react-native';

/** The minimum touch side in pt (9.7, WCAG 2.5.5 as the Prototype applies it). */
export const MIN_TOUCH = 44;

export interface DrawnSize {
  readonly width?: number;
  readonly height?: number;
}

/** Equal extension on each side; a dimension that is unknown or already ≥ 44 pt gets none. */
export function hitSlopFor({ width, height }: DrawnSize): Insets {
  const x = width === undefined ? 0 : Math.max(0, (MIN_TOUCH - width) / 2);
  const y = height === undefined ? 0 : Math.max(0, (MIN_TOUCH - height) / 2);
  return { top: y, bottom: y, left: x, right: x };
}

export function useHitSlop(width?: number, height?: number): Insets {
  return useMemo(() => hitSlopFor({ width, height }), [width, height]);
}
