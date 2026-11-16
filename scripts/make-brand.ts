/// <reference types="node" />
/**
 * Brand image generator (Requirements 2.2 and 2.3).
 *
 * Renders the Day_Theme wordmark "CREAD" in headless Chrome with the Prototype's own CSS
 * (`.wordmark`, `--paper` and `--tex` in design/app.css) and writes the images that app.json
 * names: the app icon, the Android adaptive icon layers, the web favicon and the splash image.
 *
 *   npm run brand
 *
 * Needs Google Chrome (found through Puppeteer's `chrome` channel, or set CHROME_PATH) and network
 * access to Google Fonts, where the Prototype loads Orbitron from. Every image is checked before
 * anything is written: the script exits non-zero, writing nothing, if a check fails.
 */
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import puppeteer, { type Page } from 'puppeteer-core';

// ---- Prototype values, copied from design/app.css ----------------------------------------
// :root --paper
const PAPER = '#d8c8b2';
// :root --tex, a 420 x 420 tile drawn from the top-left corner of the screen
const TEX =
  "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='420' height='420'%3E%3Cfilter id='b' x='0' y='0' width='100%25' height='100%25'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.009 .016' numOctaves='3' seed='11' stitchTiles='stitch'/%3E%3CfeColorMatrix values='0 0 0 0 .42 0 0 0 0 .3 0 0 0 0 .18 0 0 0 .55 -.1'/%3E%3C/filter%3E%3Cfilter id='a' x='0' y='0' width='100%25' height='100%25'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.85' numOctaves='2' seed='4' stitchTiles='stitch'/%3E%3CfeColorMatrix values='0 0 0 0 .22 0 0 0 0 .17 0 0 0 0 .1 0 0 0 .3 0'/%3E%3C/filter%3E%3Crect width='420' height='420' filter='url(%23b)'/%3E%3Crect width='420' height='420' filter='url(%23a)'/%3E%3C/svg%3E\")";
const TEX_TILE = 420;
// .wordmark (Day_Theme), with --hi-rgb = 255,255,255 resolved
const WORDMARK_CSS =
  'font:800 44px Orbitron;letter-spacing:.14em;color:#3a352f;' +
  'text-shadow:0 1.5px 0 rgba(255,255,255,.55),0 -1px 1px rgba(0,0,0,.35)';
const WORDMARK_TEXT = 'CREAD';
// index.html loads Orbitron from Google Fonts; only the 800 weight is needed here.
const FONT_CSS_URL = 'https://fonts.googleapis.com/css2?family=Orbitron:wght@800&display=block';

// ---- Output geometry --------------------------------------------------------------------
const ROOT = path.resolve(import.meta.dirname, '..');
const OUT_DIR = path.join(ROOT, 'assets', 'images');
/** Adaptive icon layer is 108 dp; its safe zone is the centred circle 66 dp across. */
const ADAPTIVE_SAFE_RATIO = 66 / 108;
/** Fraction of an allowed radius the wordmark (with its shadows) may use. */
const MARGIN = 0.95;
/** Wordmark width as a fraction of the square app icon and favicon. */
const ICON_MARK_WIDTH = 0.74;
/** Scale used to measure the wordmark's painted bounds precisely. */
const MEASURE_SCALE = 8;
const MEASURE_PAD = 64;

type MarkStyle = 'colour' | 'white' | 'none';

interface Scene {
  size: number;
  /** CSS px of the Prototype per output pixel, applied to the wordmark and the texture alike. */
  scale: number;
  /** Translation of the wordmark's layout origin, in output pixels. */
  tx: number;
  ty: number;
  paper: boolean;
  mark: MarkStyle;
}

interface AlphaStats {
  width: number;
  height: number;
  /** Bounds of every pixel with alpha > 0, or null when the image is fully transparent. */
  box: { minX: number; minY: number; maxX: number; maxY: number } | null;
  minAlpha: number;
  /** Largest distance from the image centre to a corner of a painted pixel. */
  maxRadius: number;
}

interface InkBox {
  /** Painted bounds of the wordmark, shadows included, in CSS px at font-size 44px. */
  x: number;
  y: number;
  width: number;
  height: number;
}

interface Output {
  file: string;
  scene: Scene;
  check: (image: AlphaStats, markOnly: AlphaStats) => string | null;
}

const PAGE_HTML = `<!doctype html>
<html><head>
<link rel="stylesheet" href="${FONT_CSS_URL}">
<style>
  html, body { margin: 0; padding: 0; background: transparent; }
  #stage { position: relative; overflow: hidden; }
  #paper { position: absolute; inset: 0; background: ${PAPER} ${TEX}; background-position: 0 0; }
  #mark { position: absolute; left: 0; top: 0; margin: 0; white-space: nowrap;
          transform-origin: 0 0; ${WORDMARK_CSS}; }
</style></head>
<body><div id="stage"><div id="paper"></div><div id="mark">${WORDMARK_TEXT}</div></div></body></html>`;

