/**
 * The tour on the screen now, if any (one at a time), and the switch the Test_Suite turns the Guide
 * off with, as it turns off staged arrival: screen tests then never meet a tour over their screen.
 */
import { create } from 'zustand';

import { markGuideSeen } from '@/state/guide';

import { tourStepIds, type TourId, type TourStep } from './tours';

export interface GuideRun {
  readonly tour: TourId;
  readonly steps: readonly TourStep[];
  /** A new key for every tour, so the overlay starts each one afresh. */
  readonly key: number;
}

interface RunState {
  readonly run: GuideRun | null;
}

export const useGuideRun = create<RunState>(() => ({ run: null }));

let nextKey = 1;
let enabled = true;

export function guideEnabled(): boolean {
  return enabled;
}

export function setGuideEnabled(on: boolean): void {
  enabled = on;
}

/** Puts `steps` of `tour` on the screen; false while another tour is showing. */
export function startTour(tour: TourId, steps: readonly TourStep[]): boolean {
  if (useGuideRun.getState().run !== null || steps.length === 0) return false;
  useGuideRun.setState({ run: { tour, steps, key: nextKey++ } });
  return true;
}

/** Takes the tour away (by its key, or `tour`'s whichever it is); the tips not shown stay unseen. */
export function endTour(which: { readonly key: number } | { readonly tour: TourId }): void {
  const run = useGuideRun.getState().run;
  if (run === null) return;
  if ('key' in which ? run.key === which.key : run.tour === which.tour) useGuideRun.setState({ run: null });
}

/** "Skip": every tip of the tour counts as seen, those still waiting for their target too. */
export function skipTour(tour: TourId): void {
  markGuideSeen(tourStepIds(tour));
}
