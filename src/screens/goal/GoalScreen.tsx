/**
 * The Goal_Screen (screen 05, `#goal`, design/index.html lines 119-137) (Requirement 23.1 to 23.4,
 * 23.11; Edit_Mode, Requirement 26).
 *
 * Four page counts, the saved daily goal selected (10 pages while none is saved), and the hint
 * "A 300-page classic takes {d} days at this pace." for the selected one. "Set my goal" saves the
 * goal and opens the Comfort_Screen; in Edit_Mode "Save the goal" saves it and returns to Settings.
 */
import { useQueryClient } from '@tanstack/react-query';
import { useMemo, useState } from 'react';

import { Button, FieldHint, Options, sayOf, type OptionItem } from '@/components/controls';
import { CreadScreen } from '@/components/frame';
import { useCopy, type CopyKey } from '@/copy';
import { keys } from '@/query';
import { classicDays } from '@/engines/onboardingSetup';
import { useBack, useOpen } from '@/navigation';
import { EDIT_RETURN, useEditMode } from '@/screens/setup/editMode';
import { Hint } from '@/screens/setup/Hint';
import { useStepSubmit } from '@/screens/setup/useStepSubmit';
import { Foot } from '@/screens/start/Foot';
import { ObHead } from '@/screens/start/ObHead';
import { DAILY_GOALS, useOnboardingStore, type DailyGoal } from '@/state/onboarding';

type GoalValue = `${DailyGoal}`;

/** index.html:128-131: the minutes line and the tag of each page count. */
type GoalDetailKey = Extract<CopyKey, `goal.minutes${string}` | 'goal.hour'>;
type GoalTagKey = Extract<CopyKey, 'goal.light' | 'goal.steady' | 'goal.serious' | 'goal.devoted'>;

const GOAL_ROWS: Readonly<Record<DailyGoal, { readonly detail: GoalDetailKey; readonly tag: GoalTagKey }>> = {
  5: { detail: 'goal.minutes8', tag: 'goal.light' },
  10: { detail: 'goal.minutes15', tag: 'goal.steady' },
  20: { detail: 'goal.minutes30', tag: 'goal.serious' },
  40: { detail: 'goal.hour', tag: 'goal.devoted' },
};

function goalOf(value: GoalValue): DailyGoal {
  return DAILY_GOALS.find((n) => `${n}` === value) ?? 10;
}

export function GoalScreen() {
  const t = useCopy();
  const open = useOpen();
  const editing = useEditMode();
  const back = useBack('goal', EDIT_RETURN);
  const [goal, setGoal] = useState<GoalValue>(() => `${useOnboardingStore.getState().dailyGoal}`);
  const { submit, errorUnder } = useStepSubmit<'save'>();

  const options = useMemo<OptionItem<GoalValue>[]>(
    () =>
      DAILY_GOALS.map((n) => ({
        value: `${n}`,
        title: t('goal.pages', { n }),
        detail: t(GOAL_ROWS[n].detail),
        tag: t(GOAL_ROWS[n].tag),
        say: t('goal.say', { d: classicDays(n) }),
      })),
    [t],
  );

  const client = useQueryClient();
  const save = () =>
    submit(
      'save',
      async () => {
        useOnboardingStore.getState().update({ dailyGoal: goalOf(goal) });
        // the server lights today by the goal each call sends, so a lowered goal can light it now
        for (const key of [keys.streak.all, keys.quest.all, keys.profile.all, keys.reading.all])
          void client.invalidateQueries({ queryKey: key });
        return 'next';
      },
      () => (editing ? back() : open('comfort')),
    );
  const error = errorUnder('save');

  return (
    <CreadScreen testID="screen-goal" layout="onboarding" spooky="goal">
      <ObHead
        screen="goal"
        step={2}
        editing={editing}
        backTarget={editing ? EDIT_RETURN : undefined}
        title={t('goal.title')}
        lead={t('goal.lead')}
      />
      <Options testID="goal-options" options={options} value={goal} onChange={setGoal} />
      <Hint testID="goal-say" live>
        {sayOf(options, goal)}
      </Hint>
      <Foot>
        <Button testID="goal-save" variant="coal" label={t(editing ? 'goal.save' : 'goal.submit')} onPress={save} />
        {error !== undefined ? <FieldHint text={error} tone="bad" /> : null}
      </Foot>
    </CreadScreen>
  );
}
