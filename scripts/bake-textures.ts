/// <reference types="node" />
/**
 * Texture_Baker (Requirements 8.1, 8.2, 8.3, 8.4, 8.8, 8.9, 8.10).
 *
 * Renders the Prototype's SVG noise textures and its lit wax seals in headless Chrome, the browser the
 * Prototype was tuned in, and writes them as PNGs:
 *
 *   assets/textures/  12 tiles: grain, grain-soft, wood, flow at @2x and @3x; tex, plaster,
 *                     fog-floor and fog-stage at 1x
 *   assets/seals/     1,152 lit seals: <emblem>-<tone>-<variant>[-sm]@<scale>x.png
 *
 *   npm run textures               bake everything, verify it, then install it
 *   npm run textures -- --verify   check the committed files against a fresh render, write nothing
 *
 * Every value comes from the Prototype's files (read-only): the texture data URLs from design/app.css
 * and design/spooky.css, the fog masks from the spooky.css fog rules, the seal CSS from app.css, the
 * 24 seal emblems and their icons from the Seals_Screen of design/index.html, and the wax lighting
 * filter (`WAX`, `waxFilter` and its variant loop) from design/app.js.
 *
 * Rendering: each texture is drawn as the Prototype draws it (a CSS background of its CSS tile size,
 * with its fog mask) at deviceScaleFactor = scale and captured at exactly tile size x scale device
 * pixels, so Chrome rasterises the SVG at the output resolution with no resampling. Each seal is a
 * `.seal.lit` element with its `--wax` filter, captured over the filter region (170 % of the seal,
 * centred), extended to whole device pixels on each side so the seal stays centred on whole pixels.
 *
 * Checks, run on every bake before anything is installed and on their own with --verify:
 * - size: every PNG has the expected pixel size;
 * - tolerance (8.2): no premultiplied RGBA channel differs by more than 3 from an independent Chrome
 *   render (textures drawn as <img> elements, seals laid out at other page positions);
 * - seams (8.3): for each texture, the last-to-first column difference is at most the largest
 *   neighbouring-column difference inside the image and at most 1.5 times their mean; the same for
 *   rows except on the two fog images, and wood rows only against the largest difference (see TEXTURES).
 *
 * Chrome runs with software raster and 4096 px raster tiles, so a render does not depend on where the
 * element sits on the page (see launchBrowser).
 *
 * Failure (8.10): the baker exits with status 1 and a `BakeError[<code>]` message naming what failed
 * (for example a missing texture definition). It renders into a temporary folder and replaces
 * assets/textures and assets/seals only after every check has passed, so a failed run leaves the
 * committed files unchanged.
 *
 * Needs Google Chrome (found through Puppeteer's `chrome` channel, or set CHROME_PATH). No network.
 */
