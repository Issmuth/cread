/**
 * What the Club group's screens derive from Seed_Data and bundled text (Requirements 50.2, 51.1).
 * Pure: no React or React Native import.
 */

/** The chapters a club's Track spans and where a page falls on it. */
export interface ClubTrack {
  /** The first and last chapter of the span, 1-based: the ticks "Ch. {first}" to "Ch. {last}". */
  readonly first: number;
  readonly last: number;
  /** A page's place on the Track, 0 to 100. */
  readonly share: (page: number) => number;
}

/**
 * The Track of the schedule well (50.2): from the start of the chapter the furthest-behind member is
 * in to the end of the chapter the furthest-ahead member is in, so the week's span is the members'
 * own ("Ch. 5" to "Ch. 8" for Night Shift). `chapterStarts` holds each chapter's first Canonical_Page;
 * a chapter ends where the next starts, the last one at the book's last page. Null without members.
 */
export function clubTrack(chapters: readonly number[], chapterStarts: readonly number[], pages: number): ClubTrack | null {
  if (chapters.length === 0) return null;
  const first = Math.max(1, Math.min(...chapters));
  const last = Math.max(first, Math.max(...chapters));
  const from = chapterStarts[first - 1] ?? 1;
  const to = chapterStarts[last] ?? Math.max(pages, from + 1);
  const span = Math.max(1, to - from);
  return {
    first,
    last,
    share: (page) => Math.min(100, Math.max(0, ((page - from) / span) * 100)),
  };
}

/** The chapter numbers from `first` to `last`, one tick each. */
export function tickChapters(track: ClubTrack): number[] {
  return Array.from({ length: track.last - track.first + 1 }, (_, i) => track.first + i);
}

/** `.mnote` sentences end at a stop, then any closing quotes or brackets. */
const SENTENCE = /[^.!?]+[.!?]+["'”’)\]]*/g;
/** The shortest and longest sentence worth quoting. */
const QUOTE_MIN = 40;
const QUOTE_MAX = 180;

/**
 * The quoted line of the Note_Screen (51.1): a sentence that lies wholly on Canonical_Page `page`
 * of `text`, the first between 40 and 180 characters (or the first whole one), with "…" before it
 * when it does not open its paragraph. Null when the page holds no whole sentence or does not exist.
 */
export function pageQuote(text: string, canonicalOffsets: readonly number[], page: number): string | null {
  const from = canonicalOffsets[page - 1];
  const to = canonicalOffsets[page];
  if (from === undefined || to === undefined || to <= from) return null;
  const slice = text.slice(from, to);
  const found: { at: number; text: string }[] = [];
  for (const m of slice.matchAll(SENTENCE)) {
    const raw = m[0];
    const lead = raw.length - raw.trimStart().length;
    const at = (m.index ?? 0) + lead;
    // the first sentence may start before the page: only one starting after a stop or a new paragraph counts
    if (at === lead && from > 0 && !/[.!?"'”’\s]\s*$/.test(text.slice(Math.max(0, from - 2), from))) continue;
    found.push({ at: from + at, text: raw.trim().replace(/\s+/g, ' ') });
  }
  if (found.length === 0) return null;
  const pick = found.find((s) => s.text.length >= QUOTE_MIN && s.text.length <= QUOTE_MAX) ?? found[0];
  const opensParagraph = pick.at === 0 || text[pick.at - 1] === '\n';
  return opensParagraph ? pick.text : `…${pick.text}`;
}
