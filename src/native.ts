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

/**
 * The song chip belongs to the home screen, and only while nothing else needs that corner: it steps aside
 * while the search is in use, while a side menu is open (Steam marks its blurred backdrop visible) and
 * while the volume popup shows (it opens right there) and while an options menu or a confirmation window
 * is open (a game's options, power, restart…). Elsewhere it stays out of the way.
 */
export function chipYieldCss(): string {
  const away = "opacity: 0; transform: translateY(-10px) scale(.96); pointer-events: none;";
  const box = pick(modules("SearchAndTitleContainer", "SearchBox"), "SearchAndTitleContainer");
  const glass = modules("BackgroundGlass", "Visible");
  const backdrop = pick(glass, "BackgroundGlass");
  const shown = pick(glass, "Visible");
  const volume = modules("VolumePopin", "VolumePopinHidden");
  const popin = pick(volume, "VolumePopin");
  const hiddenPopin = pick(volume, "VolumePopinHidden");
  const home = pick(modules("RecentSection", "TabbedContent"), "RecentSection");
  const options = pick(modules("BasicContextMenuModal", "contextMenuItem"), "BasicContextMenuModal");
  const when = [
    box && `body:has(${box}.gpfocuswithin)`,
    box && `body:has(${box}:focus-within)`,
    backdrop && shown && `body:has(${backdrop}${shown})`,
    popin && hiddenPopin && `body:has(${popin}:not(${hiddenPopin}))`,
    home && `body:not(:has(${home}))`,
    options && `body:has(${options})`,
    "body:has(.ModalOverlayContent.active)",
  ].filter(Boolean) as string[];
  return when.length ? `${when.map(condition => `${condition} .amv-chip`).join(",\n")} { ${away} }` : "";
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
