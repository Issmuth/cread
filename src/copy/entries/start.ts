/**
 * The Welcome_Screen, Sign_Up_Screen and Log_In_Screen (screens 01 to 03, design/index.html lines
 * 30 to 88). Same wording in both themes; the three Welcome_Screen wordings that change after dark
 * are in nightWordings.ts (`welcome.wordmark`, `welcome.line`, `welcome.fine`). The hint lines the
 * Prototype does not show come from Requirement 21.
 */
import { defineCopy } from '../define';

export const start = defineCopy({
  // Welcome_Screen (#welcome)
  'welcome.createCard': { day: 'Create your reader card' }, // index.html:44
  'welcome.logIn': { day: 'Log in to my account' }, // index.html:45

  // Shared by the Sign_Up_Screen and Log_In_Screen
  'start.email': { day: 'Email' }, // index.html:60, 79
  'start.password': { day: 'Password' }, // index.html:61, 80
  // The sample values of the Prototype's fields, shown as placeholders (21.1, 21.6)
  // the Prototype's sample login is the shared demo account's real one: shown as placeholders it read as
  // filled in, and invited signing up with it (device review)
  'start.emailPlaceholder': { day: 'you@example.com' }, // index.html:60, 79
  'start.passwordPlaceholder': { day: 'At least 8 characters' }, // index.html:61, 80
  // The `[data-pw]` button labels (app.js:254)
  'start.showPassword': { day: 'Show password' },
  'start.hidePassword': { day: 'Hide password' },
  'start.or': { day: 'or' }, // index.html:63, 83
  // launch task 3.6: the shared demo account, on review builds
  'start.demo': { day: 'Explore the demo', spooky: 'Explore the haunted demo' },
  // The Email field holds text that is not a Valid_Email_Address (21.13)
  'start.emailInvalid': { day: 'This is not an email address.' },

  // Sign_Up_Screen (#signup)
  'signUp.title': { day: 'Create your account' }, // index.html:58
  'signUp.lead': { day: 'Your shelf, streak and notes are saved to it.' }, // index.html:59
  // The password length hint (21.2, 21.3); index.html:61 shows it for the 11-character sample
  'signUp.passwordHint': { day: '{n} characters. The minimum is 8.' },
  'signUp.passwordHintOne': { day: '1 character. The minimum is 8.' },
  'signUp.submit': { day: 'Create account' }, // index.html:62
  'signUp.google': { day: 'Continue with Google' }, // index.html:64
  'signUp.apple': { day: 'Continue with Apple' }, // index.html:65
  'signUp.fine': { day: 'By continuing you accept the terms and the privacy notice.' }, // index.html:66
  'signUp.logInInstead': { day: 'Log in instead' }, // index.html:66

  // Log_In_Screen (#login)
  'logIn.title': { day: 'Welcome back' }, // index.html:77
  'logIn.lead': { day: 'Log in to open your book where you left it.' }, // index.html:78
  'logIn.reset': { day: 'Reset my password' }, // index.html:81
  'logIn.resetDone': { day: 'Reset link sent. Check your email' }, // index.html:81 data-done
  'logIn.submit': { day: 'Log in' }, // index.html:82
  'logIn.link': { day: 'Email me a sign-in link' }, // index.html:84
  'logIn.linkDone': { day: 'Link sent. Check your email' }, // index.html:84 data-done
  // "Reset my password" or "Email me a sign-in link" tapped before a Valid_Email_Address is typed
  'logIn.needEmail': { day: 'Type your email above first.' },
  'logIn.createCard': { day: 'Create a reader card' }, // index.html:85
});
