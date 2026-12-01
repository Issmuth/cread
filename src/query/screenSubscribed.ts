/**
 * Whether the screen a query is read on is in view (device review, 30 Nov: "That did not go through"
 * and "Something went wrong" while reading). Every screen in the navigation history stays mounted, so
 * each page turn's refetch reached about 30 queries of the screens under the Reader_Screen (Today,
 * Library, Club, Profile...), nearly 200 requests a minute at a brisk pace and over the Cread_API's
 * 300 a minute per reader when a Checkpoint was opened and left as well. A query on a screen out of
 * view now stops listening to the cache (`subscribed: false`): an invalidation marks it stale without
 * a request, and it reads again once its screen is shown.
 *
 * The focus is the navigator's own (`useIsFocused`, a context). A hook outside the route tree (a
 * component test, the root layout) has none and counts as in view. It is a deferred value, so leaving
 * a screen does not hold up the next one.
 */
import { useIsFocused } from 'expo-router';
import { useDeferredValue } from 'react';

/** The navigator's focus, or true outside the route tree, where `useIsFocused` throws. */
function useFocusOrTrue(): boolean {
  try {
    // the hook reads one context and calls no other hook, so the call order is the same either way
    return useIsFocused();
  } catch {
    return true;
  }
}

export function useQueryScreenInView(): boolean {
  return useDeferredValue(useFocusOrTrue());
}
