/**
 * Starts a screen's tour once its frame has settled on the screen, with the tips whose targets are
 * there and not yet seen, and starts another when new targets arrive while the screen stays open (the
 * Explore tab, a race that starts, the checkpoint coming into reach).
 *
 * It waits until: the splash has gone, onboarding is done, no other tour, Bottom_Sheet or theme
 * change is on the screen, and the targets have been still for a moment (`SETTLE_MS`), so a screen
 * still filling in from its queries is not toured half drawn. A tip offered and passed over (its target
 * off the screen) is not offered again until the screen is opened again. Leaving the screen takes its
 * tour away; the tips it did not reach stay unseen.
 */
import { useEffect } from 'react';

import { sheetRegistry } from '@/components/sheets/sheetRegistry';
import { splashGone, subscribeSplashGone } from '@/navigation/splash';
import { useGuideStore } from '@/state/guide';
import { useSessionStore } from '@/state/session';
import { themeTransition } from '@/theme/themeTransition';

import { endTour, guideEnabled, startTour, useGuideRun } from './guideRun';
import { hasTarget, registerScroller, subscribeTargets, type GuideScroller } from './targets';
import { HELLO, pendingSteps, type TourId } from './tours';

/** How long the targets must stay put before a tour starts. */
export const SETTLE_MS = 900;

function themeChanging(): boolean {
  const t = themeTransition.snapshot();
  return t.changing || t.veils.length > 0 || t.flocks.length > 0;
}

export function useTourTrigger(tour: TourId | undefined, live: boolean, scroller: GuideScroller): void {
  const { ref, clearTop, clearBottom, calm } = scroller;
  // only the screen on show: a preloaded copy of the same screen must not be the one scrolled
  useEffect(() => {
    if (tour === undefined || !live) return;
    return registerScroller(tour, { ref, clearTop, clearBottom, calm });
  }, [tour, live, ref, clearTop, clearBottom, calm]);

  useEffect(() => {
    if (tour === undefined || !live || !guideEnabled()) return;
    // the tips offered while the screen is open, shown or passed over
    const offered = new Set<string>();
    let timer: ReturnType<typeof setTimeout> | undefined;

    const offer = () => {
      const guide = useGuideStore.getState();
      if (guide.off || !splashGone() || !useSessionStore.getState().onboardingDone) return;
      if (useGuideRun.getState().run !== null || sheetRegistry.isOpen() || themeChanging()) return;
      const seen = new Set([...guide.seen, ...offered]);
      const steps = pendingSteps(tour, seen, (id) => hasTarget(tour, id));
      if (steps.length === 0) return;
      steps.forEach((s) => offered.add(s.id));
      // the greeting is offered with the first tour only, wherever that tour ends
      offered.add(HELLO.id);
      startTour(tour, steps);
    };
    const later = () => {
      clearTimeout(timer);
      timer = setTimeout(offer, SETTLE_MS);
    };

    const stops = [
      subscribeTargets(later),
      subscribeSplashGone(later),
      sheetRegistry.subscribe(later),
      themeTransition.subscribe(later),
      useGuideStore.subscribe(later),
      useSessionStore.subscribe(later),
      useGuideRun.subscribe((state) => {
        if (state.run === null) later();
      }),
    ];
    later();
    return () => {
      clearTimeout(timer);
      stops.forEach((stop) => stop());
      endTour({ tour });
    };
  }, [tour, live]);
}
