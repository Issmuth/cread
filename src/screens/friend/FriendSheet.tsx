/**
 * The Friend_Sheet (`#friendSheet`, index.html:1203-1208, app.js:760-764, Requirement 55.5, 55.6):
 * "Remove from friends" and "Block {name}", each asking once more, "Report {name}", and "Close".
 * Blocking adds the reader to the User's blocked readers, which the Account_Screen lists.
 */
import { memo } from 'react';

import { Button, SettingDoneRow } from '@/components/controls';
import { BottomSheet } from '@/components/sheets';
import { useCopy } from '@/copy';
import type { ReaderSummary } from '@/domain';
import { useBlockReaderMutation, useRemoveFriendMutation, useReportReaderMutation } from '@/query';
import { useTokens } from '@/theme/ThemeProvider';

export interface FriendSheetProps {
  readonly open: boolean;
  readonly onClose: () => void;
  readonly reader: ReaderSummary;
}

export const FriendSheet = memo(function FriendSheet({ open, onClose, reader }: FriendSheetProps) {
  const t = useCopy();
  const s = useTokens().size;
  const remove = useRemoveFriendMutation();
  const report = useReportReaderMutation();
  const block = useBlockReaderMutation();
  const name = reader.name;
  return (
    <BottomSheet open={open} onClose={onClose} accessibilityLabel={name} kind="options" testID="friend-sheet">
      <SettingDoneRow
        confirm
        open={open}
        inSheet
        label={t('friend.remove')}
        confirmLabel={t('friend.removeConfirm')}
        doneLabel={t('friend.removeDone', { name })}
        run={() => remove.mutateAsync(reader.id)}
        testID="friend-remove"
      />
      <SettingDoneRow
        open={open}
        inSheet
        divider
        label={t('friend.report', { name })}
        doneLabel={t('friend.reportDone')}
        run={() => report.mutateAsync(reader.id)}
        testID="friend-report"
      />
      <SettingDoneRow
        confirm
        open={open}
        inSheet
        divider
        tone="bad"
        label={t('friend.block', { name })}
        confirmLabel={t('friend.blockConfirm', { name })}
        doneLabel={t('friend.blockDone')}
        run={() => block.mutateAsync(reader.id)}
        testID="friend-block"
      />
      <Button variant="cream" label={t('friend.close')} onPress={onClose} style={{ marginTop: s.optsSheetBtnMarginTop }} testID="friend-sheet-close" />
    </BottomSheet>
  );
});
