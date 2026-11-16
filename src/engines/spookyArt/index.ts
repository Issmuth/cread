// The spooky art generators of design/spooky.js, ported to pure TypeScript (Requirements 7.6, 66.3, 66.4).
// They return plain data (SVG path strings and typed shapes) for React Native Skia (webs) and react-native-svg
// (spiders, moon) to draw.
export { cornerWeb, drape, webPoint, type CornerWeb, type Drape } from './webs';
export {
  spider,
  SPIDER_KINDS,
  type SpiderArt,
  type SpiderKind,
  type SpiderLeg,
  type SpiderMark,
  type SpiderMarkShape,
} from './spider';
export { moon, type MoonArt, type MoonCrater } from './moon';
export type { GradientStop, Point, RadialGradientArt, SvgCircle, SvgEllipse } from './num';
