/**
 * The shaders compile as SkSL (CanvasKit's compiler, loaded by jest/environment.js) and the renderer
 * fills every uniform they declare with the right number of floats (70.1, 70.11, 70.12).
 */
import { Skia } from '@shopify/react-native-skia';

import { createLiquidItem, drawItem, measureItem, type LiquidUniforms } from '@/engines/liquidElement';
import { LIQUID_SKSL } from '@/engines/liquidShaders';

import { compileLiquidEffect, liquidEffect, liquidErrors } from './liquidEffects';

function floats(uniforms: LiquidUniforms, names: string[]): number {
  return names.reduce((n, name) => {
    const v = uniforms[name];
    return n + (typeof v === 'number' ? 1 : v.length);
  }, 0);
}

function uniformNames(name: 'blood' | 'wax'): string[] {
  const effect = compileLiquidEffect(name);
  if (effect === null) throw new Error(liquidErrors.join('\n'));
  const names: string[] = [];
  for (let i = 0; i < effect.getUniformCount(); i++) names.push(effect.getUniformName(i));
  return names;
}

describe('Liquid shaders (70.1)', () => {
  test('both end in the Skia wrapper of liquid.js', () => {
    expect(LIQUID_SKSL.blood.endsWith('half4 main(vec2 xy){return liquid(xy/uScale);}')).toBe(true);
    expect(LIQUID_SKSL.wax.endsWith('half4 main(vec2 xy){return liquid(xy/uScale);}')).toBe(true);
  });

  test('the blood shader compiles, and a button and a bar fill each of its uniforms', () => {
    const effect = compileLiquidEffect('blood');
    expect(effect).not.toBeNull();
    const names = uniformNames('blood');
    expect(names).toEqual(expect.arrayContaining(['uRes', 'uScale', 'uTime', 'uBody', 'uD', 'uDb', 'uP']));
    for (const kind of ['button', 'small', 'bar', 'groove'] as const) {
      const it = createLiquidItem(kind, 0);
      measureItem(it, { width: 200, height: 40, wax: 40, radius: 16, rev: 1 });
      const pic = drawItem(it, 2, 1, 3);
      expect(floats(pic.uniforms, names)).toBe(effect?.getUniformFloatCount());
    }
  });

  test('the wax shader compiles, and a candle fills each of its uniforms', () => {
    const effect = compileLiquidEffect('wax');
    expect(effect).not.toBeNull();
    const names = uniformNames('wax');
    expect(names).toEqual(expect.arrayContaining(['uBody', 'uFlick', 'uPool', 'uR', 'uRs', 'uF']));
    const it = createLiquidItem('candle', 0);
    measureItem(it, { width: 40, height: 90, wax: 54, radius: 0, rev: 1 });
    const pic = drawItem(it, 2, 1, 3);
    expect(floats(pic.uniforms, names)).toBe(effect?.getUniformFloatCount());
    // the shader takes the values as Skia builds them
    expect(() => effect?.makeShader(names.flatMap((n) => {
      const v = pic.uniforms[n];
      return typeof v === 'number' ? [v] : [...v];
    }))).not.toThrow();
  });

  test('a shader that does not compile gives null and is logged; the compiled ones are kept', () => {
    const errors = liquidErrors.length;
    expect(compileLiquidEffect('blood', 'half4 main(vec2 xy){ return nope; }')).toBeNull();
    expect(liquidErrors.length).toBe(errors + 1);
    expect(liquidEffect('wax')).toBe(liquidEffect('wax'));
    expect(liquidEffect('wax')).not.toBeNull();
    expect(Skia.RuntimeEffect.Make(LIQUID_SKSL.blood)).not.toBeNull();
  });
});