import { cp, mkdir, mkdtemp, readFile, rename, rm, stat, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { inflateSync } from 'node:zlib';
import puppeteer, { type Browser, type CDPSession, type Page } from 'puppeteer-core';

// ---- Paths and settings ---------------------------------------------------------------------
const ROOT = path.resolve(import.meta.dirname, '..');
/** The Prototype folder; CREAD_DESIGN_DIR points the baker at a copy (used to test 8.10). */
const DESIGN = path.resolve(process.env.CREAD_DESIGN_DIR ?? path.join(ROOT, '..', 'design'));
const ASSETS = path.join(ROOT, 'assets');
const TEXTURE_DIR = 'textures';
const SEAL_DIR = 'seals';
const VERIFY_ONLY = process.argv.includes('--verify');
/** Largest allowed premultiplied channel difference on a 0-255 scale (8.2). */
const TOLERANCE = 3;
/** Largest allowed ratio of the wrap-around difference to the mean inner difference (8.3). */
const SEAM_RATIO = 1.5;
/** Chrome tabs rendering at once. */
const WORKERS = 4;

// ---- Errors -----------------------------------------------------------------------------------
type BakeErrorCode =
  | 'MissingDefinition'
  | 'ParseError'
  | 'ChromeUnavailable'
  | 'RenderFailed'
  | 'SizeMismatch'
  | 'ToleranceExceeded'
  | 'SeamDetected'
  | 'MissingOutput'
  | 'InstallFailed';

class BakeError extends Error {
  readonly code: BakeErrorCode;
  constructor(code: BakeErrorCode, message: string) {
    super(message);
    this.code = code;
    this.name = `BakeError[${code}]`;
  }
}

// ---- What is baked ------------------------------------------------------------------------
type Source = 'app.css' | 'spooky.css';

interface TextureSpec {
  /** Output file base name. */
  name: string;
  source: Source;
  variable: string;
  /** CSS tile size in pt (8.1). */
  width: number;
  height: number;
  scales: readonly number[];
  /** Opacity of each `<rect>` layer of the SVG, in source order (8.2). */
  layers: readonly number[];
  /** Fog rule in spooky.css whose background and mask the image takes (8.9). */
  fogRule?: string;
  /** Rows measured only against the tile's own spread, not against 1.5 x the mean (see SEAM_RATIO). */
  rowsBySpreadOnly?: true;
}

const TEXTURES: readonly TextureSpec[] = [
  { name: 'grain', source: 'app.css', variable: '--grain', width: 160, height: 160, scales: [2, 3], layers: [1] },
  { name: 'grain-soft', source: 'app.css', variable: '--grain-soft', width: 160, height: 160, scales: [2, 3], layers: [1] },
  // At .28 cycles per pt down the tile, wood's row-to-row difference swings from about 0.4 to 2 times
  // its mean, so the correctly stitched wrap (1.77 x the mean, as Chrome draws two tiles) is measured
  // against the largest row difference inside the tile instead (decided with the user).
  {
    name: 'wood',
    source: 'app.css',
    variable: '--wood',
    width: 320,
    height: 160,
    scales: [2, 3],
    layers: [1],
    rowsBySpreadOnly: true,
  },
  { name: 'flow', source: 'spooky.css', variable: '--flow', width: 140, height: 14, scales: [2, 3], layers: [1] },
  { name: 'tex', source: 'app.css', variable: '--tex', width: 420, height: 420, scales: [1], layers: [1, 1] },
  { name: 'plaster', source: 'spooky.css', variable: '--plaster', width: 300, height: 300, scales: [1], layers: [1, 0.25] },
  {
    name: 'fog-floor',
    source: 'spooky.css',
    variable: '--fog',
    width: 900,
    height: 320,
    scales: [1],
    layers: [1],
    fogRule: '.spooky .phone::before,.spooky .phone::after',
  },
  {
    name: 'fog-stage',
    source: 'spooky.css',
    variable: '--fog',
    width: 700,
    height: 150,
    scales: [1],
    layers: [1],
    fogRule: '.spooky .stage::before',
  },
];

const SEAL_TONES = ['red', 'gold', 'moss'] as const;
type Tone = (typeof SEAL_TONES)[number];
/** Class each tone adds to `.seal` in the Prototype markup (red is the plain `.seal`). */
const TONE_CLASS: Record<Tone, string> = { red: '', gold: 'gold', moss: 'moss' };
/** Warp seeds of the four ragged-edge variants (8.8); the bump seed is each plus one. */
const REQUIRED_SEEDS = [3, 10, 17, 24];
const SEAL_SIZES = [
  { id: 'lg', suffix: '', width: 60, emblem: 25, classes: '' },
  { id: 'sm', suffix: '-sm', width: 46, emblem: 19, classes: 'sm' },
] as const;
type SealSize = (typeof SEAL_SIZES)[number];
const SEAL_SCALES = [2, 3] as const;
const SEAL_COUNT = 24;
/** Each seal's filter region reaches 35 % of its width beyond each side (x="-35%" width="170%"). */
const REGION_PERCENT = 35;

interface Definitions {
  textures: Map<string, { url: string; background: string; mask: string | null }>;
  sealCss: string;
  emblems: string[];
  symbols: string;
  tones: Record<Tone, string>;
  seeds: number[];
  filterDefs: string;
}

// ---- Reading the Prototype ------------------------------------------------------------------
async function readDesign(file: string): Promise<string> {
  try {
    return await readFile(path.join(DESIGN, file), 'utf8');
  } catch {
    throw new BakeError('MissingDefinition', `design/${file} could not be read from ${DESIGN}.`);
  }
}

function escapeRegExp(text: string): string {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/** Body of the one-line rule whose selector list is exactly `selector`, or null. */
function cssRule(css: string, selector: string): string | null {
  const match = new RegExp(`^${escapeRegExp(selector)}\\{([^}]*)\\}`, 'm').exec(css);
  return match ? match[1] : null;
}

interface SvgLayer {
  filter: string;
  opacity: number;
  type: string;
  baseFrequency: string;
  numOctaves: number;
  seed: number;
  matrix: number[];
}

function attr(tag: string, name: string): string | null {
  const match = new RegExp(`\\s${name}=(['"])(.*?)\\1`).exec(tag);
  return match ? match[2] : null;
}

/** Parses a texture's SVG and checks it against Requirement 8.1 and 8.2. */
function parseTextureSvg(spec: TextureSpec, svg: string): SvgLayer[] {
  const where = `${spec.variable} in design/${spec.source}`;
  const root = /^<svg\b[^>]*>/.exec(svg);
  if (!root || !svg.endsWith('</svg>')) throw new BakeError('ParseError', `${where} is not an SVG document.`);
  const width = Number(attr(root[0], 'width'));
  const height = Number(attr(root[0], 'height'));
  if (spec.fogRule === undefined && (width !== spec.width || height !== spec.height)) {
    throw new BakeError(
      'ParseError',
      `${where} is ${width} x ${height}, expected the ${spec.width} x ${spec.height} tile of Requirement 8.1.`
    );
  }
  const filters = new Map<string, string>();
  for (const match of svg.matchAll(/<filter\b([^>]*)>([\s\S]*?)<\/filter>/g)) {
    const id = attr(match[0], 'id');
    if (id) filters.set(id, match[2]);
  }
  const layers: SvgLayer[] = [];
  for (const rect of svg.matchAll(/<rect\b[^>]*\/>/g)) {
    const ref = /^url\(#(.+)\)$/.exec(attr(rect[0], 'filter') ?? '');
    const body = ref ? filters.get(ref[1]) : undefined;
    if (!ref || body === undefined) throw new BakeError('ParseError', `${where}: a layer names no filter of the SVG.`);
    const turbulence = /<feTurbulence\b[^>]*\/>/.exec(body)?.[0];
    const matrix = /<feColorMatrix\b[^>]*\/>/.exec(body)?.[0];
    if (!turbulence || !matrix) {
      throw new BakeError('ParseError', `${where}: filter #${ref[1]} lacks feTurbulence or feColorMatrix.`);
    }
    if (attr(turbulence, 'stitchTiles') !== 'stitch') {
      throw new BakeError('ParseError', `${where}: filter #${ref[1]} does not stitch its tiles (8.3).`);
    }
    const values = (attr(matrix, 'values') ?? '').trim().split(/[\s,]+/).map(Number);
    const layer: SvgLayer = {
      filter: ref[1],
      opacity: Number(attr(rect[0], 'opacity') ?? '1'),
      type: attr(turbulence, 'type') ?? '',
      baseFrequency: attr(turbulence, 'baseFrequency') ?? '',
      numOctaves: Number(attr(turbulence, 'numOctaves')),
      seed: Number(attr(turbulence, 'seed')),
      matrix: values,
    };
    if (
      !layer.type ||
      !layer.baseFrequency ||
      !Number.isInteger(layer.numOctaves) ||
      !Number.isFinite(layer.seed) ||
      values.length !== 20 ||
      values.some((v) => !Number.isFinite(v))
    ) {
      throw new BakeError('ParseError', `${where}: filter #${ref[1]} has an incomplete feTurbulence or colour matrix.`);
    }
    layers.push(layer);
  }
  const opacities = layers.map((l) => l.opacity);
  if (opacities.length !== spec.layers.length || opacities.some((o, i) => o !== spec.layers[i])) {
    throw new BakeError(
      'ParseError',
      `${where} has layers with opacities [${opacities.join(', ')}], expected [${spec.layers.join(', ')}] (8.2).`
    );
  }
  return layers;
}

async function readDefinitions(): Promise<Definitions> {
  const css: Record<Source, string> = {
    'app.css': await readDesign('app.css'),
    'spooky.css': await readDesign('spooky.css'),
  };
  const html = await readDesign('index.html');
  const js = await readDesign('app.js');

  // Textures (8.1, 8.2, 8.9)
  const textures: Definitions['textures'] = new Map();
  for (const spec of TEXTURES) {
    const match = new RegExp(
      `(?:^|[\\s;{])${escapeRegExp(spec.variable)}:url\\("(data:image/svg\\+xml,[^"]*)"\\)`,
      'm'
    ).exec(css[spec.source]);
    if (!match) {
      throw new BakeError('MissingDefinition', `${spec.variable} was not found in design/${spec.source}.`);
    }
    const url = match[1];
    let svg: string;
    try {
      svg = decodeURIComponent(url.slice('data:image/svg+xml,'.length));
    } catch {
      throw new BakeError('ParseError', `${spec.variable} in design/${spec.source} is not a valid data URL.`);
    }
    const layers = parseTextureSvg(spec, svg);
    let background = `0 0/${spec.width}px ${spec.height}px repeat`;
    let mask: string | null = null;
    if (spec.fogRule !== undefined) {
      const rule = cssRule(css[spec.source], spec.fogRule);
      if (rule === null) throw new BakeError('MissingDefinition', `The fog rule "${spec.fogRule}" was not found in design/${spec.source}.`);
      const bg = /(?:^|;)background:var\(--fog\) ([^;]+)/.exec(rule);
      const maskMatch = /(?:^|;)mask-image:([^;]+)/.exec(rule);
      if (!bg || !maskMatch) {
        throw new BakeError('MissingDefinition', `The fog rule "${spec.fogRule}" has no --fog background or mask-image.`);
      }
      if (!bg[1].includes(`/${spec.width}px 100%`)) {
        throw new BakeError('ParseError', `The fog rule "${spec.fogRule}" does not tile --fog at ${spec.width}px (8.9).`);
      }
      const height = /(?:^|;)height:(\d+)px/.exec(rule);
      if (height && Number(height[1]) !== spec.height) {
        throw new BakeError('ParseError', `The fog rule "${spec.fogRule}" is ${height[1]}px tall, expected ${spec.height}px (8.9).`);
      }
      background = bg[1];
      mask = maskMatch[1];
    }
    textures.set(spec.name, { url, background, mask });
    const summary = layers
      .map((l) => `${l.type} f=${l.baseFrequency} o=${l.numOctaves} seed=${l.seed} opacity=${l.opacity}`)
      .join(' + ');
    console.log(`def  ${spec.name.padEnd(10)} ${spec.variable} (${spec.source}): ${summary}${mask ? `, mask ${mask}` : ''}`);
  }

  // Seal CSS (8.8): the `.seal.lit` height map and the icon box
  const sealSelectors = ['.i', '.seal', '.seal.gold', '.seal.moss', '.seal.sm', '.seal.lit'];
  const sealCss = sealSelectors
    .map((selector) => {
      const body = cssRule(css['app.css'], selector);
      if (body === null) throw new BakeError('MissingDefinition', `The rule "${selector}" was not found in design/app.css.`);
      return `${selector}{${body}}`;
    })
    .join('\n');
  if (!/filter:var\(--wax\)/.test(sealCss)) {
    throw new BakeError('ParseError', 'The ".seal.lit" rule in design/app.css does not apply filter:var(--wax).');
  }

  // The 24 emblems of the Seals_Screen and their icon symbols
  const start = html.indexOf('<section class="shot" id="seals">');
  if (start < 0) throw new BakeError('MissingDefinition', 'The Seals_Screen (#seals) was not found in design/index.html.');
  const end = html.indexOf('<section class="shot"', start + 1);
  const section = html.slice(start, end > start ? end : undefined);
  const emblems = [
    ...section.matchAll(/class="seal\b[^"]*"[^>]*>\s*<svg[^>]*>\s*<use href="#i-([a-z0-9-]+)"/g),
  ].map((m) => m[1]);
  if (emblems.length !== SEAL_COUNT || new Set(emblems).size !== SEAL_COUNT) {
    throw new BakeError(
      'ParseError',
      `The Seals_Screen in design/index.html shows ${emblems.length} seals (${new Set(emblems).size} distinct emblems), expected ${SEAL_COUNT}.`
    );
  }
  const symbols = emblems
    .map((name) => {
      const symbol = new RegExp(`<symbol id="i-${name}"[^>]*>[\\s\\S]*?</symbol>`).exec(html);
      if (!symbol) throw new BakeError('MissingDefinition', `The icon symbol #i-${name} was not found in design/index.html.`);
      return symbol[0];
    })
    .join('');

  // The wax lighting filter (8.8, 8.10)
  const waxMatch = /const WAX=\{([^}]*)\};/.exec(js);
  if (!waxMatch) throw new BakeError('MissingDefinition', 'The WAX colours were not found in design/app.js.');
  const toneEntries = new Map([...waxMatch[1].matchAll(/(\w+):'(#[0-9a-fA-F]{3,8})'/g)].map((m) => [m[1], m[2]]));
  const tones = {} as Record<Tone, string>;
  for (const tone of SEAL_TONES) {
    const colour = toneEntries.get(tone);
    if (!colour) throw new BakeError('ParseError', `WAX in design/app.js has no ${tone} tone.`);
    tones[tone] = colour;
  }
  const filterMatch = /const waxFilter=\(id,tone,seed\)=>`([\s\S]*?)`;/.exec(js);
  if (!filterMatch) throw new BakeError('MissingDefinition', 'waxFilter was not found in design/app.js.');
  const template = filterMatch[1];
  if (!/^<filter\b[\s\S]*<\/filter>$/.test(template.trim()) || !template.includes('${id}')) {
    throw new BakeError('ParseError', 'waxFilter in design/app.js is not a <filter> template with an ${id}.');
  }
  const loop = /for\s*\(let s=0;s<(\d+);s\+\+\)\s*waxDefs\+=waxFilter\(`wax-\$\{tone\}-\$\{s\}`,WAX\[tone\],s\*(\d+)\+(\d+)\)/.exec(js);
  if (!loop) throw new BakeError('MissingDefinition', 'The waxFilter variant loop (wax-<tone>-<n>) was not found in design/app.js.');
  const seeds = Array.from({ length: Number(loop[1]) }, (_, s) => s * Number(loop[2]) + Number(loop[3]));
  if (seeds.join() !== REQUIRED_SEEDS.join()) {
    throw new BakeError('ParseError', `waxFilter variants use warp seeds [${seeds.join(', ')}], Requirement 8.8 names [${REQUIRED_SEEDS.join(', ')}].`);
  }
  const fill = (id: string, tone: string, seed: number): string => {
    const out = template
      .replaceAll('${id}', id)
      .replaceAll('${tone}', tone)
      .replaceAll('${seed+1}', String(seed + 1))
      .replaceAll('${seed}', String(seed));
    if (out.includes('${')) throw new BakeError('ParseError', 'waxFilter in design/app.js uses an expression the baker cannot fill.');
    return out;
  };
  // Same order as app.js: every tone, then every variant
  let filterDefs = '';
  for (const tone of SEAL_TONES) seeds.forEach((seed, s) => (filterDefs += fill(`wax-${tone}-${s}`, tones[tone], seed)));
  console.log(
    `def  seals      ${emblems.length} emblems, tones ${SEAL_TONES.map((t) => `${t} ${tones[t]}`).join(', ')}, warp seeds ${seeds.join('/')}`
  );

  return { textures, sealCss, emblems, symbols, tones, seeds, filterDefs };
}

// ---- Output plan ----------------------------------------------------------------------------
interface PlannedFile {
  /** Path relative to assets/. */
  file: string;
  width: number;
  height: number;
  /** Seam rules (8.3); seals have none. */
  seams: 'both' | 'columns' | 'none';
  rowsBySpreadOnly: boolean;
}

function scaleSuffix(scale: number): string {
  return scale === 1 ? '' : `@${scale}x`;
}

function textureFile(spec: TextureSpec, scale: number): PlannedFile {
  return {
    file: `${TEXTURE_DIR}/${spec.name}${scaleSuffix(scale)}.png`,
    width: spec.width * scale,
    height: spec.height * scale,
    seams: spec.fogRule === undefined ? 'both' : 'columns',
    rowsBySpreadOnly: spec.rowsBySpreadOnly === true,
  };
}

/** Device pixels the image reaches beyond each side of the seal: the region, rounded up. */
function sealMargin(size: SealSize, scale: number): number {
  return Math.ceil((REGION_PERCENT * size.width * scale) / 100);
}

function sealFile(emblem: string, tone: Tone, variant: number, size: SealSize, scale: number): PlannedFile {
  const side = size.width * scale + 2 * sealMargin(size, scale);
  return {
    file: `${SEAL_DIR}/${emblem}-${tone}-${variant}${size.suffix}${scaleSuffix(scale)}.png`,
    width: side,
    height: side,
    seams: 'none',
    rowsBySpreadOnly: false,
  };
}

// ---- Chrome -------------------------------------------------------------------------------
interface Tab {
  page: Page;
  session: CDPSession;
}

async function launchBrowser(): Promise<Browser> {
  const executablePath = process.env.CHROME_PATH;
  try {
    return await puppeteer.launch({
      ...(executablePath ? { executablePath } : { channel: 'chrome' as const }),
      headless: true,
      // Software raster in one tile per layer. With GPU raster, or with Chrome's default 256 px raster
      // tiles, a filter's output changes where a tile edge crosses the element (up to 27 per channel
      // on a seal's edge), so the output would depend on where the element sits on the page.
      args: [
        '--force-color-profile=srgb',
        '--hide-scrollbars',
        '--disable-gpu',
        '--default-tile-width=4096',
        '--default-tile-height=4096',
      ],
    });
  } catch (error) {
    throw new BakeError('ChromeUnavailable', `Could not start Chrome (${String(error)}). Install Google Chrome or set CHROME_PATH.`);
  }
}

async function openTab(browser: Browser): Promise<Tab> {
  const page = await browser.newPage();
  const session = await page.createCDPSession();
  // Transparent page background, so the PNGs keep the textures' and seals' own alpha.
  await session.send('Emulation.setDefaultBackgroundColorOverride', { color: { r: 0, g: 0, b: 0, a: 0 } });
  return { page, session };
}

const PAGE_HEAD = '<!doctype html><html><head><meta charset="utf-8"><style>html,body{margin:0;padding:0;background:transparent}</style>';

/** Loads the HTML, waits until every SVG image is decoded and two frames have been drawn. */
async function show(tab: Tab, html: string, urls: string[], width: number, height: number, scale: number): Promise<void> {
  await tab.page.setViewport({ width: Math.ceil(width), height: Math.ceil(height), deviceScaleFactor: scale });
  await tab.page.setContent(html, { waitUntil: 'load', timeout: 60_000 });
  await tab.page.evaluate(async (sources: string[]) => {
    await Promise.all(
      sources.map((src) => {
        const image = new Image();
        image.src = src;
        return image.decode();
      })
    );
    await Promise.all([...document.images].map((image) => image.decode()));
    await new Promise<void>((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => resolve())));
  }, urls);
}

/**
 * Captures a rectangle given in CSS px whose device-pixel edges are whole numbers, at one image
 * pixel per device pixel (the clip's `scale` is the factor from CSS px to image px).
 */
async function capture(tab: Tab, x: number, y: number, width: number, height: number, scale: number): Promise<Buffer> {
  const { data } = await tab.session.send('Page.captureScreenshot', {
    format: 'png',
    clip: { x, y, width, height, scale },
    fromSurface: true,
    captureBeyondViewport: false,
  });
  return Buffer.from(data, 'base64');
}

type Mode = 'bake' | 'reference';
interface Rendered {
  file: string;
  png: Buffer;
}

/** Bake: the Prototype's CSS background. Reference: the same SVG as an <img>, at another position. */
async function renderTexture(tab: Tab, defs: Definitions, spec: TextureSpec, scale: number, mode: Mode): Promise<Rendered> {
  const texture = defs.textures.get(spec.name);
  if (!texture) throw new BakeError('MissingDefinition', `${spec.variable} was not read.`);
  const { url, background, mask } = texture;
  const maskCss = mask ? `-webkit-mask-image:${mask};mask-image:${mask};` : '';
  const left = mode === 'bake' ? 0 : 13;
  const top = mode === 'bake' ? 0 : 7;
  const box = `position:absolute;left:${left}px;top:${top}px;width:${spec.width}px;height:${spec.height}px;${maskCss}`;
  const body =
    mode === 'bake'
      ? `<div style="${box}background:url(&quot;${url}&quot;) ${background}"></div>`
      : `<img alt="" src="${url.replaceAll('"', '&quot;')}" style="${box}display:block">`;
  await show(tab, `${PAGE_HEAD}</head><body>${body}</body></html>`, [url], left + spec.width + 8, top + spec.height + 8, scale);
  const png = await capture(tab, left, top, spec.width, spec.height, scale);
  return { file: textureFile(spec, scale).file, png };
}

interface SealGroup {
  tone: Tone;
  variant: number;
  size: SealSize;
  scale: number;
}

function sealGroups(): SealGroup[] {
  const groups: SealGroup[] = [];
  for (const size of SEAL_SIZES)
    for (const scale of SEAL_SCALES)
      for (const tone of SEAL_TONES)
        for (let variant = 0; variant < REQUIRED_SEEDS.length; variant++) groups.push({ tone, variant, size, scale });
  return groups;
}

/**
 * Renders the 24 seals of one tone, variant, size and scale, one at a time on a small page (so the
 * whole filter region is rastered in one piece), and captures each over its filter region.
 * Bake: seal at (40, 40). Reference: seal at (47, 53), emblems in reverse order.
 */
async function renderSealGroup(tab: Tab, defs: Definitions, group: SealGroup, mode: Mode): Promise<Rendered[]> {
  const { tone, variant, size, scale } = group;
  const left = mode === 'bake' ? 40 : 47;
  const top = mode === 'bake' ? 40 : 53;
  const order = mode === 'bake' ? defs.emblems : [...defs.emblems].reverse();
  const classes = ['seal', TONE_CLASS[tone], size.classes, 'lit'].filter(Boolean).join(' ');
  const html =
    `${PAGE_HEAD}<style>${defs.sealCss}</style></head><body>` +
    `<svg width="0" height="0" style="position:absolute" aria-hidden="true">${defs.filterDefs}</svg>` +
    `<svg xmlns="http://www.w3.org/2000/svg" style="display:none" aria-hidden="true">${defs.symbols}</svg>` +
    `<span id="seal" class="${classes}" style="position:absolute;left:${left}px;top:${top}px;--wax:url(#wax-${tone}-${variant})">` +
    `<svg class="i" aria-hidden="true"><use id="emblem" href="#i-${order[0]}"/></svg></span></body></html>`;
  await show(tab, html, [], left + 2 * size.width, top + 2 * size.width, scale);
  const margin = sealMargin(size, scale) / scale;
  const side = size.width + 2 * margin;
  const out: Rendered[] = [];
  for (const emblem of order) {
    await tab.page.evaluate(async (name: string) => {
      document.getElementById('emblem')?.setAttribute('href', `#i-${name}`);
      await new Promise<void>((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => resolve())));
    }, emblem);
    const png = await capture(tab, left - margin, top - margin, side, side, scale);
    out.push({ file: sealFile(emblem, tone, variant, size, scale).file, png });
  }
  return out;
}

