/// <reference types="node" />
/**
 * Vector_Art generator (Requirements 7.3).
 *
 * Extracts the Prototype's static SVG drawings and writes them as typed element trees to
 * src/components/vector/generated/art.ts, keeping every path, viewBox, gradient stop, fill and stroke
 * exactly as the source has it:
 * - `SKULL`, `BOOKEND` and `BAT` from design/spooky.js. These are template strings built from constants
 *   and the `f()` helper, so their source span is evaluated in an isolated `vm` context to get the exact
 *   markup the Prototype inserts.
 * - The night room arch's `svg.bats` and the two swap-slip signatures `svg.sig` from design/index.html.
 * - The binder's Ornaments `--orn-a|b|c` and the Spooky_Theme tools `--orn-na|nb|nc` (data-URL SVGs)
 *   from design/app.css.
 *
 * Attribute names become react-native-svg prop names (`stop-color` -> `stopColor`); values stay strings.
 * `class` is kept as `className` so the component can map the Prototype's CSS (colours, animation) to
 * the Theme_System. Gradient, filter and clip ids are kept as in the source; the component makes them
 * unique per instance as `spookyDress` does. The procedural drawings (cornerWeb, drape, spider, moon) are
 * not here: they are ported in src/engines/spookyArt/.
 *
 *   npm run art              write the file
 *   npm run art -- --check   exit 1 if the committed file differs from what the Prototype gives
 */
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import vm from 'node:vm';

const ROOT = path.resolve(import.meta.dirname, '..');
const DESIGN = path.resolve(ROOT, '..', 'design');
const OUT_DIR = path.join(ROOT, 'src', 'components', 'vector', 'generated');
const OUT = path.join(OUT_DIR, 'art.ts');
const CHECK = process.argv.includes('--check');

/** Root attributes that carry no drawing. */
const DROP = new Set(['xmlns', 'aria-hidden']);

interface Node {
  tag: string;
  className?: string;
  props: Record<string, string>;
  children?: Node[];
}
interface Art {
  viewBox: string;
  className?: string;
  props: Record<string, string>;
  children: Node[];
}

const camel = (name: string): string => name.replace(/-([a-z])/g, (_, c: string) => c.toUpperCase());

