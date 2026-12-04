/**
 * `GuideTarget`: marks a view the Guide can point at, inside the frame of a screen with a tour
 * (`CreadScreen`'s `guide`). With children it wraps them; without, it is an empty marker the parent
 * places (the Reader_Screen's page, the Tab_Bar's whole pill). Outside a toured frame it is a plain
 * view.
 */
import { createContext, memo, useContext, useEffect, useRef, type ReactNode } from 'react';
import { View, type HostInstance, type StyleProp, type ViewStyle } from 'react-native';

import { registerTarget } from './targets';
import type { TourId } from './tours';

const GuideScopeContext = createContext<TourId | undefined>(undefined);

export const GuideScope = GuideScopeContext.Provider;

export interface GuideTargetProps {
  readonly id: string;
  /** False while the target should not be pointed at (the Reader_Screen before its page shows). */
  readonly active?: boolean;
  readonly style?: StyleProp<ViewStyle>;
  readonly children?: ReactNode;
}

export const GuideTarget = memo(function GuideTarget({ id, active = true, style, children }: GuideTargetProps) {
  const tour = useContext(GuideScopeContext);
  const ref = useRef<HostInstance>(null);
  useEffect(() => {
    if (tour === undefined || !active) return;
    return registerTarget(tour, id, ref);
  }, [tour, id, active]);
  return (
    <View ref={ref} collapsable={false} pointerEvents={children === undefined ? 'none' : 'box-none'} style={style}>
      {children}
    </View>
  );
});