type Job = (tab: Tab) => Promise<Rendered[]>;

function jobs(defs: Definitions, mode: Mode): Job[] {
  const list: Job[] = [];
  for (const spec of TEXTURES)
    for (const scale of spec.scales) list.push(async (tab) => [await renderTexture(tab, defs, spec, scale, mode)]);
  for (const group of sealGroups()) list.push((tab) => renderSealGroup(tab, defs, group, mode));
  return list;
}

/** Runs the jobs on WORKERS tabs and hands each rendered file to `take`. */
async function runJobs(browser: Browser, list: Job[], take: (r: Rendered) => Promise<void>): Promise<void> {
  let next = 0;
  let done = 0;
  const worker = async (): Promise<void> => {
    const tab = await openTab(browser);
    try {
      while (next < list.length) {
        const job = list[next++];
        let rendered: Rendered[];
        try {
          rendered = await job(tab);
        } catch (error) {
          if (error instanceof BakeError) throw error;
          throw new BakeError('RenderFailed', `Chrome failed to render: ${String(error)}`);
        }
        for (const r of rendered) await take(r);
        done += 1;
        if (done % 10 === 0 || done === list.length) console.log(`     ${done}/${list.length} render jobs`);
      }
    } finally {
      await tab.page.close();
    }
  };
  await Promise.all(Array.from({ length: Math.min(WORKERS, list.length) }, worker));
}

