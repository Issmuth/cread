/**
 * The sideways scroll of a Niche whose row is wider than the Niche (13.2, 13.9): the objects report
 * their starts through the registry, the snap offsets follow from them and the row's size, and the
 * edge shades follow the scroll position (`shelfEnds()` in app.js). React state changes only when the
 * offsets or a shade change, not on every scroll event.
 */
import { useCallback, useMemo, useRef, useState } from 'react';
import type { LayoutChangeEvent, NativeScrollEvent, NativeSyntheticEvent } from 'react-native';

import type { NicheItemRegistry } from './nicheContext';
import { nicheShades, nicheSnapOffsets, type NicheShades } from './nicheGeometry';

const NO_SHADES: NicheShades = { less: false, more: false };

const sameOffsets = (a: readonly number[], b: readonly number[]): boolean =>
  a.length === b.length && a.every((v, i) => Math.abs(v - b[i]) < 0.5);

export interface NicheScroll {
  readonly registry: NicheItemRegistry;
  readonly offsets: readonly number[];
  readonly shades: NicheShades;
  readonly onLayout: (e: LayoutChangeEvent) => void;
  readonly onContentSizeChange: (width: number) => void;
  readonly onScroll: (e: NativeSyntheticEvent<NativeScrollEvent>) => void;
}

/** @param inset `scroll-padding` of the row: where a snapped object starts inside the rim. */
export function useNicheScroll(inset: number): NicheScroll {
  const starts = useRef(new Map<string, number>());
  const size = useRef({ content: 0, viewport: 0, x: 0 });
  const [offsets, setOffsets] = useState<readonly number[]>([]);
  const [shades, setShades] = useState<NicheShades>(NO_SHADES);

  const update = useCallback(() => {
    const { content, viewport, x } = size.current;
    if (viewport <= 0) return;
    const next = nicheSnapOffsets([...starts.current.values()], content, viewport, inset);
    setOffsets((prev) => (sameOffsets(prev, next) ? prev : next));
    const shade = nicheShades(x, content, viewport);
    setShades((prev) => (prev.less === shade.less && prev.more === shade.more ? prev : shade));
  }, [inset]);

  const registry = useMemo<NicheItemRegistry>(
    () => ({
      set: (id, x) => {
        starts.current.set(id, x);
        update();
      },
      remove: (id) => {
        starts.current.delete(id);
        update();
      },
    }),
    [update],
  );

  const onLayout = useCallback(
    (e: LayoutChangeEvent) => {
      size.current.viewport = e.nativeEvent.layout.width;
      update();
    },
    [update],
  );
  const onContentSizeChange = useCallback(
    (width: number) => {
      size.current.content = width;
      update();
    },
    [update],
  );
  const onScroll = useCallback(
    (e: NativeSyntheticEvent<NativeScrollEvent>) => {
      size.current.x = e.nativeEvent.contentOffset.x;
      const { content, viewport, x } = size.current;
      const shade = nicheShades(x, content, viewport);
      setShades((prev) => (prev.less === shade.less && prev.more === shade.more ? prev : shade));
    },
    [],
  );

  return { registry, offsets, shades, onLayout, onContentSizeChange, onScroll };
}
