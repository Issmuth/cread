/**
 * `onboarding` v1: the onboarding answers (78.1): reader name and face (22.11), daily goal (23.4),
 * reading comfort (23.12), room (24), reminder (24.6, 24.7) and first book (25.3, 25.4).
 * `null` means "not answered yet"; screens show their stated preselection for it.
 */
import { appKeyValueStore } from '@/data/sqliteKeyValueStore';
import type { DailyGoal, ReadingComfort } from '@/domain/preferences';
import type { ThemeName } from '@/theme/types';

import type { StoreSchema } from './envelope';
import { isBoolean, isClockTime, isNonEmptyString, isNullable, isOneOf, isRecord } from './guards';
import { createPersistedStore } from './persistedStore';
import { THEME_NAMES } from './theme';

/** The six face colours of the Face picker, in order (22.6). Their colours are theme tokens. */
export type FaceColour = 'coal' | 'oxblood' | 'moss' | 'inkBlue' | 'brass' | 'russet';
export const FACE_COLOURS: readonly FaceColour[] = ['coal', 'oxblood', 'moss', 'inkBlue', 'brass', 'russet'];

/** A face colour, or the Photo_Face with its Kept_Photo file. */
export type Face = { kind: 'colour'; colour: FaceColour } | { kind: 'photo'; path: string };

export type { DailyGoal, ReadingComfort } from '@/domain/preferences';
export const DAILY_GOALS: readonly DailyGoal[] = [5, 10, 20, 40];

export const READING_COMFORTS: readonly ReadingComfort[] = ['classic', 'open', 'guided'];

/** On at a 24-hour "HH:MM" time, or off. */
export type ReminderAnswer = { on: true; time: string } | { on: false; time: null };

export interface OnboardingState {
  readerName: string | null;
  face: Face | null;
  dailyGoal: DailyGoal;
  comfort: ReadingComfort;
  room: ThemeName | null;
  reminder: ReminderAnswer | null;
  /** Catalogue key of the first book, or `null` when none was picked (25.4). */
  firstBook: string | null;
}

const isFaceColour = isOneOf(FACE_COLOURS);
const isDailyGoal = isOneOf(DAILY_GOALS);
const isComfort = isOneOf(READING_COMFORTS);
const isRoom = isNullable(isOneOf(THEME_NAMES));
const isNameOrNull = isNullable(isNonEmptyString);

function isFace(value: unknown): value is Face {
  if (!isRecord(value)) return false;
  if (value.kind === 'colour') return isFaceColour(value.colour);
  if (value.kind === 'photo') return isNonEmptyString(value.path);
  return false;
}

function isReminder(value: unknown): value is ReminderAnswer {
  if (!isRecord(value) || !isBoolean(value.on)) return false;
  return value.on ? isClockTime(value.time) : value.time === null;
}

const isFaceOrNull = isNullable(isFace);
const isReminderOrNull = isNullable(isReminder);

export const onboardingSchema: StoreSchema<OnboardingState> = {
  key: 'cread.onboarding',
  version: 1,
  defaults: {
    readerName: null,
    face: null,
    dailyGoal: 10,
    comfort: 'classic',
    room: null,
    reminder: null,
    firstBook: null,
  },
  migrations: {},
  isValid: (state): state is OnboardingState =>
    isRecord(state) &&
    isNameOrNull(state.readerName) &&
    isFaceOrNull(state.face) &&
    isDailyGoal(state.dailyGoal) &&
    isComfort(state.comfort) &&
    isRoom(state.room) &&
    isReminderOrNull(state.reminder) &&
    isNameOrNull(state.firstBook),
};

export const useOnboardingStore = createPersistedStore(onboardingSchema, appKeyValueStore);
