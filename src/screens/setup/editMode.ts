/**
 * Edit_Mode (Requirement 26): the Card_Screen, Goal_Screen and Reminder_Screen opened again from their
 * Settings_Screen rows (63.5) with the route param `?edit=1`. The screen then shows the edit wording
 * (`EDIT` and `setEdit()` in app.js:841-851), hides its step bar while keeping its space (26.5), and
 * returns to the Settings_Screen on Back and after a save (26.3).
 */
import { useLocalSearchParams } from 'expo-router';

import type { ScreenId } from '@/navigation';

/** The route params of Edit_Mode. */
export type EditModeParams = { edit?: string };

/** What a Settings_Screen row passes to `open('card' | 'goal' | 'reminder', EDIT_PARAMS)`. */
export const EDIT_PARAMS = { edit: '1' } as const;

/** Where Back and every save go in Edit_Mode (26.3). */
export const EDIT_RETURN: ScreenId = 'settings';

export function isEditMode(params: EditModeParams): boolean {
  return params.edit === EDIT_PARAMS.edit;
}

export function useEditMode(): boolean {
  return isEditMode(useLocalSearchParams<EditModeParams>());
}
