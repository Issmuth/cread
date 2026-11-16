/**
 * `Art`: draws one generated Vector_Art drawing with react-native-svg (7.3, 7.4), path data, viewBox
 * and gradient stops as in the Prototype. Ids are unique per instance (React `useId`), class names
 * resolve through the active theme (artClasses.ts) and the drawing is hidden from screen readers.
 *
 * With a numeric `width` and no `height`, the height follows the viewBox aspect ratio, as
 * `.skull svg { width: 100%; height: auto }` does. With neither, the source `<svg>` width and height
 * apply, else the viewBox size.
 */
import { memo, useId, useMemo, type ComponentType, type ReactNode } from 'react';
import type { StyleProp, ViewStyle } from 'react-native';
import Svg, {
    Circle,
    ClipPath,
    Defs,
    Ellipse,
    FeGaussianBlur,
    Filter,
    G,
    LinearGradient,
    Path,
    RadialGradient,
    Rect,
    Stop,
    type NumberProp,
} from 'react-native-svg';

import { useTokens } from '@/theme/ThemeProvider';

import { artClassTable } from './artClasses';
import { classProps, idSuffix, numericProps, prepareArt, recolourProps, type PreparedArtNode } from './artTree';
import { ART, type ArtName, type ArtTag } from './generated/art';
import { HIDDEN_FROM_SCREEN_READERS } from './hidden';

type ArtElement = ComponentType<{ readonly [prop: string]: unknown; readonly children?: ReactNode }>;

/** The generated props are react-native-svg prop names with string or number values, which every element accepts. */
const ELEMENTS: Readonly<Record<ArtTag, ArtElement>> = {
  circle: Circle as unknown as ArtElement,
  clipPath: ClipPath as unknown as ArtElement,
  defs: Defs as unknown as ArtElement,
  ellipse: Ellipse as unknown as ArtElement,
  feGaussianBlur: FeGaussianBlur as unknown as ArtElement,
  filter: Filter as unknown as ArtElement,
  g: G as unknown as ArtElement,
  linearGradient: LinearGradient as unknown as ArtElement,
  path: Path as unknown as ArtElement,
  radialGradient: RadialGradient as unknown as ArtElement,
  rect: Rect as unknown as ArtElement,
  stop: Stop as unknown as ArtElement,
};

function renderNodes(nodes: readonly PreparedArtNode[]): ReactNode[] {
  return nodes.map(({ tag, key, props, children }) => {
    const Element = ELEMENTS[tag];
    return (
      <Element key={key} {...props}>
        {children.length > 0 ? renderNodes(children) : undefined}
      </Element>
    );
  });
}

/** `[width, height]` of the viewBox. */
function viewBoxSize(viewBox: string): [number, number] {
  const [, , w, h] = viewBox.trim().split(/[\s,]+/).map(Number);
  return [w, h];
}

export interface ArtProps {
  readonly name: ArtName;
  readonly width?: NumberProp;
  readonly height?: NumberProp;
  /** Replaces paint values exactly, e.g. an Ornament's gilt `#d9b46a` by the spine's title colour. */
  readonly recolour?: Readonly<Record<string, string>>;
  readonly style?: StyleProp<ViewStyle>;
  readonly testID?: string;
}

export const Art = memo(function Art({ name, width, height, recolour, style, testID }: ArtProps) {
  const data = ART[name];
  const tokens = useTokens();
  const suffix = idSuffix(useId());
  const table = useMemo(() => artClassTable(tokens), [tokens]);
  const tree = useMemo(
    () => renderNodes(prepareArt(data.children, suffix, table, recolour)),
    [data, suffix, table, recolour],
  );
  const rootPaint = useMemo(() => {
    const paint: Record<string, string> = { ...data.props };
    delete paint.width;
    delete paint.height;
    return numericProps({ ...recolourProps(paint, recolour), ...classProps(data.className, table) });
  }, [data, table, recolour]);

  const [vbWidth, vbHeight] = viewBoxSize(data.viewBox);
  const drawWidth = width ?? data.props.width ?? vbWidth;
  const drawHeight =
    height ??
    (typeof width === 'number' ? (width * vbHeight) / vbWidth : undefined) ??
    data.props.height ??
    vbHeight;

  return (
    <Svg
      {...HIDDEN_FROM_SCREEN_READERS}
      {...rootPaint}
      testID={testID}
      width={drawWidth}
      height={drawHeight}
      viewBox={data.viewBox}
      pointerEvents="none"
      style={style}
    >
      {tree}
    </Svg>
  );
});
