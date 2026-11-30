/**
 * Quests_Screen (13, `#quests`, index.html:375-402, app.css:901-904, Requirements 29.1 to 29.3, 29.9):
 * the header, today's three quests with the hours left, the weekly hunt well and the month seal.
 *
 *   .badge{display:grid;grid-template-columns:auto 1fr;gap:14px;align-items:center;padding:12px 14px}
 *   .badge b{font-size:14.5px;font-weight:600}  .badge .n{float:right;font:700 13px var(--display);color:var(--ink-2)}
 *   .badge .bar{margin-top:8px;height:6px}
 */
import { StyleSheet, View } from 'react-native';

import { WaxSeal } from '@/components/cards';
import { BlockHead, ProgressBar } from '@/components/controls';
import { CreadScreen } from '@/components/frame';
import { QuerySection } from '@/components/QuerySection';
import { useCopy } from '@/copy';
import type { MonthQuest, QuestBoard } from '@/domain';
import { toISODate } from '@/engines/calendarDay';
import { daysLeftInMonth, hoursLeftToday, monthName } from '@/engines/progressViews';
import { useQuestBoard } from '@/query';
import { useNow } from '@/query/clock';
import { ThemedText } from '@/theme/ThemedText';
import { useTokens } from '@/theme/ThemeProvider';

import { Nav2 } from '../library/parts/Nav2';
import { QuestRows } from '../today/parts/QuestRows';
import { Press } from '../today/parts/Well';
import { HuntWell } from './HuntWell';

function MonthSeal({ month, quest, daysLeft }: { readonly month: string; readonly quest: MonthQuest; readonly daysLeft: number }) {
  const t = useCopy();
  const s = useTokens().size;
  const r = Math.min(quest.target, quest.pagesRead);
  return (
    <View style={{ marginTop: s.blockMarginTop }} testID="quests-month">
      <BlockHead
        title={t('quests.monthSeal', { month })}
        note={daysLeft === 1 ? t('quests.dayLeft') : t('quests.daysLeft', { d: daysLeft })}
      />
      <Press style={[styles.badge, { gap: s.badgeGap, paddingVertical: s.badgePaddingVertical, paddingHorizontal: s.badgePaddingHorizontal }]}>
        <WaxSeal emblem="book-open" tone="moss" pressed size="sm" />
        <View style={styles.badgeText}>
          <View style={styles.badgeHead}>
            <ThemedText textStyle="badgeB" style={styles.badgeTitle}>
              {t('quests.monthRead', { target: quest.target, month })}
            </ThemedText>
            <ThemedText textStyle="badgeN" colour="badgeNColor" testID="quests-month-count">
              {t('quests.count', { progress: r, target: quest.target })}
            </ThemedText>
          </View>
          <ProgressBar
            pct={quest.target > 0 ? (100 * r) / quest.target : 0}
            tone="press"
            size="badge"
            style={{ marginTop: s.badgeBarMarginTop }}
          />
        </View>
      </Press>
    </View>
  );
}

function QuestsBody({ board }: { readonly board: QuestBoard }) {
  const t = useCopy();
  const now = useNow();
  const today = toISODate(now);
  return (
    <>
      <View testID="quests-today">
        <BlockHead title={t('quests.today')} note={t('quests.hoursLeft', { h: hoursLeftToday(now) })} />
        <QuestRows quests={board.daily} />
      </View>
      <HuntWell hunt={board.hunt} />
      <MonthSeal month={monthName(today)} quest={board.month} daysLeft={daysLeftInMonth(today)} />
    </>
  );
}

export function QuestsScreen() {
  const t = useCopy();
  const s = useTokens().size;
  const board = useQuestBoard();
  return (
    <CreadScreen refreshable testID="screen-quests" spooky="quests">
      <Nav2 screen="quests" title={t('quests.title')} />
      <QuerySection query={board} placeholderHeight={3 * s.questIcHeight}>
        {(b) => <QuestsBody board={b} />}
      </QuerySection>
    </CreadScreen>
  );
}

const styles = StyleSheet.create({
  // grid-template-columns: auto 1fr; align-items: center
  badge: { flexDirection: 'row', alignItems: 'center' },
  badgeText: { flex: 1, minWidth: 0 },
  // .n floats right of the bold line
  badgeHead: { flexDirection: 'row', alignItems: 'baseline' },
  badgeTitle: { flex: 1 },
});
