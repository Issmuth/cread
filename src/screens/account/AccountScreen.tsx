/**
 * Account_Screen (52, `#account`, index.html:1647-1675, Requirement 65): the Email field ("Confirmed"),
 * the New password field with show and hide, "Save changes", "Your data" ("Export my notes and words"
 * and "Blocked readers"), and "Delete my account", which opens the Delete_Sheet.
 *
 * - "Save changes" saves the email and, when given, the new password; a new password under 8
 *   characters says "The minimum is 8." and keeps the button unavailable (65.2, 65.3).
 * - "Delete everything" resets the Mock_Backend to Seed_Data, clears every Local_Store and opens the
 *   Welcome_Screen (65.8).
 */
import { useQueryClient } from '@tanstack/react-query';
import { memo, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { BlockHead, Button, DoneButton, errorCodeOf, Field, FieldHint, PasswordField, SettingDoneRow, SettingRow } from '@/components/controls';
import { demoAccount } from '@/screens/start/providers';
import { CreadScreen } from '@/components/frame';
import { BottomSheet } from '@/components/sheets';
import { errorCopy, useCopy } from '@/copy';
import { deleteKeptPhoto } from '@/device';
import type { BlockedReader } from '@/domain';
import { charCount, emailHintShown, MAX_EMAIL_LENGTH, MAX_PASSWORD_LENGTH, passwordLongEnough } from '@/engines/authForm';
import {
  useAccountEmail,
  useBlockedReaders,
  useDeleteAccountMutation,
  useDeletionSummary,
  useRequestExportMutation,
  useUnblockReaderMutation,
  useUpdateAccountMutation,
} from '@/query';
import { useAccessStore } from '@/state/access';
import { useAidsStore } from '@/state/aids';
import { useGuideStore } from '@/state/guide';
import { useOnboardingStore } from '@/state/onboarding';
import { useSessionStore } from '@/state/session';
import { useThemeStore } from '@/state/theme';
import { useUiStore } from '@/state/ui';
import { ThemedText } from '@/theme/ThemedText';
import { useTokens } from '@/theme/ThemeProvider';

import { Nav2 } from '../library/parts/Nav2';
import { Press } from '../today/parts/Well';

/** `style="margin-top:18px"` on "Save changes" (index.html:1655). */
const SAVE_MARGIN_TOP = 18;

export function AccountScreen() {
  const t = useCopy();
  const s = useTokens().size;
  const [sheet, setSheet] = useState(false);
  return (
    <CreadScreen testID="screen-account" spooky="account">
      <Nav2 screen="account" title={t('account.title')} />
      <SignIn />
      <View style={{ marginTop: s.blockMarginTop }}>
        <BlockHead title={t('account.data')} />
        <Press>
          <SettingDoneRow
            label={t('account.export')}
            icon="arrow-down"
            doneLabel={t('account.exported')}
            run={useExportRun()}
            testID="account-export"
          />
          <Blocked />
        </Press>
      </View>
      <View style={{ marginTop: s.blockMarginTop }}>
        <Press>
          <SettingRow label={t('account.delete')} tone="bad" onPress={() => setSheet(true)} testID="account-delete" />
        </Press>
      </View>
      <DeleteSheet open={sheet} onClose={() => setSheet(false)} />
    </CreadScreen>
  );
}

function useExportRun() {
  const exportNotes = useRequestExportMutation();
  return () => exportNotes.mutateAsync();
}

/**
 * The Email and New password fields with "Save changes" (65.1 to 65.3). UI review: saving asks for the
 * current password, and a changed email shows "Check your inbox to confirm" until its link is used.
 */
function SignIn() {
  const t = useCopy();
  const update = useUpdateAccountMutation();
  const account = useAccountEmail().data;
  const [email, setEmail] = useState(() => useSessionStore.getState().email ?? '');
  const [password, setPassword] = useState('');
  const [current, setCurrent] = useState('');
  const [wrong, setWrong] = useState(false);
  const badEmail = emailHintShown(email);
  const short = charCount(password) > 0 && !passwordLongEnough(password);
  const unconfirmed = account !== undefined && !account.confirmed && email.trim().toLowerCase() === account.email.toLowerCase();

  // the shared demo account: Staging refuses changing its email or password (backend I83)
  const isDemo = account !== undefined && account.email.toLowerCase() === demoAccount()?.email.toLowerCase();

  const save = async () => {
    const address = email.trim();
    setWrong(false);
    try {
      await update.mutateAsync({ email: address, currentPassword: current, ...(password !== '' ? { newPassword: password } : {}) });
    } catch (error) {
      if (errorCodeOf(error) === 'invalid_input') setWrong(true);
      throw error;
    }
    useSessionStore.getState().update({ email: address });
    setPassword('');
    setCurrent('');
  };

  return (
    <>
      <Field
        label={t('account.email')}
        value={email}
        onChangeText={setEmail}
        maxLength={MAX_EMAIL_LENGTH}
        keyboardType="email-address"
        inputMode="email"
        autoComplete="email"
        textContentType="emailAddress"
        autoCapitalize="none"
        autoCorrect={false}
        hint={badEmail ? t('start.emailInvalid') : unconfirmed ? t('account.unconfirmed') : t('account.confirmed')}
        hintTone={badEmail ? 'bad' : unconfirmed ? 'plain' : 'ok'}
        hintIcon={badEmail || unconfirmed ? undefined : 'check'}
        containerStyle={styles.first}
        testID="account-email"
      />
      <PasswordField
        label={t('account.password')}
        value={password}
        onChangeText={setPassword}
        placeholder={t('account.passwordPlaceholder')}
        maxLength={MAX_PASSWORD_LENGTH}
        autoComplete="new-password"
        textContentType="newPassword"
        showLabel={t('start.showPassword')}
        hideLabel={t('start.hidePassword')}
        hint={short ? t('account.passwordShort') : undefined}
        hintTone={short ? 'bad' : undefined}
        testID="account-password"
      />
      <PasswordField
        label={t('account.currentPassword')}
        value={current}
        onChangeText={(text) => {
          setCurrent(text);
          setWrong(false);
        }}
        maxLength={MAX_PASSWORD_LENGTH}
        autoComplete="current-password"
        textContentType="password"
        showLabel={t('start.showPassword')}
        hideLabel={t('start.hidePassword')}
        hint={wrong ? t('account.currentWrong') : undefined}
        hintTone={wrong ? 'bad' : undefined}
        testID="account-current"
      />
      <DoneButton
        variant="coal"
        label={t('account.save')}
        doneLabel={t('account.saved')}
        unavailable={short || badEmail || email.trim() === '' || current === ''}
        run={save}
        describeError={(code) => (code === 'conflict' && isDemo ? t('account.demoLocked') : undefined)}
        style={{ marginTop: SAVE_MARGIN_TOP }}
        testID="account-save"
      />
    </>
  );
}

/** "Blocked readers": "None", or each name with "Unblock" (65.5, 65.6). */
function Blocked() {
  const t = useCopy();
  const tokens = useTokens();
  const s = tokens.size;
  const blocked = useBlockedReaders().data ?? [];
  return (
    <View
      style={[
        styles.blocked,
        {
          gap: s.setGap,
          minHeight: s.setMinHeight,
          paddingVertical: s.setPaddingVertical,
          paddingHorizontal: s.setPaddingHorizontal,
          borderTopWidth: s.setNextSetBorderTopWidth,
          borderTopColor: tokens.colour.setNextSetBorderTopColor,
        },
      ]}
      testID="account-blocked"
    >
      <ThemedText textStyle="set">{t('account.blocked')}</ThemedText>
      {blocked.length === 0 ? (
        <ThemedText textStyle="setSpan" colour="setSpanColor" testID="account-blocked-none">
          {t('account.blockedNone')}
        </ThemedText>
      ) : (
        <View style={[styles.names, { gap: s.setSpanGap }]}>
          {blocked.map((r) => (
            <BlockedName key={r.id} reader={r} />
          ))}
        </View>
      )}
    </View>
  );
}

const BlockedName = memo(function BlockedName({ reader }: { readonly reader: BlockedReader }) {
  const t = useCopy();
  const s = useTokens().size;
  const unblock = useUnblockReaderMutation();
  const [error, setError] = useState<string | null>(null);
  return (
    <View style={[styles.name, { gap: s.setSpanGap }]} testID={`account-blocked-${reader.id}`}>
      <ThemedText textStyle="setSpan" colour="setSpanColor">
        {reader.name}
      </ThemedText>
      <Button
        size="small"
        variant="cream"
        label={t('account.unblock')}
        accessibilityLabel={t('account.unblockLabel', { name: reader.name })}
        onPress={() => unblock.mutate(reader.id, { onError: (reason) => setError(t(errorCopy(errorCodeOf(reason), 'action'))) })}
        testID={`account-unblock-${reader.id}`}
      />
      {error !== null ? <FieldHint text={error} tone="bad" live /> : null}
    </View>
  );
});

/** The Delete_Sheet (`#delSheet`, index.html:1667-1673, 65.7, 65.8). */
const DeleteSheet = memo(function DeleteSheet({ open, onClose }: { readonly open: boolean; readonly onClose: () => void }) {
  const t = useCopy();
  const s = useTokens().size;
  const summary = useDeletionSummary({ enabled: open });
  const remove = useDeleteAccountMutation();
  const client = useQueryClient();
  const [error, setError] = useState<string | null>(null);

  const deleteAll = async () => {
    setError(null);
    try {
      await remove.mutateAsync();
    } catch (reason) {
      setError(t(errorCopy(errorCodeOf(reason), 'action')));
      return;
    }
    deleteKeptPhoto();
    for (const store of [useSessionStore, useOnboardingStore, useUiStore, useAidsStore, useAccessStore, useThemeStore, useGuideStore]) store.getState().reset();
    client.clear();
    onClose();
    // the session store's reset ends the session: the signed-out guard opens the Welcome_Screen
  };

  const d = summary.data;
  return (
    <BottomSheet open={open} onClose={onClose} accessibilityLabel={t('deleteSheet.title')} kind="options" testID="delete-sheet">
      <ThemedText textStyle="optsSheetH3" colour="wellColor" accessibilityRole="header" style={{ marginBottom: s.optsSheetH3MarginBottom }}>
        {t('deleteSheet.title')}
      </ThemedText>
      {d !== undefined ? (
        <ThemedText textStyle="optsSheetP" colour="optsSheetPColor" style={{ marginBottom: s.optsSheetPMarginBottom }} testID="delete-text">
          {t('deleteSheet.text', { s: d.streak, seals: d.seals })}
        </ThemedText>
      ) : null}
      <Button variant="bad" label={t('deleteSheet.delete')} onPress={deleteAll} style={{ marginTop: s.optsSheetBtnMarginTop }} testID="delete-all" />
      {error !== null ? <FieldHint text={error} tone="bad" live /> : null}
      <Button variant="cream" label={t('deleteSheet.keep')} onPress={onClose} style={{ marginTop: s.optsSheetBtnMarginTop }} testID="delete-keep" />
    </BottomSheet>
  );
});

const styles = StyleSheet.create({
  // style="margin-top:0" on the first field (index.html:1653)
  first: { marginTop: 0 },
  // div.set { display: flex; justify-content: space-between; align-items: center }
  blocked: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  names: { flexShrink: 1, alignItems: 'flex-end' },
  name: { flexDirection: 'row', alignItems: 'center' },
});
