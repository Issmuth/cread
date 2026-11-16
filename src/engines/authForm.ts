/**
 * The rules of the Sign_Up_Screen and Log_In_Screen forms (21.1 to 21.3, 21.12, 21.13). Pure: no
 * React or React Native import.
 */
import { isValidEmail } from './format';

/** The longest text the Email field accepts (21.1, 21.6). */
export const MAX_EMAIL_LENGTH = 254;
/** The longest text the Password field accepts (21.1, 21.6). */
export const MAX_PASSWORD_LENGTH = 128;
/** The shortest password "Create account" takes (21.2, 21.3). */
export const MIN_PASSWORD_LENGTH = 8;

/** The number of characters in a field, spaces included (21.2). */
export function charCount(text: string): number {
  return Array.from(text).length;
}

/** Whether the password is long enough: the `ok` length hint and an available "Create account" (21.2, 21.3). */
export function passwordLongEnough(password: string): boolean {
  return charCount(password) >= MIN_PASSWORD_LENGTH;
}

/** Whether the Email field shows the "not an email address" hint: not empty and not valid (21.13). */
export function emailHintShown(email: string): boolean {
  return email !== '' && !isValidEmail(email);
}

/** Whether "Create account" is available: a Valid_Email_Address and a long enough password (21.3, 21.12). */
export function canCreateAccount(email: string, password: string): boolean {
  return isValidEmail(email) && passwordLongEnough(password);
}
