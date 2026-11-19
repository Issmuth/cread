/**
 * Whether new screen frames arrive in stages (`useArrival`). On in the app; the Test_Suite turns it
 * off, so a frame draws its contents and decorations in its first render there. Kept apart from
 * `useArrival` so the test setup can reach it without loading the animation runtime.
 */
let staged = true;

export function stagedArrival(): boolean {
  return staged;
}

export function setStagedArrival(on: boolean): void {
  staged = on;
}
