import { readdirSync, readFileSync } from 'fs';
import { join } from 'path';

/** The engines are pure (backend follow-up 5): the Cread_API imports them, so they read no app state. */
describe('engine imports', () => {
  it('imports nothing from the app state, the data layer or the screens', () => {
    const dir = join(__dirname);
    const offending = readdirSync(dir)
      .filter((f) => f.endsWith('.ts') && !f.endsWith('.test.ts'))
      .flatMap((f) =>
        [...readFileSync(join(dir, f), 'utf8').matchAll(/from '([^']+)'/g)]
          .map((m) => m[1] ?? '')
          .filter((path) => /^(@\/(state|data|screens|query)\b|\.\.\/(state|data|screens|query)\b)/.test(path))
          .map((path) => `${f}: ${path}`)
      );
    expect(offending).toEqual([]);
  });
});
