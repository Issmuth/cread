/**
 * The sign-in providers each platform offers (36.9, 6.2): the first release is Android only, and Sign in
 * with Apple is an iOS feature, so Android shows Google alone.
 */
import { Platform } from 'react-native';

/** Whether "Continue with Apple" shows on this phone; read at render so tests can switch platform. */
export const offersAppleSignIn = (): boolean => Platform.OS !== 'android';
