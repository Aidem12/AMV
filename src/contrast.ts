// Automatic contrast: the bar is transparent, so over a bright picture (a white sky, a light menu) its
// white text would get lost. AMV looks at the picture right under the bar, and the brighter it is the
// more it darkens the soft shade behind the bar's items. Pictures are measured once (8×4 pixels).

const SAMPLE_W = 8;
const SAMPLE_H = 4;
const KEPT = 60;
const measured = new Map<string, number | null>();

/** 0 (dark) … 1 (bright) for the top band of an image, or null when it cannot be read. */
function brightness(image: HTMLImageElement): number | null {
  const key = image.currentSrc || image.src;
  if (!key) return null;
  if (measured.has(key)) return measured.get(key) ?? null;
  let value: number | null = null;
  try {
    if (!image.complete || !image.naturalWidth) return null;
    const canvas = image.ownerDocument.createElement("canvas");
    canvas.width = SAMPLE_W;
    canvas.height = SAMPLE_H;
    const context = canvas.getContext("2d", { willReadFrequently: true });
    if (!context) return null;
    // Only the top fifth of the picture sits under the bar.
    context.drawImage(image, 0, 0, image.naturalWidth, image.naturalHeight / 5, 0, 0, SAMPLE_W, SAMPLE_H);
    const pixels = context.getImageData(0, 0, SAMPLE_W, SAMPLE_H).data;
    let total = 0;
    for (let index = 0; index < pixels.length; index += 4) {
      total += (.2126 * pixels[index] + .7152 * pixels[index + 1] + .0722 * pixels[index + 2]) / 255;
    }
    value = total / (pixels.length / 4);
  } catch {
    value = null; // A picture from another site cannot be read: the normal shade is used.
  }
  measured.set(key, value);
  if (measured.size > KEPT) measured.delete(measured.keys().next().value as string);
  return value;
}

/** The brightness behind a point of the screen, from the pictures under it. */
export function brightnessAt(document: Document, x: number, y: number): number | null {
  try {
    for (const element of document.elementsFromPoint(x, y)) {
      if (element instanceof HTMLImageElement) {
        const value = brightness(element);
        if (value != null) return value;
      }
    }
  } catch {
    // Nothing to measure.
  }
  return null;
}

/** How dark the shade behind the items is (.18 over dark pictures, up to .5 over bright ones). */
export function shadeFor(value: number | null): number {
  if (value == null) return .22;
  return Math.round((.18 + Math.max(0, value - .35) * .5) * 100) / 100;
}
