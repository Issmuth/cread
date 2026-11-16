/**
 * `aids` v1: the reading aids of the Aids_Screen (42.1 to 42.4, 78.1). Option ids follow the
 * Prototype's `data-v` values (`#aids` in `index.html`); the visible labels live in the Copy_Table.
 */
import { appKeyValueStore } from '@/data/sqliteKeyValueStore';

import type { StoreSchema } from './envelope';
import { isBoolean, isOneOf, isRecord } from './guards';
import { createPersistedStore } from './persistedStore';

export type AidTypeface = 'literata' | 'atkinson' | 'lexend';
export type AidSpacing = 'tight' | 'normal' | 'wide';
/** Aged, Night and Sharp (`data-v` parchment, night, contrast). */
export type AidPaper = 'parchment' | 'night' | 'contrast';

export const AID_TYPEFACES: readonly AidTypeface[] = ['literata', 'atkinson', 'lexend'];
export const AID_SPACINGS: readonly AidSpacing[] = ['tight', 'normal', 'wide'];
export const AID_PAPERS: readonly AidPaper[] = ['parchment', 'night', 'contrast'];

/** Text size in pt, 15 to 26 in steps of 1, starting at 19 (42.2). */
export const AID_SIZE_MIN = 15;
export const AID_SIZE_MAX = 26;
export const AID_SIZE_DEFAULT = 19;

export interface AidsState {
  typeface: AidTypeface;
  size: number;
  spacing: AidSpacing;
  paper: AidPaper;
  lineFocus: boolean;
  readAloud: boolean;
}

export function clampAidSize(size: number): number {
  if (!Number.isFinite(size)) return AID_SIZE_DEFAULT;
  return Math.min(AID_SIZE_MAX, Math.max(AID_SIZE_MIN, Math.round(size)));
}

function isAidSize(value: unknown): value is number {
  return typeof value === 'number' && Number.isInteger(value) && value >= AID_SIZE_MIN && value <= AID_SIZE_MAX;
}

const isTypeface = isOneOf(AID_TYPEFACES);
const isSpacing = isOneOf(AID_SPACINGS);
const isPaper = isOneOf(AID_PAPERS);

export const aidsSchema: StoreSchema<AidsState> = {
  key: 'cread.aids',
  version: 1,
  defaults: {
    typeface: 'literata',
    size: AID_SIZE_DEFAULT,
    spacing: 'normal',
    paper: 'parchment',
    lineFocus: false,
    readAloud: false,
  },
  migrations: {},
  isValid: (state): state is AidsState =>
    isRecord(state) &&
    isTypeface(state.typeface) &&
    isAidSize(state.size) &&
    isSpacing(state.spacing) &&
    isPaper(state.paper) &&
    isBoolean(state.lineFocus) &&
    isBoolean(state.readAloud),
  normalize: (state) => ({ ...state, size: clampAidSize(state.size) }),
};

export const useAidsStore = createPersistedStore(aidsSchema, appKeyValueStore);
