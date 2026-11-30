/**
 * Book texts from the Cread_API (backend Requirements 11.3, 11.4, 36.6; task 16.3). A book the app does
 * not bundle is downloaded the first time it is opened, kept on the phone, and read offline afterwards.
 *
 * `GET {api}/books/{id}/text` redirects, never cached, to the current Book_Version's file on the CDN,
 * `…/books/{id}/{hash}/text.json`, so the hash in the final URL says whether the kept copy is current.
 * A newer version replaces the kept one; the server keeps the reader's position across versions by its
 * text offset (backend Property 15), so the phone needs only the current text. Offline, the kept copy
 * is read whatever its version.
 */
import type { BookId, BundledBook, Heading } from '../domain/bundledBook';

/** Where the current version of a book's text is, and the version's hash. */
export interface BookTextSource {
  current(id: BookId): Promise<{ readonly hash: string; readonly url: string } | null>;
  download(url: string): Promise<string>;
}

/** The kept texts: one version per book. */
export interface BookTextCache {
  kept(id: BookId): Promise<{ readonly hash: string; readonly json: string } | null>;
  /** Keeps this version, letting go of any other version of the book. */
  keep(id: BookId, hash: string, json: string): Promise<void>;
}

const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null;
const isNumberArray = (v: unknown): v is number[] => Array.isArray(v) && v.every((n) => typeof n === 'number');
const isHeading = (v: unknown): v is Heading =>
  isRecord(v) && (v.level === 'part' || v.level === 'chapter') && typeof v.title === 'string' && typeof v.offset === 'number';

/** The text when it has the `BundledBook` shape (backend Requirement 11.2), else null. */
export function parseBookText(id: BookId, json: string): BundledBook | null {
  let value: unknown;
  try {
    value = JSON.parse(json);
  } catch {
    return null;
  }
  if (
    !isRecord(value) ||
    value.id !== id ||
    typeof value.gutenbergId !== 'number' ||
    !Array.isArray(value.paragraphs) ||
    !value.paragraphs.every((p) => typeof p === 'string') ||
    !Array.isArray(value.headings) ||
    !value.headings.every(isHeading) ||
    !isNumberArray(value.canonicalOffsets) ||
    value.canonicalOffsets.length < 2
  )
    return null;
  return value as unknown as BundledBook;
}

/** The hash a Book_Version URL carries: the folder its file is in. */
export function hashOfTextUrl(url: string): string | null {
  const parts = new URL(url).pathname.split('/').filter((p) => p !== '');
  return parts.length >= 2 ? (parts[parts.length - 2] ?? null) : null;
}

/** The book's current text, downloaded once a version; the kept copy when offline; null when there is none. */
export async function loadRemoteBook(id: BookId, source: BookTextSource, cache: BookTextCache): Promise<BundledBook | null> {
  const kept = await cache.kept(id).catch(() => null);
  let current: { hash: string; url: string } | null;
  try {
    current = await source.current(id);
  } catch {
    // offline: the kept copy, whatever its version
    return kept === null ? null : parseBookText(id, kept.json);
  }
  if (current === null) return null;
  if (kept !== null && kept.hash === current.hash) {
    const book = parseBookText(id, kept.json);
    if (book !== null) return book;
  }
  let json: string;
  try {
    json = await source.download(current.url);
  } catch {
    return kept === null ? null : parseBookText(id, kept.json);
  }
  const book = parseBookText(id, json);
  if (book === null) return kept === null ? null : parseBookText(id, kept.json);
  await cache.keep(id, current.hash, json).catch(() => undefined);
  return book;
}

/** The Cread_API's text route as a source: the redirect is followed with HEAD, the file fetched with GET. */
export function apiBookTextSource(apiUrl: string, fetchImpl: typeof fetch = fetch): BookTextSource {
  return {
    async current(id) {
      const res = await fetchImpl(`${apiUrl}/books/${encodeURIComponent(id)}/text`, { method: 'HEAD' });
      if (res.status === 404) return null;
      if (!res.ok) throw new Error(`book text answered ${res.status}`);
      const hash = hashOfTextUrl(res.url);
      return hash === null ? null : { hash, url: res.url };
    },
    async download(url) {
      const res = await fetchImpl(url);
      if (!res.ok) throw new Error(`book text answered ${res.status}`);
      return res.text();
    },
  };
}

/** How the reading screens load a book the app does not bundle; set by the registry for the Cread_API. */
export type RemoteBookLoader = (id: BookId) => Promise<BundledBook | null>;

let loader: RemoteBookLoader | null = null;

export function setRemoteBookLoader(next: RemoteBookLoader | null): void {
  loader = next;
}

export function remoteBookLoader(): RemoteBookLoader | null {
  return loader;
}
