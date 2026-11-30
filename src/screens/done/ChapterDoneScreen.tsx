/**
 * Chapter_Done_Screen (26, `#done`, index.html:776-796, app.css:959-964, Requirements 45.1 to 45.5,
 * 12.2, 12.3, 12.9): on coal, the Candle on its dish, "Chapter {n} done", the candle line, the day's
 * stats, the quests done today and the race gap, then "Read chapter {n+1}" and "Stop for today".
 *
 * - With today's goal met the Candle stands lit at full height and the line reads "Your candle is
 *   lit again. {s} days." (spooky "nights"); otherwise "{k} pages left today" (45.2, 45.3).
 * - The race line shows while the book is in a race with a reader ahead (45.1).
 * - With `readalong` and `entry` it is the end of a read-along entry (UI review): "Entry done", the
 *   date the next entry opens, "Keep reading", and a link back to the read-along.
 * - With `part=1` it is the end of today's daily part (UI review): "Today's part done", and "Keep
 *   reading" opens the reader where the reader stopped; reading on is allowed, and tomorrow's part
 *   starts wherever they stop.
 *
 *   .done-top{display:grid;justify-items:center;margin:30px 0 24px}  .done-top .candle{height:112px}
 *   .ticks2{list-style:none;padding:0;margin-top:16px}
 *   .ticks2 li{display:flex;align-items:center;gap:10px;min-height:46px;font-size:14.5px;font-weight:600;border-top:1px solid rgba(var(--hi-rgb),.07)}
 *   .ticks2 .i{font-size:18px;color:var(--ok)}  .ticks2 span{margin-left:auto;font-size:12.5px;color:var(--cream-2)}
 */
import { useLocalSearchParams } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { Candle, CandleGutter, useCandleState } from '@/components/cards';
import { Button, Stats, TextLink } from '@/components/controls';
import { CreadScreen } from '@/components/frame';
import { QuerySection } from '@/components/QuerySection';
import { Icon, type IconName } from '@/components/vector';
import { useCopy } from '@/copy';
import type { BookId, ChapterDoneSummary, DailyQuest, StreakInfo } from '@/domain';
import { useOpen } from '@/navigation';
import { useChapterDone, useQuestBoard, useReadAlong, useStreak, useTodaySummary } from '@/query';
import { dayAndMonth } from '@/engines/progressViews';
import { useClock } from '@/query/clock';
import { useOnboardingStore } from '@/state/onboarding';
import { ThemedText } from '@/theme/ThemedText';
import { useTokens } from '@/theme/ThemeProvider';

import { BoldText } from '../shared/BoldText';

/** The route's chapter; without one (from the Screen_Gallery), the first. */
const FIRST_CHAPTER = 1;

function Tick({ icon, text, note, testID }: { readonly icon: IconName; readonly text: string; readonly note: string; readonly testID: string }) {
  const tokens = useTokens();
  const s = tokens.size;
  return (
    <View
      testID={testID}
      style={[
        styles.tick,
        {
          gap: s.ticks2LiGap,
          minHeight: s.ticks2LiMinHeight,
          borderTopWidth: s.ticks2LiBorderTopWidth,
          borderTopColor: tokens.colour.ticks2LiBorderTopColor,
        },
      ]}
    >
      <Icon name={icon} size={s.ticks2IconFontSize} colour="ticks2IconColor" />
      <ThemedText textStyle="ticks2Li" colour="phoneDarkColor" style={styles.tickText}>
        {text}
      </ThemedText>
      <ThemedText textStyle="ticks2Span" colour="ticks2SpanColor">
        {note}
      </ThemedText>
    </View>
  );
}

/** The end of a read-along entry: the read-along and the entry's date. */
interface EntryEnd {
  readonly readAlongId: string;
  readonly date: string;
}

interface BodyProps {
  /** The end of today's daily part, not of a chapter. */
  readonly part: boolean;
  readonly entry: EntryEnd | null;
  readonly summary: ChapterDoneSummary;
  readonly streak: StreakInfo;
  readonly quests: readonly DailyQuest[];
}

