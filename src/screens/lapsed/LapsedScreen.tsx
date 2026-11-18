/**
 * Lapsed_Screen (12, `#lapsed`, index.html:357-373, app.css:266-267, 371-372, 808, 959-960,
 * Requirements 28.11 to 28.14, 28.16): on coal, the unlit Candle, "Your candle went out", how long it
 * burned, the stats, the freeze rule, "Spend a freeze" and "Light a new candle". Without an
 * Open_Missed_Day it previews the morning after with the current streak and spends nothing.
 *
 *   .done-top{display:grid;justify-items:center;margin:30px 0 24px}
 *   .rule{display:flex;gap:10px;align-items:flex-start;margin-top:10px;padding:12px;border-radius:14px;background:var(--coal-deep)}
 *   .foot{margin-top:auto;padding-top:22px;display:grid;gap:10px}
 */
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { Candle, CandleGutter } from '@/components/cards';
import { Button, DoneButton, Stats, TextLink } from '@/components/controls';
import { ShadowView } from '@/components/controls/InsetShadow';
import { CreadScreen } from '@/components/frame';
import { QuerySection } from '@/components/QuerySection';
import { Icon } from '@/components/vector';
import { useCopy } from '@/copy';
import type { StreakInfo } from '@/domain';
import { LAPSED_CANDLE } from '@/engines/candle';
import { lapsedView, type LapsedView } from '@/engines/progressViews';
import { useOpen } from '@/navigation';
import { useSpendFreezeMutation, useStreak, useTodaySummary } from '@/query';
import { useOnboardingStore } from '@/state/onboarding';
import { resolveFont } from '@/theme/fonts';
import { ThemedText } from '@/theme/ThemedText';
import { useTokens } from '@/theme/ThemeProvider';

/** `b { font-weight: bold }` inside `.lead`. */
const BOLD = 700;

function LapsedBody({ streak }: { readonly streak: StreakInfo }) {
  const t = useCopy();
  const tokens = useTokens();
  const s = tokens.size;
  const lead = tokens.text.lead;
  const open = useOpen();
  const goal = useOnboardingStore((state) => state.dailyGoal);
  const bookId = useTodaySummary().data?.currentBookId ?? null;
  const spend = useSpendFreezeMutation();
  // Once a spend starts, every text but the Freezes stat stays as it was (28.12).
  const [held, setHeld] = useState<LapsedView | null>(null);
  const view = held ?? lapsedView(streak);
  const d = view.days;
  const freezes = held !== null && spend.isSuccess ? held.freezes - 1 : view.freezes;
  const one = d === 1;
  const label = t('lapsed.spend');

  return (
    <>
      <CandleGutter style={[styles.centre, { marginTop: s.doneTopMarginTop, marginBottom: s.doneTopMarginBottom }]}>
        <Candle state={LAPSED_CANDLE} short dish testID="lapsed-candle" />
      </CandleGutter>
      <ThemedText textStyle="obH2" colour="phoneDarkColor" accessibilityRole="header" style={styles.center}>
        {t('lapsed.title')}
      </ThemedText>
      <ThemedText textStyle="lead" colour="darkLeadColor" style={[styles.center, { marginTop: s.leadMarginTop }]} testID="lapsed-lead">
        {t('lapsed.lead')}
        <ThemedText textStyle="lead" colour="darkLeadBColor" style={{ fontFamily: resolveFont(lead.family, BOLD, lead.style) }}>
          {one ? t('lapsed.burnedOne') : t('lapsed.burned', { s: d })}
        </ThemedText>
      </ThemedText>
      <Stats
        dark
        testID="lapsed-stats"
        items={[
          {
            value: String(d),
            label: view.longestYet
              ? one
                ? t('lapsed.longestLabelOne')
                : t('lapsed.longestLabel')
              : one
                ? t('lapsed.dayLabel')
                : t('lapsed.daysLabel'),
          },
          { value: String(freezes), label: freezes === 1 ? t('lapsed.freezeLabel') : t('lapsed.freezesLabel') },
        ]}
      />
      <ShadowView
        style={[
          styles.rule,
          {
            gap: s.ruleGap,
            marginTop: s.ruleMarginTop,
            padding: s.rulePadding,
            borderRadius: s.ruleBorderRadius,
            backgroundColor: tokens.colour.ruleBackground,
            boxShadow: [...tokens.shadow.rule],
          },
        ]}
      >
        <Icon name="snowflake" size={s.ruleIconFontSize} colour="ruleIconColor" style={{ marginTop: s.ruleIconMarginTop }} />
        <ThemedText textStyle="rule" colour="ruleColor" style={styles.ruleText}>
          {one ? t('lapsed.ruleOne') : t('lapsed.rule', { s: d })}
        </ThemedText>
      </ShadowView>
      <View style={[styles.foot, { paddingTop: s.footPaddingTop, gap: s.footGap }]}>
        {view.canSpend ? (
          <DoneButton
            variant="cream"
            icon="snowflake"
            label={label}
            doneLabel={one ? t('lapsed.spentOne') : t('lapsed.spent', { s: d })}
            run={() => {
              setHeld(view);
              return spend.mutateAsync().then(
                () => undefined,
                (reason: unknown) => {
                  setHeld(null);
                  throw reason;
                },
              );
            }}
            testID="lapsed-spend"
          />
        ) : (
          <Button variant="cream" icon="snowflake" label={label} disabled testID="lapsed-spend" />
        )}
        <TextLink
          label={t('lapsed.newCandle', { goal })}
          colour="phoneDarkColor"
          accessibilityRole="link"
          // without a `book` param the Reader_Screen opens the current book itself
          onPress={() => open('reader', bookId === null ? undefined : { book: bookId })}
          testID="lapsed-new-candle"
        />
      </View>
    </>
  );
}

export function LapsedScreen() {
  const s = useTokens().size;
  const streak = useStreak();
  return (
    <CreadScreen testID="screen-lapsed" layout="onboarding" dark spooky="lapsed">
      <QuerySection query={streak} placeholderHeight={s.doneTopCandleHeight} placeholderColour="coalDeep" textColour="cream2">
        {(info) => <LapsedBody streak={info} />}
      </QuerySection>
    </CreadScreen>
  );
}

const styles = StyleSheet.create({
  centre: { alignItems: 'center' },
  center: { textAlign: 'center' },
  rule: { flexDirection: 'row', alignItems: 'flex-start' },
  ruleText: { flex: 1 },
  foot: { marginTop: 'auto' },
});
