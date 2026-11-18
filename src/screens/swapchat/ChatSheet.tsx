/**
 * The Chat_Sheet (`#chatSheet`, index.html:1426-1431, Requirement 60.16, 60.17): "Call off this swap"
 * and "Block {name}", each asking once more, "Report {name}", and "Close". Calling off or blocking
 * ends the swap with both books left with their owners, which closes the composer.
 */
import { memo } from 'react';

import { Button, SettingDoneRow } from '@/components/controls';
import { BottomSheet } from '@/components/sheets';
import { useCopy } from '@/copy';
import type { ReaderSummary, Swap } from '@/domain';
import { useBlockReaderMutation, useCallOffSwapMutation, useReportReaderMutation } from '@/query';
import { useTokens } from '@/theme/ThemeProvider';

export interface ChatSheetProps {
  readonly open: boolean;
  readonly onClose: () => void;
  readonly swap: Swap;
  readonly reader: ReaderSummary;
}

export const ChatSheet = memo(function ChatSheet({ open, onClose, swap, reader }: ChatSheetProps) {
  const t = useCopy();
  const s = useTokens().size;
  const callOff = useCallOffSwapMutation();
  const report = useReportReaderMutation();
  const block = useBlockReaderMutation();
  const name = reader.name;
  return (
    <BottomSheet open={open} onClose={onClose} accessibilityLabel={t('chatSheet.label')} kind="options" testID="chat-sheet">
      <SettingDoneRow
        confirm
        open={open}
        inSheet
        label={t('chatSheet.callOff')}
        confirmLabel={t('chatSheet.callOffConfirm', { no: swap.no })}
        doneLabel={t('chatSheet.callOffDone')}
        run={() => callOff.mutateAsync(swap.id).then(() => undefined)}
        testID="chat-calloff"
      />
      <SettingDoneRow
        open={open}
        inSheet
        divider
        label={t('chatSheet.report', { name })}
        doneLabel={t('chatSheet.reportDone')}
        run={() => report.mutateAsync(reader.id)}
        testID="chat-report"
      />
      <SettingDoneRow
        confirm
        open={open}
        inSheet
        divider
        tone="bad"
        label={t('chatSheet.block', { name })}
        confirmLabel={t('chatSheet.blockConfirm', { name })}
        doneLabel={t('chatSheet.blockDone')}
        run={() => block.mutateAsync(reader.id)}
        testID="chat-block"
      />
      <Button variant="cream" label={t('chatSheet.close')} onPress={onClose} style={{ marginTop: s.optsSheetBtnMarginTop }} testID="chat-sheet-close" />
    </BottomSheet>
  );
});
