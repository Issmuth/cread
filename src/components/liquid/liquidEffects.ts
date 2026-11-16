/**
 * The two RuntimeEffects of the Liquid_Renderer (70.1), compiled once per session on first use.
 *
 * RuntimeEffect compiles on native only: on the web every Liquid_Element keeps its plain
 * Spooky_Theme look, as `liquid.js` does without WebGL (85.2). A shader that fails to compile, or
 * declares a uniform the renderer does not fill (Skia would throw while drawing), gives `null`, and
 * its elements keep their plain look while the other shader still draws (70.11).
 */
import { Skia, type SkRuntimeEffect } from '@shopify/react-native-skia';
import { Platform } from 'react-native';

import { blankPicture } from '@/engines/liquidElement';
import { LIQUID_SKSL, type LiquidShaderName } from '@/engines/liquidShaders';

/** What went wrong, as `Liquid.state.errors` keeps it. */
export const liquidErrors: string[] = [];

const compiled = new Map<LiquidShaderName, SkRuntimeEffect | null>();

/** Compiles `source` and checks the renderer fills every uniform it declares. */
export function compileLiquidEffect(name: LiquidShaderName, source: string = LIQUID_SKSL[name]): SkRuntimeEffect | null {
  try {
    const effect = Skia.RuntimeEffect.Make(source);
    if (effect === null) {
      liquidErrors.push(`${name}: the shader did not compile`);
      return null;
    }
    const filled = blankPicture(name === 'wax' ? 'candle' : 'button').uniforms;
    for (let i = 0; i < effect.getUniformCount(); i++) {
      const uniform = effect.getUniformName(i);
      if (!(uniform in filled)) {
        liquidErrors.push(`${name}: no value for uniform ${uniform}`);
        return null;
      }
    }
    return effect;
  } catch (error) {
    liquidErrors.push(`${name}: ${error instanceof Error ? error.message : String(error)}`);
    return null;
  }
}

/** The compiled effect for a shader, or null on the web and when it failed. */
export function liquidEffect(name: LiquidShaderName): SkRuntimeEffect | null {
  if (Platform.OS === 'web') return null;
  if (!compiled.has(name)) compiled.set(name, compileLiquidEffect(name));
  return compiled.get(name) ?? null;
}