// ---- PNG decoding and the checks ----------------------------------------------------------
interface Pixels {
  width: number;
  height: number;
  /** Premultiplied RGBA, 0-255 per channel. */
  data: Float32Array;
}

/** Decodes an 8-bit, non-interlaced RGB or RGBA PNG (what Chrome writes) to premultiplied RGBA. */
function decodePng(buffer: Buffer, label: string): Pixels {
  const fail = (why: string): never => {
    throw new BakeError('RenderFailed', `${label}: ${why}`);
  };
  if (buffer.length < 8 || buffer.readUInt32BE(0) !== 0x89504e47) fail('not a PNG file');
  let offset = 8;
  let width = 0;
  let height = 0;
  let channels = 0;
  const idat: Buffer[] = [];
  while (offset < buffer.length) {
    const length = buffer.readUInt32BE(offset);
    const type = buffer.toString('ascii', offset + 4, offset + 8);
    const chunk = buffer.subarray(offset + 8, offset + 8 + length);
    if (type === 'IHDR') {
      width = chunk.readUInt32BE(0);
      height = chunk.readUInt32BE(4);
      const depth = chunk[8];
      const colour = chunk[9];
      if (depth !== 8 || (colour !== 2 && colour !== 6) || chunk[12] !== 0) {
        fail(`unsupported PNG format (bit depth ${depth}, colour type ${colour}, interlace ${chunk[12]})`);
      }
      channels = colour === 6 ? 4 : 3;
    } else if (type === 'IDAT') {
      idat.push(chunk);
    } else if (type === 'IEND') {
      break;
    }
    offset += 12 + length;
  }
  if (channels === 0) fail('no IHDR chunk');
  const raw = inflateSync(Buffer.concat(idat));
  const stride = width * channels;
  if (raw.length < height * (stride + 1)) fail('truncated image data');
  const data = new Float32Array(width * height * 4);
  let previous = new Uint8Array(stride);
  let current = new Uint8Array(stride);
  for (let y = 0; y < height; y++) {
    const start = y * (stride + 1);
    const filter = raw[start];
    for (let i = 0; i < stride; i++) {
      const value = raw[start + 1 + i];
      const left = i >= channels ? current[i - channels] : 0;
      const up = previous[i];
      const upLeft = i >= channels ? previous[i - channels] : 0;
      let predicted = 0;
      if (filter === 1) predicted = left;
      else if (filter === 2) predicted = up;
      else if (filter === 3) predicted = (left + up) >> 1;
      else if (filter === 4) {
        const p = left + up - upLeft;
        const pa = Math.abs(p - left);
        const pb = Math.abs(p - up);
        const pc = Math.abs(p - upLeft);
        predicted = pa <= pb && pa <= pc ? left : pb <= pc ? up : upLeft;
      } else if (filter !== 0) fail(`unknown PNG row filter ${filter}`);
      current[i] = (value + predicted) & 0xff;
    }
    for (let x = 0; x < width; x++) {
      const a = channels === 4 ? current[x * 4 + 3] : 255;
      const o = (y * width + x) * 4;
      for (let c = 0; c < 3; c++) data[o + c] = (current[x * channels + c] * a) / 255;
      data[o + 3] = a;
    }
    [previous, current] = [current, previous];
  }
  return { width, height, data };
}

