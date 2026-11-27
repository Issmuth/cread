/**
 * The Aids_Screen (`#aids`, screen 23; Requirement 42): the page preview over the reading aids panel.
 * Changes apply to the preview at once, are saved in the Local_Store and reach the Reader_Screen
 * (42.4). It has no visible Back control: the panel is a sheet over the page, so a tap on the page
 * above it leaves, as the platform back does. After dark it shows only the one quiet corner web (the
 * `aids` Spooky_Layer).
 */
import { Pressable, StyleSheet } from 'react-native';
import { useShallow } from 'zustand/react/shallow';

import { CreadScreen } from '@/components/frame';
import { useCopy } from '@/copy';
import { useBack } from '@/navigation';
import { useReadingState, useSetDailyPartsMutation, useTodaySummary } from '@/query';
import { useDailyPartsStore } from '@/state/dailyParts';
import { useAidsStore } from '@/state/aids';
import { previewPaper } from '@/theme/readingPaper';
import { useTokens } from '@/theme/ThemeProvider';

import { AidsPanel, type DailyPartChoice } from './AidsPanel';
import { AidsPreview, usePreviewText } from './AidsPreview';
import { usePreviewAloud } from './usePreviewAloud';

export function AidsScreen() {
  const t = useCopy();
  const tokens = useTokens();
  const back = useBack('aids');
  const aids = useAidsStore(
    useShallow((s) => ({
      typeface: s.typeface,
      size: s.size,
      spacing: s.spacing,
      paper: s.paper,
      lineFocus: s.lineFocus,
      readAloud: s.readAloud,
    })),
  );
  const update = useAidsStore((s) => s.update);
  const paper = previewPaper(tokens, aids.paper);
  const { text, firstEnd } = usePreviewText();
  const aloud = usePreviewAloud(text, firstEnd);
  // Daily parts are set per book: the row is for the book being read now.
  const bookId = useTodaySummary().data?.currentBookId ?? null;
  const reading = useReadingState(bookId ?? '', { enabled: bookId !== null }).data;
  const setParts = useSetDailyPartsMutation();
  const morning = useDailyPartsStore((s) => s.morning);
  const onParts = (choice: DailyPartChoice) => {
    if (bookId === null) return;
    if (choice !== 'off') useDailyPartsStore.getState().update({ morning: choice });
    setParts.mutate({ bookId, on: choice !== 'off' });
  };
  const parts = bookId === null ? undefined : { on: reading?.dailyParts === true, morning, onChange: onParts };

  return (
    <CreadScreen
      layout="aids"
      spooky="aids"
      bars={{ top: paper.background, bottom: tokens.colour.wellBackground }}
      testID="screen-aids"
    >
      <AidsPreview aids={aids} paper={paper} say={aloud.say} />
      <Pressable accessibilityRole="button" accessibilityLabel={t('readerMenu.backToPage')} onPress={back} style={StyleSheet.absoluteFill} testID="aids-outside" />
      <AidsPanel aids={aids} onChange={update} onReadAloud={aloud.setReadAloud} parts={parts} />
    </CreadScreen>
  );
}
