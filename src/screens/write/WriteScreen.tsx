/**
 * Write_Screen (25, `#write`, index.html:758-774, app.css:576-577, 949-958, app.js:554-561, 835-838,
 * Requirement 44): the passage with "Change", the question, the right answer and two wrong answers,
 * the line that says whether the question checks out against the passage's text, who asks it of whom,
 * and "Set the checkpoint at page {b}".
 *
 * - The passages are the race's (44.2); "Change" moves to the next and checks again (44.3).
 * - The question is checked against the passage whenever the passage or a field changes (44.4 to
 *   44.7). While it does not check out, the button reads "Nothing to set yet" and is not available.
 * - "Set the checkpoint" saves it for the readers behind and returns to the Races_Screen, which then
 *   says it is set (44.8, 17.4, 17.8).
 *
 *   .passage{display:grid;grid-template-columns:44px 1fr auto;gap:12px;align-items:center;padding:12px 14px}
 *   .thumb{width:44px;height:58px;border-radius:4px;background:var(--paper-hi);padding:8px 6px;display:grid;gap:4px;align-content:start}
 *   .thumb i{height:2px;border-radius:1px;background:rgba(var(--ink-rgb),.4)}  .thumb i:nth-child(n+5){background:var(--ember)}
 *   .verify{display:flex;gap:10px;align-items:flex-start;margin-top:16px;font-size:13.5px;line-height:1.45;color:var(--ink-2)}
 *   .verify .i{font-size:22px;color:#33592a}  .verify.warn .i{color:#9c3a26}  .verify b{color:var(--ink)}
 *   .asked{display:flex;gap:12px;align-items:center;margin:14px 0 18px;font-size:13.5px;line-height:1.4}
 */
import { useLocalSearchParams } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { Avatar } from '@/components/cards';
import { Button, Field, FieldHint, FieldInput } from '@/components/controls';
import { CreadScreen } from '@/components/frame';
import { QuerySection } from '@/components/QuerySection';
import { Icon } from '@/components/vector';
import { errorCopy, useCopy } from '@/copy';
import { portraitOf } from '@/data/assets/portraits';
import type { CatalogueBook, CheckpointDraft, DraftQuestion, Passage, Race, RaceId, VerifyResult } from '@/domain';
import { checkpointRace, isUser } from '@/engines/raceViews';
import { useOpen } from '@/navigation';
import {
  errorCodeOf,
  useBook,
  useDraftQuestion,
  usePassages,
  useRace,
  useRaces,
  useSetCheckpointMutation,
  useVerifyCheckpointMutation,
} from '@/query';
import { ThemedText } from '@/theme/ThemedText';
import { useTokens } from '@/theme/ThemeProvider';

import { Nav2 } from '../library/parts/Nav2';
import { BoldText } from '../shared/BoldText';
import { PassageThumb as Thumb } from '../shared/PassageThumb';
import { Press } from '../today/parts/Well';
import { readerList } from './readerList';

/** `<textarea rows="2">`. */
const QUESTION_ROWS = 2;
/** A field change is checked once typing pauses. */
const VERIFY_PAUSE_MS = 400;

/** The names of the race readers behind the User, as "A and B" or "A, B and C" (44.1). */
function useReadersBehind(race: Race): string {
  const t = useCopy();
  const me = race.readers.find(isUser);
  const names = race.readers
    .filter((r) => !isUser(r) && me !== undefined && r.furthestPage < me.furthestPage)
    .map((r) => r.reader.name);
  return readerList(names, t);
}

interface FormProps {
  readonly race: Race;
  readonly book: CatalogueBook;
  readonly passages: readonly Passage[];
  readonly opening: DraftQuestion | null;
}

