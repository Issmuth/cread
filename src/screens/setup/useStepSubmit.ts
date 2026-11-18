/**
 * The save buttons of the setup steps (17.4, 17.8): one press runs the action at most once, presses
 * while it is pending are ignored, and the next screen opens only after the action has succeeded.
 * An action may resolve `'stay'` to keep the screen open without a failure (24.10). A failure keeps
 * the screen as it was, records which control failed with the error code, and announces the line the
 * screen shows for it (`describe`, by default the error line of 10.11).
 */
import { useCallback, useEffect, useRef, useState } from 'react';
import { AccessibilityInfo } from 'react-native';

import { errorCopy, useCopy } from '@/copy';
import type { RepoErrorCode } from '@/domain/errors';
import { errorCodeOf } from '@/query';

export interface StepFailure<W extends string> {
  readonly where: W;
  readonly code: RepoErrorCode;
}

export type StepOutcome = 'next' | 'stay';

export interface StepSubmit<W extends string> {
  readonly submit: (where: W, action: () => Promise<StepOutcome>, next: () => void) => void;
  readonly failure: StepFailure<W> | null;
  /** The error line of 10.11 under `where`, while its last press failed. */
  readonly errorUnder: (where: W) => string | undefined;
  readonly clear: () => void;
}

export function useStepSubmit<W extends string>(
  describe?: (failure: StepFailure<W>) => string | null,
): StepSubmit<W> {
  const t = useCopy();
  const busy = useRef(false);
  const [failure, setFailure] = useState<StepFailure<W> | null>(null);
  const announce = useRef<(f: StepFailure<W>) => string | null>(() => null);
  useEffect(() => {
    announce.current = describe ?? ((f) => t(errorCopy(f.code, 'action')));
  }, [describe, t]);

  const submit = useCallback((where: W, action: () => Promise<StepOutcome>, next: () => void) => {
    if (busy.current) return;
    busy.current = true;
    setFailure(null);
    action().then(
      (outcome) => {
        busy.current = false;
        if (outcome === 'next') next();
      },
      (reason: unknown) => {
        busy.current = false;
        const failed: StepFailure<W> = { where, code: errorCodeOf(reason) };
        setFailure(failed);
        const line = announce.current(failed);
        if (line !== null) AccessibilityInfo.announceForAccessibility(line);
      },
    );
  }, []);

  const errorUnder = useCallback(
    (where: W) => (failure !== null && failure.where === where ? t(errorCopy(failure.code, 'action')) : undefined),
    [failure, t],
  );
  const clear = useCallback(() => setFailure(null), []);
  return { submit, failure, errorUnder, clear };
}
