/**
 * `.stage` on the Checkpoint_Screen (index.html:743-747, app.css:228-233, spooky.css:168-171,
 * Requirements 43.1, 43.8, 35.8, 35.9): the author's portrait at the right, the name plate over the
 * top edge of the dialog, and the question (or the answer's reply) in the dialog box. A book with no
 * portrait asset shows the plate on an empty stage. After dark the stage fog drifts behind them.
 *
 *   .stage{margin-top:auto;padding-top:20px;position:relative}
 *   .stage img{margin:0 14px -4px auto;width:150px;height:auto}
 *   .plate{position:absolute;left:26px;z-index:2;transform:translateY(-58%);padding:2px;background:var(--gold);clip-path:...}
 *   .plate span{display:block;padding:6px 26px;background:#4a3d27;color:#f0d9a8;font:700 14px var(--display)}
 *   .dialog{padding:2px;background:#7b6646;clip-path:...}
 *   .dialog p{min-height:104px;padding:26px 20px 18px;background:linear-gradient(#f5dbb3,#ecc998);color:#2a2118;font:600 18px/1.45 var(--book)}
 *   .spooky .dialog{filter:sepia(.3) brightness(.86)}
 *
 * The plate's static place is the top of the dialog (it follows the image in the flow), so it is
 * drawn there, raised by 58 % of its own height.
 */
import { memo } from 'react';
import { Image, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import Animated, { useAnimatedStyle, type AnimatedStyle } from 'react-native-reanimated';

import { SPOOKY_CARD_FILTER } from '@/components/cards/LibraryCard';
import { useLoop } from '@/components/spooky/useLoop';
import { HIDDEN_FROM_SCREEN_READERS } from '@/components/vector/hidden';
import { STAGE_FOG_MS, STAGE_FOG_OPACITY, STAGE_FOG_TILE } from '@/engines/seance';
import { ThemedText } from '@/theme/ThemedText';
import { useTheme, useTokens } from '@/theme/ThemeProvider';

import { CutFrame } from '../shared/CutFrame';

/** The stage fog image of 8.9: `--fog` at 700 × 150 with its own vertical mask baked in, 1x only. */
const STAGE_FOG = require('../../../assets/textures/fog-stage.png');

/** `transform: translateY(-58%)`. */
const PLATE_RAISE = '-58%';

/** `<img src="img/dostoevsky.png" width="300" height="300">`: a square portrait. */
const PORTRAIT_ASPECT = 1;

/** `.spooky .stage::before`, drifting one tile to the right every 40 s while `live`. */
const StageFog = memo(function StageFog({ live }: { readonly live: boolean }) {
  const s = useTokens().size;
  const phase = useLoop({ active: live, duration: STAGE_FOG_MS });
  const slide = useAnimatedStyle(() => ({ transform: [{ translateX: phase.value * STAGE_FOG_TILE }] }));
  // inset: auto -20px 60px -720px; the strip is the stage's width plus 740 pt
  const tiles = [0, 1, 2];
  return (
    <Animated.View
      {...HIDDEN_FROM_SCREEN_READERS}
      testID="checkpoint-stage-fog"
      pointerEvents="none"
      style={[
        styles.fog,
        {
          left: s.stageBeforeLeft,
          right: s.stageBeforeRight,
          bottom: s.stageBeforeBottom,
          height: s.stageBeforeHeight,
          opacity: STAGE_FOG_OPACITY,
        },
        slide,
      ]}
    >
      {tiles.map((i) => (
        <Image key={i} source={STAGE_FOG} resizeMode="stretch" style={[styles.tile, { left: i * STAGE_FOG_TILE, width: STAGE_FOG_TILE }]} />
      ))}
    </Animated.View>
  );
});

export interface CheckpointStageProps {
  /** The author's portrait asset, or undefined for an empty stage (35.9). */
  readonly portrait: number | undefined;
  readonly author: string;
  readonly portraitLabel: string;
  /** The question, or the reply to the latest answer. */
  readonly line: string;
  /** The stage fog drifts (Spooky_Theme, screen focused, Motion_Policy off). */
  readonly live: boolean;
  /** The stage jolt of a wrong answer. */
  readonly style?: StyleProp<AnimatedStyle<ViewStyle>>;
}

export const CheckpointStage = memo(function CheckpointStage({ portrait, author, portraitLabel, line, live, style }: CheckpointStageProps) {
  const { name: theme, tokens } = useTheme();
  const s = tokens.size;
  const spooky = theme === 'spooky';
  return (
    <Animated.View testID="checkpoint-stage" style={[styles.stage, { paddingTop: s.stagePaddingTop }, style]}>
      {spooky ? <StageFog live={live} /> : null}
      {portrait !== undefined ? (
        <Image
          source={portrait}
          accessibilityRole="image"
          accessibilityLabel={portraitLabel}
          resizeMode="contain"
          testID="checkpoint-portrait"
          style={[
            styles.portrait,
            {
              // both sides outright: a bundled image's own size fills in any side the style leaves out
              width: s.stageImgWidth,
              height: s.stageImgWidth / PORTRAIT_ASPECT,
              marginTop: s.stageImgMarginTop,
              marginRight: s.stageImgMarginRight,
              marginBottom: s.stageImgMarginBottom,
            },
          ]}
        />
      ) : null}
      <View>
        <CutFrame
          shape="dialog"
          frame="dialogBackground"
          face={{ gradient: 'dialogP' }}
          inset={s.dialogPadding}
          filter={spooky ? SPOOKY_CARD_FILTER : undefined}
          testID="checkpoint-dialog"
        >
          <View
            style={{
              minHeight: s.dialogPMinHeight,
              paddingTop: s.dialogPPaddingTop,
              paddingBottom: s.dialogPPaddingBottom,
              paddingHorizontal: s.dialogPPaddingHorizontal,
            }}
          >
            <ThemedText textStyle="dialogP" colour="dialogPColor" accessibilityLiveRegion="polite" testID="checkpoint-line">
              {line}
            </ThemedText>
          </View>
        </CutFrame>
        <View style={[styles.plate, { left: s.plateLeft }]}>
          <CutFrame shape="plate" frame="plateBackground" face={{ colour: 'plateSpanBackground' }} inset={s.platePadding}>
            <ThemedText
              textStyle="plateSpan"
              colour="plateSpanColor"
              style={{ paddingVertical: s.plateSpanPaddingVertical, paddingHorizontal: s.plateSpanPaddingHorizontal }}
              testID="checkpoint-plate"
            >
              {author}
            </ThemedText>
          </CutFrame>
        </View>
      </View>
    </Animated.View>
  );
});

const styles = StyleSheet.create({
  stage: { marginTop: 'auto', position: 'relative' },
  // display: block; margin-left: auto
  portrait: { alignSelf: 'flex-end' },
  plate: { position: 'absolute', top: 0, zIndex: 2, transform: [{ translateY: PLATE_RAISE }] },
  fog: { position: 'absolute', overflow: 'hidden' },
  // background-position 0 100%, background-size 700px 100%
  tile: { position: 'absolute', top: 0, height: '100%' },
});
