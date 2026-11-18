/**
 * `ShadowView` moves a view's blurred inset shadow layers onto a layer the GPU keeps (71.6) and
 * leaves every other shadow where it was.
 */
import { render, screen } from '@testing-library/react-native';
import { StyleSheet, type BoxShadowValue, type StyleProp, type ViewStyle } from 'react-native';

import { ShadowView } from './InsetShadow';

const HIDDEN = { includeHiddenElements: true } as const;

const flat = (style: StyleProp<ViewStyle>) => StyleSheet.flatten(style) ?? {};

const OUTER: BoxShadowValue = { offsetX: 0, offsetY: 4, blurRadius: 8, spreadDistance: 0, color: 'rgba(0,0,0,0.3)', inset: false };
const SHARP_INSET: BoxShadowValue = { offsetX: 0, offsetY: 1, blurRadius: 0, spreadDistance: 0, color: '#fff', inset: true };
const BLURRED_INSET: BoxShadowValue = { offsetX: 0, offsetY: 7, blurRadius: 12, spreadDistance: 0, color: 'rgba(0,0,0,0.6)', inset: true };

describe('ShadowView (71.6)', () => {
  test('without a blurred inset layer it is a plain view keeping its shadow', async () => {
    await render(<ShadowView testID="box" style={{ borderRadius: 10, boxShadow: [OUTER, SHARP_INSET] }} />);
    expect(flat(screen.getByTestId('box').props.style).boxShadow).toEqual([OUTER, SHARP_INSET]);
    expect(screen.queryByTestId('box-inset', HIDDEN)).toBeNull();
  });

  test('the inset layers move to a kept layer inside the border; the outer ones stay', async () => {
    await render(
      <ShadowView testID="box" style={{ borderRadius: 30, borderWidth: 6, boxShadow: [BLURRED_INSET, OUTER, SHARP_INSET] }} />,
    );
    expect(flat(screen.getByTestId('box').props.style).boxShadow).toEqual([OUTER]);
    const layer = screen.getByTestId('box-inset', HIDDEN);
    expect(layer.props.renderToHardwareTextureAndroid).toBe(true);
    expect(layer.props.pointerEvents).toBe('none');
    expect(flat(layer.props.style)).toMatchObject({
      position: 'absolute',
      boxShadow: [BLURRED_INSET, SHARP_INSET],
      borderTopLeftRadius: 24,
      borderTopRightRadius: 24,
      borderBottomRightRadius: 24,
      borderBottomLeftRadius: 24,
    });
  });

  test('each corner takes its own radius less the borders beside it', async () => {
    await render(
      <ShadowView
        testID="box"
        style={{ borderTopLeftRadius: 20, borderBottomRightRadius: 3, borderTopWidth: 4, borderLeftWidth: 2, boxShadow: [BLURRED_INSET] }}
      />,
    );
    expect(flat(screen.getByTestId('box-inset', HIDDEN).props.style)).toMatchObject({
      borderTopLeftRadius: 16,
      borderTopRightRadius: undefined,
      borderBottomRightRadius: 3,
      borderBottomLeftRadius: undefined,
    });
  });
});
