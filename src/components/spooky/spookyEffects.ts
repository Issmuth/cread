/**
 * What the reader's own hand sets off (67.11 to 67.13), as design/spooky.js wires it in `build()` and
 * `spookyDress()`:
 *
 *   $$('.drawer') ... if (on() && rare('spiders', .3, 30000, 75000)) hatchlings(d, 3 + Math.floor(Math.random() * 3));
 *   $$('.spine, .faceout') ... if (rare('dust', .3, 9000, 24000)) dustPuff(b); else if (rare('spiders', .06, 30000, 75000)) hatchlings(b, 2);
 *   if (on() && ++deals > 1 && rare('dust', .5, 9000, 24000)) dustPuff(books[Math.floor(Math.random() * books.length)]);
 *
 * The drawers and books live in a screen's content, the hatchlings and puffs in its haunt layer, so
 * the two meet here: the haunt layer of the screen in focus registers itself as the sink while its
 * Spooky_Layer is live (Spooky_Theme, focused, in the foreground, Motion_Policy off). With no sink,
 * by day or under the Motion_Policy, a touch asks nothing and pours nothing (71.3). The quiet spells
 * are the one app-wide Rarity_Gate's, so they hold on every screen at once (67.9).
 */
import { useCallback, useRef } from 'react';

import { rarityGate } from '@/engines/rarityGate';
import { bookEffect, dealEffect, drawerEffect, type SpookyEffect } from '@/engines/spookyEffects';

/** Anything that can be measured on screen: a host view's ref. */
export interface EffectTarget {
  measureInWindow(callback: (x: number, y: number, width: number, height: number) => void): void;
}

export interface SpookyEffectsSink {
  /** Pours `n` hatchlings (before the phone's 0.6 scale) out of `target`. */
  hatchlings(target: EffectTarget, n: number): void;
  /** Raises dust puffs from the top edge of `target`. */
  dust(target: EffectTarget): void;
}

let sink: SpookyEffectsSink | null = null;
let deals = 0;

/** Makes `next` the sink for every touch and deal; returns the function that takes it away again. */
export function setSpookyEffectsSink(next: SpookyEffectsSink): () => void {
  sink = next;
  return () => {
    if (sink === next) sink = null;
  };
}

function pour(effect: SpookyEffect, target: EffectTarget): void {
  if (effect === null || sink === null) return;
  if (effect.kind === 'dust') sink.dust(target);
  else sink.hatchlings(target, effect.count);
}

/** A catalogue drawer was touched (67.11). */
export function touchDrawer(target: EffectTarget): void {
  if (sink === null) return;
  pour(drawerEffect(rarityGate, Math.random), target);
}

/** A Spine or Faceout was touched (67.12). */
export function touchBook(target: EffectTarget): void {
  if (sink === null) return;
  pour(bookEffect(rarityGate), target);
}

/** The whole shelf was laid out again (67.13): the books of the new layout. */
export function shelfDealt(books: readonly EffectTarget[]): void {
  if (sink === null) return;
  deals += 1;
  if (books.length === 0) return;
  pour(dealEffect(rarityGate, deals), books[Math.floor(Math.random() * books.length)]);
}

/** For the Test_Suite: forgets the deals counted so far. */
export function resetShelfDeals(): void {
  deals = 0;
}

/**
 * For a drawer or book: a ref for its box and an `onTouchStart` that bubbles up without claiming the
 * touch, so the press still reaches the control (67.16).
 */
export function useSpookyTouch<T extends EffectTarget>(kind: 'drawer' | 'book') {
  const ref = useRef<T>(null);
  const onTouchStart = useCallback(() => {
    const target = ref.current;
    if (target === null) return;
    if (kind === 'drawer') touchDrawer(target);
    else touchBook(target);
  }, [kind]);
  return { ref, onTouchStart };
}
