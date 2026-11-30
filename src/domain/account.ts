/** Auth, session and the User's reader card (Requirements 21, 22, 65). */
import type { ISODate } from './time';

export interface Session {
  signedIn: boolean;
  onboardingDone: boolean;
  email: string;
}

/** The simulated sign-in providers of the Sign_Up_Screen (21.5). */
export type AuthProvider = 'google' | 'apple';

/** The screen a provider sign-in starts from: signing up starts onboarding, logging in returns a reader. */
export type ProviderEntry = 'signUp' | 'logIn';

/** "Save changes" on the Account_Screen; `newPassword` only when the field is not empty (65.2). */
export interface AccountUpdate {
  email: string;
  newPassword?: string;
  /** The password the account has now: no change is saved without it (UI review). */
  currentPassword: string;
}

/** The account's email and whether its confirmation link has been used (UI review). */
export interface AccountEmail {
  email: string;
  confirmed: boolean;
}

/** The six face colours of the Face picker, in picker order (22.6). Their colours are theme tokens. */
export type FaceColourName = 'coal' | 'oxblood' | 'moss' | 'inkBlue' | 'brass' | 'russet';
export const FACE_COLOUR_NAMES: readonly FaceColourName[] = ['coal', 'oxblood', 'moss', 'inkBlue', 'brass', 'russet'];

/** A face colour, or the Photo_Face. The Kept_Photo file itself stays on the device (22.7). */
export type FaceChoice = { kind: 'colour'; colour: FaceColourName } | { kind: 'photo' };

/** The User's reader Library_Card (22.1). */
export interface ReaderCard {
  name: string;
  /** Shown as six digits with leading zeros ("004217"). */
  readerNo: number;
  memberSince: ISODate;
  admitted: ISODate;
  face: FaceChoice;
}

/** "Stamp my card" / "Save my card" (22.11). */
export interface ReaderCardUpdate {
  name: string;
  face: FaceChoice;
}

/** The Name_Check answer for one Trimmed_Name (22.4, 22.5). */
export interface NameCheckResult {
  free: boolean;
}
