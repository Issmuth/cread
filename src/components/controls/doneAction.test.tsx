import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { AccessibilityInfo } from 'react-native';

import type { RepoError } from '@/domain/errors';
import { useAccessStore } from '@/state/access';
import { useThemeStore } from '@/state/theme';
import { ThemeProvider } from '@/theme/ThemeProvider';

import { ConfirmButton, DoneButton } from './DoneButton';
import { DONE_IDLE, doneLabelOf, doneStep, errorCodeOf, type DoneEvent, type DoneState } from './doneMachine';

// The screen's focus is the one navigation input of the hook; tests drive it directly, and a change
// re-renders the subscribers as the navigator's focus events do.
const mockFocus = {
  focused: true,
  listeners: new Set<() => void>(),
  get: () => mockFocus.focused,
  set: (focused: boolean) => {
    mockFocus.focused = focused;
    mockFocus.listeners.forEach((listener) => listener());
  },
  subscribe: (listener: () => void) => {
    mockFocus.listeners.add(listener);
    return () => {
      mockFocus.listeners.delete(listener);
    };
  },
};
// the screen's focus as its frame passes it down
jest.mock('@/components/frame/screenFocus', () => {
  const { useSyncExternalStore } = jest.requireActual<typeof import('react')>('react');
  return { useScreenFocused: () => useSyncExternalStore(mockFocus.subscribe, mockFocus.get) };
});

const PRESS: DoneEvent = { type: 'press', confirm: false };
const PRESS_CONFIRM: DoneEvent = { type: 'press', confirm: true };
const OK: DoneEvent = { type: 'ok' };
const FAIL: DoneEvent = { type: 'fail', code: 'unavailable' };
const RESET: DoneEvent = { type: 'reset' };

function run(events: readonly DoneEvent[], from: DoneState = DONE_IDLE): DoneState {
  return events.reduce(doneStep, from);
}

function deferred() {
  let resolve: () => void = () => {};
  let reject: (reason: unknown) => void = () => {};
  const promise = new Promise<void>((ok, no) => {
    resolve = ok;
    reject = no;
  });
  return { promise, resolve, reject };
}

const unavailable = (): RepoError => Object.assign(new Error('The library is closed'), { code: 'unavailable' as const });

const announce = () => jest.mocked(AccessibilityInfo.announceForAccessibility);

beforeEach(() => {
  mockFocus.focused = true;
  useThemeStore.getState().reset();
  useAccessStore.getState().reset();
  jest.spyOn(AccessibilityInfo, 'announceForAccessibility').mockImplementation(() => {});
});

afterEach(() => {
  jest.restoreAllMocks();
});

