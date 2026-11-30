import { ART, type ArtName } from './art';
import { ICON_COUNT, ICONS, type IconName } from './icons';

describe('Icon_Set data (Requirements 7.1, 7.7)', () => {
  it('has the 46 symbols of the Prototype sheet', () => {
    expect(Object.keys(ICONS)).toHaveLength(46);
    expect(ICON_COUNT).toBe(46);
  });

  it('keeps known names, without the i- prefix, on the 256 x 256 viewBox', () => {
    const names: IconName[] = ['arrow-down', 'caret-left', 'skull', 'x'];
    for (const name of names) {
      expect(ICONS[name].viewBox).toBe('0 0 256 256');
      expect(ICONS[name].paths.length).toBeGreaterThan(0);
    }
    expect(ICONS['arrow-down'].paths[0]).toMatch(/^M205\.66,149\.66l-72,72/);
    expect('caret-up' in ICONS).toBe(false);
  });
});

describe('Vector_Art data (Requirement 7.3)', () => {
  it('has every drawing of 7.3 with its source viewBox', () => {
    const viewBoxes: Record<ArtName, string> = {
      skull: '0 0 380 472',
      bookend: '0 0 68 300',
      bat: '-40 -22 80 40',
      roomBats: '0 0 160 196',
      sig: '0 0 56 20',
      sig2: '0 0 56 20',
      ornA: '0 0 12 12',
      ornB: '0 0 12 12',
      ornC: '0 0 12 12',
      ornNa: '0 0 12 12',
      ornNb: '0 0 12 12',
      ornNc: '0 0 12 12',
    };
    for (const [name, viewBox] of Object.entries(viewBoxes)) {
      expect(ART[name as ArtName].viewBox).toBe(viewBox);
    }
  });

  it('keeps fills and class names as in the source', () => {
    const ornB = ART.ornB;
    expect(ornB.props.fill).toBe('#d9b46a');
    expect(ornB.children.at(-1)?.props.fill).toBe('#3a2a12');
    expect(ART.bat.children.map((c) => c.className)).toEqual(['wing l', 'wing r', undefined]);
  });
});
