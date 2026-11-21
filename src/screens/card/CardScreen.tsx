/**
 * The Card_Screen (screen 04, `#card`, design/index.html lines 90-117) (Requirement 22; Edit_Mode,
 * Requirement 26).
 *
 * The reader Library_Card follows the Reader name field and the Face picker as they change. The name
 * is checked through the Repository_Layer; "Stamp my card" is enabled only while the Name_Check says
 * the name is free, and saves the name and face to the Repository_Layer and then the Local_Store
 * before opening the Goal_Screen. In Edit_Mode the heading is "Your reader card", the button "Save my
 * card", and Back and the save return to the Settings_Screen.
 */
import { useCallback, useState } from 'react';
import { StyleSheet } from 'react-native';

import { Button, Field, FieldHint, ToggleRow } from '@/components/controls';
import { CreadScreen } from '@/components/frame';
import { QuerySection } from '@/components/QuerySection';
import { errorCopy, useCopy } from '@/copy';
import type { FaceChoice } from '@/domain';
import { MAX_NAME_LENGTH } from '@/engines/onboardingSetup';
import { useBack, useOpen } from '@/navigation';
import { errorCodeOf, useReaderCard, useSaveCardMutation } from '@/query';
import { EDIT_RETURN, useEditMode } from '@/screens/setup/editMode';
import { useStepSubmit, type StepFailure } from '@/screens/setup/useStepSubmit';
import { Foot } from '@/screens/start/Foot';
import { ObHead } from '@/screens/start/ObHead';
import { useOnboardingStore } from '@/state/onboarding';
import { ThemedText } from '@/theme/ThemedText';
import { useTokens } from '@/theme/ThemeProvider';

import { FaceHint } from './FaceHint';
import { FacePicker } from './FacePicker';
import { NameHint } from './NameHint';
import { ReaderCardPreview } from './ReaderCardPreview';
import { useFaceDraft } from './useFaceDraft';
import { useReaderName } from './useReaderName';

/** About the height of the card preview, for its loading placeholder (74.8). */
const CARD_PLACEHOLDER_HEIGHT = 170;

export function CardScreen() {
  const t = useCopy();
  const s = useTokens().size;
  const open = useOpen();
  const editing = useEditMode();
  const back = useBack('card', EDIT_RETURN);
  const card = useReaderCard();
  const [saved] = useState(() => useOnboardingStore.getState());
  // Sign-up opens with the account's name; Edit_Mode with the saved one (22.1, 26.1).
  const initial = card.data === undefined ? undefined : editing ? (saved.readerName ?? card.data.name) : card.data.name;
  const name = useReaderName(initial);
  const face = useFaceDraft(editing, saved.face);
  const saveCard = useSaveCardMutation();
  const [pickFailed, setPickFailed] = useState(false);

  const describe = useCallback(
    (f: StepFailure<'save'>) => (f.code === 'conflict' ? t('card.nameTaken') : t(errorCopy(f.code, 'action'))),
    [t],
  );
  const { submit, failure, errorUnder } = useStepSubmit<'save'>(describe);
  const saveError = failure?.code === 'conflict' ? undefined : errorUnder('save');

  const upload = useCallback(() => {
    setPickFailed(false);
    void face.upload().then((outcome) => setPickFailed(outcome === 'failed'));
  }, [face]);

  const save = () => {
    const trimmed = name.trimmed;
    const choice: FaceChoice = face.choice.kind === 'photo' && face.photo === null ? { kind: 'colour', colour: 'coal' } : face.choice;
    submit(
      'save',
      async () => {
        try {
          await saveCard.mutateAsync({ name: trimmed, face: choice });
        } catch (error) {
          if (errorCodeOf(error) === 'conflict') name.reject(trimmed);
          throw error;
        }
        const stored = await face.commit();
        useOnboardingStore.getState().update({ readerName: trimmed, face: stored });
        return 'next';
      },
      () => (editing ? back() : open('goal')),
    );
  };

  return (
    <CreadScreen testID="screen-card" layout="onboarding" spooky="card">
      <ObHead
        screen="card"
        step={1}
        editing={editing}
        backTarget={editing ? EDIT_RETURN : undefined}
        title={t(editing ? 'card.editTitle' : 'card.title')}
      />
      <QuerySection query={card} placeholderHeight={CARD_PLACEHOLDER_HEIGHT} testID="card-preview">
        {(data) => (
          <ReaderCardPreview card={data} name={name.trimmed} choice={face.choice} photo={face.photo} toned={face.toned} />
        )}
      </QuerySection>
      <Field
        testID="card-name-input"
        label={t('card.nameLabel')}
        value={name.text}
        onChangeText={name.setText}
        maxLength={MAX_NAME_LENGTH}
        autoComplete="off"
        autoCorrect={false}
        autoCapitalize="none"
        textContentType="none"
        importantForAutofill="no"
        editable={initial !== undefined}
      />
      <NameHint status={name.status} onRetry={name.retry} />
      <ThemedText
        textStyle="flabel"
        colour="flabelColor"
        importantForAccessibility="no"
        accessibilityElementsHidden
        style={{ marginTop: s.flabelMarginTop, marginBottom: s.flabelMarginBottom }}
      >
        {t('card.faceLabel')}
      </ThemedText>
      <FacePicker choice={face.choice} photo={face.photo} toned={face.toned} onUpload={upload} onColour={face.chooseColour} />
      <FaceHint choice={face.choice} photo={face.photo} onTakeOff={face.takeOff} />
      {face.choice.kind === 'photo' && face.photo !== null ? (
        <ToggleRow
          testID="card-photo-tone"
          label={t('card.photoTone')}
          detail={t('card.photoToneDetail')}
          value={face.toned}
          onChange={face.setToned}
          style={styles.tone}
        />
      ) : null}
      {pickFailed ? <FieldHint text={t('error.actionFailed')} tone="bad" /> : null}
      <Foot>
        <Button
          testID="card-save"
          variant="coal"
          label={t(editing ? 'card.save' : 'card.submit')}
          unavailable={name.status !== 'free'}
          onPress={save}
        />
        {saveError !== undefined ? <FieldHint text={saveError} tone="bad" /> : null}
      </Foot>
    </CreadScreen>
  );
}

const styles = StyleSheet.create({
  // The switch row sits flush with the field edges, as the other full-width controls do.
  tone: { paddingHorizontal: 0 },
});