function WriteForm({ race, book, passages, opening }: FormProps) {
  const t = useCopy();
  const tokens = useTokens();
  const s = tokens.size;
  const open = useOpen();
  const verify = useVerifyCheckpointMutation();
  const set = useSetCheckpointMutation();
  const readers = useReadersBehind(race);

  const [at, setAt] = useState(0);
  const [question, setQuestion] = useState(opening?.question ?? '');
  const [rightAnswer, setRightAnswer] = useState(opening?.rightAnswer ?? '');
  const [wrong1, setWrong1] = useState(opening?.wrongAnswers[0] ?? '');
  const [wrong2, setWrong2] = useState(opening?.wrongAnswers[1] ?? '');
  const [result, setResult] = useState<VerifyResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const pending = useRef(false);

  const passage = passages[at % passages.length];
  const draft: CheckpointDraft = {
    raceId: race.id,
    bookId: book.id,
    passage,
    question,
    rightAnswer,
    wrongAnswers: [wrong1, wrong2],
  };
  const { mutateAsync: check } = verify;
  const { from, to } = passage;

  // 44.3, 44.4: checked again for each passage and, once typing pauses, for each field change
  useEffect(() => {
    let stale = false;
    const timer = setTimeout(() => {
      check({
        raceId: race.id,
        bookId: book.id,
        passage: { from, to },
        question,
        rightAnswer,
        wrongAnswers: [wrong1, wrong2],
      }).then(
        (r) => {
          if (!stale) setResult(r);
        },
        () => {
          if (!stale) setResult({ found: false });
        },
      );
    }, VERIFY_PAUSE_MS);
    return () => {
      stale = true;
      clearTimeout(timer);
    };
  }, [check, race.id, book.id, from, to, question, rightAnswer, wrong1, wrong2]);

  const found = result?.found === true;
  const onSet = async () => {
    if (!found || pending.current) return;
    pending.current = true;
    setError(null);
    try {
      await set.mutateAsync(draft);
      open('race');
    } catch (reason) {
      setError(t(errorCopy(errorCodeOf(reason), 'action')));
    } finally {
      pending.current = false;
    }
  };

  const portrait = portraitOf(book.surname);
  const textarea = tokens.text.fieldTextarea;
  const rowsHeight = QUESTION_ROWS * (textarea.lineHeight ?? textarea.fontSize) + 2 * s.fieldTextareaPaddingVertical;

  return (
    <>
      <Press style={[styles.passage, { gap: s.passageGap, paddingVertical: s.passagePaddingVertical, paddingHorizontal: s.passagePaddingHorizontal }]}>
        <Thumb />
        <View style={styles.passageText}>
          <ThemedText textStyle="passageB" testID="write-pages">
            {t('write.pages', { a: passage.from, b: passage.to })}
          </ThemedText>
          <ThemedText textStyle="passageSmall" colour="passageSmallColor">
            {t('write.pagesSub')}
          </ThemedText>
        </View>
        <Button
          size="small"
          variant="coal"
          label={t('write.change')}
          onPress={() => {
            setResult(null);
            setAt((i) => (i + 1) % passages.length);
          }}
          testID="write-change"
        />
      </Press>
      <Field label={t('write.question')} value={question} onChangeText={setQuestion} multiline numberOfLines={QUESTION_ROWS} style={{ minHeight: rowsHeight }} testID="write-question" />
      <Field label={t('write.right')} value={rightAnswer} onChangeText={setRightAnswer} testID="write-right" />
      <Field label={t('write.wrong')} value={wrong1} onChangeText={setWrong1} testID="write-wrong-1" />
      <FieldInput bare accessibilityLabel={t('write.secondWrong')} value={wrong2} onChangeText={setWrong2} testID="write-wrong-2" />
      <View accessibilityLiveRegion="polite" style={[styles.verify, { gap: s.verifyGap, marginTop: s.verifyMarginTop }]} testID="write-verify">
        {result !== null ? (
          <>
            <Icon name={found ? 'seal-check' : 'x'} size={s.verifyIconFontSize} colour={found ? 'verifyIconColor' : 'verifyWarnIconColor'} />
            <BoldText
              text={result.found ? t('write.found', { q: result.page }) : t('write.notFound')}
              textStyle="verify"
              colour="verifyColor"
              boldColour="verifyBColor"
              style={styles.verifyText}
            />
          </>
        ) : null}
      </View>
      <View style={[styles.asked, { gap: s.askedGap, marginTop: s.askedMarginTop, marginBottom: s.askedMarginBottom }]}>
        {portrait !== undefined ? <Avatar picture={{ kind: 'photo', source: portrait }} /> : null}
        <BoldText text={t('write.asked', { author: book.author, readers })} textStyle="asked" style={styles.askedText} testID="write-asked" />
      </View>
      <Button
        variant="coal"
        label={found ? t('write.set', { b: passage.to }) : t('write.nothingToSet')}
        unavailable={!found}
        onPress={() => void onSet()}
        testID="write-set"
      />
      {error !== null ? <FieldHint text={error} tone="bad" live testID="write-error" /> : null}
    </>
  );
}

function WriteBody({ raceId }: { readonly raceId: RaceId }) {
  const s = useTokens().size;
  const race = useRace(raceId);
  const passages = usePassages(raceId);
  const opening = useDraftQuestion(raceId);
  const book = useBook(race.data?.bookId ?? '', { enabled: race.data !== undefined });
  return (
    <QuerySection query={race} placeholderHeight={s.fieldInputHeight * 4}>
      {(r) =>
        book.data === undefined || passages.data === undefined || opening.data === undefined ? null : passages.data.length === 0 ? null : (
          <WriteForm race={r} book={book.data} passages={passages.data} opening={opening.data} />
        )
      }
    </QuerySection>
  );
}

/** The race the route names or, without one (from the Screen_Gallery), the first with a reader behind. */
function useRaceId(): RaceId | null {
  const { race } = useLocalSearchParams<{ race?: string }>();
  const named = race !== undefined && race !== '' ? race : null;
  const races = useRaces({ enabled: named === null });
  return named ?? (races.data === undefined ? null : (checkpointRace(races.data)?.id ?? null));
}

export function WriteScreen() {
  const t = useCopy();
  const raceId = useRaceId();
  return (
    <CreadScreen testID="screen-write" spooky="write">
      <Nav2 screen="write" title={t('write.title')} />
      {raceId !== null ? <WriteBody raceId={raceId} /> : null}
    </CreadScreen>
  );
}

const styles = StyleSheet.create({
  // grid-template-columns: 44px 1fr auto; align-items: center
  passage: { flexDirection: 'row', alignItems: 'center' },
  passageText: { flex: 1, minWidth: 0 },
  // display: flex; align-items: flex-start
  verify: { flexDirection: 'row', alignItems: 'flex-start' },
  verifyText: { flex: 1 },
  asked: { flexDirection: 'row', alignItems: 'center' },
  askedText: { flex: 1 },
});