function ChapterDoneBody({ part, entry, summary, streak, quests }: BodyProps) {
  const readAlong = useReadAlong(entry?.readAlongId ?? '', { enabled: entry !== null }).data;
  const nextEntry = entry === null ? undefined : readAlong?.entries.find((e) => e.date > entry.date);
  const t = useCopy();
  const s = useTokens().size;
  const open = useOpen();
  const clock = useClock();
  const candle = useCandleState(streak, clock.now);
  const goal = useOnboardingStore((state) => state.dailyGoal);
  const read = useTodaySummary().data?.pagesRead ?? summary.pagesToday;
  const n = summary.chapter;
  const met = read >= goal;
  const k = Math.max(0, goal - read);

  const questTitle = (quest: DailyQuest): string => {
    if (quest.kind === 'readGoal') return t('chapterDone.questReadGoal', { n: quest.target });
    if (quest.kind === 'passCheckpoint') return t('chapterDone.questPassCheckpoint');
    return t('chapterDone.questReadTogether', { n: quest.target, name: quest.partner?.name ?? '' });
  };
  const done = quests.filter((q) => summary.questsDone.includes(q.kind));
  const race = summary.race;

  return (
    <>
      <CandleGutter style={[styles.top, { marginTop: s.doneTopMarginTop, marginBottom: s.doneTopMarginBottom }]}>
        <Candle state={candle} short dish testID="done-candle" />
      </CandleGutter>
      <ThemedText textStyle="obH2" colour="phoneDarkColor" accessibilityRole="header" style={styles.center} testID="done-title">
        {entry !== null ? t('entryDone.title') : part ? t('partDone.title') : t('chapterDone.title', { n })}
      </ThemedText>
      <BoldText
        text={
          entry !== null
            ? nextEntry === undefined
              ? t('entryDone.allRead')
              : t('entryDone.next', dayAndMonth(nextEntry.date))
            : met
            ? t('chapterDone.lit', { days: streak.current === 1 ? t('chapterDone.litDayOne') : t('chapterDone.litDays', { s: streak.current }) })
            : k === 1
              ? t('chapterDone.pageLeft')
              : t('chapterDone.pagesLeft', { k })
        }
        textStyle="lead"
        colour="darkLeadColor"
        boldColour="darkLeadBColor"
        style={[styles.center, { marginTop: s.leadMarginTop }]}
        testID="done-lead"
      />
      <Stats
        dark
        testID="done-stats"
        items={[
          { value: String(summary.pagesToday), label: t('chapterDone.pagesToday') },
          { value: t('chapterDone.minutes', { m: summary.activeMinutes }), label: t('chapterDone.readingTime') },
          {
            value: t('chapterDone.ofCount', { a: summary.checkpointsPassed, b: summary.checkpointsInChapter }),
            label: t('chapterDone.checkpoints'),
          },
          { value: t('chapterDone.xpValue', { xp: summary.xpToday }), label: t('chapterDone.xp') },
        ]}
      />
      <View style={{ marginTop: s.ticks2MarginTop, padding: s.ticks2Padding }} testID="done-ticks">
        {done.map((q) => (
          <Tick key={q.kind} icon="check" text={questTitle(q)} note={t('chapterDone.questDone')} testID={`done-quest-${q.kind}`} />
        ))}
        {race !== undefined ? (
          <Tick
            icon="sword"
            text={
              race.behind === 1
                ? t('chapterDone.behindOne', { name: race.ahead.name })
                : t('chapterDone.behind', { d: race.behind, name: race.ahead.name })
            }
            note={t('chapterDone.itWas', { d0: race.behindBefore })}
            testID="done-race"
          />
        ) : null}
      </View>
      <View style={[styles.foot, { paddingTop: s.footPaddingTop, gap: s.footGap }]}>
        {part || entry !== null ? (
          <Button variant="cream" label={t('partDone.keepReading')} onPress={() => open('reader', { book: summary.bookId })} testID="done-next" />
        ) : (
          <Button
            variant="cream"
            label={t('chapterDone.next', { n: n + 1 })}
            onPress={() => open('reader', { book: summary.bookId, chapter: String(n + 1) })}
            testID="done-next"
          />
        )}
        {entry !== null ? (
          <TextLink
            label={t('entryDone.back')}
            colour="phoneDarkColor"
            accessibilityRole="link"
            onPress={() => open('readalong', { readalong: entry.readAlongId })}
            testID="done-stop"
          />
        ) : (
          <TextLink label={t('chapterDone.stop')} colour="phoneDarkColor" accessibilityRole="link" onPress={() => open('today')} testID="done-stop" />
        )}
      </View>
    </>
  );
}

function ChapterDone({ bookId, chapter, part, entry }: { readonly bookId: BookId; readonly chapter: number; readonly part: boolean; readonly entry: EntryEnd | null }) {
  const s = useTokens().size;
  const summary = useChapterDone(bookId, chapter);
  const streak = useStreak().data;
  const quests = useQuestBoard().data?.daily ?? [];
  return (
    <QuerySection query={summary} placeholderHeight={s.doneTopCandleHeight} placeholderColour="coalDeep" textColour="cream2">
      {(sum) => (streak === undefined ? null : <ChapterDoneBody part={part} entry={entry} summary={sum} streak={streak} quests={quests} />)}
    </QuerySection>
  );
}

export function ChapterDoneScreen() {
  const params = useLocalSearchParams<{ book?: string; chapter?: string; part?: string; readalong?: string; entry?: string }>();
  const entry = params.readalong !== undefined && params.entry !== undefined ? { readAlongId: params.readalong, date: params.entry } : null;
  const today = useTodaySummary({ enabled: params.book === undefined });
  const bookId = params.book ?? today.data?.currentBookId ?? null;
  const n = Number(params.chapter);
  const chapter = Number.isInteger(n) && n >= 1 ? n : FIRST_CHAPTER;
  return (
    <CreadScreen testID="screen-done" layout="onboarding" dark spooky="done">
      {bookId !== null ? <ChapterDone bookId={bookId} chapter={chapter} part={params.part === '1'} entry={entry} /> : null}
    </CreadScreen>
  );
}

const styles = StyleSheet.create({
  // display: grid; justify-items: center
  top: { alignItems: 'center' },
  center: { textAlign: 'center' },
  tick: { flexDirection: 'row', alignItems: 'center' },
  tickText: { flex: 1, minWidth: 0 },
  // .foot{margin-top:auto;display:grid}
  foot: { marginTop: 'auto' },
});
