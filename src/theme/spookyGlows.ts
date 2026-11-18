/**
 * The Spooky_Theme's answer glow on the Checkpoint_Screen (43.8). The token generator skips `:hover`
 * rules, so these are written out here, beside the generated tokens, with the rule they come from.
 * On a touch screen the glow shows while the answer is pressed.
 *
 *   .spooky .ans:hover:not(:disabled){box-shadow:inset 0 1px 0 rgba(255,255,255,.14),0 3px 0 #191715,
 *                                     0 0 18px rgba(170,230,200,.28)}
 *   .spooky .ans:hover:not(:disabled) kbd{color:#c9f2dc;text-shadow:0 0 8px rgba(170,230,200,.9)}
 */
import type { BoxShadowLayer } from './types';

export const ANSWER_GLOW = {
  shadow: [
    { offsetX: 0, offsetY: 1, blurRadius: 0, spreadDistance: 0, color: 'rgba(255,255,255,0.14)', inset: true },
    { offsetX: 0, offsetY: 3, blurRadius: 0, spreadDistance: 0, color: '#191715', inset: false },
    { offsetX: 0, offsetY: 0, blurRadius: 18, spreadDistance: 0, color: 'rgba(170,230,200,0.28)', inset: false },
  ] satisfies BoxShadowLayer[],
  kbdColour: '#c9f2dc',
  kbdTextShadow: { colour: 'rgba(170,230,200,0.9)', radius: 8 },
} as const;
