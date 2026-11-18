/**
 * `.answers` on the Checkpoint_Screen (index.html:748-752, app.css:234-244, spooky.css:172-174,
 * Requirements 43.1, 43.2, 43.4, 43.8): three answers marked A, B and C. A miss marks the answer
 * wrong and disables it; the right answer is marked right and the others dimmed, all disabled.
 *
 *   .answers{display:grid;gap:10px;margin-top:16px}
 *   .ans{display:flex;align-items:center;gap:12px;min-height:54px;padding:0 16px;border-radius:16px;font-size:16px;font-weight:600;
 *        background:linear-gradient(#47433d,#3a3731);box-shadow:...;transition:transform .12s,box-shadow .12s}
 *   .ans kbd{width:28px;height:28px;border-radius:9px;display:grid;place-items:center;background:var(--coal-deep);font:700 13px var(--display)}
 *   .ans .i{margin-left:auto;font-size:22px;opacity:0}
 *   .ans:active:not(:disabled){transform:translateY(3px);box-shadow:inset 0 1px 0 rgba(var(--hi-rgb),.14),0 0 0 #191715}
 *   .ans.right{background:linear-gradient(#5d7a4b,#48603a)}.ans.right .i{opacity:1}
 *   .ans.wrong{background:linear-gradient(#7a4034,#5f3229);opacity:.8}.ans.wrong .i{opacity:1}   .ans.dim{opacity:.45}
 *
 * After dark a pressed answer glows and its letter lights (the `:hover` glow, shown while pressed on
 * a touch screen). The press moves the answer by transform and fades its shadow layers (71.6).
 */
import { memo } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle } from 'react-native-reanimated';

import { backgroundStyle, usePressFeedback } from '@/components/controls';
import { ShadowView } from '@/components/controls/InsetShadow';
import { CrossFade } from '@/components/controls/PressLayers';
import { Icon } from '@/components/vector';
import { HIDDEN_FROM_SCREEN_READERS } from '@/components/vector/hidden';
import { useCopy } from '@/copy';
import type { AnswerIndex } from '@/domain';
import { ANSWER_INDEXES, type AnswerMark } from '@/engines/seance';
import { ANSWER_GLOW } from '@/theme/spookyGlows';
import { ThemedText } from '@/theme/ThemedText';
import { useTheme } from '@/theme/ThemeProvider';

/** `.ans.wrong{opacity:.8}`, `.ans.dim{opacity:.45}`. */
const MARK_OPACITY: Readonly<Record<AnswerMark, number>> = { plain: 1, right: 1, wrong: 0.8, dim: 0.45 };

interface AnswerProps {
  readonly index: AnswerIndex;
  readonly text: string;
  readonly mark: AnswerMark;
  readonly disabled: boolean;
  readonly onPress: (index: AnswerIndex) => void;
}

const Answer = memo(function Answer({ index, text, mark, disabled, onPress }: AnswerProps) {
  const t = useCopy();
  const { name: theme, tokens } = useTheme();
  const s = tokens.size;
  const spooky = theme === 'spooky';
  const { progress, onPressIn, onPressOut } = usePressFeedback(!disabled);
  const drop = s.ansActiveNotDisabledTranslateY;
  const press = useAnimatedStyle(() => ({ transform: [{ translateY: drop * progress.value }] }));
  const lit = useAnimatedStyle(() => ({ opacity: progress.value }));
  const letter = t(`checkpoint.letter.${index}`);
  const face = mark === 'right' ? tokens.gradient.ansRight : mark === 'wrong' ? tokens.gradient.ansWrong : tokens.gradient.ans;
  const radius = s.ansBorderRadius;
  const kbd = {
    width: s.ansKbdWidth,
    height: s.ansKbdHeight,
    borderRadius: s.ansKbdBorderRadius,
    backgroundColor: tokens.colour.ansKbdBackground,
    boxShadow: [...tokens.shadow.ansKbd],
  };

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={t('checkpoint.answerLabel', { letter, answer: text })}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={() => onPress(index)}
      onPressIn={onPressIn}
      onPressOut={onPressOut}
      testID={`checkpoint-answer-${index}`}
    >
      <Animated.View style={[{ opacity: MARK_OPACITY[mark], borderRadius: radius }, press]}>
        <CrossFade
          rest={{ boxShadow: [...tokens.shadow.ans] }}
          active={{ boxShadow: spooky ? ANSWER_GLOW.shadow : [...tokens.shadow.ansActiveNotDisabled] }}
          progress={progress}
          borderRadius={radius}
        />
        <View
          style={[
            styles.ans,
            backgroundStyle(face),
            {
              gap: s.ansGap,
              minHeight: s.ansMinHeight,
              paddingVertical: s.ansPaddingVertical,
              paddingHorizontal: s.ansPaddingHorizontal,
              borderRadius: radius,
            },
          ]}
        >
          <ShadowView style={[styles.kbd, kbd]}>
            <ThemedText textStyle="ansKbd" colour="ansKbdColor">
              {letter}
            </ThemedText>
            {spooky ? (
              <Animated.View {...HIDDEN_FROM_SCREEN_READERS} pointerEvents="none" style={[StyleSheet.absoluteFill, styles.kbd, lit]}>
                <ThemedText
                  textStyle="ansKbd"
                  style={{
                    color: ANSWER_GLOW.kbdColour,
                    textShadowColor: ANSWER_GLOW.kbdTextShadow.colour,
                    textShadowRadius: ANSWER_GLOW.kbdTextShadow.radius,
                  }}
                >
                  {letter}
                </ThemedText>
              </Animated.View>
            ) : null}
          </ShadowView>
          <ThemedText textStyle="ans" colour="phoneDarkColor" style={styles.text}>
            {text}
          </ThemedText>
          <Icon
            name={mark === 'right' ? 'check' : 'x'}
            size={s.ansIconFontSize}
            colour="phoneDarkColor"
            style={{ opacity: mark === 'right' || mark === 'wrong' ? 1 : 0 }}
          />
        </View>
      </Animated.View>
    </Pressable>
  );
});

export interface CheckpointAnswersProps {
  readonly answers: readonly [string, string, string];
  readonly markOf: (index: AnswerIndex) => AnswerMark;
  readonly disabledOf: (index: AnswerIndex) => boolean;
  readonly onAnswer: (index: AnswerIndex) => void;
}

export const CheckpointAnswers = memo(function CheckpointAnswers({ answers, markOf, disabledOf, onAnswer }: CheckpointAnswersProps) {
  const t = useCopy();
  const s = useTheme().tokens.size;
  return (
    <View
      role="group"
      accessibilityLabel={t('checkpoint.answers')}
      style={{ gap: s.answersGap, marginTop: s.answersMarginTop }}
      testID="checkpoint-answers"
    >
      {ANSWER_INDEXES.map((i) => (
        <Answer key={i} index={i} text={answers[i]} mark={markOf(i)} disabled={disabledOf(i)} onPress={onAnswer} />
      ))}
    </View>
  );
});

const styles = StyleSheet.create({
  ans: { flexDirection: 'row', alignItems: 'center' },
  // display: grid; place-items: center
  kbd: { alignItems: 'center', justifyContent: 'center' },
  text: { flex: 1, minWidth: 0 },
});
