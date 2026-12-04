/**
 * Settings_Screen (50, `#settings`, index.html:1558-1621, Requirement 63): the blocks Appearance,
 * Reading, Privacy, Exchange, Accessibility, Notifications and Account.
 *
 * - Spooky mode and the Accessibility toggles are Local_Store state, applied to every screen at once
 *   (63.4); the Privacy and Notification toggles are saved by the Repository_Layer (63.3), each shown
 *   at once and put back if the save fails.
 * - Daily goal, Reminder and Reader card open their screens in Edit_Mode (63.5).
 * - "Log out" clears the session and opens the Welcome_Screen; the theme and reading aids stay (63.6).
 */
import Constants from 'expo-constants';
import { memo, useState } from 'react';
import { View } from 'react-native';

import { BlockHead, errorCodeOf, FieldHint, SettingDoneRow, SettingRow, ToggleRow } from '@/components/controls';
import { CreadScreen } from '@/components/frame';
import { errorCopy, useCopy, type CopyKey } from '@/copy';
import type { NotificationSettings, PrivacySettings } from '@/domain';
import { speechAvailable } from '@/device/speech';
import { useOpen } from '@/navigation';
import { appSignOut, useAccountSettings, useSavedPlaces, useSetNotificationMutation, useSetPrivacyMutation } from '@/query';
import { useAccessStore, type AccessState } from '@/state/access';
import { useGuideStore } from '@/state/guide';
import { useOnboardingStore } from '@/state/onboarding';
import { useSessionStore } from '@/state/session';
import { useThemeStore } from '@/state/theme';
import { useTokens } from '@/theme/ThemeProvider';
import { useThemeTransition } from '@/theme/useThemeTransition';

import { useAidsSummary } from '../aids/useAidsSummary';
import { Nav2 } from '../library/parts/Nav2';
import { EDIT_PARAMS } from '../setup/editMode';
import { Press } from '../today/parts/Well';

/** A toggle row: its setting, its label and the line under it. */
interface Toggle<K> {
  readonly key: K;
  readonly label: CopyKey;
  readonly detail?: CopyKey;
}

const PRIVACY = [
  // each says what turning it off does (UI review)
  { key: 'showPageToFriends', label: 'settings.showPage', detail: 'settings.showPageDetail' },
  { key: 'friendsSetCheckpoints', label: 'settings.friendsCheckpoints', detail: 'settings.friendsCheckpointsDetail' },
  { key: 'appearInLeague', label: 'settings.league', detail: 'settings.leagueDetail' },
  { key: 'showPaperShelf', label: 'settings.paperShelf', detail: 'settings.paperShelfDetail' },
] as const satisfies readonly Toggle<keyof PrivacySettings>[];

const NOTIFICATIONS = [
  { key: 'nudges', label: 'settings.nudges' },
  { key: 'checkpoints', label: 'settings.checkpoints' },
  { key: 'kudos', label: 'settings.kudos' },
  { key: 'swaps', label: 'settings.swaps', detail: 'settings.swapsDetail' },
] as const satisfies readonly Toggle<keyof NotificationSettings>[];

const ACCESS = [
  { key: 'reduceMotion', label: 'settings.reduceMotion', detail: 'settings.reduceMotionDetail' },
  { key: 'readQuizAloud', label: 'settings.readAloud' },
  { key: 'largerButtons', label: 'settings.largerButtons' },
] as const satisfies readonly Toggle<keyof AccessState>[];

export function SettingsScreen() {
  const t = useCopy();
  const s = useTokens().size;
  const open = useOpen();
  const goal = useOnboardingStore((state) => state.dailyGoal);
  const reminder = useOnboardingStore((state) => state.reminder);
  const email = useSessionStore((state) => state.email);
  const aids = useAidsSummary();
  const places = useSavedPlaces().data;
  const block = { marginTop: s.blockMarginTop };

  const logOut = () => {
    // the server forgets the session and the phone's push token (backend Requirement 6.5)
    void appSignOut();
    // the signed-out guard opens the Welcome_Screen with the history cleared: opening it here too sent
    // a second POP_TO_TOP to a stack already at its top, which no navigator handled (device, 30 Nov)
    useSessionStore.getState().reset();
  };

  return (
    <CreadScreen testID="screen-settings" spooky="settings">
      <Nav2 screen="settings" title={t('settings.title')} />
      <View>
        <BlockHead title={t('settings.appearance')} />
        <Press>
          <SpookyToggle />
          <GuideRows />
        </Press>
      </View>
      <View style={block}>
        <BlockHead title={t('settings.reading')} />
        <Press>
          <SettingRow
            label={t('settings.goal')}
            value={t('goal.pages', { n: goal })}
            icon="caret-right"
            accessibilityRole="link"
            onPress={() => open('goal', EDIT_PARAMS)}
            testID="settings-goal"
          />
          <SettingRow
            divider
            label={t('settings.reminder')}
            value={reminder?.on === true ? reminder.time : t('settings.reminderOff')}
            icon="caret-right"
            accessibilityRole="link"
            onPress={() => open('reminder', EDIT_PARAMS)}
            testID="settings-reminder"
          />
          <SettingRow
            divider
            label={t('settings.aids')}
            value={aids}
            icon="caret-right"
            accessibilityRole="link"
            onPress={() => open('aids')}
            testID="settings-aids"
          />
        </Press>
      </View>
      <View style={block}>
        <BlockHead title={t('settings.privacy')} />
        <AccountToggles kind="privacy" />
      </View>
      <View style={block}>
        <BlockHead title={t('settings.exchange')} />
        <Press>
          <SettingRow
            label={t('settings.places')}
            value={places === undefined ? undefined : places.length > 0 ? t('settings.placesSaved', { n: places.length }) : t('settings.placesNone')}
            icon="caret-right"
            accessibilityRole="link"
            onPress={() => open('places')}
            testID="settings-places"
          />
        </Press>
      </View>
      <View style={block}>
        <BlockHead title={t('settings.accessibility')} />
        <AccessToggles />
      </View>
      <View style={block}>
        <BlockHead title={t('settings.notifications')} />
        <AccountToggles kind="notifications" />
      </View>
      <View style={block}>
        <BlockHead title={t('settings.account')} />
        <Press>
          <SettingRow
            label={t('settings.card')}
            value={t('settings.cardValue')}
            icon="caret-right"
            accessibilityRole="link"
            onPress={() => open('card', EDIT_PARAMS)}
            testID="settings-card"
          />
          <SettingRow
            divider
            label={t('settings.email')}
            value={email ?? undefined}
            icon="caret-right"
            accessibilityRole="link"
            onPress={() => open('account')}
            testID="settings-account"
          />
          <SettingRow divider label={t('settings.logOut')} icon="caret-right" onPress={logOut} testID="settings-logout" />
        </Press>
      </View>
      {/* what Cread ships and under which licences (launch task 3.5) */}
      <View style={block} testID="settings-about">
        <BlockHead title={t('settings.about')} />
        <Press>
          <SettingRow label={t('settings.version')} value={Constants.expoConfig?.version ?? ''} testID="settings-version" />
        </Press>
        <FieldHint text={t('settings.credits')} testID="settings-credits" />
      </View>
    </CreadScreen>
  );
}

