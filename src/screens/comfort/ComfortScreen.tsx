/**
 * The Comfort_Screen (screen 06, `#comfort`, design/index.html lines 139-156) (Requirement 23.5 to
 * 23.10, 23.12).
 *
 * Classic, Open and Guided, each over its sample text in its own typeface; the saved reading comfort
 * selected (Classic while none is saved). "Use this page" saves the comfort and its reading aids
 * (typeface, spacing, line focus and read aloud; the text size and paper stay) and opens the
 * Room_Screen.
 */
import { useMemo, useState } from 'react';

import { Button, FieldHint, Options, type OptionItem } from '@/components/controls';
import { CreadScreen } from '@/components/frame';
import { useCopy } from '@/copy';
import { COMFORT_AIDS } from '@/engines/onboardingSetup';
import { useOpen } from '@/navigation';
import { Hint } from '@/screens/setup/Hint';
import { useStepSubmit } from '@/screens/setup/useStepSubmit';
import { Foot } from '@/screens/start/Foot';
import { ObHead } from '@/screens/start/ObHead';
import { useAidsStore } from '@/state/aids';
import { READING_COMFORTS, useOnboardingStore, type ReadingComfort } from '@/state/onboarding';

import { ComfortPreview } from './ComfortPreview';

export function ComfortScreen() {
  const t = useCopy();
  const open = useOpen();
  const [comfort, setComfort] = useState<ReadingComfort>(() => useOnboardingStore.getState().comfort);
  const { submit, errorUnder } = useStepSubmit<'save'>();

  const options = useMemo<OptionItem<ReadingComfort>[]>(() => {
    const colour = (value: ReadingComfort) => (value === comfort ? 'optPressedColor' : 'ink');
    const titles = { classic: t('comfort.classic'), open: t('comfort.open'), guided: t('comfort.guided') };
    const body = (value: ReadingComfort) => {
      const typeface = COMFORT_AIDS[value].typeface;
      if (value === 'classic') {
        return <ComfortPreview typeface={typeface} open={false} before={t('comfort.classicPreview')} colour={colour(value)} />;
      }
      if (value === 'open') {
        return <ComfortPreview typeface={typeface} open before={t('comfort.openPreview')} colour={colour(value)} />;
      }
      return (
        <ComfortPreview
          typeface={typeface}
          open
          before={t('comfort.guidedBefore')}
          mark={t('comfort.guidedMark')}
          after={t('comfort.guidedAfter')}
          colour={colour(value)}
        />
      );
    };
    return READING_COMFORTS.map((value) => ({ value, title: titles[value], body: body(value) }));
  }, [t, comfort]);

  const save = () =>
    submit(
      'save',
      async () => {
        useAidsStore.getState().update(COMFORT_AIDS[comfort]);
        useOnboardingStore.getState().update({ comfort });
        return 'next';
      },
      () => open('room'),
    );
  const error = errorUnder('save');

  return (
    <CreadScreen testID="screen-comfort" layout="onboarding" spooky="comfort">
      <ObHead screen="comfort" step={3} title={t('comfort.title')} lead={t('comfort.lead')} />
      <Options testID="comfort-options" options={options} value={comfort} onChange={setComfort} />
      <Hint>{t('comfort.hint')}</Hint>
      <Foot>
        <Button testID="comfort-save" variant="coal" label={t('comfort.submit')} onPress={save} />
        {error !== undefined ? <FieldHint text={error} tone="bad" /> : null}
      </Foot>
    </CreadScreen>
  );
}
