/**
 * The Reader_Screen's route params (17.9, 29.4, 39.8, 40.3, 40.5). The book is the subject; the rest
 * place the User inside it and are position params (`POSITION_PARAMS.reader`), so opening the book
 * again at another place moves the Reader_Screen already in the Navigation_History:
 * - `page`: a Canonical_Page, opened at its first character (a note, "Continue at page 14");
 * - `chapter`: a 1-based chapter, opened at its start (a Contents row, "Read chapter 3");
 * - `at`: a character offset (a Book_Search result);
 * - `hunt`: any non-empty value opens Hunt_Mode on the Current_Hunt_Line (29.4).
 * With none of them, the book opens at its saved position (37.10).
 *
 * Pure: no React or React Native import.
 */
import type { BookId } from '@/domain/bundledBook';

import type { ScreenParams } from './history';

export interface ReaderTarget {
  readonly book: BookId;
  readonly page?: number;
  readonly chapter?: number;
  readonly at?: number;
  readonly hunt?: boolean;
}

/** The params `open('reader', …)` takes for a target. */
export function readerParams(target: ReaderTarget): ScreenParams {
  const out: Record<string, string> = { book: target.book };
  if (target.page !== undefined) out.page = String(target.page);
  if (target.chapter !== undefined) out.chapter = String(target.chapter);
  if (target.at !== undefined) out.at = String(target.at);
  if (target.hunt === true) out.hunt = '1';
  return out;
}

type RawParams = Readonly<Record<string, string | string[] | undefined>>;

function one(value: string | string[] | undefined): string | undefined {
  const v = Array.isArray(value) ? value[0] : value;
  return v === undefined || v === '' ? undefined : v;
}

function whole(value: string | string[] | undefined, min: number): number | undefined {
  const v = one(value);
  if (v === undefined) return undefined;
  const n = Number(v);
  return Number.isInteger(n) && n >= min ? n : undefined;
}

/** The target named by a Reader_Screen's search params, or null without a book. */
export function parseReaderParams(params: RawParams): ReaderTarget | null {
  const book = one(params.book);
  if (book === undefined) return null;
  return {
    book,
    page: whole(params.page, 1),
    chapter: whole(params.chapter, 1),
    at: whole(params.at, 0),
    hunt: one(params.hunt) !== undefined,
  };
}

/** The position params a Reader_Screen clears once it has moved there. */
export const READER_POSITION_PARAMS = ['page', 'chapter', 'at', 'hunt'] as const;
