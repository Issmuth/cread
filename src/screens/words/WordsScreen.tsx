/**
 * Words_Screen (28, `#words`, index.html:816-835, app.css:369-370, 970-977, app.js:316-337,
 * Requirement 46): one pass through the words due today or earlier as flash cards, then the saved
 * words.
 *
 * - "Card {i} of {n}" with a bar at i / n over the flash Library_Card. A tap turns the card between
 *   the word and its definition, the hint giving the part of speech while the definition shows
 *   (46.4, 46.5).
 * - "Still learning" brings the word back tomorrow and "I know it" in a week (46.2, 46.3). After the
 *   last card: "All {n} reviewed", how many come back tomorrow, "Done for today", and "Back to your
 *   card" and "Review again" (46.6). With nothing due the card says so and the answers hide (46.8).
 * - "Saved words" lists every saved word with its book and page, opening the Reader_Screen at that
 *   page for the book the User has open and the Book_Screen for any other (46.7).
 *
 *   .fprog{display:flex;align-items:center;gap:12px;margin-bottom:16px;font:700 12px var(--display);color:var(--ink-2)}
 *   .flash{display:grid;place-items:center;align-content:center;gap:12px;width:100%;height:230px;text-align:center}
 *   .flash:active{transform:scale(.98)}  .fw{font:600 36px var(--book)}  .fd{font:400 16px/1.5 var(--book);padding:0 6px}
 *   .twin2{display:grid;grid-template-columns:1fr 1fr;gap:10px}
 */
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle } from 'react-native-reanimated';

import { CardText, LibraryCard } from '@/components/cards';
import { BlockHead, Button, FieldHint, ListRow, ProgressBar, RowIcon, usePressFeedback } from '@/components/controls';
import { CreadScreen } from '@/components/frame';
import { QuerySection } from '@/components/QuerySection';
import { EmptyNote } from '@/components/states';
import { errorCopy, useCopy } from '@/copy';
import type { BookId, DictionaryEntry, SavedWord } from '@/domain';
import { isDue } from '@/engines/wordScheduler';
import { answerCard, currentWord, dueDeck, reviewDone, reviewProgress, startReview, turnCard, type Review } from '@/engines/wordReview';
import { useOpen } from '@/navigation';
import { errorCodeOf, useBooks, useRateWordMutation, useSavedWords, useTodaySummary, useWordLookup } from '@/query';
import { useTokens } from '@/theme/ThemeProvider';

import { Nav2 } from '../library/parts/Nav2';
import { Press } from '../today/parts/Well';

/** `<div class="twin2" style="margin-top:16px">` (index.html:824). */
const ANSWERS_MARGIN_TOP = 16;

type Translate = ReturnType<typeof useCopy>;

/** What the card shows: the word or the pass's end, the definition when turned, and the hint (46.4 to 46.6, 46.8). */
function cardFace(review: Review, entry: DictionaryEntry | undefined, t: Translate) {
  if (review.deck.length === 0) return { word: t('words.nothingDue'), definition: null, hint: t('words.doneToday') };
  if (reviewDone(review)) {
    const k = review.learning;
    return {
      word: t('words.allReviewed', { n: review.deck.length }),
      definition: k === 0 ? t('words.allKnown') : k === 1 ? t('words.backTomorrowOne') : t('words.backTomorrow', { k }),
      hint: t('words.doneToday'),
    };
  }
  return {
    word: currentWord(review) ?? '',
    definition: review.turned ? (entry?.definition ?? '') : null,
    hint: review.turned ? (entry?.pos ?? '') : t('words.tap'),
  };
}

/** `.libcard.flash`: a tap turns it (46.5); it shrinks to 0.98 while pressed. */
function FlashCard({ review, entry, onTurn }: { readonly review: Review; readonly entry: DictionaryEntry | undefined; readonly onTurn: () => void }) {
  const t = useCopy();
  const s = useTokens().size;
  const still = review.deck.length === 0 || reviewDone(review);
  const { progress, onPressIn, onPressOut } = usePressFeedback(!still);
  const scale = s.flashActiveScale;
  const press = useAnimatedStyle(() => ({ transform: [{ scale: 1 + (scale - 1) * progress.value }] }));
  const face = cardFace(review, entry, t);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLiveRegion="polite"
      accessibilityLabel={[face.word, face.definition, face.hint].filter((x) => x !== null && x !== '').join('. ')}
      disabled={still}
      onPress={onTurn}
      onPressIn={onPressIn}
      onPressOut={onPressOut}
      testID="words-card"
    >
      <Animated.View style={press}>
        <LibraryCard style={[styles.flash, { height: s.flashHeight, gap: s.flashGap }]}>
          <CardText textStyle="fw" style={styles.center} testID="words-word">
            {face.word}
          </CardText>
          {face.definition !== null ? (
            <CardText
              textStyle="fd"
              style={[styles.center, { paddingVertical: s.fdPaddingVertical, paddingHorizontal: s.fdPaddingHorizontal }]}
              testID="words-definition"
            >
              {face.definition}
            </CardText>
          ) : null}
          <CardText textStyle="flashSmall" colour="flashSmallColor" style={styles.center} testID="words-hint">
            {face.hint}
          </CardText>
        </LibraryCard>
      </Animated.View>
    </Pressable>
  );
}

interface ReviewPassProps {
  /** The words due when the screen opened; the pass keeps this deck while answers move words out of today. */
  readonly deck: readonly string[];
}