/** "Spooky mode": the other theme, by the theme change (`data-spooky-toggle`, 63.4). */
const SpookyToggle = memo(function SpookyToggle() {
  const t = useCopy();
  const spooky = useThemeStore((state) => state.name === 'spooky');
  const { toggle } = useThemeTransition();
  return (
    <ToggleRow
      label={t('settings.spooky')}
      detail={t('settings.spookyDetail')}
      value={spooky}
      onChange={() => {
        toggle();
      }}
      testID="settings-spooky"
    />
  );
});

/**
 * The Guide (user, 4 Dec): Folio's first-visit tips can be turned off, and every tip shown again (each
 * then shows the next time its screen opens).
 */
const GuideRows = memo(function GuideRows() {
  const t = useCopy();
  const off = useGuideStore((state) => state.off);
  const update = useGuideStore((state) => state.update);
  return (
    <>
      <ToggleRow
        divider
        label={t('settings.guide')}
        detail={t('settings.guideDetail')}
        value={!off}
        onChange={(on) => update({ off: !on })}
        testID="settings-guide"
      />
      <SettingDoneRow
        divider
        label={t('settings.guideAgain')}
        doneLabel={t('settings.guideAgainDone')}
        run={() => update({ seen: [], off: false })}
        testID="settings-guide-again"
      />
    </>
  );
});

const AccessToggles = memo(function AccessToggles() {
  const t = useCopy();
  const access = useAccessStore();
  return (
    <Press>
      {/* reading quiz questions aloud needs speech, which some browsers lack (85.2) */}
      {ACCESS.filter((row) => row.key !== 'readQuizAloud' || speechAvailable()).map((row, i) => (
        <ToggleRow
          key={row.key}
          divider={i > 0}
          label={t(row.label)}
          detail={'detail' in row ? t(row.detail) : undefined}
          value={access[row.key]}
          onChange={(on) => access.update({ [row.key]: on })}
          testID={`settings-${row.key}`}
        />
      ))}
    </Press>
  );
});

/** The Privacy or Notification toggles, saved by the Repository_Layer (63.3). */
function AccountToggles({ kind }: { readonly kind: 'privacy' | 'notifications' }) {
  const t = useCopy();
  const settings = useAccountSettings();
  const setPrivacy = useSetPrivacyMutation();
  const setNotification = useSetNotificationMutation();
  // what was just switched, shown until the save comes back (and put back if it fails)
  const [pending, setPending] = useState<Partial<Record<string, boolean>>>({});
  const [failed, setFailed] = useState<string | null>(null);
  const rows = kind === 'privacy' ? PRIVACY : NOTIFICATIONS;
  const saved: Readonly<Record<string, boolean>> | undefined =
    settings.data === undefined ? undefined : kind === 'privacy' ? { ...settings.data.privacy } : { ...settings.data.notifications };

  const change = (key: string, on: boolean) => {
    setFailed(null);
    setPending((was) => ({ ...was, [key]: on }));
    const done = () =>
      setPending((was) => {
        const next = { ...was };
        delete next[key];
        return next;
      });
    const save =
      kind === 'privacy'
        ? setPrivacy.mutateAsync({ key: key as keyof PrivacySettings, on })
        : setNotification.mutateAsync({ key: key as keyof NotificationSettings, on });
    save.then(done, (reason: unknown) => {
      done();
      setFailed(t(errorCopy(errorCodeOf(reason), 'action')));
    });
  };

  return (
    <Press>
      {rows.map((row, i) => (
        <ToggleRow
          key={row.key}
          divider={i > 0}
          label={t(row.label)}
          detail={'detail' in row ? t(row.detail) : undefined}
          value={pending[row.key] ?? saved?.[row.key] ?? false}
          disabled={saved === undefined}
          onChange={(on) => change(row.key, on)}
          testID={`settings-${row.key}`}
        />
      ))}
      {failed !== null ? <FieldHint text={failed} tone="bad" live /> : null}
    </Press>
  );
}