describe('doneStep (10.1 to 10.4, 10.8, 10.9)', () => {
  test('a Done_Control goes Idle, Pending, Done', () => {
    expect(run([PRESS])).toEqual({ kind: 'pending', armed: false });
    expect(run([PRESS, OK])).toEqual({ kind: 'done' });
  });

  test('a Confirm_Control arms first and keeps the confirm text while pending', () => {
    expect(run([PRESS_CONFIRM])).toEqual({ kind: 'armed' });
    expect(run([PRESS_CONFIRM, PRESS_CONFIRM])).toEqual({ kind: 'pending', armed: true });
    expect(run([PRESS_CONFIRM, PRESS_CONFIRM, OK])).toEqual({ kind: 'done' });
  });

  test('presses while pending or done change nothing', () => {
    const pending = run([PRESS]);
    expect(doneStep(pending, PRESS)).toBe(pending);
    const done = run([PRESS, OK]);
    expect(doneStep(done, PRESS)).toBe(done);
    expect(doneStep(done, PRESS_CONFIRM)).toBe(done);
  });

  test('a failure is un-Armed: the next press runs a Done_Control and re-arms a Confirm_Control', () => {
    expect(run([PRESS, FAIL])).toEqual({ kind: 'failed', code: 'unavailable' });
    expect(run([PRESS, FAIL, PRESS])).toEqual({ kind: 'pending', armed: false });
    expect(run([PRESS_CONFIRM, PRESS_CONFIRM, FAIL, PRESS_CONFIRM])).toEqual({ kind: 'armed' });
  });

  test('reset returns Armed and Failed to Idle and leaves Pending and Done alone', () => {
    expect(run([PRESS_CONFIRM, RESET])).toBe(DONE_IDLE);
    expect(run([PRESS, FAIL, RESET])).toBe(DONE_IDLE);
    const pending = run([PRESS]);
    expect(doneStep(pending, RESET)).toBe(pending);
    const done = run([PRESS, OK]);
    expect(doneStep(done, RESET)).toBe(done);
  });

  test('ok and fail outside Pending change nothing', () => {
    expect(doneStep(DONE_IDLE, OK)).toBe(DONE_IDLE);
    expect(doneStep(DONE_IDLE, FAIL)).toBe(DONE_IDLE);
    const armed = run([PRESS_CONFIRM]);
    expect(doneStep(armed, OK)).toBe(armed);
  });

  test('labels follow the state', () => {
    const labels = { label: 'Leave the club', doneLabel: 'You left Night Shift', confirmLabel: 'Tap again to leave Night Shift' };
    expect(doneLabelOf(DONE_IDLE, labels)).toBe('Leave the club');
    expect(doneLabelOf(run([PRESS_CONFIRM]), labels)).toBe('Tap again to leave Night Shift');
    expect(doneLabelOf(run([PRESS_CONFIRM, PRESS_CONFIRM]), labels)).toBe('Tap again to leave Night Shift');
    expect(doneLabelOf(run([PRESS]), labels)).toBe('Leave the club');
    expect(doneLabelOf(run([PRESS, OK]), labels)).toBe('You left Night Shift');
    expect(doneLabelOf(run([PRESS, FAIL]), labels)).toBe('Leave the club');
  });

  test('errorCodeOf keeps a RepoError code and counts anything else as unavailable', () => {
    expect(errorCodeOf(Object.assign(new Error('x'), { code: 'conflict' }))).toBe('conflict');
    expect(errorCodeOf(new Error('x'))).toBe('unavailable');
    expect(errorCodeOf({ code: 'teapot' })).toBe('unavailable');
    expect(errorCodeOf(undefined)).toBe('unavailable');
  });
});

describe('DoneButton (10.1, 10.7 to 10.9, 10.11)', () => {
  test('an action without a Repository_Layer call is Done at once', async () => {
    const action = jest.fn();
    await render(
      <ThemeProvider>
        <DoneButton variant="cream" label="Copy invite link" doneLabel="Invite link copied" run={action} />
      </ThemeProvider>,
    );
    await fireEvent.press(screen.getByRole('button', { name: 'Copy invite link' }));
    expect(action).toHaveBeenCalledTimes(1);
    expect(screen.getByRole('button', { name: 'Invite link copied' })).toBeDisabled();
  });

  test('a double press makes one call, and the confirmation text waits for success', async () => {
    const call = deferred();
    const action = jest.fn(() => call.promise);
    await render(
      <ThemeProvider>
        <DoneButton size="small" variant="coal" label="Ask to swap" doneLabel="Request sent" run={action} />
      </ThemeProvider>,
    );
    const button = screen.getByRole('button', { name: 'Ask to swap' });
    await fireEvent.press(button);
    await fireEvent.press(button);
    expect(action).toHaveBeenCalledTimes(1);
    expect(screen.getByRole('button', { name: 'Ask to swap' })).toBeEnabled();
    await act(async () => call.resolve());
    const done = screen.getByRole('button', { name: 'Request sent' });
    expect(done).toBeDisabled();
    await fireEvent.press(done);
    expect(action).toHaveBeenCalledTimes(1);
  });

  test('a failed call returns the first label, enabled, with an announced error line until the next press', async () => {
    const calls = [deferred(), deferred()];
    let made = 0;
    const action = jest.fn(() => calls[made++].promise);
    await render(
      <ThemeProvider>
        <DoneButton variant="coal" label="Add to my shelf" doneLabel="On your shelf" run={action} />
      </ThemeProvider>,
    );
    await fireEvent.press(screen.getByRole('button', { name: 'Add to my shelf' }));
    await act(async () => calls[0].reject(unavailable()));
    expect(screen.getByRole('button', { name: 'Add to my shelf' })).toBeEnabled();
    expect(screen.getByText('That did not go through.')).toBeOnTheScreen();
    expect(announce()).toHaveBeenCalledWith('That did not go through.');

    await fireEvent.press(screen.getByRole('button', { name: 'Add to my shelf' }));
    expect(action).toHaveBeenCalledTimes(2);
    expect(screen.queryByText('That did not go through.')).toBeNull();
    await act(async () => calls[1].resolve());
    expect(screen.getByRole('button', { name: 'On your shelf' })).toBeDisabled();
  });

  test("a screen words the failures it knows itself, and leaves the rest to the Copy_Table's line", async () => {
    const calls = [deferred(), deferred()];
    let made = 0;
    const conflict = (): RepoError => Object.assign(new Error('locked'), { code: 'conflict' as const });
    const describeError = (code: string) => (code === 'conflict' ? 'This is the shared demo account.' : undefined);
    await render(
      <ThemeProvider>
        <DoneButton variant="coal" label="Save changes" doneLabel="Saved" run={() => calls[made++].promise} describeError={describeError} />
      </ThemeProvider>,
    );
    await fireEvent.press(screen.getByRole('button', { name: 'Save changes' }));
    await act(async () => calls[0].reject(conflict()));
    expect(screen.getByText('This is the shared demo account.')).toBeOnTheScreen();
    expect(announce()).toHaveBeenCalledWith('This is the shared demo account.');
    await fireEvent.press(screen.getByRole('button', { name: 'Save changes' }));
    await act(async () => calls[1].reject(unavailable()));
    expect(screen.getByText('That did not go through.')).toBeOnTheScreen();
  });
});

