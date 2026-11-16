/// <reference types="node" />
/**
 * Theme token generator (Requirements 3.1, 3.2, 3.3, 3.4, 3.5, 3.9, 6.4, 6.8).
 *
 * Reads the Prototype's design/app.css and design/spooky.css (in the order index.html loads them) and
 * writes the token tables under src/theme/generated/. Nothing in those files is typed by hand, so every
 * value is the Prototype's own.
 *
 *   npm run tokens         write src/theme/generated/*.ts
 *   npm run tokens:check   exit 1 if the committed files differ from what the CSS gives
 *
 * How the CSS is read:
 * - Each selector of each rule outside the Board_Chrome (and outside :hover rules and @keyframes) names
 *   a token key: `.btn-cream:active` is `btnCreamActive`, `.block-head h3` is `blockHeadH3`.
 * - A rule prefixed `.spooky` / `html.spooky` is a Spooky_Theme override of the same key.
 * - A key's value is the CSS cascade over every rule whose selector is a generalisation of the key's
 *   selector (`.btn` applies to `.twin2 .btn`), ordered by specificity then source order, with
 *   `var()` resolved against `:root` (Day_Theme) or `:root` + `html.spooky` (Spooky_Theme) and the
 *   custom properties the key's element and its ancestors declare.
 * - A key gets a token for a property only if one of its own rules declares that property.
 * - Image custom properties (`--tex`, `--wood`, Ornaments) become `texture` layers; custom properties
 *   the Prototype's script sets per element (`--acc`, `--cover`, ...) become `$name` values.
 */
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '..');
const DESIGN = path.resolve(ROOT, '..', 'design');
const OUT_DIR = path.join(ROOT, 'src', 'theme', 'generated');
const SOURCES = ['app.css', 'spooky.css'];
const CHECK = process.argv.includes('--check');

/** Classes of the design board around the phones (Board_Chrome). */
const BOARD = new Set(['board', 'board-head', 'shot', 'shot-head', 'group', 'group-head', 'jump', 'spook', 'wrapw']);
/** Script-set custom properties that hold an image, not a colour. */
const RUNTIME_IMAGES = new Set(['cover', 'me', 'sp-bg']);
/** Root custom properties whose value is a box-shadow list. */
const SHADOW_VARS = new Set(['--press']);
/** Prototype font stacks' first family to the bundled family (6.2: Courier New is drawn in Courier Prime). */
const FAMILY: Record<string, string> = {
  Orbitron: 'Orbitron',
  Montserrat: 'Montserrat',
  Literata: 'Literata',
  Cinzel: 'Cinzel',
  'Cinzel Decorative': 'Cinzel Decorative',
  'Courier New': 'Courier Prime',
  Lexend: 'Lexend',
  'Atkinson Hyperlegible': 'Atkinson Hyperlegible',
};
const PALETTE_COLOURS = [
  'paper', 'paper-hi', 'ink', 'ink-2', 'coal', 'coal-rim', 'coal-deep', 'cream', 'cream-2',
  'ember', 'ember-ink', 'gold', 'ok', 'bad', 'well', 'pit', 'well-2',
];
const PALETTE_RGB = ['ink-rgb', 'pf-rgb', 'shade-rgb', 'hi-rgb'];

type Theme = 'day' | 'spooky';
const THEMES: Theme[] = ['day', 'spooky'];
type Comb = ' ' | '>' | '+' | '~';
interface Simple {
  kind: 'el' | 'class' | 'id' | 'attr' | 'pseudo' | 'pseudoEl' | 'universal';
  name: string;
  arg: string;
  text: string;
}
interface Compound {
  comb: Comb;
  simples: Simple[];
}
interface Decl {
  prop: string;
  value: string;
  important: boolean;
}
interface Rule {
  key: string;
  sel: string;
  compounds: Compound[];
  spooky: boolean;
  spec: number;
  order: number;
  decls: Decl[];
}

// ---------------------------------------------------------------------------------------------
// Text scanning

function matchClose(s: string, openIdx: number, open: string, close: string): number {
  let depth = 0;
  let q = '';
  for (let i = openIdx; i < s.length; i++) {
    const c = s[i];
    if (q) {
      if (c === q) q = '';
      continue;
    }
    if (c === '"' || c === "'") q = c;
    else if (c === open) depth++;
    else if (c === close) {
      depth--;
      if (depth === 0) return i;
    }
  }
  throw new Error(`unbalanced ${open} at ${openIdx}: ${s.slice(openIdx, openIdx + 60)}`);
}

/** Split at a separator outside quotes, parentheses and brackets. `' '` splits on any whitespace run. */
function splitTop(s: string, sep: string): string[] {
  const out: string[] = [];
  let depth = 0;
  let q = '';
  let cur = '';
  for (const c of s) {
    if (q) {
      cur += c;
      if (c === q) q = '';
      continue;
    }
    if (c === '"' || c === "'") {
      q = c;
      cur += c;
      continue;
    }
    if (c === '(' || c === '[') depth++;
    else if (c === ')' || c === ']') depth--;
    const isSep = depth === 0 && (sep === ' ' ? /\s/.test(c) : c === sep);
    if (isSep) {
      if (sep !== ' ') out.push(cur.trim());
      else if (cur) out.push(cur);
      cur = '';
      continue;
    }
    cur += c;
  }
  if (sep !== ' ') out.push(cur.trim());
  else if (cur) out.push(cur);
  return out;
}

function findTop(s: string, from: number, ch: string): number {
  let q = '';
  let depth = 0;
  for (let i = from; i < s.length; i++) {
    const c = s[i];
    if (q) {
      if (c === q) q = '';
      continue;
    }
    if (c === '"' || c === "'") q = c;
    else if (c === '(') depth++;
    else if (c === ')') depth--;
    else if (c === ch && depth === 0) return i;
  }
  return -1;
}

// ---------------------------------------------------------------------------------------------
// CSS rules

interface RawRule {
  selectors: string;
  decls: Decl[];
}

function parseDecls(body: string): Decl[] {
  const out: Decl[] = [];
  for (const part of splitTop(body, ';')) {
    if (!part) continue;
    const colon = part.indexOf(':');
    if (colon < 0) continue;
    const prop = part.slice(0, colon).trim().toLowerCase();
    let value = part.slice(colon + 1).trim();
    const important = /!important\s*$/.test(value);
    if (important) value = value.replace(/!important\s*$/, '').trim();
    out.push({ prop, value, important });
  }
  return out;
}