async function launchBrowser() {
  const executablePath = process.env.CHROME_PATH;
  try {
    return await puppeteer.launch({
      ...(executablePath ? { executablePath } : { channel: 'chrome' as const }),
      headless: true,
      args: ['--force-color-profile=srgb', '--font-render-hinting=none', '--hide-scrollbars'],
    });
  } catch (error) {
    throw new Error(
      `Could not start Chrome (${String(error)}). Install Google Chrome or set CHROME_PATH.`
    );
  }
}

async function preparePage(page: Page): Promise<void> {
  // 'load' waits for the Google Fonts stylesheet; the font file itself is awaited below.
  await page.setContent(PAGE_HTML, { waitUntil: 'load', timeout: 60_000 });
  const loaded = await page.evaluate(async () => {
    await document.fonts.load('800 44px Orbitron', 'CREAD');
    await document.fonts.ready;
    return [...document.fonts].some(
      (face) =>
        face.family.replace(/["']/g, '') === 'Orbitron' &&
        face.weight === '800' &&
        face.status === 'loaded'
    );
  });
  if (!loaded) {
    throw new Error(`Orbitron 800 did not load from ${FONT_CSS_URL}.`);
  }
}

async function render(page: Page, scene: Scene): Promise<Uint8Array> {
  await page.setViewport({ width: scene.size, height: scene.size, deviceScaleFactor: 1 });
  await page.evaluate(
    (s: Scene, tile: number) => {
      const stage = document.getElementById('stage') as HTMLElement;
      const paper = document.getElementById('paper') as HTMLElement;
      const mark = document.getElementById('mark') as HTMLElement;
      stage.style.width = `${s.size}px`;
      stage.style.height = `${s.size}px`;
      paper.style.display = s.paper ? 'block' : 'none';
      paper.style.backgroundSize = `${tile * s.scale}px ${tile * s.scale}px`;
      mark.style.display = s.mark === 'none' ? 'none' : 'block';
      mark.style.transform = `translate(${s.tx}px, ${s.ty}px) scale(${s.scale})`;
      // Keeps the alpha of the glyphs and both shadows, turning every colour white.
      mark.style.filter = s.mark === 'white' ? 'brightness(0) invert(1)' : 'none';
    },
    scene,
    TEX_TILE
  );
  return page.screenshot({
    type: 'png',
    omitBackground: true,
    clip: { x: 0, y: 0, width: scene.size, height: scene.size },
  });
}

async function alphaStats(page: Page, png: Uint8Array): Promise<AlphaStats> {
  const base64 = Buffer.from(png).toString('base64');
  return page.evaluate(async (b64: string) => {
    const image = new Image();
    image.src = `data:image/png;base64,${b64}`;
    await image.decode();
    const { width, height } = image;
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const context = canvas.getContext('2d', { willReadFrequently: true });
    if (!context) throw new Error('No 2D canvas context.');
    context.drawImage(image, 0, 0);
    const data = context.getImageData(0, 0, width, height).data;
    const cx = width / 2;
    const cy = height / 2;
    let minX = width;
    let minY = height;
    let maxX = -1;
    let maxY = -1;
    let minAlpha = 255;
    let maxRadius = 0;
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        const alpha = data[(y * width + x) * 4 + 3];
        if (alpha < minAlpha) minAlpha = alpha;
        if (alpha === 0) continue;
        if (x < minX) minX = x;
        if (y < minY) minY = y;
        if (x > maxX) maxX = x;
        if (y > maxY) maxY = y;
        const dx = Math.max(Math.abs(x - cx), Math.abs(x + 1 - cx));
        const dy = Math.max(Math.abs(y - cy), Math.abs(y + 1 - cy));
        maxRadius = Math.max(maxRadius, Math.hypot(dx, dy));
      }
    }
    return {
      width,
      height,
      box: maxX < 0 ? null : { minX, minY, maxX, maxY },
      minAlpha,
      maxRadius,
    };
  }, base64);
}

/** Measures the painted bounds of the wordmark, shadows included, at the Prototype's size. */
async function measureInk(page: Page): Promise<InkBox> {
  const size = Math.ceil(44 * 7 * MEASURE_SCALE) + 2 * MEASURE_PAD;
  const png = await render(page, {
    size,
    scale: MEASURE_SCALE,
    tx: MEASURE_PAD,
    ty: MEASURE_PAD,
    paper: false,
    mark: 'colour',
  });
  const stats = await alphaStats(page, png);
  const box = stats.box;
  if (!box || box.minX === 0 || box.minY === 0 || box.maxX === size - 1 || box.maxY === size - 1) {
    throw new Error('Wordmark measurement failed: the wordmark is missing or clipped.');
  }
  return {
    x: (box.minX - MEASURE_PAD) / MEASURE_SCALE,
    y: (box.minY - MEASURE_PAD) / MEASURE_SCALE,
    width: (box.maxX + 1 - box.minX) / MEASURE_SCALE,
    height: (box.maxY + 1 - box.minY) / MEASURE_SCALE,
  };
}

/** Places the wordmark's painted centre on the image centre at the given scale. */
function centred(ink: InkBox, size: number, scale: number, paper: boolean, mark: MarkStyle): Scene {
  return {
    size,
    scale,
    tx: size / 2 - scale * (ink.x + ink.width / 2),
    ty: size / 2 - scale * (ink.y + ink.height / 2),
    paper,
    mark,
  };
}

