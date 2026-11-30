import { apiBookTextSource, hashOfTextUrl, loadRemoteBook, parseBookText, type BookTextCache, type BookTextSource } from './remote';

const text = (id: string, words = 'Once upon a time') =>
  JSON.stringify({ id, gutenbergId: 1, paragraphs: [words], headings: [{ level: 'chapter', title: 'I', offset: 0 }], canonicalOffsets: [0, words.length] });

function memoryCache(): BookTextCache & { files: Map<string, { hash: string; json: string }> } {
  const files = new Map<string, { hash: string; json: string }>();
  return { files, kept: async (id) => files.get(id) ?? null, keep: async (id, hash, json) => void files.set(id, { hash, json }) };
}

function source(hash: string | null, body: string, offline = false): BookTextSource & { downloads: number } {
  const s = {
    downloads: 0,
    current: async () => {
      if (offline) throw new Error('offline');
      return hash === null ? null : { hash, url: `https://cdn.example/books/emma/${hash}/text.json` };
    },
    download: async () => {
      s.downloads += 1;
      return body;
    },
  };
  return s;
}

describe('Book texts from the Cread_API (task 16.3, backend Requirements 11.3, 11.4)', () => {
  it('downloads a book the first time, then reads the kept copy while it is current', async () => {
    const cache = memoryCache();
    const src = source('h1', text('emma'));
    expect((await loadRemoteBook('emma', src, cache))?.paragraphs).toEqual(['Once upon a time']);
    expect(await loadRemoteBook('emma', src, cache)).not.toBeNull();
    expect(src.downloads).toBe(1);
    expect(cache.files.get('emma')?.hash).toBe('h1');
  });

  it('replaces the kept copy with a newer version, and reads the kept one offline', async () => {
    const cache = memoryCache();
    await loadRemoteBook('emma', source('h1', text('emma', 'old')), cache);
    expect((await loadRemoteBook('emma', source('h2', text('emma', 'new')), cache))?.paragraphs).toEqual(['new']);
    expect(cache.files.get('emma')?.hash).toBe('h2');
    expect((await loadRemoteBook('emma', source('h3', '', true), cache))?.paragraphs).toEqual(['new']);
  });

  it('keeps nothing malformed, and has nothing for a book without text', async () => {
    const cache = memoryCache();
    expect(await loadRemoteBook('emma', source('h1', '{"id":"emma"}'), cache)).toBeNull();
    expect(await loadRemoteBook('emma', source('h1', text('other')), cache)).toBeNull();
    expect(cache.files.size).toBe(0);
    expect(await loadRemoteBook('emma', source(null, ''), cache)).toBeNull();
    expect(await loadRemoteBook('emma', source('h1', '', true), cache)).toBeNull();
  });

  it('reads the version from the redirect, following it with HEAD', async () => {
    expect(hashOfTextUrl('https://cdn.example/books/emma/abc123/text.json')).toBe('abc123');
    const seen: string[] = [];
    const fetchImpl = (async (url: string, init?: RequestInit) => {
      seen.push(`${init?.method ?? 'GET'} ${url}`);
      if (url.endsWith('/books/nope/text')) return new Response('', { status: 404 });
      const res = new Response(init?.method === 'HEAD' ? null : text('emma'), { status: 200 });
      Object.defineProperty(res, 'url', { value: 'https://cdn.example/books/emma/abc123/text.json' });
      return res;
    }) as typeof fetch;
    const api = apiBookTextSource('https://api.example', fetchImpl);
    expect(await api.current('emma')).toEqual({ hash: 'abc123', url: 'https://cdn.example/books/emma/abc123/text.json' });
    expect(await api.current('nope')).toBeNull();
    expect(parseBookText('emma', await api.download('https://cdn.example/books/emma/abc123/text.json'))).not.toBeNull();
    expect(seen[0]).toBe('HEAD https://api.example/books/emma/text');
  });
});
