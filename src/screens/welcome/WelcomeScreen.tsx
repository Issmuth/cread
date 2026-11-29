/**
 * The Welcome_Screen (screen 01, `#welcome`, design/index.html lines 30-50) (Requirement 20).
 *
 * The Welcome_Alcove with its five Spines and the fixed 72 % lit Candle over a Ledge without a plate,
 * then the wordmark, the line and the foot: "Create your reader card" opens the Sign_Up_Screen and
 * "Log in to my account" the Log_In_Screen. Screen readers get the wordmark (a heading), the line,
 * the two controls and the fine print; the alcove and the Ledge are hidden (20.5).
 */
import { useCallback, useMemo } from 'react';
import { StyleSheet } from 'react-native';

import { Candle, WELCOME_CANDLE } from '@/components/cards';
import { Button, FieldHint, TextLink } from '@/components/controls';
import { CreadScreen } from '@/components/frame';
import { WELCOME_ALCOVE_SPINES, WelcomeAlcove } from '@/components/shelf';
import { useCopy } from '@/copy';
import type { BookId, CatalogueBook, SpineSpec } from '@/domain';
import { useOpen } from '@/navigation';
import { useBooks } from '@/query';
import { FinePrint, Foot } from '@/screens/start/Foot';
import { useDemoLogIn } from '@/screens/start/useDemoLogIn';
import { ThemedText } from '@/theme/ThemedText';
import { useTokens } from '@/theme/ThemeProvider';

import { Wordmark } from './Wordmark';

const ALCOVE_BOOKS: readonly BookId[] = WELCOME_ALCOVE_SPINES.map((spine) => spine.key);

/** Each alcove book's `BOOKS` colours, Binding and Ornament at the size index.html sets on it (20.1). */
export function alcoveSpines(books: readonly CatalogueBook[]): SpineSpec[] {
  const byId = new Map(books.map((book) => [book.id, book]));
  return WELCOME_ALCOVE_SPINES.flatMap((place) => {
    const book = byId.get(place.key);
    return book === undefined ? [] : [{ ...book.spine, w: place.w, h: place.h, lean: place.lean }];
  });
}

export function WelcomeScreen() {
  const t = useCopy();
  const tokens = useTokens();
  const s = tokens.size;
  const open = useOpen();
  const books = useBooks(ALCOVE_BOOKS);
  const spines = useMemo(() => (books.data === undefined ? [] : alcoveSpines(books.data)), [books.data]);
  const toSignUp = useCallback(() => open('signup'), [open]);
  const toLogIn = useCallback(() => open('login'), [open]);
  const demo = useDemoLogIn();

  return (
    <CreadScreen testID="screen-welcome" layout="onboarding" spooky="welcome">
      <WelcomeAlcove testID="welcome-alcove" spines={spines} candle={<Candle state={WELCOME_CANDLE} />} />
      <Wordmark text={t('welcome.wordmark')} />
      <ThemedText
        textStyle="welLine"
        style={[
          styles.line,
          { marginTop: s.welLineMarginTop, paddingVertical: s.welLinePaddingVertical, paddingHorizontal: s.welLinePaddingHorizontal },
        ]}
      >
        {t('welcome.line')}
      </ThemedText>
      <Foot>
        <Button testID="welcome-signup" variant="coal" label={t('welcome.createCard')} onPress={toSignUp} />
        {demo.run !== null ? <Button testID="welcome-demo" variant="ghost" label={t('start.demo')} onPress={demo.run} /> : null}
        {demo.error !== undefined ? <FieldHint text={demo.error} tone="bad" /> : null}
        <TextLink testID="welcome-login" label={t('welcome.logIn')} onPress={toLogIn} accessibilityRole="link" />
        <FinePrint text={t('welcome.fine')} />
      </Foot>
    </CreadScreen>
  );
}

const styles = StyleSheet.create({
  // .wel-line { text-align: center }
  line: { textAlign: 'center' },
});
