/**
 * The Sign_Up_Screen (screen 02, `#signup`, design/index.html lines 52-69) (Requirement 21).
 *
 * Email and Password fields, empty each time the screen opens with the Prototype's sample values as
 * placeholders (21.1); the password length hint, `ok` from 8 characters and `bad` below (21.2, 21.3);
 * "Create account", available only with a Valid_Email_Address and a long enough password (21.3,
 * 21.12), creates the account and opens the Card_Screen (21.4); Google and Apple sign in through the
 * simulated provider whatever the fields hold (21.5). An email that already has an account shows its
 * line under the Email field until that field changes (21.14); any other failure shows the error
 * line under the pressed control (17.8).
 */
import { useCallback, useState } from 'react';

import { Button, FieldHint, OrDivider, PasswordField, TextLink } from '@/components/controls';
import { CreadScreen } from '@/components/frame';
import { errorCopy, useCopy } from '@/copy';
import type { AuthProvider } from '@/domain';
import { canCreateAccount, charCount, MAX_PASSWORD_LENGTH, passwordLongEnough } from '@/engines/authForm';
import { useOpen } from '@/navigation';
import { useSignInWithProviderMutation, useSignUpMutation } from '@/query';
import { EmailField } from '@/screens/start/EmailField';
import { FinePrint, Foot } from '@/screens/start/Foot';
import { ObHead } from '@/screens/start/ObHead';
import { offersAppleSignIn, offersGoogleSignIn } from '@/screens/start/providers';
import { useSessionSubmit, type SubmitFailure } from '@/screens/start/useSessionSubmit';

type SignUpControl = 'create' | AuthProvider;

/** index.html:62 `style="margin-top:22px"`; index.html:65 `style="margin-top:10px"`. */
const CREATE_MARGIN_TOP = 22;
const APPLE_MARGIN_TOP = 10;

export function SignUpScreen() {
  const t = useCopy();
  const open = useOpen();
  const signUp = useSignUpMutation();
  const provider = useSignInWithProviderMutation();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  const describe = useCallback(
    (f: SubmitFailure<SignUpControl>) => t(errorCopy(f.code, f.where === 'create' ? 'signUp' : 'provider')),
    [t],
  );
  const { submit, failure, clear } = useSessionSubmit<SignUpControl>(describe);
  const taken = failure?.where === 'create' && failure.code === 'conflict';
  const lineUnder = (where: SignUpControl) =>
    failure !== null && failure.where === where && !taken ? describe(failure) : undefined;

  const onEmail = useCallback(
    (text: string) => {
      setEmail(text);
      if (taken) clear();
    },
    [taken, clear],
  );
  const toCard = useCallback(() => open('card'), [open]);
  const create = () => submit('create', () => signUp.mutateAsync({ email: email.trim(), password }), toCard);
  const withProvider = (p: AuthProvider) => () => submit(p, () => provider.mutateAsync({ provider: p, from: 'signUp' }), toCard);

  const n = charCount(password);
  const long = passwordLongEnough(password);
  const hint = n === 1 ? t('signUp.passwordHintOne') : t('signUp.passwordHint', { n });
  const errorLine = (where: SignUpControl) => {
    const text = lineUnder(where);
    return text === undefined ? null : <FieldHint text={text} tone="bad" />;
  };

  return (
    <CreadScreen testID="screen-signup" layout="onboarding" spooky="signup">
      <ObHead screen="signup" title={t('signUp.title')} lead={t('signUp.lead')} />
      <EmailField testID="signup-email" value={email} onChangeText={onEmail} error={taken && failure !== null ? describe(failure) : undefined} />
      <PasswordField
        testID="signup-password"
        label={t('start.password')}
        value={password}
        onChangeText={setPassword}
        placeholder={t('start.passwordPlaceholder')}
        maxLength={MAX_PASSWORD_LENGTH}
        autoComplete="new-password"
        textContentType="newPassword"
        showLabel={t('start.showPassword')}
        hideLabel={t('start.hidePassword')}
        hint={hint}
        // an untouched field is not an error: the count shows plain until the first character (UI review)
        hintTone={long ? 'ok' : n === 0 ? 'plain' : 'bad'}
        hintIcon={long ? 'check' : n === 0 ? undefined : 'x'}
      />
      <Button
        testID="signup-create"
        variant="coal"
        label={t('signUp.submit')}
        unavailable={!canCreateAccount(email, password)}
        onPress={create}
        style={{ marginTop: CREATE_MARGIN_TOP }}
      />
      {errorLine('create')}
      {offersGoogleSignIn() || offersAppleSignIn() ? <OrDivider text={t('start.or')} /> : null}
      {offersGoogleSignIn() && (
        <>
          <Button testID="signup-google" variant="ghost" label={t('signUp.google')} onPress={withProvider('google')} />
          {errorLine('google')}
        </>
      )}
      {offersAppleSignIn() && (
        <>
          <Button
            testID="signup-apple"
            variant="ghost"
            label={t('signUp.apple')}
            onPress={withProvider('apple')}
            style={{ marginTop: APPLE_MARGIN_TOP }}
          />
          {errorLine('apple')}
        </>
      )}
      <Foot>
        <FinePrint text={t('signUp.fine')} />
        <TextLink testID="signup-login" label={t('signUp.logInInstead')} onPress={() => open('login')} accessibilityRole="link" />
      </Foot>
    </CreadScreen>
  );
}
