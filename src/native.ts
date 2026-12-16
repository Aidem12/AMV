// Finding Steam's own status items (clock, battery, network, profile picture) in the top bar.
//
// Steam's class names change with its updates, so nothing here depends on them: the clock is the small
// text near the top that reads as a time, the battery the one that reads as a percentage. Their shared
// row is the status area. Inside it, the items that cannot be focused (status, not buttons) are hidden
// and AMV draws its own; buttons such as search and notifications stay Steam's own. If the clock is
// not found, nothing is hidden and AMV draws nothing (Steam's bar stays as it is).

export const HIDDEN = "data-amv-hidden";
export const ROOT = "data-amv-root";
const TOP_LIMIT = 90;
const TIME = /^\d{1,2}[:.]\d{2}(\s?[ap]\.?\s?m\.?)?$/i;
const PERCENT = /^\d{1,3}\s?%$/;
const FOCUSABLE = "button, a[href], [tabindex], [role='button']";

export type Status = {
  row: HTMLElement;
  /** Where AMV draws its own items (the place of the ones it hid), in viewport pixels. */
  box: { top: number; right: number; height: number; left: number };
  avatar: HTMLElement | null;
};

function nearTop(element: Element): DOMRect | null {
  const rect = element.getBoundingClientRect();
  return rect.width > 0 && rect.height > 0 && rect.top >= 0 && rect.top < TOP_LIMIT ? rect : null;
}

function findText(document: Document, pattern: RegExp): HTMLElement | null {
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    const text = node.textContent?.trim();
    const parent = node.parentElement;
    // AMV's own clock and battery read the same way: they never count.
    if (!text || text.length >= 12 || !pattern.test(text) || !parent || parent.closest(`[${ROOT}]`)) continue;
    if (nearTop(parent)) return parent;
  }
  return null;
}

/** The child of `row` that holds `element`. */
function childOf(row: HTMLElement, element: HTMLElement): HTMLElement | null {
  let node: HTMLElement | null = element;
  while (node && node.parentElement !== row) node = node.parentElement;
  return node;
}

function commonRow(a: HTMLElement, b: HTMLElement): HTMLElement | null {
  for (let node = a.parentElement; node; node = node.parentElement) {
    if (node.contains(b)) return node;
  }
  return null;
}

export function findStatus(document: Document): Status | null {
  if (!document?.body) return null;
  const clock = findText(document, TIME);
  if (!clock) return null;
  const percent = findText(document, PERCENT);
  let row = percent ? commonRow(clock, percent) : clock.parentElement?.parentElement ?? null;
  // The row has to be a top strip of the screen, never something as big as a page.
  if (!row || !nearTop(row) || row.getBoundingClientRect().height > TOP_LIMIT) row = null;
  if (!row) return null;
  const width = document.defaultView?.innerWidth ?? 1280;
  const avatarImage = [...row.querySelectorAll("img")].find(image => {
    const rect = image.getBoundingClientRect();
    return rect.width >= 20 && rect.width <= 72 && rect.right > width - 140;
  }) as HTMLElement | undefined;
  const avatar = avatarImage ? childOf(row, avatarImage) : null;
  const rowRect = row.getBoundingClientRect();
  return {
    row,
    avatar,
    box: { top: rowRect.top, right: width - rowRect.right, height: rowRect.height, left: rowRect.left },
  };
}

/** Status children of the row: the ones with no button inside (and not the profile picture). */
export function statusChildren(status: Status): HTMLElement[] {
  return [...status.row.children].filter((child): child is HTMLElement =>
    child instanceof HTMLElement && child !== status.avatar && !child.matches(FOCUSABLE) && !child.querySelector(FOCUSABLE));
}

/** Hides Steam's items (keeping their space, so search and notifications do not move). */
export function hide(elements: HTMLElement[]) {
  for (const element of elements) element.setAttribute(HIDDEN, "");
}

/** Everything AMV hid comes back. */
export function restoreAll(document: Document | null | undefined) {
  try {
    document?.querySelectorAll(`[${HIDDEN}]`).forEach(element => element.removeAttribute(HIDDEN));
  } catch {
    // The window is gone.
  }
}

/** The area the hidden items took, to draw AMV's own there. */
export function hiddenArea(elements: HTMLElement[], width: number): { left: number; right: number } | null {
  let left = Infinity;
  let right = -Infinity;
  for (const element of elements) {
    const rect = element.getBoundingClientRect();
    if (!rect.width) continue;
    left = Math.min(left, rect.left);
    right = Math.max(right, rect.right);
  }
  return Number.isFinite(left) ? { left, right: width - right } : null;
}
