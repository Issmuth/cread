/**
 * Prepares a generated Vector_Art tree for drawing (7.3). Pure: no React or React Native import.
 *
 * - Every `id` and every `url(#id)` reference gets a per-instance suffix, so two drawings on one
 *   screen never share a gradient, clip path or filter, as `spookyDress` in `spooky.js` rewrites the
 *   ids of each skull and bookend it adds.
 * - A node's Prototype `class` is resolved to presentation props through a class table built from
 *   the Theme_System (see artClasses.ts). CSS rules beat presentation attributes, so the class props
 *   are spread last.
 * - `pathLength` is dropped: react-native-svg passes it to the DOM on web only and ignores it on iOS
 *   and Android, so a dash pattern relative to it (`.sig path { stroke-dasharray: 1 }`) cannot be
 *   drawn natively. Statically that pattern is a solid stroke, which is what an unstyled path draws.
 */
import type { ArtNode, ArtTag } from './generated/art';

/** SVG presentation props, react-native-svg names, as strings. */
export type ArtPresentation = Readonly<Record<string, string>>;

/** Presentation props per Prototype class name. */
export type ArtClassTable = Readonly<Record<string, ArtPresentation>>;

export interface PreparedArtNode {
  readonly tag: ArtTag;
  readonly key: string;
  readonly props: Readonly<Record<string, string | number>>;
  readonly children: readonly PreparedArtNode[];
}

/** A whole-number-or-decimal SVG number, including the leading-dot form `.34`. */
const SVG_NUMBER = /^[+-]?(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?$/;

/**
 * Bare SVG numbers as JS numbers. react-native-svg reads a gradient stop `offset` string with a
 * pattern that needs a leading digit, so the Prototype's `offset=".34"` would draw at 0; the number
 * 0.34 is the same value in a form every prop accepts.
 */
export function numericProps(props: Readonly<Record<string, string>>): Record<string, string | number> {
  const out: Record<string, string | number> = {};
  for (const [name, value] of Object.entries(props)) {
    out[name] = name !== 'id' && SVG_NUMBER.test(value) ? Number(value) : value;
  }
  return out;
}

/** Props react-native-svg does not draw on native platforms. */
const UNSUPPORTED_PROPS: ReadonlySet<string> = new Set(['pathLength']);

const URL_REF = /url\(#([^)]+)\)/g;

/** Makes a React `useId()` value safe inside an SVG id and a `url(#...)` reference. */
export function idSuffix(reactId: string): string {
  return reactId.replace(/[^A-Za-z0-9_-]/g, '');
}

/** Presentation props of a space-separated class list, later classes winning. */
export function classProps(className: string | undefined, table: ArtClassTable): ArtPresentation {
  if (className === undefined) return {};
  const out: Record<string, string> = {};
  for (const name of className.split(/\s+/)) Object.assign(out, table[name]);
  return out;
}

/** The node's own props with ids suffixed, references rewritten and unsupported props removed. */
export function scopeProps(props: Readonly<Record<string, string>>, suffix: string): Record<string, string> {
  const out: Record<string, string> = {};
  for (const [name, value] of Object.entries(props)) {
    if (UNSUPPORTED_PROPS.has(name)) continue;
    if (name === 'id') out[name] = `${value}-${suffix}`;
    else out[name] = value.replace(URL_REF, (_, id: string) => `url(#${id}-${suffix})`);
  }
  return out;
}

/**
 * Replaces whole prop values found in `recolour`, as `tint()` in `app.js` swaps each Ornament's gilt
 * `#d9b46a` for the spine's title colour.
 */
export function recolourProps(
  props: Readonly<Record<string, string>>,
  recolour: Readonly<Record<string, string>> | undefined,
): Record<string, string> {
  const out: Record<string, string> = {};
  for (const [name, value] of Object.entries(props)) out[name] = recolour?.[value] ?? value;
  return out;
}

export function prepareArt(
  nodes: readonly ArtNode[],
  suffix: string,
  table: ArtClassTable,
  recolour?: Readonly<Record<string, string>>,
  path = '',
): PreparedArtNode[] {
  return nodes.map((node, i) => {
    const key = `${path}${i}`;
    return {
      tag: node.tag,
      key,
      props: numericProps({
        ...recolourProps(scopeProps(node.props, suffix), recolour),
        ...classProps(node.className, table),
      }),
      children: prepareArt(node.children ?? [], suffix, table, recolour, `${key}.`),
    };
  });
}
