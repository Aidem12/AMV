import { ClassModule, modules, pick, rules } from "./steam";

// Steam's own status items in the top bar (clock, battery, Wi-Fi, profile picture), found by the
// readable names of Steam's header styles. The ones AMV replaces are hidden with a style rule that
// keeps their space, so search and notifications never move; AMV draws its own over that space.
// If the header styles are not found, nothing is hidden and AMV draws nothing.

export type TopChoice = { clock: boolean; battery: boolean; wifi: boolean; avatar: boolean };

const headers = () => modules("Header", "HeaderItem", "Clock", "BatteryIcon");

function replaced(classes: ClassModule, top: TopChoice): string[] {
  const inHeader = (name: string) => `.${classes.Header} .${classes[name]}`;
  const list: string[] = [];
  if (top.clock) list.push(inHeader("Clock"));
  if (top.battery) list.push(inHeader("BatteryIcon"));
  if (top.wifi && classes.WirelessIcon) list.push(inHeader("WirelessIcon"));
  if (!top.avatar && classes.CurrentUserAvatar) list.push(`${inHeader("HeaderItem")}:has(.${classes.CurrentUserAvatar})`);
  return list;
}

/** The rule that hides the Steam items AMV replaces (empty when Steam's header is not recognised). */
export function headerCss(top: TopChoice): string {
  return rules(headers(), classes => {
    const list = replaced(classes, top);
    return list.length ? `${list.join(",\n")} { visibility: hidden !important; }` : "";
  });
}

export const CHIP_END = "--amv-chip-end";

/**
 * The song chip and Steam's search share the left of the bar. While the search is in use the chip steps
 * aside. On pages where Steam keeps the search field open (library, store…), the field starts after the
 * chip and stretches back to full width when it is used.
 */
export function chipYieldCss(): string {
  const search = modules("SearchAndTitleContainer", "SearchFieldBackground", "SearchBox");
  const box = pick(search, "SearchAndTitleContainer");
  if (!box) return "";
  const yieldRule = `body:has(${box}.gpfocuswithin) .amv-chip, body:has(${box}:focus-within) .amv-chip {
  opacity: 0; transform: translateY(-10px) scale(.96); pointer-events: none; }`;
  const field = pick(search, "SearchFieldBackground");
  const icon = pick(search, "SearchIconLeft");
  const input = pick(search, "SearchBox");
  const open = pick(search, "ForceExpanded");
  if (!field || !icon || !input || !open) return yieldRule;
  const idle = `body:has(.amv-chip-inner) ${box}${open}:not(.gpfocuswithin):not(:focus-within)`;
  const ease = ".35s cubic-bezier(.2, .8, .2, 1)";
  return `${yieldRule}
${field}, ${icon}, ${input} { transition: left ${ease}, transform ${ease}, padding ${ease} !important; }
${idle} ${field} { left: calc(var(${CHIP_END}, 0px) + 8px) !important; }
${idle} ${icon} { transform: translateX(calc(var(${CHIP_END}, 0px) - 5px)); }
${idle} ${input} { padding-left: calc(var(${CHIP_END}, 0px) - 5px) !important; }`;
}

export type Place = { top: number; height: number; right: number };

/** Where AMV draws its items: over the space of the Steam items it hides. Null when not found. */
export function findPlace(document: Document, top: TopChoice): Place | null {
  const width = document.defaultView?.innerWidth ?? 1280;
  for (const classes of headers()) {
    const header = document.querySelector(`.${classes.Header}`);
    const headerRect = header?.getBoundingClientRect();
    if (!header || !headerRect || headerRect.height <= 0 || headerRect.top < 0) continue;
    let right = -Infinity;
    for (const selector of replaced(classes, top)) {
      for (const element of document.querySelectorAll(selector)) {
        const rect = element.getBoundingClientRect();
        if (rect.width > 0) right = Math.max(right, rect.right);
      }
    }
    if (Number.isFinite(right)) return { top: headerRect.top, height: headerRect.height, right: Math.max(8, width - right) };
  }
  return null;
}