function maxDifference(a: Pixels, b: Pixels): number {
  let max = 0;
  for (let i = 0; i < a.data.length; i++) max = Math.max(max, Math.abs(a.data[i] - b.data[i]));
  return max;
}

/** Mean absolute per-channel difference between columns (or rows) i and j. */
function lineDifference(p: Pixels, i: number, j: number, columns: boolean): number {
  const count = columns ? p.height : p.width;
  let sum = 0;
  for (let k = 0; k < count; k++) {
    const a = columns ? (k * p.width + i) * 4 : (i * p.width + k) * 4;
    const b = columns ? (k * p.width + j) * 4 : (j * p.width + k) * 4;
    for (let c = 0; c < 4; c++) sum += Math.abs(p.data[a + c] - p.data[b + c]);
  }
  return sum / (count * 4);
}

interface Seam {
  /** Wrap-around difference over the mean inner neighbour difference. */
  meanRatio: number;
  /** Wrap-around difference over the largest inner neighbour difference. */
  spreadRatio: number;
}

/** Compares the last-to-first line difference with the neighbour differences inside (8.3). */
function measureSeam(p: Pixels, columns: boolean): Seam {
  const lines = columns ? p.width : p.height;
  let sum = 0;
  let max = 0;
  for (let i = 0; i < lines - 1; i++) {
    const d = lineDifference(p, i, i + 1, columns);
    sum += d;
    max = Math.max(max, d);
  }
  const mean = sum / (lines - 1);
  const seam = lineDifference(p, lines - 1, 0, columns);
  const ratio = (base: number): number => (base === 0 ? (seam === 0 ? 0 : Infinity) : seam / base);
  return { meanRatio: ratio(mean), spreadRatio: ratio(max) };
}

