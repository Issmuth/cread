/**
 * Checkpoint_Screen (24, `#checkpoint`, index.html:725-756, app.css:216-247, 575, app.js:212-226,
 * Requirements 43, 35.9, 41.6): on coal, the head with "Back to the page", "Checkpoint at page {p}"
 * and who set it; the race stakes with the gate while the book is in a running race of the User;
 * the stage with the author asking; the three answers; and the foot.
 *
 * - A right answer is marked right, the others dimmed and disabled; the dialog gives the
 *   explanation and the foot "+30 XP. Your pages past the gate count again." with "Keep reading",
 *   which returns to the page (43.2, 43.3). The stakes then show the pages that count again.
 * - A wrong answer is marked wrong and disabled; the dialog names the page holding the answer and
 *   the foot offers "Reread page {q}", which opens that page and resets the screen (43.4, 43.5).
 * - The speaker button in the head reads the line on the stage aloud, and stops it when pressed again
 *   (user, 4 Dec: nothing is read unasked). With "Read quiz questions aloud" on in Settings, the
 *   question is also spoken when the screen opens (43.7).
 * - After dark the stage fog drifts, a pressed answer glows, and a miss strikes lightning and jolts
 *   the stage, none of it under the Motion_Policy (43.8).
 *
 * The screen shows the Checkpoint its `checkpoint` param names; without one (from the
 * Screen_Gallery), the next unpassed Checkpoint of the `book` param or the current book.
 */
import { useIsFocused, useLocalSearchParams } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated from 'react-native-reanimated';

import { FieldHint, IconButton } from '@/components/controls';
import { CreadScreen } from '@/components/frame';
import { QuerySection } from '@/components/QuerySection';
import { HIDDEN_FROM_SCREEN_READERS } from '@/components/vector/hidden';
import { errorCopy, useCopy } from '@/copy';
import { portraitOf } from '@/data/assets/portraits';
import { useAppActive } from '@/device/appActive';
import { speak, speechAvailable, stopSpeaking } from '@/device/speech';
import type { AnswerIndex, CatalogueBook, Checkpoint, CheckpointId } from '@/domain';
import { runningRaceOn } from '@/engines/progressViews';
import {
  afterAnswer,
  answerDisabled,
  answerMark,
  ASKING,
  stakesOf,
  type AnswerPhase,
  type Stakes,
} from '@/engines/seance';
import { useOpen } from '@/navigation';
import {
  errorCodeOf,
  useAnswerCheckpointMutation,
  useBook,
  useBookCheckpoints,
  useCheckpoint,
  useFriendProfile,
  useRaces,
  useTodaySummary,
} from '@/query';
import { useAccessStore } from '@/state/access';
import { ThemedText } from '@/theme/ThemedText';
import { useTheme } from '@/theme/ThemeProvider';
import { useMotionPolicy } from '@/theme/useMotionPolicy';

import { BoldText } from '../shared/BoldText';
import { CheckpointAnswers } from './CheckpointAnswers';
import { CheckpointStage } from './CheckpointStage';
import { CheckpointStakes } from './CheckpointStakes';
import { useStrike } from './useStrike';

/** The Checkpoint named by the route, or the next unpassed one of the route's book or the current book. */
function useCheckpointId(): CheckpointId | null {
  const params = useLocalSearchParams<{ checkpoint?: string; book?: string }>();
  const named = params.checkpoint !== undefined && params.checkpoint !== '' ? params.checkpoint : null;
  const today = useTodaySummary({ enabled: named === null && params.book === undefined });
  const bookId = params.book ?? today.data?.currentBookId ?? null;
  const marks = useBookCheckpoints(bookId ?? '', { enabled: named === null && bookId !== null });
  if (named !== null) return named;
  const next = (marks.data ?? []).filter((m) => !m.passed).sort((a, b) => a.checkpoint.page - b.checkpoint.page)[0];
  return next?.checkpoint.id ?? null;
}

/** The friend who set the Checkpoint, as the race or their profile names them (41.6). */
function useSetterName(checkpoint: Checkpoint, raceNames: ReadonlyMap<string, string>): string | null {
  const setBy = checkpoint.setBy;
  const inRace = setBy === undefined ? undefined : raceNames.get(setBy);
  const profile = useFriendProfile(setBy ?? '', { enabled: setBy !== undefined && inRace === undefined });
  if (setBy === undefined) return null;
  return inRace ?? profile.data?.reader.name ?? null;
}

interface BodyProps {
  readonly checkpoint: Checkpoint;
  readonly book: CatalogueBook;
  /** Strikes lightning over the whole screen and jolts the stage (43.8). */
  readonly strike: () => void;
  readonly joltStyle: ReturnType<typeof useStrike>['joltStyle'];
}

