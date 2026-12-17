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
export const BAR_GAP = 10;
export const BAR_EDGE = 16;

/**
 * The rule that hides the Steam items AMV replaces and keeps `room` pixels for AMV's items at the end of
 * the bar (empty when Steam's header is not recognised).
 */
export function headerCss(top: TopChoice, room: number, side = false): string {
  return rules(headers(), classes => {
    const list = replaced(classes, top);
    if (!list.length) return "";
    return `${list.join(",\n")} { display: none !important; }
.${classes.Header}::after { content: ""; flex: none; width: ${Math.max(0, Math.round(room + BAR_GAP + BAR_EDGE))}px; }
${searchCss(classes, side)}`;
  });
}

/**
 * On home and in the side menus' bars the game search is left out (the library and other pages keep it). Steam's bell and
 * download icon are left out everywhere: AMV draws its own, the bell only while there are notifications
 * not yet seen and the game being downloaded with its progress. The band Steam lays behind the bar while
 * a menu is open or the bar is chosen stays clear.
 */
function searchCss(classes: ClassModule, side: boolean): string {
  const search = pick(modules("SearchAndTitleContainer", "SearchBox"), "SearchAndTitleContainer");
  const home = pick(modules("RecentSection", "TabbedContent"), "RecentSection");
  const download = classes.HeaderDownloadContainer
    ? `.${classes.Header} .${classes.HeaderItem}:has(.${classes.HeaderDownloadContainer}), .${classes.Header} .${classes.HeaderDownloadContainer}`
    : "";
  const bell = classes.NotificationsIcon
    ? `.${classes.Header} .${classes.HeaderItem}.${classes.NotificationsIcon}, .${classes.Header} .${classes.HeaderItem}:has(.${classes.NotificationsIcon})`
    : "";
  const band = classes.OverrideHeaderBackground ? `.${classes.Header}.${classes.OverrideHeaderBackground}` : `.${classes.Header}`;
  return [
    search && home && `body:has(${home}) .${classes.Header} ${search} { display: none !important; }`,
    // Over a game the side menus draw their own bar, where the search has nothing to do.
    search && side && `.${classes.Header} ${search} { display: none !important; }`,
    // With the game in front Steam draws its bar (with the search) in the main window, under the side menus.
    search && `body[data-amv-ingame] .${classes.Header} ${search} { display: none !important; }`,
    search && `.${classes.Header} ${search} { max-width: min(340px, 40vw) !important; margin-right: auto !important; }`,
    steamItemsCss(classes),
    bell && `${bell} { display: none !important; }`,
    download && `${download} { display: none !important; }`,
    `.${classes.Header}, ${band} { background: transparent !important; box-shadow: none !important; border: none !important; }
${band}::before, .${classes.Header}::before { background: transparent !important; box-shadow: none !important; border: none !important;
  backdrop-filter: none !important; }`,
  ].filter(Boolean).join("\n");
}

/**
 * Steam adds buttons of its own to the bar now and then: the system update (a gear), a drive that needs
 * formatting, family view, a connection warning, voice chat, unread chats, the profile picture. AMV leaves
 * them where Steam puts them, just left of AMV's items, each in a round spot of its own, and the D-pad
 * reaches them like AMV's buttons (see barnav). Chosen, they get the same light circle.
 */
function steamItemsCss(classes: ClassModule): string {
  const item = `.${classes.Header} .${classes.HeaderItem}`;
  return `${item} { position: relative; background: transparent !important; box-shadow: none !important;
  animation: amv-steam-in .45s cubic-bezier(.34, 1.36, .64, 1) backwards; }
@keyframes amv-steam-in { from { opacity: 0; transform: scale(.5); } to { opacity: 1; transform: none; } }
${item}::before { content: ""; position: absolute; left: 50%; top: 50%; width: 32px; height: 32px; margin: -16px 0 0 -16px;
  border-radius: 50%; pointer-events: none; opacity: 0; transform: scale(.6); background: rgba(255, 255, 255, .18);
  box-shadow: inset 0 0 0 1px rgba(255, 255, 255, .3); transition: opacity .2s ease, transform .35s cubic-bezier(.34, 1.36, .64, 1); }
${item}.amv-nav-focus::before, ${item}.gpfocus::before { opacity: 1; transform: none; }
${item} svg { transition: filter .2s ease; }
${item}.amv-nav-focus svg, ${item}.gpfocus svg { filter: drop-shadow(0 0 6px rgba(255, 255, 255, .5)); }`;
}

/**
 * The song chip belongs to the home screen, and only while nothing else needs that corner: it steps aside
 * while a side menu is open (Steam marks its blurred backdrop visible) and
 * while the volume popup shows (it opens right there) and while an options menu or a confirmation window
 * is open (a game's options, power, restart…). Elsewhere it stays out of the way.
 */
export function chipYieldCss(): string {
  const away = "opacity: 0; transform: translateY(-10px) scale(.96); pointer-events: none;";
  const glass = modules("BackgroundGlass", "Visible");
  const backdrop = pick(glass, "BackgroundGlass");
  const shown = pick(glass, "Visible");
  const volume = modules("VolumePopin", "VolumePopinHidden");
  const popin = pick(volume, "VolumePopin");
  const hiddenPopin = pick(volume, "VolumePopinHidden");
  const home = pick(modules("RecentSection", "TabbedContent"), "RecentSection");
  const options = pick(modules("BasicContextMenuModal", "contextMenuItem"), "BasicContextMenuModal");
  const when = [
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
    // Over a game the Quick Access window's bar spans only the panel, not the whole window.
    const width = document.defaultView?.innerWidth ?? headerRect.right;
    return { top: headerRect.top, height: headerRect.height, right: Math.max(0, Math.round(width - headerRect.right)) + BAR_EDGE };
  }
  return null;
}
