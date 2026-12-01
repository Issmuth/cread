import { render, screen } from '@testing-library/react-native';

import { useThemeStore } from '@/state/theme';
import { ThemeProvider } from '@/theme/ThemeProvider';

import { HuntFound } from './HuntFound';

afterEach(() => useThemeStore.getState().reset());

const show = (found: number, onDone = jest.fn()) =>
  render(
    <ThemeProvider>
      <HuntFound celebration={{ key: 1, at: { x: 120, y: 300 }, found, total: 5 }} bottomInset={0} onDone={onDone} />
    </ThemeProvider>,
  );

describe('HuntFound', () => {
  it('cheers a find with the week count, and ends by itself', async () => {
    // the jest setup fakes only Date: the end timer is caught as it is set
    const timers = jest.spyOn(global, 'setTimeout');
    const onDone = jest.fn();
    await show(3, onDone);
    expect(screen.getByText('Line found!')).toBeTruthy();
    expect(screen.getByText('3 of 5 lines this week')).toBeTruthy();
    const end = timers.mock.calls.find(([fn]) => fn === onDone);
    expect(end?.[1]).toBeGreaterThan(2000);
    timers.mockRestore();
  });

  it("makes the week's last line the hunt's end", async () => {
    await show(5);
    expect(screen.getByText('Hunt complete!')).toBeTruthy();
    expect(screen.getByText('All 5 lines found this week')).toBeTruthy();
  });

  it('words it for the night', async () => {
    useThemeStore.getState().update({ name: 'spooky' });
    await show(2);
    expect(screen.getByText('Unearthed!')).toBeTruthy();
  });
});
