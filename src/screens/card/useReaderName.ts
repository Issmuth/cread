/**
 * The Reader name field of the Card_Screen (22.1 to 22.5, 22.14, 26.8): the text, its Trimmed_Name,
 * the Name_Check for that exact name (made only from 3 characters) and the hint state. Names the
 * Repository_Layer refused with `conflict` on a save count as taken from then on (22.4).
 */
import { useCallback, useMemo, useState } from 'react';

import { nameLength, nameStatus, MIN_NAME_LENGTH, trimmedName, type NameCheck, type NameStatus } from '@/engines/onboardingSetup';
import { useNameCheck } from '@/query';

export interface ReaderName {
  readonly text: string;
  readonly trimmed: string;
  readonly status: NameStatus;
  readonly setText: (text: string) => void;
  /** "Try again" after a failed Name_Check (22.14). */
  readonly retry: () => void;
  /** Records a name the save refused as another member's (22.4). */
  readonly reject: (trimmed: string) => void;
}

/** @param initial the name the field opens with, once known. */
export function useReaderName(initial: string | undefined): ReaderName {
  const [typed, setTyped] = useState<string | null>(null);
  const [rejected, setRejected] = useState<ReadonlySet<string>>(() => new Set());
  const text = typed ?? initial ?? '';
  const trimmed = trimmedName(text);
  const long = nameLength(trimmed) >= MIN_NAME_LENGTH;
  const query = useNameCheck(trimmed, { enabled: long && initial !== undefined });

  const check = useMemo<NameCheck>(() => {
    if (query.data !== undefined) return { kind: 'answered', result: query.data };
    if (query.status === 'error' && query.fetchStatus !== 'fetching') return { kind: 'failed' };
    return { kind: 'pending' };
  }, [query.data, query.status, query.fetchStatus]);

  const reject = useCallback(
    (name: string) => setRejected((was) => new Set([...was, name.toLowerCase()])),
    [],
  );
  const { refetch } = query;
  const retry = useCallback(() => void refetch(), [refetch]);

  return { text, trimmed, status: nameStatus(trimmed, check, rejected), setText: setTyped, retry, reject };
}
