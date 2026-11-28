/**
 * Pictures to the Cread_API through pre-signed URLs (backend Requirement 27, 36.7; backend decision I64;
 * task 16.5): `uploads.requestUrl(kind, type, size)`, a PUT of the file with the headers it names, then
 * `uploads.confirm(ref)`, whose `upload:` reference the object that uses the picture is saved with.
 *
 * `withUploads` does it inside the repositories, so the screens stay as they are:
 * - a paper book whose `coverUri` is a file on the phone has it uploaded first;
 * - a card saved with a photo face has the Kept_Photo uploaded as the face, once per new photo.
 */
import type { Repositories } from '../repositories';
import { RepoError } from '../repositories/errors';

import type { HttpClient } from './createHttpRepositories';

export type UploadKind = 'face' | 'ownCover' | 'paperPhoto';

interface Ticket {
  readonly ref: string;
  readonly url: string;
  readonly headers: Record<string, string>;
}

const TYPE_OF_EXTENSION: Record<string, string> = { jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', webp: 'image/webp' };
const TYPES = new Set(Object.values(TYPE_OF_EXTENSION));

/** A picture on the phone, not one already uploaded or bundled. */
export const isLocalUri = (uri: string): boolean => /^(file|content|ph|assets-library):/i.test(uri);

function typeOf(blobType: string, uri: string): string {
  if (TYPES.has(blobType)) return blobType;
  const ext = /\.([a-z0-9]+)(?:[?#].*)?$/i.exec(uri)?.[1]?.toLowerCase() ?? '';
  return TYPE_OF_EXTENSION[ext] ?? 'image/jpeg';
}

/** Uploads the picture at `uri` and returns its confirmed `upload:` reference. */
export async function uploadPicture(
  http: Pick<HttpClient, 'extension'>,
  kind: UploadKind,
  uri: string,
  fetchImpl: typeof fetch = fetch
): Promise<string> {
  const blob = await (await fetchImpl(uri)).blob();
  const ticket = (await http.extension('uploads', 'requestUrl', [kind, typeOf(blob.type, uri), blob.size])) as Ticket;
  let put: Response;
  try {
    put = await fetchImpl(ticket.url, { method: 'PUT', headers: ticket.headers, body: blob });
  } catch {
    throw new RepoError('unavailable', 'The picture could not be sent');
  }
  if (!put.ok) throw new RepoError('unavailable', `The picture could not be sent (${put.status})`);
  return ((await http.extension('uploads', 'confirm', [ticket.ref])) as { ref: string }).ref;
}

export interface UploadOptions {
  /** The Kept_Photo's file, the face a photo card shows. */
  readonly keptFacePath: () => string | null;
  readonly fetch?: typeof fetch;
}

/** The repositories with pictures uploaded on the way, as the Cread_API needs them. */
export function withUploads(repositories: Repositories, http: Pick<HttpClient, 'extension'>, options: UploadOptions): Repositories {
  const fetchImpl = options.fetch ?? fetch;
  let uploadedFace: string | null = null;
  return {
    ...repositories,
    exchange: {
      ...repositories.exchange,
      async addPaperBook(book) {
        const cover = book.coverUri;
        if (cover === undefined || !isLocalUri(cover)) return repositories.exchange.addPaperBook(book);
        return repositories.exchange.addPaperBook({ ...book, coverUri: await uploadPicture(http, 'paperPhoto', cover, fetchImpl) });
      },
    },
    profile: {
      ...repositories.profile,
      async saveCard(card) {
        await repositories.profile.saveCard(card);
        const path = options.keptFacePath();
        if (card.face.kind !== 'photo' || path === null || !isLocalUri(path) || path === uploadedFace) return;
        // a confirmed face Upload becomes the card photo on the server
        await uploadPicture(http, 'face', path, fetchImpl);
        uploadedFace = path;
      },
    },
  };
}
