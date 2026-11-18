/**
 * Props that hide a drawing from screen readers on iOS, Android and web (7.4, 72.1), as the
 * Prototype's `aria-hidden="true"` does: the reader announces only the enclosing control or text.
 *
 * On the web `aria-hidden` alone does it; the native props would reach the DOM of an SVG as unknown
 * attributes (85.2).
 */
import { Platform } from 'react-native';

type HiddenProps = {
  readonly accessible?: false;
  readonly accessibilityElementsHidden?: true;
  readonly importantForAccessibility?: 'no-hide-descendants';
  readonly 'aria-hidden': true;
};

export const HIDDEN_FROM_SCREEN_READERS: HiddenProps =
  Platform.OS === 'web'
    ? { 'aria-hidden': true }
    : {
        accessible: false,
        accessibilityElementsHidden: true,
        importantForAccessibility: 'no-hide-descendants',
        'aria-hidden': true,
      };
