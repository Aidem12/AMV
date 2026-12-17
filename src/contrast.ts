// Automatic contrast: the bar and the volume popup are transparent, so their ink follows what is behind
// them: white over dark pictures and pages, near-black over bright ones. Vitrum reads what is right under
// them in Steam's window: a picture (measured once per spot, a few pixels) or a solid background colour.
// A running game is drawn apart from Steam's windows and cannot be read: over a game the ink stays white,
// with its soft dark shade.

import { ROOT } from "./steam";

const SAMPLE_W = 8;
const SAMPLE_H = 4;
const KEPT = 120;
// The spot measured around a point, in screen pixels.
const SPOT_W = 60;
const SPOT_H = 16;
const measured = new Map<string, number | null>();

/** 0 (dark) … 1 (bright) for the part of a picture drawn around (x, y), or null when it cannot be read. */
function brightnessNear(image: HTMLImageElement, x: number, y: number): number | null {
  const source = image.currentSrc || image.src;
  if (!source || !image.complete || !image.naturalWidth || !image.naturalHeight) return null;
  const rect = image.getBoundingClientRect();
  if (!rect.width || !rect.height) return null;
  // Steam's pictures fill their box (object-fit: cover): the box's point maps into the picture this way.
  const scale = Math.max(rect.width / image.naturalWidth, rect.height / image.naturalHeight);
  const left = rect.left + (rect.width - image.naturalWidth * scale) / 2;
  const top = rect.top + (rect.height - image.naturalHeight * scale) / 2;
  const width = Math.min(image.naturalWidth, SPOT_W / scale);
  const height = Math.min(image.naturalHeight, SPOT_H / scale);
  const sx = Math.max(0, Math.min(image.naturalWidth - width, (x - left) / scale - width / 2));
  const sy = Math.max(0, Math.min(image.naturalHeight - height, (y - top) / scale - height / 2));
  const key = `${source}|${Math.round(sx / 24)}|${Math.round(sy / 24)}|${Math.round(width)}`;
  if (measured.has(key)) return measured.get(key) ?? null;
  let value: number | null = null;
  try {
    const canvas = image.ownerDocument.createElement("canvas");
    canvas.width = SAMPLE_W;
    canvas.height = SAMPLE_H;
    const context = canvas.getContext("2d", { willReadFrequently: true });
    if (!context) return null;
    context.drawImage(image, sx, sy, width, height, 0, 0, SAMPLE_W, SAMPLE_H);
    const pixels = context.getImageData(0, 0, SAMPLE_W, SAMPLE_H).data;
    let total = 0;
    for (let index = 0; index < pixels.length; index += 4) {
      total += (.2126 * pixels[index] + .7152 * pixels[index + 1] + .0722 * pixels[index + 2]) / 255;
    }
    value = total / (pixels.length / 4);
  } catch {
    value = null; // A picture from another site cannot be read.
  }
  measured.set(key, value);
  if (measured.size > KEPT) measured.delete(measured.keys().next().value as string);
  return value;
}

/** A dimming filter on the picture (Steam's home art is drawn darker than it is). */
function dimmed(style: CSSStyleDeclaration | undefined): number {
  const match = /brightness\(([\d.]+)\)/.exec(style?.filter ?? "");
  return match ? Number(match[1]) || 1 : 1;
}

/** A solid background colour's brightness (0 … 1), or null when it is (nearly) see-through. */
function solid(color: string | undefined): number | null {
  const match = /rgba?\(([\d.]+),\s*([\d.]+),\s*([\d.]+)(?:,\s*([\d.]+))?\)/.exec(color ?? "");
  if (!match) return null;
  const alpha = match[4] == null ? 1 : Number(match[4]);
  if (alpha < .6) return null;
  return (.2126 * Number(match[1]) + .7152 * Number(match[2]) + .0722 * Number(match[3])) / 255;
}

/**
 * 0 (dark) … 1 (bright): what Steam's window shows behind a point, from the first picture or solid
 * colour under it. Vitrum's own items, and whatever matches `skip`, are looked through. Null when nothing
 * can be read (over a game).
 */
export function backgroundAt(document: Document, x: number, y: number, skip?: string | null): number | null {
  try {
    for (const element of document.elementsFromPoint(x, y)) {
      if (element.closest(`[${ROOT}]`) || (skip && element.closest(skip))) continue;
      const style = document.defaultView?.getComputedStyle(element);
      if (element.tagName === "IMG") {
        const value = brightnessNear(element as HTMLImageElement, x, y);
        if (value != null) return value * dimmed(style);
        continue;
      }
      const value = solid(style?.backgroundColor);
      if (value != null) return value;
    }
  } catch {
    // Nothing to measure.
  }
  return null;
}

/** The average over a few points (unreadable points are left out; null when none could be read). */
export function backgroundAlong(document: Document, points: Array<[number, number]>, skip?: string | null): number | null {
  const values = points.map(([x, y]) => backgroundAt(document, x, y, skip)).filter((value): value is number => value != null);
  return values.length ? values.reduce((sum, value) => sum + value, 0) / values.length : null;
}

export type Ink = "light" | "dark";

/**
 * White ink over dark backgrounds, near-black over bright ones. Between the two thresholds the ink stays
 * as it was, so a background close to the middle does not make it flicker.
 */
export function inkFor(value: number | null, previous: Ink): Ink {
  if (value == null) return "light";
  if (value > .62) return "dark";
  if (value < .5) return "light";
  return previous;
}

/** How dark the shade behind white items is (.18 over dark backgrounds, up to .5 over bright ones). */
export function shadeFor(value: number | null): number {
  if (value == null) return .22;
  return Math.round((.18 + Math.max(0, value - .35) * .5) * 100) / 100;
}
