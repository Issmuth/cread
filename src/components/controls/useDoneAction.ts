/**
 * `useDoneAction`: drives one Done_Control or Confirm_Control through `doneStep` (Requirement 10).
 *
 * - A Done_Control runs `run` on the first press; a Confirm_Control arms on the first press, announces
 *   its confirm text (72.7) and runs on the second (10.2, 10.3).
 * - `run` returning nothing is an action without a Repository_Layer call: Done at once (10.1). A
 *   returned promise shows the confirmation text only once it resolves (10.7).
 * - Presses while the call is pending or after it succeeded are ignored, so one press makes at most
 *   one call (10.9). The guard reads a ref, so two presses before a re-render still make one call.
 * - A rejection returns the first label, enabled and un-Armed, with the Copy_Table error line,
 *   announced, until the next press or until the holder closes (10.8, 10.11).
 * - Armed and the error line reset when the screen loses focus or `open` turns false (10.4).
 */
import { useScreenFocused } from '@/components/frame/screenFocus';
import { useCallback, useEffect, useRef, useState } from 'react';
import { AccessibilityInfo } from 'react-native';

import { errorCopy, useCopy } from '@/copy';

import { DONE_IDLE, doneLabelOf, doneStep, errorCodeOf, type DoneEvent, type DoneState, type DoneStateKind } from './doneMachine';

interface DoneActionBase {
  /** The first label. */
  readonly label: string;
  /** The confirmation text shown in the Done_State (`data-done`). */
  readonly doneLabel: string;
  /** The action; return the Repository_Layer call's promise when it makes one. */
  readonly run: () => void | Promise<void>;
  /** The open state of the Bottom_Sheet holding the control; turning false resets Armed (10.4). */
  readonly open?: boolean;
  /** Words a failure the screen knows better than the Copy_Table's line for its code; undefined keeps that line. */
  readonly describeError?: (code: string) => string | undefined;
}

export type DoneOptions = DoneActionBase & { readonly confirm?: false; readonly confirmLabel?: undefined };
export type ConfirmOptions = DoneActionBase & {
  readonly confirm: true;
  /** The confirm text shown while Armed (`data-confirm`). */
  readonly confirmLabel: string;
};
export type DoneActionOptions = DoneOptions | ConfirmOptions;

export interface DoneAction {
  readonly state: DoneStateKind;
  readonly label: string;
  readonly onPress: () => void;
  /** The error line after a failed call (10.11). */
  readonly error: string | undefined;
  /** True in the Done_State: the control takes its `[disabled]` look and ignores presses. */
  readonly disabled: boolean;
  /** Back to Idle from Armed or Failed, for a holder that closes without unmounting the control. */
  readonly reset: () => void;
}

function isPromise(value: void | Promise<void>): value is Promise<void> {
  return typeof value === 'object' && value !== null && typeof value.then === 'function';
}

export function useDoneAction(options: DoneActionOptions): DoneAction {
  const { label, doneLabel, run, open = true, describeError } = options;
  const confirm = options.confirm === true;
  const confirmLabel = options.confirm === true ? options.confirmLabel : undefined;
  const t = useCopy();
  const shown = useScreenFocused() && open;

  const [state, setState] = useState<DoneState>(DONE_IDLE);
  const current = useRef<DoneState>(DONE_IDLE);
  const mounted = useRef(false);
  const latest = useRef({ run, confirm, confirmLabel, t, describeError });
  useEffect(() => {
    latest.current = { run, confirm, confirmLabel, t, describeError };
  }, [run, confirm, confirmLabel, t]);
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  const send = useCallback((event: DoneEvent): DoneState => {
    const next = doneStep(current.current, event);
    if (next !== current.current) {
      current.current = next;
      if (mounted.current) setState(next);
    }
    return next;
  }, []);

  const fail = useCallback(
    (reason: unknown) => {
      const after = send({ type: 'fail', code: errorCodeOf(reason) });
      if (after.kind === 'failed' && mounted.current) {
        const { t: tr, describeError: own } = latest.current;
        AccessibilityInfo.announceForAccessibility(own?.(after.code) ?? tr(errorCopy(after.code, 'action')));
      }
    },
    [send],
  );

  const onPress = useCallback(() => {
    const before = current.current;
    const next = send({ type: 'press', confirm: latest.current.confirm });
    if (next === before) return;
    if (next.kind === 'armed') {
      AccessibilityInfo.announceForAccessibility(latest.current.confirmLabel ?? '');
      return;
    }
    if (next.kind !== 'pending') return;
    let result: void | Promise<void>;
    try {
      result = latest.current.run();
    } catch (reason) {
      fail(reason);
      return;
    }
    if (!isPromise(result)) {
      send({ type: 'ok' });
      return;
    }
    result.then(() => send({ type: 'ok' }), fail);
  }, [send, fail]);

  const reset = useCallback(() => {
    send({ type: 'reset' });
  }, [send]);

  useEffect(() => {
    if (!shown) reset();
  }, [shown, reset]);

  return {
    state: state.kind,
    label: doneLabelOf(state, { label, doneLabel, confirmLabel }),
    onPress,
    error: state.kind === 'failed' ? (describeError?.(state.code) ?? t(errorCopy(state.code, 'action'))) : undefined,
    disabled: state.kind === 'done',
    reset,
  };
}