function maxAlpha(p: Pixels): number {
  let max = 0;
  for (let i = 3; i < p.data.length; i += 4) max = Math.max(max, p.data[i]);
  return max;
}

interface CheckResult {
  failures: { code: BakeErrorCode; message: string }[];
  worstDifference: number;
  /** Largest wrap-around over mean ratio among the lines held to SEAM_RATIO. */
  worstSeam: number;
  /** Largest wrap-around over largest-neighbour ratio. */
  worstSpread: number;
}

/** Checks one file's size, content, seams and its tolerance against the reference render. */
function checkFile(plan: PlannedFile, baked: Buffer, reference: Buffer, result: CheckResult): void {
  const image = decodePng(baked, plan.file);
  if (image.width !== plan.width || image.height !== plan.height) {
    result.failures.push({
      code: 'SizeMismatch',
      message: `${plan.file} is ${image.width} x ${image.height} px, expected ${plan.width} x ${plan.height} px`,
    });
    return;
  }
  if (maxAlpha(image) === 0) {
    result.failures.push({ code: 'RenderFailed', message: `${plan.file} is fully transparent` });
    return;
  }
  const other = decodePng(reference, `${plan.file} (reference)`);
  if (other.width !== image.width || other.height !== image.height) {
    result.failures.push({ code: 'SizeMismatch', message: `${plan.file}: the reference render is ${other.width} x ${other.height} px` });
    return;
  }
  const difference = maxDifference(image, other);
  result.worstDifference = Math.max(result.worstDifference, difference);
  if (difference > TOLERANCE) {
    result.failures.push({
      code: 'ToleranceExceeded',
      message: `${plan.file} differs from a fresh Chrome render by ${difference.toFixed(2)} (limit ${TOLERANCE})`,
    });
  }
  if (plan.seams !== 'none') {
    const axes: { name: string; seam: Seam; meanRule: boolean }[] = [
      { name: 'columns', seam: measureSeam(image, true), meanRule: true },
    ];
    if (plan.seams === 'both') {
      axes.push({ name: 'rows', seam: measureSeam(image, false), meanRule: !plan.rowsBySpreadOnly });
    }
    for (const { name, seam, meanRule } of axes) {
      result.worstSpread = Math.max(result.worstSpread, seam.spreadRatio);
      if (meanRule) result.worstSeam = Math.max(result.worstSeam, seam.meanRatio);
      const overMean = meanRule && seam.meanRatio > SEAM_RATIO;
      if (overMean || seam.spreadRatio > 1) {
        result.failures.push({
          code: 'SeamDetected',
          message:
            `${plan.file} has a seam across its ${name}: the wrap-around difference is ${seam.meanRatio.toFixed(2)} x the mean ` +
            `(limit ${meanRule ? SEAM_RATIO : 'none'}) and ${seam.spreadRatio.toFixed(2)} x the largest neighbour difference (limit 1)`,
        });
      }
    }
  }
}

