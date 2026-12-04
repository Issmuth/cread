/**
 * The Guide's targets: the views a screen's frame marks with `GuideTarget`, each under the frame's
 * tour (so the Tab_Bar's `tabbar` in the Today frame is not the one in a preloaded Library frame), and
 * each frame's scroll area, which the Guide scrolls to bring a target below the fold into view.
 *
 * A screen kept in the history twice registers the same ids twice; the later one is used.
 */
import type { RefObject } from 'react';
import type { HostInstance, ScrollViewInstance } from 'react-native';

import type { GuideStage, TourId } from './tours';

export type TargetNode = RefObject<HostInstance | null>;

/** A frame's scroll area and the band of the window its content stays clear in. */
export interface GuideScroller {
  readonly ref: RefObject<ScrollViewInstance | null>;
  /** The content's top padding (clear of the status bar). */
  readonly clearTop: number;
  /** The content's bottom padding (clear of the Tab_Bar and the navigation bar). */
  readonly clearBottom: number;
  readonly calm: boolean;
}

/** Puts the screen in a stage; true when that changed what shows (the tour then waits for it to settle). */
export type StageSetter = (stage: GuideStage) => boolean;

const targets = new Map<string, TargetNode[]>();
const stages = new Map<TourId, StageSetter[]>();
const scrollers = new Map<TourId, GuideScroller[]>();
const listeners = new Set<() => void>();

const keyOf = (tour: TourId, id: string) => `${tour}/${id}`;
const notify = () => listeners.forEach((listener) => listener());

function push<K, V>(map: Map<K, V[]>, key: K, value: V): () => void {
  map.set(key, [...(map.get(key) ?? []), value]);
  return () => {
    const left = (map.get(key) ?? []).filter((v) => v !== value);
    if (left.length === 0) map.delete(key);
    else map.set(key, left);
  };
}

/** Marks `node` as target `id` of the `tour` frame; returns the call that unmarks it. */
export function registerTarget(tour: TourId, id: string, node: TargetNode): () => void {
  const remove = push(targets, keyOf(tour, id), node);
  notify();
  return () => {
    remove();
    notify();
  };
}

export function findTarget(tour: TourId, id: string): HostInstance | null {
  const nodes = targets.get(keyOf(tour, id));
  return nodes?.[nodes.length - 1]?.current ?? null;
}

export function hasTarget(tour: TourId, id: string): boolean {
  return targets.has(keyOf(tour, id));
}

/** How the tour reaches a screen's stages (the Reader_Screen zooms out to its menu and back). */
export function registerStage(tour: TourId, set: StageSetter): () => void {
  return push(stages, tour, set);
}

export function findStage(tour: TourId): StageSetter | null {
  const list = stages.get(tour);
  return list?.[list.length - 1] ?? null;
}

export function registerScroller(tour: TourId, scroller: GuideScroller): () => void {
  return push(scrollers, tour, scroller);
}

export function findScroller(tour: TourId): GuideScroller | null {
  const list = scrollers.get(tour);
  return list?.[list.length - 1] ?? null;
}

/** Called whenever a target is marked or unmarked. */
export function subscribeTargets(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}
