/**
 * `DoneButton` and `ConfirmButton`: a `Button` driven by `useDoneAction` (Requirement 10).
 *
 * - The label follows the state: first label, confirm text while Armed, confirmation text when Done.
 * - In the Done_State the button takes its `[disabled]` look: `.btn[disabled]` or `.btn-sm[disabled]`
 *   (app.css:368, 294; 9.8) and ignores presses (9.9).
 * - After a failed call the Copy_Table error line shows directly under the button in the `bad` tone
 *   (10.11). The hook announces it, so the line is not a live region as well.
 */
import { memo } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import type { IconName } from '@/components/vector';

import { Button } from './Button';
import type { FullVariant, SmallVariant } from './buttonLook';
import { FieldHint } from './Field';
import { useDoneAction, type ConfirmOptions, type DoneActionOptions } from './useDoneAction';

export type DoneButtonLook =
  | { readonly size?: 'full'; readonly variant: FullVariant; readonly icon?: IconName; readonly twin?: boolean }
  | { readonly size: 'small'; readonly variant: SmallVariant; readonly icon?: never; readonly twin?: never };

interface DoneButtonExtras {
  /** Not available yet (`aria-disabled`). */
  readonly unavailable?: boolean;
  /** Called by a press while `unavailable` (still drawn and announced as unavailable), to say what is missing. */
  readonly onUnavailablePress?: () => void;
  readonly accessibilityLabel?: string;
  /** Applied to the box holding the button and its error line. */
  readonly style?: StyleProp<ViewStyle>;
  readonly testID?: string;
}

export type DoneButtonProps = DoneActionOptions & DoneButtonLook & DoneButtonExtras;
export type ConfirmButtonProps = Omit<ConfirmOptions, 'confirm'> & DoneButtonLook & DoneButtonExtras;

export const DoneButton = memo(function DoneButton(props: DoneButtonProps) {
  const action = useDoneAction(props);
  const common = {
    label: action.label,
    onPress: action.onPress,
    disabled: action.disabled,
    unavailable: props.unavailable,
    onUnavailablePress: props.onUnavailablePress,
    accessibilityLabel: props.accessibilityLabel,
    testID: props.testID,
  };
  return (
    <View style={[props.size === 'small' ? styles.small : styles.full, props.style]}>
      {props.size === 'small' ? (
        <Button {...common} size="small" variant={props.variant} />
      ) : (
        <Button {...common} variant={props.variant} icon={props.icon} twin={props.twin} />
      )}
      {action.error !== undefined ? <FieldHint text={action.error} tone="bad" /> : null}
    </View>
  );
});

export const ConfirmButton = memo(function ConfirmButton(props: ConfirmButtonProps) {
  return <DoneButton {...props} confirm />;
});

const styles = StyleSheet.create({
  // Keeps the layout of a bare `Button`: a full button fills the width (.btn { width: 100% }).
  full: { alignSelf: 'stretch' },
  small: {},
});
