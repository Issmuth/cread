/**
 * The navigators' own background: none. Each screen paints its paper (`CreadScreen`), and behind
 * every screen lies the root view, which the Theme_System keeps the theme's paper (2.5, 2.9).
 */
export const NAVIGATOR_BACKGROUND = { backgroundColor: 'transparent' } as const;
