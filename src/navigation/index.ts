/** The Navigator's screen table, Back targets and tab wiring (Requirement 16). */
export { BACK_TARGET, backTargetOf, type BackScreenId } from './backTargets';
export {
  SCREEN_IDS,
  SCREENS,
  screenPath,
  TAB_ROOT,
  tabOf,
  type ScreenId,
  type ScreenPath,
  type ScreenPlace,
  type ScreenSpec,
  type TabScreenId,
} from './screens';
export { useTabSelect } from './useTabSelect';
