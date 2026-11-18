/**
 * The Own_Book_Sheet (`#ownSheet`, index.html:1258-1266, app.js:789-804, Requirement 56.2 to 56.4):
 * one of the User's paper books with "{edition} · on your shelf since {month}", the Condition, "Open to
 * swap", "Remove from my shelf" (asking once more) and "Done". Each change is saved as it is made.
 */
import { memo } from 'react';

import { Button, Segmented, SettingDoneRow, ToggleRow, type SegmentOption } from '@/components/controls';
import { BottomSheet } from '@/components/sheets';
import { useCopy } from '@/copy';
import type { PaperBook, PaperCondition } from '@/domain';
import { monthName } from '@/engines/progressViews';
import { useRemovePaperBookMutation, useUpdatePaperBookMutation } from '@/query';
import { ThemedText } from '@/theme/ThemedText';
import { useTokens } from '@/theme/ThemeProvider';

import { FieldLabel } from '../newrace/NewRaceParts';

/** `style="margin-top:8px"` on "Open to swap" (index.html:1263). */
const OPEN_MARGIN_TOP = 8;

export function useConditions(): SegmentOption<PaperCondition>[] {
  const t = useCopy();
  return [
    { value: 'Good', label: t('own.good') },
    { value: 'Worn', label: t('own.worn') },
    { value: 'Well loved', label: t('own.wellLoved') },
  ];
}

export interface OwnBookSheetProps {
  /** The book the sheet is open on, or null while it is closed. */
  readonly book: PaperBook | null;
  readonly onClose: () => void;
}

export const OwnBookSheet = memo(function OwnBookSheet({ book, onClose }: OwnBookSheetProps) {
  const t = useCopy();
  const s = useTokens().size;
  const conditions = useConditions();
  const update = useUpdatePaperBookMutation();
  const remove = useRemovePaperBookMutation();
  const open = book !== null;
  return (
    <BottomSheet open={open} onClose={onClose} accessibilityLabel={t('own.label')} kind="options" testID="own-sheet">
      {book !== null ? (
        <>
          <ThemedText textStyle="optsSheetH3" colour="wellColor" accessibilityRole="header" style={{ marginBottom: s.optsSheetH3MarginBottom }}>
            {book.title}
          </ThemedText>
          <ThemedText textStyle="optsSheetP" colour="optsSheetPColor" style={{ marginBottom: s.optsSheetPMarginBottom }} testID="own-meta">
            {t('own.meta', { edition: book.edition ?? t('own.ownCopy'), month: monthName(book.addedOn) })}
          </ThemedText>
          <FieldLabel text={t('own.condition')} />
          <Segmented
            options={conditions}
            value={book.condition}
            onChange={(condition) => update.mutate({ id: book.id, update: { condition } })}
            accessibilityLabel={t('own.condition')}
            testID="own-condition"
          />
          <ToggleRow
            inSheet
            label={t('own.open')}
            detail={t('own.openDetail')}
            value={book.openToSwap}
            onChange={(openToSwap) => update.mutate({ id: book.id, update: { openToSwap } })}
            style={{ marginTop: OPEN_MARGIN_TOP }}
            testID="own-open"
          />
          <SettingDoneRow
            key={book.id}
            confirm
            open={open}
            inSheet
            divider
            tone="bad"
            label={t('own.remove')}
            confirmLabel={t('own.removeConfirm', { title: book.title })}
            doneLabel={t('own.remove')}
            run={async () => {
              await remove.mutateAsync(book.id);
              onClose();
            }}
            testID="own-remove"
          />
        </>
      ) : null}
      <Button variant="cream" label={t('own.done')} onPress={onClose} style={{ marginTop: s.optsSheetBtnMarginTop }} testID="own-done" />
    </BottomSheet>
  );
});
