import { useEffect } from "react";
import { safety } from "./safety";
import { MAIN_MENU, QUICK_ACCESS, modules, placeSheet, removeSheet, rules, windowDocument } from "./steam";
import { useSettings } from "./settings";

// Glass for the STEAM menu (left) and the Quick Access menu (right): Steam's solid dark panels become
// translucent, so the game or page behind shows through (Steam already blurs it when a menu opens).
// The selection is a translucent white pill with a fine light ring; the current page keeps a small
// white mark. Only colours, borders and opacity/transform animations change: Steam's layout and
// navigation stay its own. The menu windows can be rebuilt by Steam, so the sheets are checked again
// every couple of seconds.

const KEY = "menus";
const CHECK_MS = 2000;
// Over Steam's own pages the menus are very clear (Steam already blurs and darkens the page behind them).
// Over a running game nothing darkens it, and a bright game (a white web page) would wash the text out,
// so with a game running the glass is deeper.
const GLASS = "background: rgba(10, 10, 12, .38) !important;";
const DEEP = "background: rgba(10, 10, 12, .66) !important;";
const SHADOW = "text-shadow: 0 1px 3px rgba(0, 0, 0, .55);";
const LINE = "rgba(255, 255, 255, .12)";
const PILL = "background: rgba(255, 255, 255, .2) !important; box-shadow: inset 0 0 0 1px rgba(255, 255, 255, .45) !important;";
const EASE = "cubic-bezier(.2, .8, .2, 1)";
const STAGGER = Array.from({ length: 12 }, (_, index) => index);

const KEYFRAMES = `
@keyframes amv-menu-in { from { opacity: 0; transform: translateX(-10px); } to { opacity: 1; transform: none; } }
@keyframes amv-tab-in { from { opacity: 0; transform: scale(.85); } to { opacity: 1; transform: none; } }
@media (prefers-reduced-motion: reduce) { [data-amv-motion] * { animation: none !important; } }`;

/** Items slide in one after another each time the menu opens (Steam marks the open menu). */
function opening(items: string): string {
  return `${items} { animation: amv-menu-in .38s ${EASE} both; }
${STAGGER.map(i => `${items}:nth-child(${i + 1}) { animation-delay: ${i * 22}ms; }`).join("\n")}`;
}

export function mainMenuCss(): string {
  const css = rules(modules("Menu", "ItemOuter", "Item", "Active", "ActiveDot", "ItemLabel"), c => `
.${c.Menu} { ${GLASS} border-right: 1px solid ${LINE} !important; box-shadow: none !important; ${SHADOW} }
.${c.Menu}:has(.${c.RunningAppIcon}) { ${DEEP} }
.${c.Item} { border-radius: 12px; margin: 0 10px; transition: background .2s ease, box-shadow .2s ease; }
.${c.Item}.${c.Active}:not(.gpfocus) { background: transparent !important; }
.${c.Item}.gpfocus { ${PILL} animation: none !important; }
.${c.Item}.gpfocus .${c.ItemLabel}, .${c.Item}.${c.Active} .${c.ItemLabel} { font-weight: 700; color: #fff; }
.${c.ActiveDot} { background: #fff !important; box-shadow: none !important; }
${c.FooterBoxShadow ? `.${c.FooterBoxShadow} { display: none !important; }` : ""}
${c.Open ? opening(`.${c.Menu}.${c.Open} .${c.ItemOuter}`) : ""}
${c.NavigationColumn ? `.${c.NavigationColumn} { ${DEEP} background-image: none !important; border-right: 1px solid ${LINE} !important; ${SHADOW} }` : ""}
${c.AppColumn ? `.${c.AppColumn} { background: rgba(10, 10, 12, .78) !important; }` : ""}
${c.NavigationMenuItem ? `.${c.NavigationMenuItem} { border-radius: 12px; margin: 0 10px; width: auto !important; transition: background .2s ease, box-shadow .2s ease; }
.${c.NavigationMenuItem}.gpfocus { ${PILL} animation: none !important; font-weight: 700; }` : ""}
${c.RunnningAppSeparator ? `.${c.RunnningAppSeparator} { background-image: linear-gradient(90deg, transparent, ${LINE}, transparent) !important; }` : ""}`);
  return css ? css + KEYFRAMES : "";
}

export function quickAccessCss(): string {
  const css = rules(modules("QuickAccessMenu", "Tab", "Selected", "Title"), c => `
.${c.QuickAccessMenu} { background: rgba(10, 10, 12, .55) !important; border-left: 1px solid ${LINE} !important; ${SHADOW} }
.${c.QuickAccessMenu} .${c.Title} { background: transparent !important; }
${c.Tabs ? `.${c.Tabs} { background: transparent !important; }` : ""}
.${c.Tab} { border-radius: 12px; transition: background .2s ease, box-shadow .2s ease; }
.${c.Tab}.${c.Selected} { ${PILL} }
.${c.Tab}.gpfocus:not(.${c.Selected}) { background: rgba(255, 255, 255, .12) !important; }
.${c.Tab} { animation: amv-tab-in .35s ${EASE} both; }
.${c.QuickAccessMenu} .DialogButton { background: rgba(255, 255, 255, .1) !important; color: #fff !important;
  border: 1px solid ${LINE} !important; transition: background .2s ease, box-shadow .2s ease; }
.${c.QuickAccessMenu} .DialogButton.gpfocus { ${PILL} color: #fff !important; }`);
  return css ? css + KEYFRAMES : "";
}

/** Keeps the glass sheets in both menu windows while `on`; takes them out when it stops. */
export function useMenus(on: boolean) {
  useEffect(() => {
    if (!on) return;
    const places: Array<[string, () => string]> = [[MAIN_MENU, mainMenuCss], [QUICK_ACCESS, quickAccessCss]];
    const touched = new Set<Document>();
    const check = () => {
      try {
        for (const [id, css] of places) {
          const document = windowDocument(id);
          const text = document && css();
          if (!document || !text) continue;
          placeSheet(document, KEY, text);
          document.body?.setAttribute("data-amv-motion", "");
          touched.add(document);
        }
      } catch (error) {
        safety.failed("menus", error);
      }
    };
    check();
    const timer = setInterval(check, CHECK_MS);
    return () => {
      clearInterval(timer);
      for (const document of touched) {
        removeSheet(document, KEY);
        try { document.body?.removeAttribute("data-amv-motion"); } catch { /* window gone */ }
      }
    };
  }, [on]);
}

/** A Decky global component that draws nothing: it only keeps the menus dressed. */
export function Menus() {
  const settings = useSettings();
  const off = safety.useOff("menus");
  useMenus(settings.enabled && settings.menus && !off);
  return null;
}
