/**
 * One page of the Reader_Screen's strip: the window-sized sheet of the reading aids' paper the page's
 * text is set on. Full bleed while reading; once the strip is zoomed out its corners round to
 * `ZOOMED_RADIUS` as they appear on screen and it casts the `.mini` page shadow (app.css:927), as the
 * earlier reader's page card does (`cread-original/src/components/reader/reader-page-view.tsx`).
 *
 * Only the radius animates: the size comes from the strip's transform, so the text box (and its
 * line breaks) never changes with the zoom.
 */
import { memo, type ReactNode } from 'react';
import { StyleSheet } from 'react-native';
import Animated, { useAnimatedStyle, type SharedValue } from 'react-native-reanimated';

import { HIDDEN_FROM_SCREEN_READERS } from '@/components/vector/hidden';
import { useTokens } from '@/theme/ThemeProvider';

import { PaperTile } from '../reading/PaperTile';
import { ZOOMED_RADIUS } from './readerZoom';

export interface PageCardProps {
  /** The card's place in the strip, in points. */
  readonly left: number;
  readonly width: number;
  readonly height: number;
  readonly paper: { readonly colour: string; readonly texture: boolean };
  /** 0 reading, 1 zoomed out. */
  readonly zoom: SharedValue<number>;
  /** The strip's zoomed-out scale: the radius is divided by it to appear as `ZOOMED_RADIUS`. */
  readonly scale: number;
  /** A page beside the shown one: no touches and hidden from screen readers. */
  readonly beside: boolean;
  readonly testID?: string;
  readonly children?: ReactNode;
}

export const PageCard = memo(function PageCard({ left, width, height, paper, zoom, scale, beside, testID, children }: PageCardProps) {
  const { shadow } = useTokens();
  const corners = useAnimatedStyle(() => ({ borderRadius: (zoom.value * ZOOMED_RADIUS) / scale }));
  return (
    <Animated.View
      {...(beside ? HIDDEN_FROM_SCREEN_READERS : null)}
      pointerEvents={beside ? 'none' : 'box-none'}
      testID={testID}
      style={[styles.card, { left, width, height, boxShadow: shadow.mini }, corners]}
    >
      <PaperTile colour={paper.colour} texture={paper.texture} />
      {children}
    </Animated.View>
  );
});

const styles = StyleSheet.create({
  card: { position: 'absolute', top: 0, overflow: 'hidden' },
});
