import type { Repositories } from '../repositories';

import { isLocalUri, uploadPicture, withUploads } from './uploads';

/** A fake Client_Adapter extension and a fake fetch for the file and the PUT. */
function setup(putStatus = 200) {
  const calls: [string, unknown[]][] = [];
  const http = {
    extension: async (repo: 'uploads' | 'push', method: string, args: unknown[]) => {
      calls.push([`${repo}.${method}`, args]);
      if (method === 'requestUrl') return { ref: 'upload:uploads/r/1.png', url: 'https://r2.example/put', headers: { 'Content-Type': 'image/png' } };
      return { ref: args[0] };
    },
  };
  const puts: { url: string; headers: unknown; size: number }[] = [];
  const fetchImpl = (async (input: string, init?: RequestInit) => {
    if (init?.method === 'PUT') {
      puts.push({ url: input, headers: init.headers, size: (init.body as Blob).size });
      return new Response('', { status: putStatus });
    }
    return new Response(new Blob(['12345'], { type: '' }));
  }) as typeof fetch;
  return { calls, http, puts, fetchImpl };
}

describe('Uploads through pre-signed URLs (task 16.5, backend decision I64)', () => {
  it('requests a URL for the file’s type and size, PUTs it with the headers, and confirms it', async () => {
    const s = setup();
    expect(await uploadPicture(s.http, 'paperPhoto', 'file:///data/cover.png', s.fetchImpl)).toBe('upload:uploads/r/1.png');
    expect(s.calls).toEqual([
      ['uploads.requestUrl', ['paperPhoto', 'image/png', 5]],
      ['uploads.confirm', ['upload:uploads/r/1.png']],
    ]);
    expect(s.puts).toEqual([{ url: 'https://r2.example/put', headers: { 'Content-Type': 'image/png' }, size: 5 }]);
  });

  it('confirms nothing when the PUT fails', async () => {
    const s = setup(403);
    await expect(uploadPicture(s.http, 'face', 'file:///face.jpg', s.fetchImpl)).rejects.toMatchObject({ code: 'unavailable' });
    expect(s.calls.map((c) => c[0])).toEqual(['uploads.requestUrl']);
  });

  it('uploads a paper book’s phone picture first, and a photo face once per new Kept_Photo', async () => {
    const s = setup();
    const saved: unknown[] = [];
    const repos = {
      exchange: { addPaperBook: async (book: unknown) => (saved.push(book), book) },
      profile: { saveCard: async (card: unknown) => void saved.push(card) },
    } as unknown as Repositories;
    let kept: string | null = 'file:///kept/face-1.jpg';
    const wrapped = withUploads(repos, s.http, { keptFacePath: () => kept, fetch: s.fetchImpl });
    await wrapped.exchange.addPaperBook({ title: 'T', author: 'A', condition: 'Good', openToSwap: true, coverUri: 'file:///c.jpg' } as never);
    await wrapped.exchange.addPaperBook({ title: 'U', author: 'A', condition: 'Good', openToSwap: true, coverUri: 'https://cdn/x' } as never);
    expect(saved.map((b) => (b as { coverUri: string }).coverUri)).toEqual(['upload:uploads/r/1.png', 'https://cdn/x']);
    await wrapped.profile.saveCard({ name: 'Ada', face: { kind: 'photo' } });
    await wrapped.profile.saveCard({ name: 'Ada B', face: { kind: 'photo' } });
    await wrapped.profile.saveCard({ name: 'Ada', face: { kind: 'colour', colour: 'moss' } });
    kept = 'file:///kept/face-2.jpg';
    await wrapped.profile.saveCard({ name: 'Ada', face: { kind: 'photo' } });
    expect(s.calls.filter((c) => c[0] === 'uploads.requestUrl').map((c) => c[1][0])).toEqual(['paperPhoto', 'face', 'face']);
  });

  it('tells a phone picture from one already uploaded or bundled', () => {
    expect(isLocalUri('file:///x.jpg')).toBe(true);
    expect(isLocalUri('content://media/1')).toBe(true);
    expect(isLocalUri('upload:uploads/r/1.png')).toBe(false);
    expect(isLocalUri('https://cdn.example/x.jpg')).toBe(false);
  });
});
