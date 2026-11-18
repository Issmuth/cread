/**
 * The Reminder_Screen (screen 08, `#reminder`, design/index.html lines 190-207) (Requirement 24.4 to
 * 24.10; Edit_Mode, Requirement 26).
 *
 * Morning 07:30, Midday 12:30 and Evening 21:00, the saved time selected (Evening while none is saved
 * or the reminder is off), and the Notification_Preview titled "Cread · {time}". "Turn on the reminder"
 * schedules the daily Reminder_Notification and saves the reminder as on; a refused notification
 * permission keeps the screen open with the saved answer unchanged and the line of 24.10 under the
 * button. "Skip the reminder" saves it as off, cancelling any scheduled one, without asking for
 * permission. Both open the First_Book_Screen; in Edit_Mode "Save the reminder" and "Turn the reminder
 * off" return to Settings.
 */
import { useFocusEffect } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';
import { AccessibilityInfo } from 'react-native';

import { Button, FieldHint, Options, TextLink, type OptionItem } from '@/components/controls';
import { CreadScreen } from '@/components/frame';
import { useCopy } from '@/copy';
import { cancelReminder, remindersAvailable, scheduleReminder } from '@/device';
import { REMINDER_SLOTS, REMINDER_TIMES, reminderSlotOf, type ReminderSlot } from '@/engines/onboardingSetup';
import { useBack, useOpen } from '@/navigation';
import { EDIT_RETURN, useEditMode } from '@/screens/setup/editMode';
import { useStepSubmit, type StepOutcome } from '@/screens/setup/useStepSubmit';
import { Foot } from '@/screens/start/Foot';
import { ObHead } from '@/screens/start/ObHead';
import { useOnboardingStore } from '@/state/onboarding';

import { NotificationPreview } from './NotificationPreview';

type ReminderControl = 'on' | 'off';

const SLOT_COPY = {
  morning: { title: 'reminder.morning', hint: 'reminder.morningHint' },
  midday: { title: 'reminder.midday', hint: 'reminder.middayHint' },
  evening: { title: 'reminder.evening', hint: 'reminder.eveningHint' },
} as const;

function savedSlot(): ReminderSlot {
  const saved = useOnboardingStore.getState().reminder;
  return reminderSlotOf(saved?.on === true ? saved.time : null);
}

export function ReminderScreen() {
  const t = useCopy();
  const open = useOpen();
  const editing = useEditMode();
  const back = useBack('reminder', EDIT_RETURN);
  const [slot, setSlot] = useState<ReminderSlot>(savedSlot);
  const [denied, setDenied] = useState(false);
  const { submit, errorUnder } = useStepSubmit<ReminderControl>();
  const time = REMINDER_TIMES[slot];
  const title = t('reminder.notificationTitle', { time });
  const body = t('reminder.notificationBody');

  // The permission line stays until either control is pressed again or the User leaves (24.10).
  useFocusEffect(useCallback(() => () => setDenied(false), []));

  const options = useMemo<OptionItem<ReminderSlot>[]>(
    () =>
      REMINDER_SLOTS.map((value) => ({
        value,
        title: t(SLOT_COPY[value].title),
        detail: t(SLOT_COPY[value].hint),
        tag: REMINDER_TIMES[value],
        say: t('reminder.notificationTitle', { time: REMINDER_TIMES[value] }),
      })),
    [t],
  );

  const next = () => (editing ? back() : open('firstbook'));

  const turnOn = async (): Promise<StepOutcome> => {
    if (remindersAvailable()) {
      const result = await scheduleReminder({ time, title, body });
      if (result.kind === 'denied') {
        setDenied(true);
        AccessibilityInfo.announceForAccessibility(t('reminder.denied'));
        return 'stay';
      }
      if (result.kind === 'failed') throw result.error;
    }
    useOnboardingStore.getState().update({ reminder: { on: true, time } });
    return 'next';
  };

  const turnOff = async (): Promise<StepOutcome> => {
    if (remindersAvailable()) {
      const result = await cancelReminder();
      if (result.kind === 'failed') throw result.error;
    }
    useOnboardingStore.getState().update({ reminder: { on: false, time: null } });
    return 'next';
  };

  const press = (control: ReminderControl) => () => {
    setDenied(false);
    submit(control, control === 'on' ? turnOn : turnOff, next);
  };
  const errorLine = (control: ReminderControl) => {
    const text = errorUnder(control);
    return text === undefined ? null : <FieldHint text={text} tone="bad" />;
  };

  return (
    <CreadScreen testID="screen-reminder" layout="onboarding" spooky="reminder">
      <ObHead
        screen="reminder"
        step={5}
        editing={editing}
        backTarget={editing ? EDIT_RETURN : undefined}
        title={t('reminder.title')}
        lead={t('reminder.lead')}
      />
      <Options testID="reminder-options" options={options} value={slot} onChange={setSlot} />
      <NotificationPreview title={title} body={body} />
      <Foot>
        <Button
          testID="reminder-on"
          variant="coal"
          label={t(editing ? 'reminder.save' : 'reminder.submit')}
          onPress={press('on')}
        />
        {denied ? <FieldHint testID="reminder-denied" text={t('reminder.denied')} tone="bad" /> : null}
        {errorLine('on')}
        <TextLink
          testID="reminder-off"
          label={t(editing ? 'reminder.off' : 'reminder.skip')}
          onPress={press('off')}
          accessibilityRole="link"
        />
        {errorLine('off')}
      </Foot>
    </CreadScreen>
  );
}
