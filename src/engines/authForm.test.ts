import { canCreateAccount, charCount, emailHintShown, passwordLongEnough } from './authForm';

describe('authForm (21.2, 21.3, 21.12, 21.13)', () => {
  it('counts every character, spaces included', () => {
    expect(charCount('')).toBe(0);
    expect(charCount('a b ')).toBe(4);
    expect(charCount('🦇bat')).toBe(4);
  });

  it('takes a password of 8 or more characters', () => {
    expect(passwordLongEnough('1234567')).toBe(false);
    expect(passwordLongEnough('12345678')).toBe(true);
    expect(passwordLongEnough('       .')).toBe(true);
  });

  it('shows the email hint only for text that is not a Valid_Email_Address', () => {
    expect(emailHintShown('')).toBe(false);
    expect(emailHintShown('corvid@mail.example')).toBe(false);
    expect(emailHintShown(' corvid@mail.example ')).toBe(false);
    expect(emailHintShown(' ')).toBe(true);
    expect(emailHintShown('corvid@mail')).toBe(true);
  });

  it('offers Create account for a valid email and a long enough password', () => {
    expect(canCreateAccount('corvid@mail.example', 'ravenquill9')).toBe(true);
    expect(canCreateAccount('corvid@mail', 'ravenquill9')).toBe(false);
    expect(canCreateAccount('corvid@mail.example', 'raven')).toBe(false);
  });
});
