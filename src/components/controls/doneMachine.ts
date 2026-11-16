/**
 * The Done_Control / Confirm_Control state machine (Requirement 10; design.md "Done/Confirm state
 * machine"). Pure: no React or React Native import.
 *
 * Ported from design/app.js:242-246 (`[data-done]`, `data-confirm`, `b.armed`), extended with the
 * Repository_Layer call the Prototype does not make:
 *
 * - Idle    + press  -> Armed (Confirm_Control, 10.2) or Pending (Done_Control, 10.1)
 * - Armed   + press  -> Pending, keeping the confirm text (10.3, 10.9)
 * - Pending + ok     -> Done (10.7); + fail -> Failed (10.8)
 * - Failed  + press  -> as Idle: the control is back to its first label, enabled and un-Armed (10.8)
 * - Pending / Done + press -> ignored (10.9, Done_State)
 * - reset (its screen or Bottom_Sheet closes or hides) -> Armed and Failed go back to Idle (10.4, 10.11)
 */
import { REPO_ERROR_CODES, type RepoErrorCode } from '@/domain/errors';

export type DoneState =
  | { readonly kind: 'idle' }
  | { readonly kind: 'armed' }
  /** `armed`: the press came from the Armed state, so the confirm text stays up (10.9). */
  | { readonly kind: 'pending'; readonly armed: boolean }
  | { readonly kind: 'done' }
  | { readonly kind: 'failed'; readonly code: RepoErrorCode };

export type DoneStateKind = DoneState['kind'];

export type DoneEvent =
  /** `confirm`: the control is a Confirm_Control (`data-confirm`). */
  | { readonly type: 'press'; readonly confirm: boolean }
  | { readonly type: 'ok' }
  | { readonly type: 'fail'; readonly code: RepoErrorCode }
  | { readonly type: 'reset' };

export const DONE_IDLE: DoneState = { kind: 'idle' };
const ARMED: DoneState = { kind: 'armed' };
const DONE: DoneState = { kind: 'done' };

/** The next state. Returns `state` itself when the event changes nothing. */
export function doneStep(state: DoneState, event: DoneEvent): DoneState {
  switch (event.type) {
    case 'press':
      switch (state.kind) {
        case 'idle':
        case 'failed':
          return event.confirm ? ARMED : { kind: 'pending', armed: false };
        case 'armed':
          return { kind: 'pending', armed: true };
        case 'pending':
        case 'done':
          return state;
      }
      break;
    case 'ok':
      return state.kind === 'pending' ? DONE : state;
    case 'fail':
      return state.kind === 'pending' ? { kind: 'failed', code: event.code } : state;
    case 'reset':
      return state.kind === 'armed' || state.kind === 'failed' ? DONE_IDLE : state;
  }
  return state;
}

export interface DoneLabels {
  /** The first label. */
  readonly label: string;
  /** The confirmation text (`data-done`). */
  readonly doneLabel: string;
  /** The confirm text of a Confirm_Control (`data-confirm`). */
  readonly confirmLabel?: string;
}

/** The text the control shows in `state`. */
export function doneLabelOf(state: DoneState, labels: DoneLabels): string {
  switch (state.kind) {
    case 'armed':
      return labels.confirmLabel ?? labels.label;
    case 'pending':
      return state.armed ? (labels.confirmLabel ?? labels.label) : labels.label;
    case 'done':
      return labels.doneLabel;
    case 'idle':
    case 'failed':
      return labels.label;
  }
}

/** The Repository_Layer code of a rejection; anything that is not a `RepoError` counts as `unavailable`. */
export function errorCodeOf(reason: unknown): RepoErrorCode {
  if (typeof reason === 'object' && reason !== null && 'code' in reason) {
    const code = (reason as { code: unknown }).code;
    const known = REPO_ERROR_CODES.find((c) => c === code);
    if (known !== undefined) return known;
  }
  return 'unavailable';
}