describe('ConfirmButton (10.2 to 10.4, 10.10, 72.7)', () => {
  function Block({ open, action }: { open: boolean; action: () => Promise<void> }) {
    return (
      <ThemeProvider>
        <DoneButton variant="ghost" label="Report Mara" doneLabel="Reported. A person reads every report" run={jest.fn()} />
        <ConfirmButton
          variant="bad"
          open={open}
          label="Block Mara"
          confirmLabel="Tap again to block Mara"
          doneLabel="Blocked. Undo it in Settings, under Account"
          run={action}
        />
      </ThemeProvider>
    );
  }

  test('the first press arms and announces, other controls keep it Armed, the second press runs', async () => {
    const action = jest.fn(async () => {});
    await render(<Block open action={action} />);
    await fireEvent.press(screen.getByRole('button', { name: 'Block Mara' }));
    expect(action).not.toHaveBeenCalled();
    expect(announce()).toHaveBeenCalledWith('Tap again to block Mara');

    await fireEvent.press(screen.getByRole('button', { name: 'Report Mara' }));
    const armed = screen.getByRole('button', { name: 'Tap again to block Mara' });
    expect(armed).toBeEnabled();

    await fireEvent.press(armed);
    expect(action).toHaveBeenCalledTimes(1);
    expect(await screen.findByRole('button', { name: 'Blocked. Undo it in Settings, under Account' })).toBeDisabled();
  });

  test('closing its Bottom_Sheet returns it to the first label, un-Armed', async () => {
    const action = jest.fn(async () => {});
    const { rerender } = await render(<Block open action={action} />);
    await fireEvent.press(screen.getByRole('button', { name: 'Block Mara' }));
    expect(screen.getByRole('button', { name: 'Tap again to block Mara' })).toBeOnTheScreen();
    await rerender(<Block open={false} action={action} />);
    await rerender(<Block open action={action} />);
    await fireEvent.press(screen.getByRole('button', { name: 'Block Mara' }));
    expect(action).not.toHaveBeenCalled();
    expect(screen.getByRole('button', { name: 'Tap again to block Mara' })).toBeOnTheScreen();
  });

  test('its screen losing focus returns it to the first label', async () => {
    const action = jest.fn(async () => {});
    await render(<Block open action={action} />);
    await fireEvent.press(screen.getByRole('button', { name: 'Block Mara' }));
    await act(async () => mockFocus.set(false));
    expect(screen.getByRole('button', { name: 'Block Mara' })).toBeOnTheScreen();
    await act(async () => mockFocus.set(true));
    expect(screen.getByRole('button', { name: 'Block Mara' })).toBeOnTheScreen();
    expect(action).not.toHaveBeenCalled();
  });
});
