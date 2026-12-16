import { classMap, findSP, getGamepadNavigationTrees } from "@decky/ui";

// Reaching Steam's interface without depending on its hashed class names.
//
// Steam builds its styles with names like `_23IDiI-F_FxXotrgpY71r8`, which change with each update. The
// readable names behind them (Menu, Item, Clock, BatteryIcon…) live in Steam's own style modules, which
// Decky collects in `classMap`. AMV asks for modules by those readable names and builds its rules from
// whatever hashed names this Steam version uses. If an update renames a readable name, the module is
// simply not found, no rule is written and that part of Steam keeps its own look.
//
// Steam sometimes ships the same styles twice under different hashed names (the menu does), so every
// rule is written once per matching module.

export const ROOT = "data-amv-root";
const MARKS = ["data-amv-entry", "data-amv-hidden", "data-amv-logo", "data-amv-running", "data-amv-motion"];

export type ClassModule = Record<string, string>;

/** Every Steam style module that has all of `keys`. */
export function modules(...keys: string[]): ClassModule[] {
  try {
    return (classMap ?? []).filter(module => !!module && keys.every(key => typeof module[key] === "string"));
  } catch {
    return [];
  }
}

/** One copy of a rule for each module (and nothing when there is none). */
export function rules(list: ClassModule[], rule: (classes: ClassModule) => string): string {
  return list.map(rule).join("\n");
}

/**
 * A selector matching `key` in any of the modules (`:is(.a, .b)` when Steam ships it twice), or null
 * when no module has it: a rule built from a null selector is left out.
 */
export function pick(list: ClassModule[], key: string): string | null {
  const names = [...new Set(list.map(module => module[key]).filter(Boolean))];
  if (!names.length) return null;
  return names.length === 1 ? `.${names[0]}` : `:is(${names.map(name => `.${name}`).join(", ")})`;
}

/** `build` with the selectors, or nothing if one of them is missing. */
export function rule(selectors: Array<string | null>, build: (...found: string[]) => string): string {
  return selectors.every(Boolean) ? build(...(selectors as string[])) : "";
}

/** The main Steam window (home, library, game pages, top bar). */
export function mainDocument(): Document | null {
  try { return findSP()?.document ?? null; } catch { return null; }
}

// The STEAM menu and the Quick Access menu are windows of their own. Each one registers a gamepad
// navigation tree under a fixed id; its element leads to that window's document.
export const MAIN_MENU = "MainNavMenuContainer";
export const QUICK_ACCESS = "QuickAccess-NA";

export function windowDocument(id: string): Document | null {
  try {
    const trees = getGamepadNavigationTrees() as Array<{ m_ID?: string; Root?: { Element?: Element } }> | undefined;
    return trees?.find(tree => tree?.m_ID === id)?.Root?.Element?.ownerDocument ?? null;
  } catch {
    return null;
  }
}

/** Puts (or updates) AMV's style sheet `key` in a window. */
export function placeSheet(document: Document, key: string, css: string) {
  const head = document.head ?? document.documentElement;
  let sheet = head.querySelector(`style[${ROOT}="${key}"]`) as HTMLStyleElement | null;
  if (!sheet) {
    sheet = document.createElement("style");
    sheet.setAttribute(ROOT, key);
    head.appendChild(sheet);
  }
  if (sheet.textContent !== css) sheet.textContent = css;
}

export function removeSheet(document: Document | null | undefined, key: string) {
  try { document?.querySelectorAll(`style[${ROOT}="${key}"]`).forEach(sheet => sheet.remove()); } catch { /* window gone */ }
}

/** Everything AMV added to every window goes away (used when the plugin stops). */
export function removeEverything() {
  for (const document of [mainDocument(), windowDocument(MAIN_MENU), windowDocument(QUICK_ACCESS)]) {
    try {
      document?.querySelectorAll(`[${ROOT}]`).forEach(element => element.remove());
      // Marks AMV leaves on Steam's own elements.
      for (const mark of MARKS) {
        document?.querySelectorAll(`[${mark}]`).forEach(element => element.removeAttribute(mark));
      }
      document?.querySelectorAll(`[style*="--amv-"]`).forEach(element => {
        (element as HTMLElement).style.removeProperty("--amv-logo");
      });
    } catch { /* window gone */ }
  }
}
