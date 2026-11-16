/** The Navigator's screen table, Back targets, history and tab wiring (Requirement 16). */
export {
    ANDROID_FALLBACK,
    BACK_TARGET,
    backAction,
    backTargetOf,
    type BackAction,
    type BackScreenId
} from './backTargets';
export {
    findSameSubject,
    navigationHistory,
    POSITION_PARAMS,
    positionChanged,
    screenOfRouteName,
    subjectOf,
    type HistoryEntry,
    type NavRoute,
    type NavState,
    type ScreenParams
} from './history';
export { firstScreen, lapsedDue, SPLASH_CAP_MS, splashMayHide, splashTimeLeft, type LaunchSession } from './launch';
export {
    currentHistory,
    currentScreen,
    goBackFrom,
    hrefOf,
    openScreen,
    openWithClearedHistory,
    useBack,
    useOpen,
    useOpenWithClearedHistory,
    useRootNavigation,
    type RootNavigation
} from './navigator';
export { parseReaderParams, READER_POSITION_PARAMS, readerParams, type ReaderTarget } from './readerParams';
export {
    SCREEN_IDS, screenPath, SCREENS, TAB_ROOT,
    tabOf,
    type ScreenId,
    type ScreenPath,
    type ScreenPlace,
    type ScreenSpec,
    type TabScreenId
} from './screens';
export { useTabSelect } from './useTabSelect';

