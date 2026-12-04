/**
 * Where the Guide's pieces go for one step: the lit hole round the target, the dialog in the half of
 * the screen away from it, and Folio hovering between the two, leaning and looking toward the hole.
 *
 * Pure: no React or React Native import. Every box is in window points.
 */
import type { TargetPart } from './tours';

export interface Box {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
}

export interface Hole extends Box {
  readonly radius: number;
}

/** The window and its safe insets. */
export interface GuideFrame {
  readonly width: number;
  readonly height: number;
  readonly top: number;
  readonly bottom: number;
}

export type DialogSide = 'top' | 'bottom';

export interface BookSpot {
  /** Folio's centre. */
  readonly x: number;
  readonly y: number;
  /** Degrees, clockwise: Folio leans toward the hole. */
  readonly tilt: number;
  /** Where the eyes look, each from -1 to 1. */
  readonly lookX: number;
  readonly lookY: number;
  readonly scale: number;
}

/** Folio's box (the ghost's tail hangs inside it). */
export const BOOK_SIZE = { width: 72, height: 84 } as const;
/** Light round the target. */
export const HOLE_PAD = 8;
const HOLE_MAX_RADIUS = 20;
/** The dialog's distance from the safe edges and the screen's sides. */
export const DIALOG_MARGIN = 16;
/** Room above a top dialog for its name plate, which stands over the dialog's top edge. */
export const PLATE_ROOM = 18;
/** Between the hole and Folio. */
const BOOK_GAP = 10;
/** How far Folio may sit on the dialog's edge when the hole is close to it. */
const PERCH = 14;
/** Folio's distance from the screen's sides. */
const SIDE_MARGIN = 10;
const MAX_TILT = 16;
/** The greeting points at nothing: Folio is larger, over the dialog's middle. */
const HELLO_SCALE = 1.35;

/** The lit hole: the target, or the named part of it, with light round it. */
export function litHole(target: Box, part?: TargetPart, round?: number): Hole {
  const box =
    part === undefined
      ? target
      : {
          x: target.x + target.width * part.x0,
          y: target.y + target.height * part.y0,
          width: target.width * (part.x1 - part.x0),
          height: target.height * (part.y1 - part.y0),
        };
  const x = box.x - HOLE_PAD;
  const y = box.y - HOLE_PAD;
  const width = box.width + 2 * HOLE_PAD;
  const height = box.height + 2 * HOLE_PAD;
  return { x, y, width, height, radius: round ?? Math.min(HOLE_MAX_RADIUS, height / 2) };
}

/** One hole per named part of the target, or one round the whole target. */
export function litHoles(target: Box, parts?: readonly TargetPart[], round?: number): Hole[] {
  return parts === undefined || parts.length === 0 ? [litHole(target, undefined, round)] : parts.map((p) => litHole(target, p, round));
}

/** The box round every hole: where Folio and the dialog place themselves. */
export function unionHole(holes: readonly Hole[]): Hole | null {
  if (holes.length === 0) return null;
  if (holes.length === 1) return holes[0];
  const x = Math.min(...holes.map((h) => h.x));
  const y = Math.min(...holes.map((h) => h.y));
  const right = Math.max(...holes.map((h) => h.x + h.width));
  const bottom = Math.max(...holes.map((h) => h.y + h.height));
  return { x, y, width: right - x, height: bottom - y, radius: holes[0].radius };
}

/** Whether two sets of holes are the same within `tolerance` points (a target that has not moved). */
export function sameHoles(a: readonly Hole[], b: readonly Hole[], tolerance = 1.5): boolean {
  return (
    a.length === b.length &&
    a.every((h, i) => {
      const o = b[i];
      return (
        Math.abs(h.x - o.x) <= tolerance &&
        Math.abs(h.y - o.y) <= tolerance &&
        Math.abs(h.width - o.width) <= tolerance &&
        Math.abs(h.height - o.height) <= tolerance
      );
    })
  );
}

/** The dialog takes the half of the screen the hole is not in; with no hole, the bottom. */
export function dialogSide(hole: Hole | null, frame: GuideFrame): DialogSide {
  if (hole === null) return 'bottom';
  return hole.y + hole.height / 2 < frame.height / 2 ? 'bottom' : 'top';
}

/** The dialog's top edge in the window, for its measured height. */
export function dialogTop(side: DialogSide, dialogHeight: number, frame: GuideFrame): number {
  return side === 'bottom'
    ? frame.height - frame.bottom - DIALOG_MARGIN - dialogHeight
    : frame.top + DIALOG_MARGIN + PLATE_ROOM;
}

function clamp(n: number, lo: number, hi: number): number {
  return Math.min(hi, Math.max(lo, n));
}

/**
 * Folio's place: just outside the hole on the dialog's side, over the hole's middle, never further
 * onto the dialog than a perch on its edge. With no hole, over the dialog's middle, looking out.
 */
export function bookSpot(hole: Hole | null, side: DialogSide, dialog: { readonly top: number; readonly height: number }, frame: GuideFrame): BookSpot {
  const w = BOOK_SIZE.width;
  const h = BOOK_SIZE.height;
  if (hole === null) {
    return { x: frame.width / 2, y: dialog.top - (h * HELLO_SCALE) / 2 - BOOK_GAP, tilt: 0, lookX: 0, lookY: 0.2, scale: HELLO_SCALE };
  }
  const cx = hole.x + hole.width / 2;
  const cy = hole.y + hole.height / 2;
  const x = clamp(cx, SIDE_MARGIN + w / 2, frame.width - SIDE_MARGIN - w / 2);
  const y =
    side === 'bottom'
      ? Math.min(hole.y + hole.height + BOOK_GAP + h / 2, dialog.top - h / 2 + PERCH)
      : Math.max(hole.y - BOOK_GAP - h / 2, dialog.top + dialog.height + h / 2 - PERCH);
  const dx = cx - x;
  const dy = cy - y;
  const distance = Math.hypot(dx, dy);
  if (distance < 1) return { x, y, tilt: 0, lookX: 0, lookY: 0, scale: 1 };
  // leaning its top toward a hole above, its foot toward one below
  const lean = (dx / distance) * MAX_TILT * (dy < 0 ? 1 : -1);
  return { x, y, tilt: clamp(lean, -MAX_TILT, MAX_TILT), lookX: dx / distance, lookY: dy / distance, scale: 1 };
}

/** The name plate stands on the dialog's side away from Folio, so Folio never hides it. */
export function plateSide(book: BookSpot, frame: GuideFrame): 'left' | 'right' {
  return book.x < frame.width / 2 ? 'right' : 'left';
}

/** Whether a target's box is wholly inside the band of the screen its frame leaves clear. */
export function inBand(box: Box, band: { readonly top: number; readonly bottom: number }, frame: GuideFrame): boolean {
  return box.width > 0 && box.height > 0 && box.y >= band.top && box.y + box.height <= band.bottom && box.x + box.width > 0 && box.x < frame.width;
}

/** Whether any of a target is on the screen (the Reader_Screen's page runs past it, under the system bars). */
export function onScreen(box: Box, frame: GuideFrame): boolean {
  return box.width > 0 && box.height > 0 && box.y < frame.height && box.y + box.height > 0 && box.x < frame.width && box.x + box.width > 0;
}

/**
 * The scroll offset that brings a target into the clear band: its top a third of the way down the
 * band, or as near as the content allows.
 */
export function revealOffset(contentTop: number, band: { readonly top: number; readonly bottom: number }): number {
  return Math.max(0, contentTop - band.top - (band.bottom - band.top) / 3);
}
