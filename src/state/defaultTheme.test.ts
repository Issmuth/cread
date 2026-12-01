/** The app itself opens in spooky mode; the rest of the suite starts by day (`jest.setup.ts`). */
describe('DEFAULT_THEME', () => {
  it('opens a fresh install in spooky mode', () => {
    const actual = jest.requireActual<typeof import('./defaultTheme')>('./defaultTheme');
    expect(actual.DEFAULT_THEME).toBe('spooky');
  });
});
