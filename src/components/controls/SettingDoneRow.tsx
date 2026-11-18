/**
 * `SettingDoneRow`: a `.set` row that is a Done_Control or Confirm_Control (Requirement 10): "Invite a
 * reader", "Leave the club", "Report {name}", "Block {name}". Its label turns into the confirm text
 * while Armed and the done text after, it takes the `[disabled]` look once done, and a failure shows
 * its line under the row (10.11).
 */
import { memo } from 'react';
import { View } from 'react-native';

import type { IconName } from '@/components/vector';

import { FieldHint } from './Field';
import { SettingRow, type SettingTone } from './SettingRow';
import { useDoneAction, type DoneActionOptions } from './useDoneAction';

interface SettingDoneRowExtras {
  readonly icon?: IconName;
  readonly tone?: SettingTone;
  readonly inSheet?: boolean;
  readonly divider?: boolean;
  readonly accessibilityLabel?: string;
  readonly testID?: string;
}

export type SettingDoneRowProps = DoneActionOptions & SettingDoneRowExtras;

export const SettingDoneRow = memo(function SettingDoneRow(props: SettingDoneRowProps) {
  const action = useDoneAction(props);
  return (
    <View>
      <SettingRow
        label={action.label}
        icon={props.icon}
        tone={props.tone}
        inSheet={props.inSheet}
        divider={props.divider}
        disabled={action.disabled}
        onPress={action.onPress}
        accessibilityLabel={props.accessibilityLabel}
        testID={props.testID}
      />
      {action.error !== undefined ? <FieldHint text={action.error} tone="bad" /> : null}
    </View>
  );
});