function parseAttrs(src: string): Record<string, string> {
  const out: Record<string, string> = {};
  for (const m of src.matchAll(/([\w:-]+)=(?:"([^"]*)"|'([^']*)')/g)) out[m[1]] = m[2] ?? m[3];
  return out;
}

function toNode(tag: string, raw: Record<string, string>): Node {
  const node: Node = { tag, props: {} };
  for (const [k, v] of Object.entries(raw)) {
    if (DROP.has(k)) continue;
    if (k === 'class') node.className = v;
    else node.props[camel(k)] = v;
  }
  return node;
}

/** Parses one `<svg>...</svg>` fragment into an Art tree. */
function parseSvg(markup: string, label: string): Art {
  const tagRe = /<(\/?)([a-zA-Z][\w:-]*)((?:\s+[\w:-]+=(?:"[^"]*"|'[^']*'))*)\s*(\/?)>/g;
  const stack: Node[] = [];
  let root: Node | undefined;
  let last = 0;
  for (const m of markup.matchAll(tagRe)) {
    const between = markup.slice(last, m.index);
    if (between.trim()) throw new Error(`${label}: unexpected text "${between.trim().slice(0, 40)}"`);
    last = m.index + m[0].length;
    const [, closing, tag, attrs, selfClosing] = m;
    if (closing) {
      const open = stack.pop();
      if (open?.tag !== tag) throw new Error(`${label}: </${tag}> does not close <${open?.tag}>`);
      continue;
    }
    const node = toNode(tag, parseAttrs(attrs));
    const parent = stack[stack.length - 1];
    if (parent) (parent.children ??= []).push(node);
    else if (root) throw new Error(`${label}: more than one root element`);
    else root = node;
    if (!selfClosing) stack.push(node);
  }
  if (markup.slice(last).trim()) throw new Error(`${label}: trailing text`);
  if (!root || root.tag !== 'svg' || stack.length) throw new Error(`${label}: not one closed <svg>`);
  const { viewBox, ...props } = root.props;
  if (!viewBox) throw new Error(`${label}: no viewBox`);
  return { viewBox, ...(root.className ? { className: root.className } : {}), props, children: root.children ?? [] };
}

/** SKULL, BOOKEND and BAT, evaluated from their source span in spooky.js. */
function spookyArt(js: string): Record<'skull' | 'bookend' | 'bat', string> {
  const helper = /^const f = .*;$/m.exec(js)?.[0];
  const start = js.indexOf('const SK_OUT');
  const batAt = js.indexOf('const BAT = ');
  const end = js.indexOf('\n', batAt);
  if (!helper || start < 0 || batAt < start || end < 0) throw new Error('spooky.js: art constants not found');
  const src = `${helper}\n${js.slice(start, end)}\n({ skull: SKULL, bookend: BOOKEND, bat: BAT })`;
  const result: unknown = vm.runInNewContext(src, {}, { timeout: 1000 });
  const r = result as Record<string, unknown>;
  for (const k of ['skull', 'bookend', 'bat']) if (typeof r[k] !== 'string') throw new Error(`spooky.js: ${k} is not a string`);
  return r as Record<'skull' | 'bookend' | 'bat', string>;
}

function htmlArt(html: string): Record<'roomBats' | 'sig' | 'sig2', string> {
  const bats = [...html.matchAll(/<svg class="bats"[\s\S]*?<\/svg>/g)].map((m) => m[0]);
  const sigs = [...html.matchAll(/<svg class="sig[^"]*"[\s\S]*?<\/svg>/g)].map((m) => m[0]);
  if (bats.length !== 1) throw new Error(`index.html: expected 1 svg.bats, found ${bats.length}`);
  if (sigs.length !== 2) throw new Error(`index.html: expected 2 svg.sig, found ${sigs.length}`);
  return { roomBats: bats[0], sig: sigs[0], sig2: sigs[1] };
}

const ORNAMENTS = ['a', 'b', 'c', 'na', 'nb', 'nc'] as const;

function ornaments(css: string): Record<string, string> {
  const out: Record<string, string> = {};
  for (const k of ORNAMENTS) {
    const m = new RegExp(`--orn-${k}:url\\("data:image/svg\\+xml,([^"]*)"\\)`).exec(css);
    if (!m) throw new Error(`app.css: --orn-${k} data URL not found`);
    out[`orn${k[0].toUpperCase()}${k.slice(1)}`] = decodeURIComponent(m[1]);
  }
  return out;
}

function emit(art: Record<string, Art>): string {
  const names = Object.keys(art);
  const tags = new Set<string>();
  const walk = (ns: Node[]): void => ns.forEach((n) => (tags.add(n.tag), n.children && walk(n.children)));
  Object.values(art).forEach((a) => walk(a.children));
  return [
    '// Generated by scripts/gen-art.ts from design/spooky.js, design/index.html and design/app.css.',
    '// Do not edit by hand; run `npm run art`.',
    '',
    '/** The SVG elements the Vector_Art uses. */',
    `export type ArtTag = ${[...tags].sort().map((t) => JSON.stringify(t)).join(' | ')};`,
    '',
    '/** One SVG element: react-native-svg prop names, values exactly as in the Prototype. */',
    'export interface ArtNode {',
    '  readonly tag: ArtTag;',
    '  /** The Prototype\'s `class`, for mapping its CSS to the Theme_System. */',
    '  readonly className?: string;',
    '  readonly props: Readonly<Record<string, string>>;',
    '  readonly children?: readonly ArtNode[];',
    '}',
    '',
    'export interface ArtData {',
    '  readonly viewBox: string;',
    '  readonly className?: string;',
    '  /** Root `<svg>` attributes other than viewBox (width, height, preserveAspectRatio). */',
    '  readonly props: Readonly<Record<string, string>>;',
    '  readonly children: readonly ArtNode[];',
    '}',
    '',
    `export type ArtName = ${names.map((n) => JSON.stringify(n)).join(' | ')};`,
    '',
    `export const ART: Readonly<Record<ArtName, ArtData>> = ${JSON.stringify(art, null, 2)};`,
    '',
  ].join('\n');
}

async function main(): Promise<void> {
  const [js, html, css] = await Promise.all(
    ['spooky.js', 'index.html', 'app.css'].map((f) => readFile(path.join(DESIGN, f), 'utf8')),
  );
  const sources: Record<string, string> = { ...spookyArt(js), ...htmlArt(html), ...ornaments(css) };
  const art: Record<string, Art> = {};
  for (const [name, markup] of Object.entries(sources)) art[name] = parseSvg(markup, name);
  const out = emit(art);
  if (CHECK) {
    const current = await readFile(OUT, 'utf8').catch(() => '');
    if (current !== out) {
      console.error(`${path.relative(ROOT, OUT)} is out of date; run \`npm run art\`.`);
      process.exit(1);
    }
    console.log('Art is up to date.');
    return;
  }
  await mkdir(OUT_DIR, { recursive: true });
  await writeFile(OUT, out);
  console.log(`Wrote ${Object.keys(art).length} drawings to ${path.relative(ROOT, OUT)}`);
}

await main();