function plannedFiles(defs: Definitions): PlannedFile[] {
  const files: PlannedFile[] = [];
  for (const spec of TEXTURES) for (const scale of spec.scales) files.push(textureFile(spec, scale));
  for (const g of sealGroups()) for (const emblem of defs.emblems) files.push(sealFile(emblem, g.tone, g.variant, g.size, g.scale));
  return files;
}

/** Renders the reference set and checks every planned file in `dir` against it. */
async function verify(browser: Browser, defs: Definitions, dir: string): Promise<CheckResult> {
  const plan = new Map(plannedFiles(defs).map((p) => [p.file, p]));
  const result: CheckResult = { failures: [], worstDifference: 0, worstSeam: 0, worstSpread: 0 };
  const seen = new Set<string>();
  await runJobs(browser, jobs(defs, 'reference'), async ({ file, png }) => {
    const planned = plan.get(file);
    if (!planned) throw new BakeError('RenderFailed', `The reference render produced an unplanned file ${file}.`);
    seen.add(file);
    let baked: Buffer;
    try {
      baked = await readFile(path.join(dir, file));
    } catch {
      result.failures.push({ code: 'MissingOutput', message: `${file} is missing` });
      return;
    }
    checkFile(planned, baked, png, result);
  });
  for (const file of plan.keys()) {
    if (!seen.has(file)) result.failures.push({ code: 'MissingOutput', message: `${file} was not rendered` });
  }
  return result;
}

