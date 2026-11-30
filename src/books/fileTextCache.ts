/**
 * The kept book texts on the phone (task 16.3): `book-texts/{bookId}/{hash}.json` under the document
 * directory, one version per book, so the system never clears them and a newer version replaces the old.
 */
import { Directory, File, Paths } from 'expo-file-system';

import type { BookId } from '../domain/bundledBook';
import type { BookTextCache } from './remote';

const ROOT = 'book-texts';

const folderOf = (id: BookId) => new Directory(Paths.document, ROOT, encodeURIComponent(id));

export function fileBookTextCache(): BookTextCache {
  return {
    async kept(id) {
      const dir = folderOf(id);
      if (!dir.exists) return null;
      const file = dir.list().find((f): f is File => f instanceof File && f.name.endsWith('.json'));
      if (file === undefined) return null;
      return { hash: file.name.slice(0, -'.json'.length), json: await file.text() };
    },
    async keep(id, hash, json) {
      const dir = folderOf(id);
      dir.create({ idempotent: true, intermediates: true });
      const target = new File(dir, `${hash}.json`);
      // written under a temporary name first, so a half-written file is never read as the book
      const partial = new File(dir, `${hash}.partial`);
      if (partial.exists) partial.delete();
      partial.create();
      await partial.write(json);
      if (target.exists) target.delete();
      await partial.move(target);
      for (const other of dir.list()) if (other instanceof File && other.name !== target.name) other.delete();
    },
  };
}