function ReviewPass({ deck }: ReviewPassProps) {
  const t = useCopy();
  const s = useTokens().size;
  const open = useOpen();
  const rate = useRateWordMutation();
  const [review, setReview] = useState(() => startReview(deck));
  const [error, setError] = useState<string | null>(null);
  const word = currentWord(review);
  // the card's word alone, looked up as it shows so it is ready when turned: the dictionary grows with
  // every word readers look up, too big to load whole (decision I84)
  const entry = useWordLookup(word ?? '', { enabled: word !== null }).data;
  const empty = review.deck.length === 0;
  const done = reviewDone(review);
  const { i, n, pct } = reviewProgress(review);

  const answer = (rating: 'learning' | 'known') => {
    if (word === null) return;
    setError(null);
    setReview((r) => answerCard(r, rating));
    rate.mutate(
      { word, rating },
      { onError: (reason) => setError(t(errorCopy(errorCodeOf(reason), 'action'))) },
    );
  };

  return (
    <>
      {!empty ? (
        <View style={[styles.fprog, { gap: s.fprogGap, marginBottom: s.fprogMarginBottom }]} testID="words-progress">
          <CardCount text={t('words.count', { i, n })} />
          <ProgressBar pct={pct} tone="fprog" style={styles.fprogBar} />
        </View>
      ) : null}
      <FlashCard review={review} entry={entry} onTurn={() => setReview((r) => turnCard(r))} />
      {empty ? null : done ? (
        <View style={[styles.twin, { gap: s.twin2Gap, marginTop: ANSWERS_MARGIN_TOP }]}>
          <Button variant="ghost" twin label={t('words.backToCard')} onPress={() => open('profile')} style={styles.cell} testID="words-back" />
          <Button variant="coal" twin label={t('words.again')} onPress={() => setReview((r) => startReview(r.deck))} style={styles.cell} testID="words-again" />
        </View>
      ) : (
        <View style={[styles.twin, { gap: s.twin2Gap, marginTop: ANSWERS_MARGIN_TOP }]}>
          <Button variant="ghost" twin label={t('words.learning')} onPress={() => answer('learning')} style={styles.cell} testID="words-learning" />
          <Button variant="coal" twin label={t('words.know')} onPress={() => answer('known')} style={styles.cell} testID="words-know" />
        </View>
      )}
      {error !== null ? <FieldHint text={error} tone="bad" live testID="words-error" /> : null}
    </>
  );
}

function CardCount({ text }: { readonly text: string }) {
  return (
    <CardText textStyle="fprog" colour="fprogColor">
      {text}
    </CardText>
  );
}

function SavedWords({ words, today, openBook }: { readonly words: readonly SavedWord[]; readonly today: string; readonly openBook: BookId | null }) {
  const t = useCopy();
  const s = useTokens().size;
  const open = useOpen();
  const books = useBooks([...new Set(words.map((w) => w.bookId))]).data ?? [];
  const due = words.filter((w) => isDue(w.due, today)).length;
  const titleOf = (id: BookId) => books.find((b) => b.id === id)?.title ?? '';
  return (
    <View style={{ marginTop: s.blockMarginTop }} testID="words-saved">
      <BlockHead title={t('words.saved')} note={t('words.dueToday', { n: due })} />
      <Press rows>
        {words.map((w, i) => (
          <ListRow
            key={w.word}
            leading={<RowIcon icon="bookmark-simple" />}
            title={w.word}
            detail={t('words.where', { book: titleOf(w.bookId), p: w.page })}
            endIcon="caret-right"
            divider={i > 0}
            onPress={() => (w.bookId === openBook ? open('reader', { book: w.bookId, page: String(w.page) }) : open('book', { book: w.bookId }))}
            testID={`words-saved-${w.word}`}
          />
        ))}
      </Press>
    </View>
  );
}

export function WordsScreen() {
  const t = useCopy();
  const s = useTokens().size;
  const open = useOpen();
  const saved = useSavedWords();
  const today = useTodaySummary().data;

  return (
    <CreadScreen refreshable testID="screen-words" spooky="words">
      <Nav2 screen="words" title={t('words.title')} />
      <QuerySection query={saved} placeholderHeight={s.flashHeight}>
        {(words) =>
          today === undefined ? null : words.length === 0 ? (
            // nothing saved yet: how words arrive, not an empty review
            <EmptyNote icon="note-pencil" title={t('empty.wordsTitle')} text={t('empty.words')} testID="words-empty">
              <Button variant="ghost" icon="books" label={t('empty.openLibrary')} onPress={() => open('library')} testID="words-empty-library" />
            </EmptyNote>
          ) : (
            <>
              <ReviewPass deck={dueDeck(words, today.date)} />
              <SavedWords words={words} today={today.date} openBook={today.currentBookId} />
            </>
          )
        }
      </QuerySection>
    </CreadScreen>
  );
}

const styles = StyleSheet.create({
  fprog: { flexDirection: 'row', alignItems: 'center' },
  fprogBar: { flex: 1 },
  // display: grid; place-items: center; align-content: center; text-align: center
  flash: { alignItems: 'center', justifyContent: 'center', width: '100%' },
  center: { textAlign: 'center' },
  // grid-template-columns: 1fr 1fr
  twin: { flexDirection: 'row' },
  cell: { flex: 1 },
});
