/**
 * The pixel size of a bundled image. Native builds look it up with `Image.resolveAssetSource`; the
 * web build has no such function, and there a bundled image is already `{ uri, width, height }`
 * (85.1).
 */
import { Image, type ImageSourcePropType } from 'react-native';

type Sized = { readonly width?: number; readonly height?: number } | null | undefined;

/** Width and height in pixels, or `undefined` while they are not known. */
export function bundledImageSize(source: ImageSourcePropType): { width: number; height: number } | undefined {
  const resolve = (Image as { resolveAssetSource?: (s: ImageSourcePropType) => Sized }).resolveAssetSource;
  const asset: Sized = resolve !== undefined ? resolve(source) : typeof source === 'object' && !Array.isArray(source) ? (source as Sized) : undefined;
  const width = asset?.width ?? 0;
  const height = asset?.height ?? 0;
  return width > 0 && height > 0 ? { width, height } : undefined;
}
