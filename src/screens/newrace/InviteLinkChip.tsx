/**
 * "Invite by link" (index.html:910, Requirement 48.4, 80.5): a plain `.pick-chip` with the link icon in
 * its round `.rowic`, acting as a Done_Control: it copies a new `cread://invite/{code}` link to the
 * clipboard and shows "Invite link copied".
 */
import { memo } from 'react';
import { StyleSheet } from 'react-native';

import { FieldHint, PickChip, useDoneAction } from '@/components/controls';
import { ShadowView } from '@/components/controls/InsetShadow';
import { Icon } from '@/components/vector';
import { useCopy } from '@/copy';
import { copyToClipboard } from '@/device';
import { useCreateInviteLinkMutation } from '@/query';
import { useTokens } from '@/theme/ThemeProvider';

export const InviteLinkChip = memo(function InviteLinkChip() {
  const t = useCopy();
  const tokens = useTokens();
  const s = tokens.size;
  const createLink = useCreateInviteLinkMutation();
  const action = useDoneAction({
    label: t('newRace.inviteLink'),
    doneLabel: t('newRace.inviteLinkDone'),
    run: async () => {
      const link = await createLink.mutateAsync();
      const copied = await copyToClipboard(link);
      if (copied.kind !== 'ok') throw new Error('The invite link was not copied.');
    },
  });
  const icon = (
    <ShadowView
      style={[
        styles.rowic,
        {
          width: s.pickChipRowicWidth,
          height: s.pickChipRowicHeight,
          borderRadius: s.pickChipRowicWidth / 2,
          backgroundColor: tokens.colour.rowicBackground,
          boxShadow: tokens.shadow.rowic,
        },
      ]}
    >
      <Icon name="link-simple" size={tokens.text.pickChipRowic.fontSize} colour="rowicColor" />
    </ShadowView>
  );
  return (
    <>
      <PickChip
        label={action.label}
        disabled={action.disabled}
        onPress={action.onPress}
        leading={icon}
        testID="newrace-invite-link"
      />
      {action.error !== undefined ? <FieldHint text={action.error} tone="bad" /> : null}
    </>
  );
});

const styles = StyleSheet.create({
  // .rowic { display: grid; place-items: center }
  rowic: { alignItems: 'center', justifyContent: 'center' },
});