function throwFailures(result: CheckResult, context: string): void {
  if (result.failures.length === 0) return;
  const shown = result.failures.slice(0, 20).map((f) => `  ${f.code}: ${f.message}`);
  if (result.failures.length > shown.length) shown.push(`  ... and ${result.failures.length - shown.length} more`);
  throw new BakeError(result.failures[0].code, `${result.failures.length} check(s) failed ${context}:\n${shown.join('\n')}`);
}

// ---- Installing -------------------------------------------------------------------------------
async function exists(target: string): Promise<boolean> {
  try {
    await stat(target);
    return true;
  } catch {
    return false;
  }
}

/** Replaces assets/textures and assets/seals with the staged folders, rolling back on failure. */
async function install(staging: string): Promise<void> {
  const moves = [TEXTURE_DIR, SEAL_DIR].map((name) => ({
    staged: path.join(staging, name),
    incoming: path.join(ASSETS, `.${name}.incoming`),
    previous: path.join(ASSETS, `.${name}.previous`),
    final: path.join(ASSETS, name),
    movedOut: false,
    installed: false,
  }));
  try {
    for (const m of moves) {
      await rm(m.incoming, { recursive: true, force: true });
      await rm(m.previous, { recursive: true, force: true });
      await cp(m.staged, m.incoming, { recursive: true });
    }
    for (const m of moves) {
      if (await exists(m.final)) {
        await rename(m.final, m.previous);
        m.movedOut = true;
      }
      await rename(m.incoming, m.final);
      m.installed = true;
    }
  } catch (error) {
    for (const m of [...moves].reverse()) {
      try {
        if (m.installed) await rm(m.final, { recursive: true, force: true });
        if (m.movedOut) await rename(m.previous, m.final);
      } catch {
        // Reported below; the previous folder is left in place for a manual restore.
      }
      await rm(m.incoming, { recursive: true, force: true }).catch(() => undefined);
    }
    throw new BakeError('InstallFailed', `Could not replace assets/${TEXTURE_DIR} and assets/${SEAL_DIR}: ${String(error)}`);
  }
  for (const m of moves) await rm(m.previous, { recursive: true, force: true });
}

// ---- Main ---------------------------------------------------------------------------------
function report(result: CheckResult): void {
  console.log(
    `ok   largest difference from a fresh render ${result.worstDifference.toFixed(2)} (limit ${TOLERANCE}), ` +
      `worst seam ${result.worstSeam.toFixed(2)} x the mean (limit ${SEAM_RATIO}) and ` +
      `${result.worstSpread.toFixed(2)} x the largest neighbour difference (limit 1)`
  );
}

async function main(): Promise<void> {
  const defs = await readDefinitions();
  const planned = plannedFiles(defs);
  const textures = planned.filter((p) => p.file.startsWith(`${TEXTURE_DIR}/`)).length;
  console.log(`plan ${textures} textures and ${planned.length - textures} seals`);

  const browser = await launchBrowser();
  let staging: string | null = null;
  try {
    if (VERIFY_ONLY) {
      const result = await verify(browser, defs, ASSETS);
      throwFailures(result, 'on the committed files');
      report(result);
      console.log(`Verified ${planned.length} files in assets/${TEXTURE_DIR} and assets/${SEAL_DIR}`);
      return;
    }
    staging = await mkdtemp(path.join(os.tmpdir(), 'cread-bake-'));
    const tmp = staging;
    await mkdir(path.join(tmp, TEXTURE_DIR), { recursive: true });
    await mkdir(path.join(tmp, SEAL_DIR), { recursive: true });
    await runJobs(browser, jobs(defs, 'bake'), ({ file, png }) => writeFile(path.join(tmp, file), png));
    console.log(`     rendered into ${tmp}, verifying`);
    const result = await verify(browser, defs, tmp);
    throwFailures(result, 'on the new render; assets were not changed');
    report(result);
    await install(tmp);
    console.log(`Wrote ${textures} files to assets/${TEXTURE_DIR} and ${planned.length - textures} to assets/${SEAL_DIR}`);
  } finally {
    await browser.close();
    if (staging) await rm(staging, { recursive: true, force: true });
  }
}

main().catch((error: unknown) => {
  if (error instanceof BakeError) console.error(`${error.name}: ${error.message}`);
  else console.error(`BakeError[RenderFailed]: ${error instanceof Error ? error.message : String(error)}`);
  process.exit(1);
});
