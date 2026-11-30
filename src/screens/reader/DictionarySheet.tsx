/**
 * The Dictionary_Sheet (`#dict`, index.html:578-585; 38.2 to 38.4, 18.3, 18.4, 18.8), opened by a long
 * press on any word (decision I84): the word, the "Hear the word" and "Close dictionary" icon buttons,
 * the part of speech and the definition (looked up when the sheet opens: "Looking it up…", or a line
 * when there is none or the dictionary cannot be reached), "On this page:" with the sentence around the
 * pressed word, and "Save word for review", which saves the word with its book and Canonical_Page and
 * shows "Saved. Back tomorrow as a card" pressed in; a second press removes it. Any word can be saved,
 * with a definition or not. Taps on the page above the sheet reach the page (37.5).
 */
import { memo, useRef } from 'react';
import { Pressable, StyleSheet, View, type HostInstance } from 'react-native';

import { Button, IconButton } from '@/components/controls';
import { ShadowView } from '@/components/controls/InsetShadow';
import { BottomSheet } from '@/components/sheets';
import { Icon } from '@/components/vector';
import { useCopy } from '@/copy';
import { speak, speechAvailable } from '@/device/speech';
import type { BookId } from '@/domain';
import { errorCodeOf, useRemoveWordMutation, useSavedWords, useSaveWordMutation, useWordLookup } from '@/query';
import { ThemedText } from '@/theme/ThemedText';
import { useTokens } from '@/theme/ThemeProvider';

/** `<b>On this page:</b> <span>…</span>`: the space between the label and the context. */
const SPACE = ' ';

export interface DictionarySheetProps {
  /** The word to look up, lower case; null while no word is pressed. */
  readonly word: string | null;
  /** The word as printed on the page, the heading for a word the dictionary has no entry for (a name). */
  readonly printed?: string;
  /** The sentence the word stands in on the page. */
  readonly context: string;
  readonly open: boolean;
  readonly bookId: BookId;
  /** The Canonical_Page of the looked-up word. */
  readonly page: number;
  readonly onClose: () => void;
}

export const DictionarySheet = memo(function DictionarySheet({ word: pressed, printed, context, open, bookId, page, onClose }: DictionarySheetProps) {
  const t = useCopy();
  const { size, colour, shadow } = useTokens();
  const saved = useSavedWords();
  const save = useSaveWordMutation();
  const remove = useRemoveWordMutation();
  const first = useRef<HostInstance>(null);
  const word = pressed ?? '';
  const lookup = useWordLookup(word, { enabled: pressed !== null });
  const entry = lookup.data ?? null;
  // a dictionary word in its dictionary form; one with no entry (a name) as printed (device review)
  const missing = lookup.isError && errorCodeOf(lookup.error) === 'not_found';
  const heading = missing && printed !== undefined ? printed : word;
  const definition =
    entry !== null
      ? entry.definition
      : lookup.isError
        ? t(errorCodeOf(lookup.error) === 'not_found' ? 'dict.none' : 'dict.offline')
        : t('dict.looking');
  const isSaved = (saved.data ?? []).some((w) => w.word === word);
  const pending = save.isPending || remove.isPending;

  const toggle = () => {
    if (pressed === null || pending) return;
    if (isSaved) remove.mutate(word);
    else save.mutate({ word, bookId, page });
  };

  return (
    <BottomSheet open={open} onClose={onClose} accessibilityLabel={t('dict.label')} kind="dictionary" closeOnOutsideTap={false} initialFocusRef={first}>
      <View style={styles.top}>
        <View ref={first} accessible accessibilityRole="header" accessibilityLabel={heading} style={styles.word}>
          <ThemedText textStyle="dictTopH3" colour="wellColor">
            {heading}
          </ThemedText>
        </View>
        <View style={[styles.icons, { marginRight: size.dictTopSpanMarginRight }]}>
          {/* no speech in a browser without speech synthesis (85.2) */}
          {speechAvailable() ? <IconButton icon="speaker-high" accessibilityLabel={t('dict.hear')} onPress={() => void speak(word)} /> : null}
          <IconButton icon="x" accessibilityLabel={t('dict.close')} onPress={onClose} />
        </View>
      </View>
      <ThemedText textStyle="dictPos" colour="dictPosColor" style={{ marginTop: size.dictPosMarginTop }}>
        {entry?.pos ?? ''}
      </ThemedText>
      <ThemedText textStyle="dictDef" colour="wellColor" style={{ marginTop: size.dictDefMarginTop }}>
        {definition}
      </ThemedText>
      <ShadowView
        style={{
          marginTop: size.dictHereMarginTop,
          paddingVertical: size.dictHerePaddingVertical,
          paddingHorizontal: size.dictHerePaddingHorizontal,
          borderRadius: size.dictHereBorderRadius,
          backgroundColor: colour.dictHereBackground,
          boxShadow: shadow.dictHere,
        }}
      >
        <ThemedText textStyle="dictHere" colour="dictHereColor">
          <ThemedText textStyle="dictHereB" colour="dictHereBColor">
            {t('dict.here')}
          </ThemedText>
          {SPACE}
          {context}
        </ThemedText>
      </ShadowView>
      {isSaved ? (
        <Pressable
          accessibilityRole="button"
          accessibilityState={{ selected: true, disabled: pending }}
          accessibilityLabel={t('dict.saved')}
          onPress={toggle}
          style={[
            styles.pressed,
            {
              marginTop: size.dictBtnMarginTop,
              minHeight: size.btnMinHeight,
              borderRadius: size.btnBorderRadius,
              gap: size.btnGap,
              paddingHorizontal: size.btnPaddingHorizontal,
              backgroundColor: colour.dictBtnPressedBackground,
              boxShadow: shadow.dictBtnPressed,
              transform: [{ translateY: size.dictBtnPressedTranslateY }],
            },
          ]}
        >
          <Icon name="bookmark-simple" size={size.btnIconFontSize} colour="dictBtnPressedColor" />
          <ThemedText textStyle="btn" colour="dictBtnPressedColor">
            {t('dict.saved')}
          </ThemedText>
        </Pressable>
      ) : (
        <Button
          variant="cream"
          icon="bookmark-simple"
          label={t('dict.save')}
          onPress={toggle}
          style={{ marginTop: size.dictBtnMarginTop }}
        />
      )}
    </BottomSheet>
  );
});

const styles = StyleSheet.create({
  // .dict-top { display: flex; align-items: center; justify-content: space-between }
  top: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  word: { flexShrink: 1 },
  icons: { flexDirection: 'row' },
  pressed: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', alignSelf: 'stretch' },
});