/** Scale at which the wordmark's painted box fits inside a circle of the given radius. */
function scaleForCircle(ink: InkBox, radius: number): number {
  return (MARGIN * radius) / (Math.hypot(ink.width, ink.height) / 2);
}

function checkOpaque(image: AlphaStats): string | null {
  return image.minAlpha === 255 ? null : `has transparent pixels (min alpha ${image.minAlpha})`;
}

function checkInside(markOnly: AlphaStats, margin: number): string | null {
  const box = markOnly.box;
  if (!box) return 'shows no wordmark';
  const inside =
    box.minX >= margin &&
    box.minY >= margin &&
    box.maxX <= markOnly.width - 1 - margin &&
    box.maxY <= markOnly.height - 1 - margin;
  return inside ? null : 'wordmark touches the image edge';
}

function checkCircle(markOnly: AlphaStats, radius: number, label: string): string | null {
  if (!markOnly.box) return 'shows no wordmark';
  return markOnly.maxRadius <= radius
    ? null
    : `wordmark reaches ${markOnly.maxRadius.toFixed(1)} px from the centre, outside ${label} (${radius.toFixed(1)} px)`;
}

function outputs(ink: InkBox): Output[] {
  const iconSize = 1024;
  const iconScale = (ICON_MARK_WIDTH * iconSize) / ink.width;
  const adaptiveSize = 1024;
  const adaptiveRadius = (adaptiveSize * ADAPTIVE_SAFE_RATIO) / 2;
  const adaptiveScale = scaleForCircle(ink, adaptiveRadius);
  const faviconSize = 48;
  const faviconScale = (ICON_MARK_WIDTH * faviconSize) / ink.width;
  // app.json gives the splash image an imageWidth of 192 dp, so the image is exactly the 192 dp
  // circle Android 12+ keeps of a splash icon without an icon background.
  const splashSize = 1024;
  const splashScale = scaleForCircle(ink, splashSize / 2);

  return [
    {
      // Universal icon (also used on iOS): textured paper with the wordmark.
      file: 'icon.png',
      scene: centred(ink, iconSize, iconScale, true, 'colour'),
      check: (image, mark) => checkOpaque(image) ?? checkInside(mark, 16),
    },
    {
      file: 'android-icon-foreground.png',
      scene: centred(ink, adaptiveSize, adaptiveScale, false, 'colour'),
      check: (_image, mark) => checkCircle(mark, adaptiveRadius, 'the 66 dp safe zone'),
    },
    {
      file: 'android-icon-monochrome.png',
      scene: centred(ink, adaptiveSize, adaptiveScale, false, 'white'),
      check: (_image, mark) => checkCircle(mark, adaptiveRadius, 'the 66 dp safe zone'),
    },
    {
      // Textured paper alone, at the same scale as the foreground layer.
      file: 'android-icon-background.png',
      scene: centred(ink, adaptiveSize, adaptiveScale, true, 'none'),
      check: (image) => checkOpaque(image),
    },
    {
      file: 'favicon.png',
      scene: centred(ink, faviconSize, faviconScale, true, 'colour'),
      check: (image, mark) => checkOpaque(image) ?? checkInside(mark, 1),
    },
    {
      // Wordmark alone on transparency; app.json supplies the solid paper background.
      file: 'splash-icon.png',
      scene: centred(ink, splashSize, splashScale, false, 'colour'),
      check: (_image, mark) =>
        checkInside(mark, 1) ?? checkCircle(mark, splashSize / 2, 'the Android 12 splash circle'),
    },
  ];
}

async function main(): Promise<void> {
  const browser = await launchBrowser();
  try {
    const page = await browser.newPage();
    await preparePage(page);
    const ink = await measureInk(page);
    console.log(
      `Wordmark painted box at 44px: ${ink.width.toFixed(2)} x ${ink.height.toFixed(2)} CSS px`
    );

    const rendered: { file: string; png: Uint8Array }[] = [];
    const failures: string[] = [];
    for (const output of outputs(ink)) {
      const png = await render(page, output.scene);
      const markOnly =
        output.scene.mark === 'none'
          ? await alphaStats(page, png)
          : await alphaStats(page, await render(page, { ...output.scene, paper: false }));
      const failure = output.check(await alphaStats(page, png), markOnly);
      if (failure) failures.push(`${output.file}: ${failure}`);
      rendered.push({ file: output.file, png });
      console.log(
        `${failure ? 'FAIL' : 'ok  '} ${output.file} ${output.scene.size}px, scale ${output.scene.scale.toFixed(3)}`
      );
    }
    if (failures.length > 0) {
      throw new Error(`Brand image checks failed, nothing written:\n  ${failures.join('\n  ')}`);
    }

    await mkdir(OUT_DIR, { recursive: true });
    for (const { file, png } of rendered) {
      await writeFile(path.join(OUT_DIR, file), png);
    }
    console.log(`Wrote ${rendered.length} images to ${path.relative(ROOT, OUT_DIR)}`);
  } finally {
    await browser.close();
  }
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
