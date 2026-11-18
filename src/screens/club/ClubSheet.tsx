/**
 * The Club_Sheet (`#clubSheet`, index.html:1030-1036, `drawClubs()` in app.js:812-814, Requirement
 * 50.5, 50.6): "Your clubs" with a row per club the User is in, the shown one pressed and each with
 * the second half of its line ("reading Dracula", "one story a week"); "Start a club", "Find clubs
 * to join" and "Close". Picking a club shows it and closes the sheet.
 */
import { memo } from 'react';

import { Button, SettingRow } from '@/components/controls';
import { BottomSheet } from '@/components/sheets';
import { useCopy } from '@/copy';
import type { Club, ClubId } from '@/domain';
import { useOpen } from '@/navigation';
import { useBooks } from '@/query';
import { ThemedText } from '@/theme/ThemedText';
import { useTokens } from '@/theme/ThemeProvider';

export interface ClubSheetProps {
  readonly open: boolean;
  readonly onClose: () => void;
  readonly clubs: readonly Club[];
  readonly shown: ClubId;
  readonly onPick: (id: ClubId) => void;
}

export const ClubSheet = memo(function ClubSheet({ open: isOpen, onClose, clubs, shown, onPick }: ClubSheetProps) {
  const t = useCopy();
  const s = useTokens().size;
  const open = useOpen();
  const books = useBooks(clubs.map((c) => c.bookId)).data ?? [];
  const titleOf = (id: string) => books.find((b) => b.id === id)?.title ?? '';
  const go = (screen: 'newclub' | 'find') => {
    onClose();
    open(screen);
  };
  return (
    <BottomSheet open={isOpen} onClose={onClose} accessibilityLabel={t('club.sheet')} kind="options" testID="club-sheet">
      <ThemedText textStyle="optsSheetH3" colour="wellColor" accessibilityRole="header" style={{ marginBottom: s.optsSheetH3MarginBottom }}>
        {t('club.sheet')}
      </ThemedText>
      {clubs.map((club, i) => (
        <SettingRow
          key={club.id}
          inSheet
          label={club.name}
          value={club.tagline ?? t('club.reading', { title: titleOf(club.bookId) })}
          selected={club.id === shown}
          divider={i > 0}
          onPress={() => onPick(club.id)}
          testID={`club-sheet-${club.id}`}
        />
      ))}
      <SettingRow inSheet label={t('club.start')} icon="plus" divider accessibilityRole="link" onPress={() => go('newclub')} testID="club-sheet-start" />
      <SettingRow inSheet label={t('club.find')} icon="caret-right" divider accessibilityRole="link" onPress={() => go('find')} testID="club-sheet-find" />
      <Button variant="cream" label={t('club.close')} onPress={onClose} style={{ marginTop: s.optsSheetBtnMarginTop }} testID="club-sheet-close" />
    </BottomSheet>
  );
});
