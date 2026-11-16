/**
 * Props that hide a drawing from screen readers on iOS, Android and web (7.4, 72.1), as the
 * Prototype's `aria-hidden="true"` does: the reader announces only the enclosing control or text.
 */
export const HIDDEN_FROM_SCREEN_READERS = {
  accessible: false,
  accessibilityElementsHidden: true,
  importantForAccessibility: 'no-hide-descendants',
  'aria-hidden': true,
} as const;