function CheckpointBody({ checkpoint, book, strike, joltStyle }: BodyProps) {
  const t = useCopy();
  const { name: theme, tokens } = useTheme();
  const s = tokens.size;
  const open = useOpen();
  const focused = useIsFocused();
  const foreground = useAppActive();
  const calm = useMotionPolicy();
  const readAloud = useAccessStore((state) => state.readQuizAloud);
  const answer = useAnswerCheckpointMutation();
  const races = useRaces();
  const race = races.data === undefined ? undefined : runningRaceOn(races.data, book.id);
  const stakes: Stakes | null = race === undefined ? null : stakesOf(race.readers);
  const names = new Map((race?.readers ?? []).map((r) => [r.reader.id, r.reader.name] as const));
  const setter = useSetterName(checkpoint, names);

  const [phase, setPhase] = useState<AnswerPhase>(ASKING);
  // The stakes when the right answer was given, so the line can say what changed (app.js:219-220).
  const [before, setBefore] = useState<Stakes | null>(null);
  const [error, setError] = useState<string | null>(null);
  const pending = useRef(false);
  // the answer being checked, shown on it until the reply comes
  const [waiting, setWaiting] = useState<AnswerIndex | null>(null);

  // whether the speaker button's reading is going on; it ends when the speech ends or is stopped
  const [speaking, setSpeaking] = useState(false);
  const spoken = useRef(0);
  const say = (text: string) => {
    const run = ++spoken.current;
    setSpeaking(true);
    void speak(text).then(() => {
      if (spoken.current === run) setSpeaking(false);
    });
  };
  const hush = () => void stopSpeaking();

  // "Read quiz questions aloud" (43.7), when turned on in Settings: the question, once, when the screen opens.
  useEffect(() => {
    if (!readAloud) return;
    void speak(checkpoint.question);
    return () => void stopSpeaking();
  }, [readAloud, checkpoint.question]);
  // leaving the screen (or the app) ends any reading
  useEffect(() => {
    if (!focused || !foreground) void stopSpeaking();
  }, [focused, foreground]);
  useEffect(() => () => void stopSpeaking(), []);

  const onAnswer = async (index: AnswerIndex) => {
    if (pending.current || answerDisabled(phase, index)) return;
    pending.current = true;
    setWaiting(index);
    setError(null);
    const was = stakes;
    try {
      const outcome = await answer.mutateAsync({ id: checkpoint.id, answer: index });
      if (outcome.right) {
        // the race is read again before the stakes say how far the User moved
        if (was !== null) await races.refetch();
        setBefore(was);
      } else {
        strike();
      }
      setPhase((p) => afterAnswer(p, index, outcome));
    } catch (reason) {
      setError(t(errorCopy(errorCodeOf(reason), 'action')));
    } finally {
      pending.current = false;
      setWaiting(null);
    }
  };

  const reread = (page: number) => {
    setPhase(ASKING);
    setBefore(null);
    setError(null);
    open('reader', { book: book.id, page: String(page) });
  };

  const right = phase.kind === 'right';
  const missedPage = phase.kind === 'asking' ? phase.answerPage : null;
  // the answer the reader picked: the Cread_API masks a Checkpoint's right answer and explanation until it
  // is passed, and the refetched Checkpoint brings the explanation a moment later (backend decision I51)
  const rightAnswer = checkpoint.answers[right ? phase.chosen : checkpoint.rightIndex];
  const line = right
    ? checkpoint.explanation === ''
      ? rightAnswer
      : checkpoint.explanation
    : missedPage !== null
      ? t('checkpoint.miss', { q: missedPage })
      : checkpoint.question;
  const portrait = portraitOf(book.surname);
  const live = theme === 'spooky' && focused && foreground && !calm;

  let foot;
  if (right) {
    foot = (
      <>
        <BoldText text={t('checkpoint.rightFoot', { xp: phase.xp })} textStyle="cpFoot" colour="cpFootColor" boldColour="cpFootBColor" />
        <FootLink label={t('checkpoint.keepReading')} role="link" onPress={() => open('reader', { book: book.id })} testID="checkpoint-keep-reading" />
      </>
    );
  } else if (missedPage !== null) {
    foot = (
      <>
        <ThemedText textStyle="cpFoot" colour="cpFootColor">
          {t('checkpoint.missFoot')}
        </ThemedText>
        <FootLink label={t('checkpoint.reread', { q: missedPage })} role="button" onPress={() => reread(missedPage)} testID="checkpoint-reread" />
      </>
    );
  } else {
    foot = (
      <ThemedText textStyle="cpFoot" colour="cpFootColor">
        {t('checkpoint.foot')}
      </ThemedText>
    );
  }

  return (
    <>
      <View style={[styles.head, { gap: s.cpHeadGap, marginLeft: s.cpHeadMarginLeft }]}>
        <IconButton
          icon="caret-left"
          accessibilityLabel={t('checkpoint.backToPage')}
          colour="cpHeadIconBtnColor"
          iconSize={tokens.text.cpHeadIconBtn.fontSize}
          onPress={() => open('reader', { book: book.id })}
          testID="checkpoint-back"
        />
        <View style={styles.headText}>
          <ThemedText textStyle="cpHeadB" colour="phoneDarkColor" accessibilityRole="header" testID="checkpoint-title">
            {t('checkpoint.title', { p: checkpoint.page })}
          </ThemedText>
          <ThemedText textStyle="cpHeadSmall" colour="cpHeadSmallColor" style={{ marginTop: s.cpHeadSmallMarginTop }} testID="checkpoint-sub">
            {setter === null ? book.title : t('checkpoint.setBy', { title: book.title, name: setter })}
          </ThemedText>
        </View>
        {speechAvailable() ? (
          <IconButton
            icon="speaker-high"
            accessibilityLabel={speaking ? t('checkpoint.stopReading') : t('checkpoint.readAloud')}
            colour="cpHeadIconBtnColor"
            iconSize={tokens.text.cpHeadIconBtn.fontSize}
            onPress={() => (speaking ? hush() : say(line))}
            style={speaking ? undefined : styles.quiet}
            testID="checkpoint-read-aloud"
          />
        ) : null}
      </View>
      {stakes !== null ? (
        <CheckpointStakes before={right && before !== null ? before : stakes} after={right && before !== null ? stakes : null} />
      ) : null}
      <CheckpointStage
        portrait={portrait}
        author={book.author}
        portraitLabel={t('checkpoint.portrait', { author: book.author })}
        line={line}
        live={live}
        style={joltStyle}
      />
      <CheckpointAnswers
        answers={checkpoint.answers}
        markOf={(i) => answerMark(phase, i)}
        disabledOf={(i) => answerDisabled(phase, i)}
        waiting={waiting}
        onAnswer={(i) => void onAnswer(i)}
      />
      {error !== null ? <FieldHint text={error} tone="bad" live testID="checkpoint-error" /> : null}
      <View
        accessibilityLiveRegion="polite"
        style={[styles.foot, { marginTop: s.cpFootMarginTop, minHeight: s.cpFootMinHeight, gap: s.cpFootGap }]}
        testID="checkpoint-foot"
      >
        {foot}
      </View>
    </>
  );
}

