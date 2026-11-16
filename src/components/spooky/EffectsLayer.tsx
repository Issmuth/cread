/**
 * Things that pour out (`.scatter-layer`, `hatchlings()` and `dustPuff()` in design/spooky.js;
 * 67.11 to 67.14), drawn over the screen in its haunt layer.
 *
 *   .scatter-layer{position:fixed;inset:0;z-index:60;pointer-events:none;overflow:hidden}
 *   .puff{position:fixed;z-index:60;width:5px;height:5px;border-radius:50%;background:rgba(222,212,196,.3);filter:blur(2px)}
 *
 * While its screen's Spooky_Layer is live the layer is the sink of `spookyEffects`: a touched drawer
 * or book is measured, the hatchlings or puffs are planned from its box (`planHatchlings`,
 * `planPuffs`) and each runs once on the UI thread, then leaves. Adding and removing an effect are
 * the only renders; no animation frame renders (67.15).
 */
import { memo, useCallback, useEffect, useRef, useState, type ComponentRef } from 'react';
import { StyleSheet, View } from 'react-native';

import { planHatchlings, planPuffs, type EffectBox, type HatchlingPlan, type PuffPlan } from '@/engines/spookyEffects';

import { DustPuff } from './DustPuff';
import { Hatchling } from './Hatchling';
import { setSpookyEffectsSink, type EffectTarget } from './spookyEffects';

type Effect = { readonly id: number } & ({ readonly kind: 'hatch'; readonly plan: HatchlingPlan } | { readonly kind: 'puff'; readonly plan: PuffPlan });

/** How long an effect lives: its delay and its run. */
const lifeMs = (effect: Effect): number => (effect.kind === 'hatch' ? effect.plan.delay + effect.plan.seconds : effect.plan.seconds) * 1000;

export const EffectsLayer = memo(function EffectsLayer({ live }: { readonly live: boolean }) {
  const host = useRef<ComponentRef<typeof View>>(null);
  const [effects, setEffects] = useState<readonly Effect[]>([]);
  const next = useRef(0);
  const timers = useRef(new Set<ReturnType<typeof setTimeout>>());

  const admit = useCallback((fresh: readonly Effect[]) => {
    setEffects((all) => [...all, ...fresh]);
    for (const effect of fresh) {
      const timer = setTimeout(() => {
        timers.current.delete(timer);
        setEffects((all) => all.filter((e) => e.id !== effect.id));
      }, lifeMs(effect));
      timers.current.add(timer);
    }
  }, []);

  /** `getBoundingClientRect()` of the target, in this layer's coordinates. */
  const measure = useCallback((target: EffectTarget, then: (box: EffectBox) => void) => {
    target.measureInWindow((x, y, width, height) => {
      host.current?.measureInWindow((lx, ly) => then({ x: x - lx, y: y - ly, width, height }));
    });
  }, []);

  useEffect(() => {
    if (!live) return;
    return setSpookyEffectsSink({
      hatchlings: (target, n) =>
        measure(target, (box) => admit(planHatchlings(box, n, Math.random).map((plan) => ({ id: next.current++, kind: 'hatch', plan })))),
      dust: (target) =>
        measure(target, (box) => admit(planPuffs(box, Math.random).map((plan) => ({ id: next.current++, kind: 'puff', plan })))),
    });
  }, [live, measure, admit]);

  useEffect(() => {
    const pending = timers.current;
    return () => {
      for (const timer of pending) clearTimeout(timer);
      pending.clear();
    };
  }, []);

  return (
    <View ref={host} testID="spooky-scatter" pointerEvents="none" style={styles.layer} collapsable={false}>
      {effects.map((e) => (e.kind === 'hatch' ? <Hatchling key={e.id} plan={e.plan} /> : <DustPuff key={e.id} plan={e.plan} />))}
    </View>
  );
});

const styles = StyleSheet.create({
  // .scatter-layer { position: fixed; inset: 0; overflow: hidden }
  layer: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0, overflow: 'hidden' },
});
