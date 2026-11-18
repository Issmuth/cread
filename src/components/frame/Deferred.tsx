/**
 * `Deferred`: part of a screen below the fold, mounted two frames after the screen is first drawn.
 *
 * The first visit to a screen mounts every one of its native views in one go on the main thread; the
 * Library_Screen's bookcases took the most of a 0.85 s frame, so the tab answered the tap late. What
 * the User cannot see yet comes in a commit of its own once the top of the screen is on view, while
 * `placeholderHeight` keeps the room it will take, so nothing on view moves when it arrives.
 */
import { useEffect, useState, type ReactNode } from 'react';
import { View } from 'react-native';

export interface DeferredProps {
  /** About the content's height in pt, held until it mounts. */
  readonly placeholderHeight?: number;
  readonly children: ReactNode;
}

export function Deferred({ placeholderHeight = 0, children }: DeferredProps) {
  const [shown, setShown] = useState(false);
  useEffect(() => {
    let frame = requestAnimationFrame(() => {
      frame = requestAnimationFrame(() => setShown(true));
    });
    return () => cancelAnimationFrame(frame);
  }, []);
  return shown ? children : <View style={{ height: placeholderHeight }} />;
}
