/**
 * The Log_In_Screen (screen 03, `#login`, design/index.html lines 71-88) (Requirement 21).
 *
 * Email and Password fields, empty each time the screen opens with the Prototype's sample values as
 * placeholders (21.6). "Log in" opens the Today_Screen with the Navigation_History cleared once the
 * Repository_Layer accepts the pair (21.7, 16.12); a rejected pair keeps both values and shows
 * "Email or password is wrong." under the Password field until either field changes or "Log in" is
 * pressed again (21.8); any other failure shows the error line under "Log in" (17.8). "Reset my
 * password" and "Email me a sign-in link" are Done_Controls, available only with a
 * Valid_Email_Address in the Email field (21.9, 21.10, 21.12).
 */
import { useCallback, useState } from 'react';

import { Button, DoneButton, FieldHint, OrDivider, PasswordField, TextLink, useDoneAction } from '@/components/controls';
import { CreadScreen } from '@/components/frame';
import { errorCopy, useCopy } from '@/copy';
import { MAX_PASSWORD_LENGTH } from '@/engines/authForm';
import { isValidEmail } from '@/engines/format';
import { useOpen, useOpenWithClearedHistory } from '@/navigation';
import { useLogInMutation, useRequestPasswordResetMutation, useRequestSignInLinkMutation } from '@/query';
import { EmailField } from '@/screens/start/EmailField';
import { Foot } from '@/screens/start/Foot';
import { ObHead } from '@/screens/start/ObHead';
import { useSessionSubmit, type SubmitFailure } from '@/screens/start/useSessionSubmit';

/** index.html:81 `style="justify-items:start;margin-top:4px"`; index.html:82 `style="margin-top:8px"`. */
const RESET_MARGIN_TOP = 4;
const LOG_IN_MARGIN_TOP = 8;

export function LogInScreen() {
  const t = useCopy();
  const open = useOpen();
  const openCleared = useOpenWithClearedHistory();
  const logIn = useLogInMutation();
  const reset = useRequestPasswordResetMutation();
  const link = useRequestSignInLinkMutation();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const emailValid = isValidEmail(email);
  const address = email.trim();

  const describe = useCallback((f: SubmitFailure<'logIn'>) => t(errorCopy(f.code, 'logIn')), [t]);
  const { submit, failure, clear } = useSessionSubmit<'logIn'>(describe);
  const rejected = failure?.code === 'invalid_input';
  const failureText = failure === null ? undefined : describe(failure);

  const onEmail = useCallback(
    (text: string) => {
      setEmail(text);
      if (rejected) clear();
    },
    [rejected, clear],
  );
  const onPassword = useCallback(
    (text: string) => {
      setPassword(text);
      if (rejected) clear();
    },
    [rejected, clear],
  );

  const resetAction = useDoneAction({
    label: t('logIn.reset'),
    doneLabel: t('logIn.resetDone'),
    run: () => reset.mutateAsync(address),
  });
  const onLogIn = () => submit('logIn', () => logIn.mutateAsync({ email, password }), () => openCleared('today'));

  return (
    <CreadScreen testID="screen-login" layout="onboarding" spooky="login">
      <ObHead screen="login" title={t('logIn.title')} lead={t('logIn.lead')} />
      <EmailField testID="login-email" value={email} onChangeText={onEmail} />
      <PasswordField
        testID="login-password"
        label={t('start.password')}
        value={password}
        onChangeText={onPassword}
        placeholder={t('start.passwordPlaceholder')}
        maxLength={MAX_PASSWORD_LENGTH}
        autoComplete="current-password"
        textContentType="password"
        showLabel={t('start.showPassword')}
        hideLabel={t('start.hidePassword')}
        hint={rejected ? failureText : undefined}
        hintTone={rejected ? 'bad' : undefined}
        hintIcon={rejected ? 'x' : undefined}
      />
      <TextLink
        testID="login-reset"
        label={resetAction.label}
        align="start"
        onPress={resetAction.onPress}
        disabled={resetAction.disabled}
        unavailable={!emailValid}
        style={{ marginTop: RESET_MARGIN_TOP }}
      />
      {resetAction.error !== undefined ? <FieldHint text={resetAction.error} tone="bad" /> : null}
      <Button
        testID="login-submit"
        variant="coal"
        label={t('logIn.submit')}
        onPress={onLogIn}
        style={{ marginTop: LOG_IN_MARGIN_TOP }}
      />
      {failureText !== undefined && !rejected ? <FieldHint text={failureText} tone="bad" /> : null}
      <OrDivider text={t('start.or')} />
      <DoneButton
        testID="login-link"
        variant="ghost"
        label={t('logIn.link')}
        doneLabel={t('logIn.linkDone')}
        run={() => link.mutateAsync(address)}
        unavailable={!emailValid}
      />
      <Foot>
        <TextLink testID="login-signup" label={t('logIn.createCard')} onPress={() => open('signup')} accessibilityRole="link" />
      </Foot>
    </CreadScreen>
  );
}