/** `.cp-foot a` and `.cp-foot button`: bold, cream and underlined, at least 44 pt high. */
function FootLink({ label, role, onPress, testID }: { readonly label: string; readonly role: 'link' | 'button'; readonly onPress: () => void; readonly testID: string }) {
  const s = useTheme().tokens.size;
  return (
    <Pressable accessibilityRole={role} onPress={onPress} style={[styles.footLink, { minHeight: s.cpFootButtonMinHeight }]} testID={testID}>
      <ThemedText textStyle="cpFootButton" colour="cpFootButtonColor" style={styles.underline}>
        {label}
      </ThemedText>
    </Pressable>
  );
}

function Loaded({ id }: { readonly id: CheckpointId }) {
  const s = useTheme().tokens.size;
  const tokens = useTheme().tokens;
  const checkpoint = useCheckpoint(id);
  const book = useBook(checkpoint.data?.bookId ?? '', { enabled: checkpoint.data !== undefined });
  const { strike, flashStyle, joltStyle } = useStrike();
  return (
    <View style={styles.fill}>
      <CreadScreen testID="screen-checkpoint" layout="checkpoint" dark spooky="checkpoint">
        <QuerySection query={checkpoint} placeholderHeight={s.dialogPMinHeight} placeholderColour="coalDeep" textColour="cream2">
          {(cp) =>
            book.data === undefined ? null : <CheckpointBody checkpoint={cp} book={book.data} strike={strike} joltStyle={joltStyle} />
          }
        </QuerySection>
      </CreadScreen>
      <Animated.View
        {...HIDDEN_FROM_SCREEN_READERS}
        pointerEvents="none"
        testID="checkpoint-lightning"
        style={[StyleSheet.absoluteFill, { backgroundColor: tokens.colour.phoneStruckHauntAfterBackground }, flashStyle]}
      />
    </View>
  );
}

export function CheckpointScreen() {
  const id = useCheckpointId();
  if (id === null) {
    return <CreadScreen testID="screen-checkpoint" layout="checkpoint" dark spooky="checkpoint" />;
  }
  return <Loaded id={id} />;
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  // display: grid; grid-template-columns: 44px 1fr; align-items: center
  head: { flexDirection: 'row', alignItems: 'center' },
  headText: { flex: 1, minWidth: 0 },
  // the speaker button is lit while it reads
  quiet: { opacity: 0.7 },
  // display: flex; align-items: center; flex-wrap: wrap
  foot: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap' },
  footLink: { justifyContent: 'center' },
  underline: { textDecorationLine: 'underline' },
});
