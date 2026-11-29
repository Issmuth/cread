/** "Explore the demo" (launch task 3.6): signs in to the shared demo account and opens Today. */
import { useCallback } from 'react';

import { errorCopy, useCopy } from '@/copy';
import { useOpenWithClearedHistory } from '@/navigation';
import { useLogInMutation } from '@/query';

import { demoAccount } from './providers';
import { useSessionSubmit, type SubmitFailure } from './useSessionSubmit';

export interface DemoLogIn {
  /** Null on a build without the demo account. */
  readonly run: (() => void) | null;
  readonly error: string | undefined;
}

export function useDemoLogIn(): DemoLogIn {
  const t = useCopy();
  const logIn = useLogInMutation();
  const openCleared = useOpenWithClearedHistory();
  const demo = demoAccount();
  const describe = useCallback((f: SubmitFailure<'demo'>) => t(errorCopy(f.code, 'action')), [t]);
  const { submit, failure } = useSessionSubmit<'demo'>(describe);
  return {
    run: demo === null ? null : () => submit('demo', () => logIn.mutateAsync(demo), () => openCleared('today')),
    error: failure === null ? undefined : describe(failure),
  };
}
