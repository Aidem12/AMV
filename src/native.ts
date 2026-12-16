import { ClassModule, modules, pick, rules } from "./steam";

// Steam's own status items in the top bar (clock, battery, Wi-Fi, profile picture), found by the
// readable names of Steam's header styles. The ones AMV replaces are taken out, and the bar keeps, at its
// right end, exactly the room AMV's own items need: search, notifications and AMV's items then sit in one
// evenly spaced group. If the header styles are not found, nothing is hidden and AMV draws nothing.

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

/** Space kept between Steam's last button and AMV's items, and at the screen's edge. */
export const BAR_GAP = 0;
export const BAR_EDGE = 16;

/**
 * The rule that hides the Steam items AMV replaces and keeps `room` pixels for AMV's items at the end of
 * the bar (empty when Steam's header is not recognised).
 */
export function headerCss(top: TopChoice, room: number): string {
  return rules(headers(), classes => {
    const list = replaced(classes, top);
    if (!list.length) return "";
    return `${list.join(",\n")} { display: none !important; }
.${classes.Header}::after { content: ""; flex: none; width: ${Math.max(0, Math.round(room + BAR_GAP + BAR_EDGE))}px; }
${searchCss(classes)}
${buttonsCss(classes)}`;
  });
}

/**
 * The game search in the bar is left out (where it is not the page's title), and the remaining buttons
 * keep to the right with AMV's items.
 */
function searchCss(classes: ClassModule): string {
  const search = pick(modules("SearchAndTitleContainer", "SearchBox"), "SearchAndTitleContainer");
  if (!search) return "";
  const title = classes.Title ? `:not(:has(.${classes.Title}))` : "";
  const first = classes.NotificationsIcon ? `.${classes.Header} .${classes.HeaderItem}.${classes.NotificationsIcon}, .${classes.Header} .${classes.HeaderItem}:has(.${classes.NotificationsIcon})` : "";
  return `.${classes.Header} ${search}${title} { display: none !important; }
${first ? `${first} { margin-left: auto !important; }` : ""}`;
}

/**
 * Steam's buttons in the bar (notifications and the like): chosen, a small round glass light centred on
 * the icon, inside the bar's band, instead of Steam's white square.
 */
function buttonsCss(classes: ClassModule): string {
  if (!classes.Clickable) return "";
  const button = `.${classes.Header} .${classes.HeaderItem}.${classes.Clickable}`;
  return `${button} { transition: background .2s ease; }
${button}.gpfocus { box-shadow: none !important; color: #fff !important;
  background: radial-gradient(circle at center, rgba(255, 255, 255, .18) 0 12.5px, rgba(255, 255, 255, .32) 13px 14px, transparent 14.5px) !important; }
${button}.gpfocus svg { filter: drop-shadow(0 0 5px rgba(255, 255, 255, .55)); }
${button}.gpfocus svg * { fill: #fff !important; }`;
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

/** Where AMV draws its items: the right end of Steam's bar, in the room kept for them. Null when not found. */
export function findPlace(document: Document, top: TopChoice): Place | null {
  for (const classes of headers()) {
    const header = document.querySelector(`.${classes.Header}`);
    const headerRect = header?.getBoundingClientRect();
    if (!header || !headerRect || headerRect.height <= 0 || headerRect.top < 0) continue;
    // Steam's bar is only trusted when the items AMV replaces are where AMV expects them.
    if (!replaced(classes, top).some(selector => document.querySelector(selector))) continue;
    return { top: headerRect.top, height: headerRect.height, right: BAR_EDGE };
  }
  return null;
}
