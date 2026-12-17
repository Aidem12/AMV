import { useEffect } from "react";
import { safety } from "./safety";
import { mainDocument, modules, pick } from "./steam";

// The top bar with the D-pad. On home, Up from the row of games goes to Vitrum's bar (the song first) instead
// of Steam's hidden search; Left and Right move along every button in the bar (the song, Steam's own
// buttons such as the system update, the download, the running game, notifications, Wi-Fi, battery), A
// presses the chosen one, and Down or B go back to the games. If Steam's focus lands in
// its own bar some other way, the same happens from there.
//
// The bar is drawn by Vitrum outside Steam's gamepad map, so Vitrum follows the presses itself: Steam sends each
// press to the focused element as a DOM event, and Vitrum listens before it does and takes only the presses it
// handles while the bar is chosen. The focus itself stays where Steam had it.

const UP = 9;
const DOWN = 10;
const LEFT = 11;
const RIGHT = 12;
const OK = 1;
const CANCEL = 2;
const CHECK_MS = 2000;
export const NAV_ATTRIBUTE = "data-amv-nav";
const CHOSEN = "amv-nav-focus";

type Origin = "row" | "header";
let chosen: HTMLElement | null = null;
// Steam may send A (and B) twice, as a button and as "ok"/"cancel": the second one is taken too.
let pressed = 0;
const TWICE_MS = 400;
const recent = () => Date.now() - pressed < TWICE_MS;
let origin: Origin | null = null;
let selectors: { row: string | null; header: string | null; steam: string | null } | null = null;

function places() {
  if (!selectors) {
    const bar = modules("Header", "HeaderItem", "Clock", "Clickable");
    const header = pick(modules("Header", "HeaderItem", "Clock"), "Header");
    const item = pick(bar, "HeaderItem");
    const clickable = pick(bar, "Clickable");
    selectors = {
      row: pick(modules("RecentGamesContainer", "RecentGamesInnerContainer"), "RecentGamesInnerContainer"),
      header,
      // The buttons Steam itself shows in the bar (system update, connection warning, voice chat…).
      steam: header && item && clickable ? `${header} ${item}${clickable}` : null,
    };
  }
  return selectors;
}

function inside(target: EventTarget | null, selector: string | null): boolean {
  const element = target as Element | null;
  return !!selector && !!element?.closest?.(selector);
}

/** The bar's buttons that can be seen now, Vitrum's and Steam's own, left to right. */
export function buttons(document: Document): HTMLElement[] {
  const steam = places().steam;
  return [...document.querySelectorAll<HTMLElement>(`[${NAV_ATTRIBUTE}]${steam ? `, ${steam}` : ""}`)]
    .filter(element => {
      const rect = element.getBoundingClientRect();
      const style = document.defaultView?.getComputedStyle(element.closest(".amv-chip, .amv-bar") ?? element);
      return rect.width > 0 && rect.height > 0 && style?.opacity !== "0" && !element.closest(".amv-leaving");
    })
    .sort((a, b) => a.getBoundingClientRect().left - b.getBoundingClientRect().left);
}

function choose(element: HTMLElement | null) {
  chosen?.classList.remove(CHOSEN);
  chosen = element;
  chosen?.classList.add(CHOSEN);
}

function leave() {
  choose(null);
  origin = null;
}

/** While the bar is chosen, A and B belong to it (quick start leaves them alone). */
export function barChosen(): boolean {
  return !!chosen?.isConnected;
}

function take(event: Event) {
  event.stopPropagation();
  event.preventDefault();
}

function onButton(event: Event) {
  try {
    const button = (event as CustomEvent<{ button?: number }>).detail?.button;
    const document = (event.target as Node | null)?.ownerDocument;
    if (!document) return;
    if (!barChosen()) {
      if (button !== UP || !inside(event.target, places().row)) return;
      // Up from the games never reaches Steam's search; it goes to the bar when there is something there.
      take(event);
      const list = buttons(document);
      if (list.length) { origin = "row"; choose(list[0]); }
      return;
    }
    const list = buttons(document);
    const at = chosen ? list.indexOf(chosen) : -1;
    if (at < 0) { leave(); return; }
    if (button === LEFT || button === RIGHT) {
      take(event);
      choose(list[Math.min(list.length - 1, Math.max(0, at + (button === LEFT ? -1 : 1)))]);
    } else if (button === UP) {
      take(event);
    } else if (button === OK) {
      take(event);
      pressed = Date.now();
      chosen?.click();
    } else if (button === DOWN || button === CANCEL) {
      // From the games the focus is still on them; from Steam's bar, Steam moves it down itself.
      if (origin === "row" || button === CANCEL) take(event);
      if (button === CANCEL) pressed = Date.now();
      leave();
    } else {
      leave();
    }
  } catch (error) {
    leave();
    safety.failed("topbar", error);
  }
}

function onOk(event: Event) {
  if (recent()) { take(event); return; }
  if (!barChosen()) return;
  take(event);
  pressed = Date.now();
  chosen?.click();
}

function onCancel(event: Event) {
  if (recent()) { take(event); return; }
  if (!barChosen()) return;
  take(event);
  pressed = Date.now();
  leave();
}

function onFocus(event: Event) {
  try {
    const document = (event.target as Node | null)?.ownerDocument;
    if (!document) return;
    if (inside(event.target, places().header)) {
      // Only on home, where the search is left out; elsewhere Steam's bar (and its search) work as usual.
      const row = places().row;
      if (barChosen() || !row || !document.querySelector(row)) return;
      const list = buttons(document);
      if (list.length) { origin = "header"; choose(list[0]); }
    } else if (barChosen()) {
      leave();
    }
  } catch (error) {
    leave();
    safety.failed("topbar", error);
  }
}

const EVENTS: Array<[string, (event: Event) => void]> = [
  ["vgp_onbuttondown", onButton],
  ["vgp_onok", onOk],
  ["vgp_oncancel", onCancel],
  ["focusin", onFocus],
];

/** Follows the D-pad for the top bar while `on`. */
export function useBarNav(on: boolean) {
  useEffect(() => {
    if (!on) return;
    let document: Document | null = null;
    const detach = () => {
      try { for (const [name, listener] of EVENTS) document?.removeEventListener(name, listener, true); } catch { /* window gone */ }
      document = null;
      leave();
    };
    const attach = () => {
      const current = mainDocument();
      if (current === document) return;
      detach();
      document = current;
      for (const [name, listener] of EVENTS) document?.addEventListener(name, listener, true);
    };
    attach();
    const timer = setInterval(attach, CHECK_MS);
    return () => {
      clearInterval(timer);
      detach();
    };
  }, [on]);
}