function parseCss(src: string, out: RawRule[]): void {
  const walk = (text: string): void => {
    let i = 0;
    for (;;) {
      const open = findTop(text, i, '{');
      if (open < 0) return;
      const prelude = text.slice(i, open).trim();
      const close = matchClose(text, open, '{', '}');
      const body = text.slice(open + 1, close);
      i = close + 1;
      if (prelude.startsWith('@media') || prelude.startsWith('@supports')) walk(body);
      else if (!prelude.startsWith('@')) out.push({ selectors: prelude, decls: parseDecls(body) });
    }
  };
  walk(src.replace(/\/\*[\s\S]*?\*\//g, ''));
}

// ---------------------------------------------------------------------------------------------
// Selectors

function expandIs(sel: string): string[] {
  const idx = sel.indexOf(':is(');
  if (idx < 0) return [sel];
  const close = matchClose(sel, idx + 3, '(', ')');
  const before = sel.slice(0, idx);
  const after = sel.slice(close + 1);
  return splitTop(sel.slice(idx + 4, close), ',').flatMap((alt) => expandIs(before + alt + after));
}

function readIdent(s: string, i: number): [string, number] {
  let j = i;
  while (j < s.length && /[\w-]/.test(s[j])) j++;
  return [s.slice(i, j), j];
}

function parseSelector(sel: string): Compound[] {
  const out: Compound[] = [];
  let cur: Simple[] = [];
  let comb: Comb = ' ';
  const flush = (): void => {
    if (cur.length) {
      out.push({ comb: out.length ? comb : ' ', simples: cur });
      cur = [];
      comb = ' ';
    }
  };
  const s = sel.trim();
  let i = 0;
  while (i < s.length) {
    const c = s[i];
    if (/\s/.test(c) || c === '>' || c === '+' || c === '~') {
      flush();
      while (i < s.length && /\s/.test(s[i])) i++;
      if (s[i] === '>' || s[i] === '+' || s[i] === '~') {
        comb = s[i] as Comb;
        i++;
        while (i < s.length && /\s/.test(s[i])) i++;
      }
      continue;
    }
    if (c === '.' || c === '#') {
      const [name, j] = readIdent(s, i + 1);
      cur.push({ kind: c === '.' ? 'class' : 'id', name, arg: '', text: c + name });
      i = j;
    } else if (c === '[') {
      const close = matchClose(s, i, '[', ']');
      const arg = s.slice(i + 1, close);
      cur.push({ kind: 'attr', name: arg.split('=')[0], arg, text: `[${arg}]` });
      i = close + 1;
    } else if (c === ':') {
      const isEl = s[i + 1] === ':';
      const [name, j] = readIdent(s, i + (isEl ? 2 : 1));
      let arg = '';
      let end = j;
      if (s[j] === '(') {
        const close = matchClose(s, j, '(', ')');
        arg = s.slice(j + 1, close);
        end = close + 1;
      }
      const text = (isEl ? '::' : ':') + name + (arg ? `(${arg})` : '');
      cur.push({ kind: isEl ? 'pseudoEl' : 'pseudo', name, arg, text });
      i = end;
    } else if (c === '*') {
      cur.push({ kind: 'universal', name: '*', arg: '', text: '*' });
      i++;
    } else {
      const [name, j] = readIdent(s, i);
      if (!name) throw new Error(`cannot read selector ${sel} at ${i}`);
      cur.push({ kind: 'el', name, arg: '', text: name });
      i = j;
    }
  }
  flush();
  return out;
}

function selText(cs: Compound[]): string {
  return cs
    .map((c, i) => (i === 0 ? '' : c.comb === ' ' ? ' ' : c.comb) + c.simples.map((x) => x.text).join(''))
    .join('');
}

function specOf(cs: Compound[]): number {
  let a = 0;
  let b = 0;
  let c = 0;
  for (const comp of cs) {
    for (const s of comp.simples) {
      if (s.kind === 'id') a++;
      else if (s.kind === 'class' || s.kind === 'attr') b++;
      else if (s.kind === 'pseudo') {
        if (s.name === 'not' || s.name === 'is') {
          const sp = Math.max(...splitTop(s.arg, ',').map((x) => specOf(parseSelector(x))));
          a += Math.floor(sp / 10000);
          b += Math.floor(sp / 100) % 100;
          c += sp % 100;
        } else b++;
      } else if (s.kind === 'el' || s.kind === 'pseudoEl') c++;
    }
  }
  return a * 10000 + b * 100 + c;
}

const pascal = (s: string): string =>
  s
    .split(/[^A-Za-z0-9]+/)
    .filter(Boolean)
    .map((w) => w[0].toUpperCase() + w.slice(1))
    .join('');
const camel = (s: string): string => (s ? s[0].toLowerCase() + s.slice(1) : s);

const ATTR_WORD: Record<string, string> = {
  'aria-pressed=true': 'Pressed',
  'aria-pressed=false': 'Unpressed',
  'aria-checked=true': 'Checked',
  'aria-expanded=true': 'Expanded',
  'aria-disabled': 'AriaDisabled',
  disabled: 'Disabled',
  hidden: 'Hidden',
  'data-panel': 'Panel',
};

function simpleWord(s: Simple, compound: Compound): string {
  switch (s.kind) {
    case 'el':
      return pascal(s.name);
    case 'class':
      // `.i` is the icon class when it stands alone; `.av.i` is an avatar colour named i
      return s.name === 'i' && compound.simples.length === 1 ? 'Icon' : pascal(s.name);
    case 'id':
      return pascal(s.name);
    case 'universal':
      return 'All';
    case 'attr': {
      const known = ATTR_WORD[s.arg];
      if (known) return known;
      const [n, v = ''] = s.arg.split('=');
      return pascal(n.replace(/^data-/, '')) + pascal(v.replace(/["']/g, ''));
    }
    case 'pseudo':
      if (s.name === 'not') return 'Not' + pascal(keyOf(parseSelector(s.arg)));
      if (s.name === 'nth-child') return 'Nth' + pascal(s.arg.replace(/\+/g, ' '));
      return pascal(s.name);
    case 'pseudoEl':
      return pascal(s.name);
  }
}

function keyOf(cs: Compound[]): string {
  const parts: string[] = [];
  cs.forEach((c, i) => {
    if (i > 0 && c.comb === '+') parts.push('Next');
    if (i > 0 && c.comb === '~') parts.push('Sibling');
    for (const s of c.simples) parts.push(simpleWord(s, c));
  });
  return camel(parts.join(''));
}

/** Removes `.spooky` (and `html`) from the first compound; null when the selector is not a spooky one. */
function stripSpooky(cs: Compound[]): Compound[] | null {
  const first = cs[0];
  if (!first.simples.some((s) => s.kind === 'class' && s.name === 'spooky')) return null;
  const rest = first.simples.filter(
    (s) => !(s.kind === 'class' && s.name === 'spooky') && !(s.kind === 'el' && s.name === 'html'),
  );
  const tail = cs.slice(1);
  if (rest.length) return [{ comb: ' ', simples: rest }, ...tail];
  if (tail.length) tail[0] = { ...tail[0], comb: ' ' };
  return tail;
}

/** `.live` marks a screen on view; in the app that is focus gating, so it is not part of a key. */
function stripLive(cs: Compound[]): Compound[] {
  const out: Compound[] = [];
  for (const c of cs) {
    const simples = c.simples.filter((s) => !(s.kind === 'class' && s.name === 'live'));
    if (simples.length) out.push({ comb: out.length ? c.comb : ' ', simples });
  }
  return out;
}

function isExcluded(cs: Compound[]): boolean {
  for (const c of cs) {
    for (const s of c.simples) {
      if (s.kind === 'class' && BOARD.has(s.name)) return true;
      if (s.kind === 'pseudo' && s.name === 'hover') return true;
      if (s.kind === 'pseudo' && s.name === 'not' && s.arg.includes('hover')) return true;
      if (s.kind === 'pseudoEl' && s.name.startsWith('-webkit-')) return true;
      if (s.kind === 'universal' && c.simples.length === 1) return true;
    }
  }
  const first = cs[0].simples;
  return first.some((s) => s.kind === 'el' && (s.name === 'html' || s.name === 'body'));
}

function subset(a: Compound, b: Compound): boolean {
  const texts = new Set(b.simples.map((s) => s.text));
  return a.simples.every((s) => texts.has(s.text));
}
const pseudoElOf = (c: Compound): string => c.simples.find((s) => s.kind === 'pseudoEl')?.name ?? '';

/** True when every element the target selector matches is also matched by rule selector r. */
function generalises(r: Compound[], t: Compound[]): boolean {
  const rl = r[r.length - 1];
  const tl = t[t.length - 1];
  if (pseudoElOf(rl) !== pseudoElOf(tl) || !subset(rl, tl)) return false;
  let j = t.length - 2;
  for (let i = r.length - 2; i >= 0; i--) {
    while (j >= 0 && !subset(r[i], t[j])) j--;
    if (j < 0) return false;
    j--;
  }
  return true;
}

// ---------------------------------------------------------------------------------------------
// Shorthand expansion (so the cascade works on longhands)

const SIDES = ['top', 'right', 'bottom', 'left'];
const CORNER_PROP = ['border-top-left-radius', 'border-top-right-radius', 'border-bottom-right-radius', 'border-bottom-left-radius'];

function fourValues(v: string): string[] {
  const t = splitTop(v, ' ');
  const [a, b = a, c = a, d = b] = t;
  return [a, b, c, d];
}

function isColourToken(t: string): boolean {
  return /^(#[0-9a-f]{3,8}$|rgba?\(|hsla?\(|transparent$|currentcolor$|color-mix\(|runtime\()/i.test(t);
}

/** A colour in a shorthand, which may still be a `var()` at this point. */
const colourPart = (toks: string[]): string | undefined => toks.find((t) => isColourToken(t) || t.startsWith('var('));

function expandDecl(d: Decl): Decl[] {
  const { prop, value, important } = d;
  const mk = (p: string, v: string): Decl => ({ prop: p, value: v, important });
  if (prop === 'padding' || prop === 'margin') return fourValues(value).map((v, i) => mk(`${prop}-${SIDES[i]}`, v));
  if (prop === 'inset') return fourValues(value).map((v, i) => mk(SIDES[i], v));
  if (prop === 'border-radius') {
    const [h, vv] = splitTop(value, '/');
    const out = fourValues(h).map((x, i) => mk(CORNER_PROP[i], x));
    const ys = vv ? fourValues(vv) : fourValues(h);
    return out.concat(ys.map((x, i) => mk(`${CORNER_PROP[i]}-y`, x)));
  }
  if (prop === 'border-width') return fourValues(value).map((v, i) => mk(`border-${SIDES[i]}-width`, v));
  if (prop === 'border-color') return fourValues(value).map((v, i) => mk(`border-${SIDES[i]}-color`, v));
  if (prop === 'border' || /^border-(top|right|bottom|left)$/.test(prop)) {
    const sides = prop === 'border' ? SIDES : [prop.slice(7)];
    const toks = splitTop(value, ' ');
    const width = toks.find((t) => /^-?[\d.]+(px)?$/.test(t)) ?? (toks.length ? 'medium' : '0');
    const colour = colourPart(toks);
    const out: Decl[] = [];
    for (const s of sides) {
      out.push(mk(`border-${s}-width`, value === '0' || value === 'none' ? '0' : width));
      if (colour) out.push(mk(`border-${s}-color`, colour));
    }
    return out;
  }
  if (prop === 'gap') {
    const [r, c = r] = splitTop(value, ' ');
    return [mk('row-gap', r), mk('column-gap', c)];
  }
  if (prop === 'outline') {
    const toks = splitTop(value, ' ');
    const out = [mk('outline-width', toks.find((t) => /^[\d.]+px$/.test(t)) ?? '0')];
    const colour = colourPart(toks);
    if (colour) out.push(mk('outline-color', colour));
    return out;
  }
  if (prop === 'text-decoration') {
    const colour = colourPart(splitTop(value, ' '));
    return colour ? [mk('text-decoration-color', colour)] : [];
  }
  return [d];
}

// ---------------------------------------------------------------------------------------------
// Values

function resolveVars(v: string, scope: Map<string, string>, depth = 0): string {
  if (depth > 24) throw new Error(`var() loop in ${v}`);
  let out = '';
  let i = 0;
  for (;;) {
    const idx = v.indexOf('var(', i);
    if (idx < 0) return out + v.slice(i);
    out += v.slice(i, idx);
    const close = matchClose(v, idx + 3, '(', ')');
    const inner = v.slice(idx + 4, close);
    const comma = findTop(inner, 0, ',');
    const name = (comma < 0 ? inner : inner.slice(0, comma)).trim();
    const fallback = comma < 0 ? undefined : inner.slice(comma + 1).trim();
    const raw = scope.get(name);
    if (raw !== undefined) out += raw.trim().startsWith('url(') ? `texture(${name.slice(2)})` : resolveVars(raw, scope, depth + 1);
    else if (fallback !== undefined) out += resolveVars(fallback, scope, depth + 1);
    else out += `runtime(${name.slice(2)})`;
    i = close + 1;
  }
}

const round = (n: number): number => Math.round(n * 1e4) / 1e4;

function hexToRgb(h: string): [number, number, number] | null {
  const m = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(h);
  if (!m) return null;
  const s = m[1].length === 3 ? [...m[1]].map((c) => c + c).join('') : m[1];
  return [0, 2, 4].map((i) => parseInt(s.slice(i, i + 2), 16)) as [number, number, number];
}

function normColour(c: string): string {
  const t = c.trim();
  if (t.startsWith('#')) return t.toLowerCase();
  if (/^transparent$/i.test(t)) return 'transparent';
  if (/^currentcolor$/i.test(t)) return 'currentColor';
  const rt = /^runtime\(([\w-]+)\)$/.exec(t);
  if (rt) return `$${rt[1]}`;
  const m = /^rgba?\(([^()]*)\)$/i.exec(t);
  if (m) {
    const parts = m[1].split(/[\s,/]+/).filter(Boolean).map(Number);
    if (parts.length < 3 || parts.some(Number.isNaN)) throw new Error(`colour ${t}`);
    const [r, g, b, a] = parts;
    return a === undefined ? `rgb(${r},${g},${b})` : `rgba(${r},${g},${b},${round(a)})`;
  }
  const mix = /^color-mix\(in srgb,(.*)\)$/i.exec(t);
  if (mix) {
    const [first, second] = splitTop(mix[1], ',');
    const [ca, pa = '50%'] = splitTop(first, ' ');
    const a = normColour(ca);
    const b = normColour(second);
    const p = parseFloat(pa) / 100;
    const ra = hexToRgb(a);
    const rb = hexToRgb(b);
    if (!ra || !rb) return `color-mix(in srgb,${a} ${pa},${b})`;
    const hex = ra.map((x, i) => Math.round(x * p + rb[i] * (1 - p)).toString(16).padStart(2, '0')).join('');
    return `#${hex}`;
  }
  throw new Error(`colour ${t}`);
}

function px(t: string): number | undefined {
  if (t === '0' || t === '-0') return 0;
  const m = /^(-?[\d.]+)px$/.exec(t);
  return m ? Number(m[1]) : undefined;
}

interface BoxShadowLayer {
  offsetX: number;
  offsetY: number;
  blurRadius: number;
  spreadDistance: number;
  color: string;
  inset: boolean;
}

function parseShadows(v: string, current: string | undefined): BoxShadowLayer[] {
  // `none`, or a whole shadow list the script sets per element (`--sp-tsh`), which the component supplies
  if (v.trim() === 'none' || /^runtime\([\w-]+\)$/.test(v.trim())) return [];
  return splitTop(v, ',').map((layer) => {
    let inset = false;
    let colour: string | undefined;
    const lens: number[] = [];
    for (const t of splitTop(layer, ' ')) {
      if (t === 'inset') inset = true;
      else if (isColourToken(t)) colour = normColour(t);
      else {
        const n = px(t);
        if (n === undefined) throw new Error(`shadow length ${t} in ${v}`);
        lens.push(n);
      }
    }
    if (lens.length < 2) throw new Error(`shadow without offsets: ${v}`);
    if (!colour || colour === 'currentColor') colour = current ?? 'currentColor';
    return { offsetX: lens[0], offsetY: lens[1], blurRadius: lens[2] ?? 0, spreadDistance: lens[3] ?? 0, color: colour, inset };
  });
}

function parseTextShadows(v: string, current: string | undefined): object[] {
  return parseShadows(v, current).map(({ offsetX, offsetY, blurRadius, color }) => ({ offsetX, offsetY, blurRadius, color }));
}

const GRAD = /^(repeating-)?(linear|radial|conic)-gradient\(/;
const LINEAR_TO: Record<string, number> = { 'to top': 0, 'to right': 90, 'to bottom': 180, 'to left': 270 };

/** `runtime(p)` inside a length (e.g. `calc(runtime(p)*1%)`) is written `$p`, like a runtime colour. */
const runtimeRefs = (s: string): string => s.replace(/runtime\(([\w-]+)\)/g, (_, n: string) => `$${n}`);

function parseStop(s: string): object {
  const toks = splitTop(s, ' ');
  const ci = toks.findIndex(isColourToken);
  if (ci < 0) throw new Error(`gradient stop without colour: ${s}`);
  return { colour: normColour(toks[ci]), positions: toks.filter((_, i) => i !== ci).map(runtimeRefs) };
}

function parseGradient(t: string): Record<string, unknown> {
  const m = GRAD.exec(t);
  if (!m) throw new Error(`gradient ${t}`);
  const repeating = Boolean(m[1]);
  const kind = m[2];
  const args = splitTop(t.slice(m[0].length, -1), ',');
  const first = splitTop(args[0], ' ');
  if (kind === 'linear') {
    let angle = 180;
    let start = 0;
    if (/^-?[\d.]+deg$/.test(args[0])) {
      angle = parseFloat(args[0]);
      start = 1;
    } else if (args[0] in LINEAR_TO) {
      angle = LINEAR_TO[args[0]];
      start = 1;
    }
    return { kind, repeating, angle, stops: args.slice(start).map(parseStop) };
  }
  if (kind === 'radial') {
    if (isColourToken(first[0])) return { kind, repeating, shape: 'ellipse', at: '50% 50%', stops: args.map(parseStop) };
    const at = first.indexOf('at');
    const before = at < 0 ? first : first.slice(0, at);
    const shapeWord = before.find((x) => x === 'circle' || x === 'ellipse');
    const extentToks = before.filter((x) => x !== 'circle' && x !== 'ellipse');
    const shape = shapeWord ?? (extentToks.length === 1 && px(extentToks[0]) !== undefined ? 'circle' : 'ellipse');
    const out: Record<string, unknown> = { kind, repeating, shape };
    if (extentToks.length) out.extent = extentToks.join(' ');
    out.at = at < 0 ? '50% 50%' : first.slice(at + 1).join(' ');
    out.stops = args.slice(1).map(parseStop);
    return out;
  }
  return { kind, stops: args.map(parseStop) };
}

function parseLayers(v: string, sizes?: string[], positions?: string[]): object[] {
  if (v.trim() === 'none') return [];
  const out: object[] = [];
  splitTop(v, ',').forEach((layer, idx) => {
    let image: Record<string, unknown> | undefined;
    let colour: string | undefined;
    let repeat: string | undefined;
    const rest: string[] = [];
    for (const t of splitTop(layer, ' ')) {
      const rt = /^runtime\(([\w-]+)\)$/.exec(t);
      if (GRAD.test(t)) image = parseGradient(t);
      else if (t.startsWith('texture(')) image = { kind: 'texture', name: camel(pascal(t.slice(8, -1))) };
      else if (rt && RUNTIME_IMAGES.has(rt[1])) image = { kind: 'runtime', name: rt[1] };
      else if (/^(no-repeat|repeat|repeat-x|repeat-y|space|round)$/.test(t)) repeat = t;
      else if (isColourToken(t)) colour = normColour(t);
      else if (t !== 'none') rest.push(t);
    }
    if (image) {
      const [pos, size] = rest.join(' ').split('/');
      const rawPosition = positions?.[idx] ?? (pos.trim() || undefined);
      const rawSize = sizes?.[idx] ?? size?.trim();
      const position = rawPosition && runtimeRefs(rawPosition);
      const sz = rawSize && runtimeRefs(rawSize);
      out.push({ ...image, ...(position ? { position } : {}), ...(sz ? { size: sz } : {}), ...(repeat ? { repeat } : {}) });
    }
    if (colour) out.push({ kind: 'colour', colour });
  });
  return out;
}

const hasGradient = (layers: object[]): boolean =>
  layers.some((l) => ['linear', 'radial', 'conic'].includes((l as { kind: string }).kind));

// ---------------------------------------------------------------------------------------------
// Load

async function load(): Promise<{ rules: Rule[]; roots: Record<Theme, Map<string, string>> }> {
  const raws: RawRule[] = [];
  for (const f of SOURCES) parseCss(await readFile(path.join(DESIGN, f), 'utf8'), raws);
  const rules: Rule[] = [];
  const dayRoot = new Map<string, string>();
  const spookyRoot = new Map<string, string>();
  const keyToSel = new Map<string, string>();
  raws.forEach((raw, order) => {
    const decls = raw.decls.flatMap(expandDecl);
    for (const selector of splitTop(raw.selectors, ',').flatMap(expandIs)) {
      if (selector.trim() === ':root') {
        for (const d of raw.decls) if (d.prop.startsWith('--')) dayRoot.set(d.prop, d.value);
        continue;
      }
      const parsed = parseSelector(selector);
      const spec = specOf(parsed);
      const stripped = stripSpooky(parsed);
      const spooky = stripped !== null;
      const cs = stripLive(stripped ?? parsed);
      if (cs.length === 0) {
        if (spooky) for (const d of raw.decls) if (d.prop.startsWith('--')) spookyRoot.set(d.prop, d.value);
        continue;
      }
      if (cs[0].simples.some((s) => s.kind === 'pseudo' && s.name === 'root')) {
        for (const d of raw.decls) if (d.prop.startsWith('--')) dayRoot.set(d.prop, d.value);
        continue;
      }
      if (isExcluded(cs)) continue;
      const sel = selText(cs);
      const key = keyOf(cs);
      const prev = keyToSel.get(key);
      if (prev !== undefined && prev !== sel) throw new Error(`key ${key} for both "${prev}" and "${sel}"`);
      keyToSel.set(key, sel);
      rules.push({ key, sel, compounds: cs, spooky, spec, order, decls });
    }
  });
  const spookyAll = new Map(dayRoot);
  for (const [k, v] of spookyRoot) spookyAll.set(k, v);
  return { rules, roots: { day: dayRoot, spooky: spookyAll } };
}

// ---------------------------------------------------------------------------------------------
// Font context from index.html
//
// A selector such as `.lc-head` names no ancestor, yet in index.html every `.lc-head` sits inside a
// `.libcard`, whose typed font it inherits. For each class whose every element in index.html has the
// same nearest ancestor that sets a font (a single-class rule with `font` or `font-family`), that
// ancestor is added in front of the selector when the text style is computed.

const VOID_TAGS = new Set(['area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input', 'link', 'meta', 'source', 'track', 'wbr']);

/** For each class: one entry per element carrying it, listing class lists from the element outwards. */
function htmlAncestors(html: string): Map<string, string[][][]> {
  const out = new Map<string, string[][][]>();
  const stack: { tag: string; classes: string[] }[] = [];
  const src = html.replace(/<!--[\s\S]*?-->/g, '').replace(/<(script|style)\b[\s\S]*?<\/\1>/gi, '');
  const re = /<(\/?)([a-zA-Z][\w-]*)((?:[^>"']|"[^"]*"|'[^']*')*)>/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(src))) {
    const [, close, rawTag, attrs] = m;
    const tag = rawTag.toLowerCase();
    if (close) {
      const at = stack.map((e) => e.tag).lastIndexOf(tag);
      if (at >= 0) stack.length = at;
      continue;
    }
    const classes = (/\bclass\s*=\s*"([^"]*)"/.exec(attrs)?.[1] ?? '').split(/\s+/).filter(Boolean);
    // the element's own classes first (`libcard borrow`), then its ancestors, nearest first
    const ancestors = [classes, ...stack.map((e) => e.classes).reverse()];
    for (const c of classes) {
      const list = out.get(c) ?? [];
      list.push(ancestors);
      out.set(c, list);
    }
    if (!VOID_TAGS.has(tag) && !attrs.trim().endsWith('/')) stack.push({ tag, classes });
  }
  return out;
}

function fontContexts(html: string, rules: Rule[]): Map<string, string> {
  const containers = new Set<string>();
  for (const r of rules) {
    const only = r.compounds.length === 1 && r.compounds[0].simples.length === 1 ? r.compounds[0].simples[0] : undefined;
    if (!r.spooky && only?.kind === 'class' && r.decls.some((d) => d.prop === 'font' || d.prop === 'font-family')) containers.add(only.name);
  }
  const ctx = new Map<string, string>();
  for (const [cls, occurrences] of htmlAncestors(html)) {
    if (containers.has(cls)) continue;
    const nearest = occurrences.map((anc) => anc.map((cs) => cs.find((c) => containers.has(c))).find(Boolean));
    const first = nearest[0];
    if (first !== undefined && nearest.every((n) => n === first)) ctx.set(cls, first);
  }
  return ctx;
}

// ---------------------------------------------------------------------------------------------
// Cascade

function makeCascade(rules: Rule[], roots: Record<Theme, Map<string, string>>, contexts: Map<string, string>) {
  const cache = new Map<string, Decl[]>();
  const decls = (target: Compound[], theme: Theme): Decl[] => {
    const id = `${theme}|${selText(target)}`;
    const hit = cache.get(id);
    if (hit) return hit;
    const applicable = rules
      .filter((r) => (theme === 'spooky' || !r.spooky) && generalises(r.compounds, target))
      .sort((a, b) => a.spec - b.spec || a.order - b.order);
    const flat = applicable.flatMap((r) => r.decls);
    const ordered = [...flat.filter((d) => !d.important), ...flat.filter((d) => d.important)];
    cache.set(id, ordered);
    return ordered;
  };
  const computed = (target: Compound[], theme: Theme) => {
    const scope = new Map(roots[theme]);
    // the cascade of each ancestor the selector names, outermost first, then the element's own
    const levels: Decl[][] = [];
    const named = new Set(target.flatMap((c) => c.simples.filter((s) => s.kind === 'class').map((s) => s.name)));
    const context = target
      .flatMap((c) => c.simples)
      .map((s) => (s.kind === 'class' ? contexts.get(s.name) : undefined))
      .find(Boolean);
    if (context && !named.has(context)) {
      levels.push(decls([{ comb: ' ', simples: [{ kind: 'class', name: context, arg: '', text: `.${context}` }] }], theme));
    }
    for (let i = 1; i <= target.length; i++) levels.push(decls(target.slice(0, i), theme));
    for (const level of levels) for (const d of level) if (d.prop.startsWith('--')) scope.set(d.prop, d.value);
    const list = levels[levels.length - 1];
    const last = new Map<string, string>();
    for (const d of list) last.set(d.prop, d.value);
    const res = (v: string): string => resolveVars(v, scope);
    return { list, last, scope, res, levels };
  };
  return computed;
}

// ---------------------------------------------------------------------------------------------
// Token groups

type Pair = { day: unknown; spooky: unknown; source: string };
type Group = Map<string, Pair>;

function addPair(g: Group, key: string, day: unknown, spooky: unknown, source: string): void {
  if (day === undefined && spooky === undefined) return;
  if (g.has(key)) throw new Error(`duplicate token ${key} (${source} and ${g.get(key)?.source})`);
  g.set(key, { day: day ?? spooky, spooky: spooky ?? day, source });
}

const SIZE_PROPS = new Set([
  'width', 'height', 'min-width', 'min-height', 'max-width', 'max-height', 'top', 'right', 'bottom', 'left',
  ...SIDES.flatMap((s) => [`padding-${s}`, `margin-${s}`, `border-${s}-width`]),
  ...CORNER_PROP.flatMap((p) => [p, `${p}-y`]),
  'row-gap', 'column-gap', 'outline-width', 'outline-offset', 'stroke-width', 'text-underline-offset', 'text-indent',
]);
const COLOUR_PROPS = new Set([
  'color', 'background-color', 'fill', 'stroke', 'outline-color', 'text-decoration-color',
  ...SIDES.map((s) => `border-${s}-color`),
]);
const TEXT_PROPS = new Set(['font', 'font-size', 'font-weight', 'font-style', 'font-family', 'line-height', 'letter-spacing', 'text-transform', 'text-shadow']);

function sizeName(prop: string): string {
  if (prop.endsWith('-radius-y')) return pascal(prop.slice(0, -2)) + 'Y';
  return pascal(prop);
}

function transformValues(v: string): Record<string, number> {
  const out: Record<string, number> = {};
  const re = /(translateX|translateY|translate|rotate|scale)\(([^()]*)\)/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(v))) {
    const args = m[2].split(',').map((x) => x.trim());
    if (m[1] === 'translate') {
      const x = px(args[0]);
      const y = px(args[1] ?? '0');
      if (x !== undefined && x !== 0) out.TranslateX = x;
      if (y !== undefined && y !== 0) out.TranslateY = y;
    } else if (m[1] === 'translateX' || m[1] === 'translateY') {
      const n = px(args[0]);
      if (n !== undefined) out[pascal(m[1])] = n;
    } else if (m[1] === 'rotate') {
      const d = /^(-?[\d.]+)deg$/.exec(args[0]);
      if (d) out.Rotate = Number(d[1]);
    } else if (args.length === 1) out.Scale = Number(args[0]);
    else {
      out.ScaleX = Number(args[0]);
      out.ScaleY = Number(args[1]);
    }
  }
  return out;
}

const isIconKey = (cs: Compound[]): boolean => {
  const last = cs[cs.length - 1].simples;
  return last.length === 1 && last[0].kind === 'class' && last[0].name === 'i';
};

interface TextSpec {
  role: string;
  family: string;
  weight: number;
  style: string;
  fontSize: number;
  lineHeight?: number;
  letterSpacing?: number;
  textTransform?: string;
  textShadow?: object[];
}

/** Font properties as they inherit down the tree (letter spacing already absolute, line height maybe a factor). */
interface TextState {
  familyRaw?: string;
  size?: number;
  weight: number;
  style: string;
  lh?: { n: number; unitless: boolean };
  ls?: number;
  transform?: string;
  shadow?: string;
}

/**
 * The text style of a key: the font properties of `body` (Montserrat 500), inherited through each
 * ancestor the selector names, then the element's own cascade (6.4).
 */
function computeText(c: ReturnType<ReturnType<typeof makeCascade>>, key: string, current: string | undefined): TextSpec | undefined {
  const weightOf = (v: string): number => (v === 'bold' ? 700 : v === 'normal' ? 400 : Number(v));
  const lineHeight = (v: string): TextState['lh'] => {
    if (v === 'normal') return undefined;
    const p = px(v);
    const lh = p !== undefined ? { n: p, unitless: false } : { n: Number(v), unitless: true };
    if (Number.isNaN(lh.n)) throw new Error(`line-height ${v} in ${key}`);
    return lh;
  };
  let st: TextState = { weight: 500, style: 'normal' };
  for (const level of c.levels) {
    const next: TextState = { ...st };
    let lsRaw: string | undefined;
    for (const d of level) {
      if (!TEXT_PROPS.has(d.prop) || d.value === 'inherit') continue;
      const v = c.res(d.value);
      switch (d.prop) {
        case 'font': {
          const toks = splitTop(v, ' ');
          const rawToks = splitTop(d.value, ' ');
          next.style = 'normal';
          next.weight = 400;
          next.lh = undefined;
          let k = 0;
          for (; k < toks.length; k++) {
            const t = toks[k];
            if (t === 'italic' || t === 'oblique') next.style = 'italic';
            else if (/^\d{3}$/.test(t) || t === 'bold') next.weight = weightOf(t);
            else if (t !== 'normal') break;
          }
          const [s, l] = toks[k].split('/');
          next.size = px(s);
          if (l) next.lh = lineHeight(l);
          next.familyRaw = rawToks.slice(k + 1).join(' ');
          break;
        }
        case 'font-size':
          next.size = px(v) ?? next.size;
          break;
        case 'font-weight':
          next.weight = weightOf(v);
          break;
        case 'font-style':
          next.style = v === 'italic' ? 'italic' : 'normal';
          break;
        case 'font-family':
          next.familyRaw = d.value;
          break;
        case 'line-height':
          next.lh = lineHeight(v);
          break;
        case 'letter-spacing':
          lsRaw = v;
          break;
        case 'text-transform':
          next.transform = v;
          break;
        case 'text-shadow':
          next.shadow = v;
          break;
      }
    }
    if (lsRaw !== undefined) {
      // an em letter spacing is fixed against the font size of the element that declares it
      const em = /^(-?[\d.]+)em$/.exec(lsRaw);
      const ls = lsRaw === 'normal' ? undefined : em ? Number(em[1]) * (next.size ?? 16) : px(lsRaw);
      if (lsRaw !== 'normal' && ls === undefined) throw new Error(`letter-spacing ${lsRaw} in ${key}`);
      next.ls = ls;
    }
    st = next;
  }
  const size = st.size;
  if (size === undefined) return undefined;
  const raw = st.familyRaw ?? 'var(--ui)';
  const famStack = c.res(raw);
  const first = splitTop(famStack, ',')[0].replace(/["']/g, '').trim();
  const family = FAMILY[first];
  if (!family) throw new Error(`unknown family ${famStack} in ${key}`);
  const role =
    key === 'wordmark'
      ? 'wordmark'
      : raw.includes('--display')
        ? 'display'
        : raw.includes('--book') || raw.includes('--rf')
          ? 'book'
          : raw.includes('--typed')
            ? 'typed'
            : 'ui';
  const spec: TextSpec = { role, family, weight: st.weight, style: st.style, fontSize: size };
  if (st.lh) spec.lineHeight = round(st.lh.unitless ? st.lh.n * size : st.lh.n);
  if (st.ls !== undefined) spec.letterSpacing = round(st.ls);
  if (st.transform && st.transform !== 'none') spec.textTransform = st.transform;
  if (st.shadow && st.shadow !== 'none') {
    const shadows = parseTextShadows(c.res(st.shadow), current);
    if (shadows.length) spec.textShadow = shadows;
  }
  return spec;
}

async function build(): Promise<Record<string, string>> {
  const { rules, roots } = await load();
  const html = await readFile(path.join(DESIGN, 'index.html'), 'utf8');
  const contexts = fontContexts(html, rules);
  if (process.argv.includes('--contexts')) console.log([...contexts].map(([c, a]) => `.${c} in .${a}`).join('\n'));
  const computed = makeCascade(rules, roots, contexts);

  // Representative selector and own declared properties for every key.
  const keys = new Map<string, { cs: Compound[]; sel: string; own: Set<string> }>();
  for (const r of rules) {
    const k = keys.get(r.key) ?? { cs: r.compounds, sel: r.sel, own: new Set<string>() };
    for (const d of r.decls) k.own.add(d.prop);
    keys.set(r.key, k);
  }

  const palette: Group = new Map();
  const colours: Group = new Map();
  const shadows: Group = new Map();
  const gradients: Group = new Map();
  const sizes: Group = new Map();
  const text: Group = new Map();

  // 3.1 palette
  for (const name of [...PALETTE_COLOURS, ...PALETTE_RGB]) {
    const [d, s] = THEMES.map((t) => {
      const v = roots[t].get(`--${name}`);
      if (v === undefined) throw new Error(`palette --${name} missing`);
      return PALETTE_RGB.includes(name) ? v.replace(/\s+/g, '') : normColour(v);
    });
    addPair(palette, camel(pascal(name)), d, s, `--${name}`);
  }

  // Root custom properties holding gradients or shadows (--sp-head, --press, ...).
  const rootScope = { day: roots.day, spooky: roots.spooky };
  const rootProps = new Set([...roots.day.keys(), ...roots.spooky.keys()]);
  const rulesKeys = new Set(keys.keys());
  for (const prop of rootProps) {
    const name = camel(pascal(prop.slice(2)));
    const [d, s] = THEMES.map((t) => {
      const raw = rootScope[t].get(prop);
      return raw === undefined ? undefined : resolveVars(raw, rootScope[t]);
    });
    if (SHADOW_VARS.has(prop)) {
      addPair(shadows, rulesKeys.has(name) ? `${name}Var` : name, d && parseShadows(d, undefined), s && parseShadows(s, undefined), `:root ${prop}`);
      continue;
    }
    const [ld, ls] = [d, s].map((x) => (x && GRAD.test(x.trim()) ? parseLayers(x) : undefined));
    if ((ld && hasGradient(ld)) || (ls && hasGradient(ls))) {
      addPair(gradients, rulesKeys.has(name) ? `${name}Var` : name, ld, ls, `:root ${prop}`);
    }
  }

  for (const [key, info] of keys) {
    const c = { day: computed(info.cs, 'day'), spooky: computed(info.cs, 'spooky') };
    const currentColour = (t: Theme): string | undefined => {
      const v = c[t].last.get('color');
      if (!v || v === 'inherit') return undefined;
      const n = normColour(c[t].res(v));
      return n === 'currentColor' ? undefined : n;
    };
    const per = <T>(fn: (t: Theme) => T): [T, T] => [fn('day'), fn('spooky')];
    const src = info.sel;

    // ---- colours (3.9) ----
    const colourOf = (t: Theme, prop: string): string | undefined => {
      const v = c[t].last.get(prop);
      if (v === undefined || v === 'inherit' || v === 'none') return undefined;
      const r = c[t].res(v);
      if (!isColourToken(r)) return undefined;
      const n = normColour(r);
      return n === 'currentColor' ? currentColour(t) : n;
    };
    const colourPairs: [string, [string | undefined, string | undefined]][] = [];
    for (const prop of COLOUR_PROPS) if (info.own.has(prop)) colourPairs.push([prop, per((t) => colourOf(t, prop))]);
    // background colour: the shorthand's final colour layer, or background-color
    const ownBg =
      info.own.has('background-color') ||
      rules.some((r) => r.key === key && r.decls.some((d) => d.prop === 'background' && parseLayers(resolveVars(d.value, roots.spooky)).some((l) => (l as { kind: string }).kind === 'colour')));
    if (ownBg) {
      colourPairs.push([
        'background',
        per((t) => {
          let colour: string | undefined;
          for (const d of c[t].list) {
            if (d.prop === 'background') {
              const layers = parseLayers(c[t].res(d.value));
              const last = layers[layers.length - 1] as { kind: string; colour?: string } | undefined;
              colour = last?.kind === 'colour' ? last.colour : 'transparent';
            } else if (d.prop === 'background-color') colour = normColour(c[t].res(d.value));
          }
          return colour === 'currentColor' ? currentColour(t) : colour;
        }),
      ]);
    }
    const sideColours = SIDES.map((s) => colourPairs.find(([p]) => p === `border-${s}-color`));
    const allSidesSame =
      sideColours.every(Boolean) &&
      sideColours.every((x) => JSON.stringify(x?.[1]) === JSON.stringify(sideColours[0]?.[1]));
    for (const [prop, [d, s]] of colourPairs) {
      if (allSidesSame && /^border-(right|bottom|left)-color$/.test(prop)) continue;
      const name = allSidesSame && prop === 'border-top-color' ? 'BorderColor' : prop === 'background-color' ? 'Background' : pascal(prop);
      if (prop === 'background-color' && colourPairs.some(([p]) => p === 'background')) continue;
      addPair(colours, key + name, d, s, src);
    }

    // ---- shadows (3.3) ----
    if (info.own.has('box-shadow')) {
      const [d, s] = per((t) => {
        const v = c[t].last.get('box-shadow');
        return v === undefined ? undefined : parseShadows(c[t].res(v), currentColour(t));
      });
      addPair(shadows, key, d, s, src);
    }

    // ---- gradients (3.4) ----
    const gradientOf = (t: Theme, props: string[]): object[] | undefined => {
      let decl: Decl | undefined;
      for (const d of c[t].list) if (props.includes(d.prop)) decl = d;
      if (!decl) return undefined;
      const value = c[t].res(decl.value);
      if (decl.prop === 'background-image') {
        const sz = c[t].last.get('background-size');
        const pos = c[t].last.get('background-position');
        return parseLayers(value, sz ? splitTop(c[t].res(sz), ',') : undefined, pos ? splitTop(c[t].res(pos), ',') : undefined);
      }
      return parseLayers(value);
    };
    const gradientSlots: [string, string[]][] = [
      ['', ['background', 'background-image']],
      ['Mask', ['mask-image']],
      ['BorderImage', ['border-image']],
    ];
    for (const [suffix, props] of gradientSlots) {
      if (!props.some((p) => info.own.has(p))) continue;
      const [d, s] = per((t) => gradientOf(t, props));
      if ((d && hasGradient(d)) || (s && hasGradient(s))) addPair(gradients, key + suffix, d, s, src);
    }
    for (const prop of info.own) {
      if (!prop.startsWith('--')) continue;
      const [d, s] = per((t) => {
        const v = c[t].scope.get(prop);
        if (v === undefined) return undefined;
        const r = c[t].res(v);
        return GRAD.test(r.trim()) || r.includes('-gradient(') ? parseLayers(r) : undefined;
      });
      if ((d && hasGradient(d)) || (s && hasGradient(s))) addPair(gradients, key + pascal(prop.slice(2)), d, s, `${src} ${prop}`);
    }

    // ---- text styles (6.4, 6.8) or icon sizes ----
    const icon = isIconKey(info.cs);
    if (!icon && [...TEXT_PROPS].some((p) => info.own.has(p))) {
      const [d, s] = per((t) => computeText(c[t], key, currentColour(t)));
      if (d && s) addPair(text, key, d, s, src);
    }

    // ---- sizes (3.5) ----
    const found = new Map<string, [number | undefined, number | undefined]>();
    const sizeOf = (t: Theme, prop: string): number | undefined => {
      const v = c[t].last.get(prop);
      if (v === undefined) return undefined;
      const r = c[t].res(v);
      // An SVG `stroke-width` may be a bare number of user units (`.sig { stroke-width: 1.25 }`).
      if (prop === 'stroke-width' && /^[\d.]+$/.test(r)) return Number(r);
      return px(r);
    };
    for (const prop of SIZE_PROPS) if (info.own.has(prop)) found.set(sizeName(prop), per((t) => sizeOf(t, prop)));
    if (icon && info.own.has('font-size')) found.set('FontSize', per((t) => sizeOf(t, 'font-size')));
    if (info.own.has('line-height')) found.set('LineHeight', per((t) => sizeOf(t, 'line-height')));
    if (info.own.has('transform')) {
      const [td, ts] = per((t) => {
        const v = c[t].last.get('transform');
        return v === undefined ? {} : transformValues(c[t].res(v));
      });
      for (const n of new Set([...Object.keys(td), ...Object.keys(ts)])) found.set(n, [td[n], ts[n]]);
    }
    const same = (names: string[]): boolean => {
      const vals = names.map((n) => found.get(n));
      if (vals.some((v) => !v || v[0] === undefined || v[1] === undefined)) return false;
      return vals.every((v) => v?.[0] === vals[0]?.[0] && v?.[1] === vals[0]?.[1]);
    };
    const merge = (names: string[], into: string): void => {
      if (!same(names)) return;
      const v = found.get(names[0]) as [number, number];
      for (const n of names) found.delete(n);
      found.set(into, v);
    };
    for (const p of ['Padding', 'Margin']) {
      merge(SIDES.map((s) => p + pascal(s)), p);
      merge([`${p}Top`, `${p}Bottom`], `${p}Vertical`);
      merge([`${p}Left`, `${p}Right`], `${p}Horizontal`);
    }
    merge(SIDES.map((s) => `Border${pascal(s)}Width`), 'BorderWidth');
    // Vertical radii (`a / b` in CSS) that equal the horizontal ones add nothing; only elliptical corners keep a Y token.
    for (const p of CORNER_PROP) {
      const h = found.get(pascal(p));
      const v = found.get(`${pascal(p)}Y`);
      if (v && h && v[0] === h[0] && v[1] === h[1]) found.delete(`${pascal(p)}Y`);
      else if (v && !h) found.delete(`${pascal(p)}Y`);
    }
    merge(CORNER_PROP.map((p) => pascal(p)), 'BorderRadius');
    merge(CORNER_PROP.map((p) => `${pascal(p)}Y`), 'BorderRadiusY');
    merge(['RowGap', 'ColumnGap'], 'Gap');
    for (const [n, [d, s]] of found) addPair(sizes, key + n, d, s, src);
  }

  // 22.6 face colours. No CSS rule holds them: each Face picker button in index.html sets its colour
  // inline (`<button class="av face" style="--fc:#7c2416" aria-label="Oxblood">`), the same in both
  // themes. Keyed `facesButtonFc` + the label in PascalCase (`facesButtonFcInkBlue`).
  const faceButtons = [...html.matchAll(/<button class="av face" style="--fc:(#[0-9a-fA-F]{3,6})"[^>]*aria-label="([^"]+)"/g)];
  if (faceButtons.length !== 6) throw new Error(`Expected 6 face colour buttons in index.html, found ${faceButtons.length}`);
  for (const [, hex, label] of faceButtons) {
    const name = `facesButtonFc${label.split(/\s+/).map((w) => w[0].toUpperCase() + w.slice(1).toLowerCase()).join('')}`;
    const colour = normColour(hex);
    addPair(colours, name, colour, colour, `.faces button --fc (index.html, ${label})`);
  }

  return {
    'palette.ts': emit('palette', 'PaletteKey', 'string', palette, ''),
    'colours.ts': emit('colours', 'RuleColourKey', 'string', colours, ''),
    'shadows.ts': emit('shadows', 'ShadowKey', 'readonly BoxShadowLayer[]', shadows, "import type { BoxShadowLayer } from '../types';\n"),
    'gradients.ts': emit('gradients', 'GradientKey', 'GradientToken', gradients, "import type { GradientToken } from '../types';\n"),
    'sizes.ts': emit('sizes', 'SizeKey', 'number', sizes, ''),
    'text.ts': emit('text', 'TextStyleKey', 'TextStyleSpec', text, "import type { TextStyleSpec } from '../types';\n"),
  };
}

// ---------------------------------------------------------------------------------------------
// Output

function ser(v: unknown): string {
  if (Array.isArray(v)) return `[${v.map(ser).join(', ')}]`;
  if (v && typeof v === 'object') {
    const entries = Object.entries(v).filter(([, x]) => x !== undefined);
    if (!entries.length) return '{}';
    return `{ ${entries.map(([k, x]) => `${/^[A-Za-z_$][\w$]*$/.test(k) ? k : `'${k}'`}: ${ser(x)}`).join(', ')} }`;
  }
  if (typeof v === 'string') return `'${v.replace(/\\/g, '\\\\').replace(/'/g, "\\'")}'`;
  return String(v);
}

function emit(group: string, keyType: string, valueType: string, g: Group, imports: string): string {
  const keys = [...g.keys()];
  const upper = group.toUpperCase();
  const comment = (p: Pair): string => ` // ${p.source.replace(/\s+/g, ' ')}`;
  const day = keys.map((k) => `  ${k}: ${ser(g.get(k)?.day)},${comment(g.get(k) as Pair)}`);
  const spooky = keys
    .filter((k) => ser(g.get(k)?.day) !== ser(g.get(k)?.spooky))
    .map((k) => `  ${k}: ${ser(g.get(k)?.spooky)},${comment(g.get(k) as Pair)}`);
  return [
    `// Generated by scripts/gen-tokens.ts from design/app.css and design/spooky.css. Do not edit: run \`npm run tokens\`.`,
    '// The comment after each entry is the Prototype selector (or custom property) it comes from.',
    imports,
    `export type ${keyType} =`,
    ...keys.map((k, i) => `  | '${k}'${i === keys.length - 1 ? ';' : ''}`),
    '',
    `/** Day_Theme values (\`:root\`). */`,
    `export const DAY_${upper}: Readonly<Record<${keyType}, ${valueType}>> = {`,
    ...day,
    '};',
    '',
    `/** Spooky_Theme values that differ from the Day_Theme (\`html.spooky\`, \`.spooky\` rules, spooky.css). */`,
    `export const SPOOKY_${upper}: Readonly<Partial<Record<${keyType}, ${valueType}>>> = {`,
    ...spooky,
    '};',
    '',
  ].join('\n');
}

async function main(): Promise<void> {
  const files = await build();
  await mkdir(OUT_DIR, { recursive: true });
  let stale = 0;
  for (const [name, text] of Object.entries(files)) {
    const file = path.join(OUT_DIR, name);
    if (CHECK) {
      const old = await readFile(file, 'utf8').catch(() => '');
      if (old !== text) {
        console.error(`stale: src/theme/generated/${name}`);
        stale++;
      }
    } else {
      await writeFile(file, text);
      const count = (text.match(/^ {2}\| '/gm) ?? []).length;
      console.log(`wrote src/theme/generated/${name} (${count} keys)`);
    }
  }
  if (stale) {
    console.error('Run `npm run tokens` to regenerate the theme tokens.');
    process.exit(1);
  }
}

main().catch((e: unknown) => {
  console.error(e instanceof Error ? e.message : e);
  process.exit(1);
});
