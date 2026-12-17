import { Navigation, Router } from "@decky/ui";
import { useEffect } from "react";
import { barChosen } from "./barnav";
import { safety } from "./safety";
import { mainDocument, modules, pick } from "./steam";

// Quick start (optional, off by default): on the home row, A starts the selected game straight away, as on
// a console, and X opens its page (still there, with all its options). Only the gamepad on the home row
// changes: a touch still opens the page, and a game that is not installed, or any game while another one
// is running, gets Steam's usual A.
//
// Steam opens the game's page whenever a game starts (to show its progress there). After A, Vitrum skips
// that one opening, for that game and for a few seconds, so the game opens from the home row itself;
// Steam's questions and errors about the launch are dialogs and still show.
//
// Steam sends each gamepad press to the focused element as a DOM event ("vgp_onok" for A,
// "vgp_onbuttondown" with the button number for the others). Vitrum listens before the game's capsule does
// and only takes the press when it handles it; the listeners go away when Vitrum stops.

const BUTTON_X = 3;
const CHECK_MS = 2000;
type Overview = { gameid?: string; installed?: boolean; BIsUnreleased?: () => boolean };
type AppStore = { GetAppOverviewByAppID(id: number): Overview | null };
type Apps = { RunGame(gameId: string, launchOptions: string, unknown: number, launchSource: number): void };
type Navigator = { App?: (appId: number | string, ...rest: unknown[]) => unknown };
type Windows = { WindowStore?: { GamepadUIMainWindowInstance?: { Navigator?: Navigator } } };

const SKIP_MS = 4000;

function store(): AppStore | undefined {
  return (globalThis as unknown as { appStore?: AppStore }).appStore;
}

function apps(): Apps | undefined {
  return (globalThis as unknown as { SteamClient?: { Apps?: Apps } }).SteamClient?.Apps;
}

let rowSelector: string | null | undefined;

/** The app id of the home capsule a press went to (null for anything else). */
function homeGame(target: EventTarget | null): string | null {
  if (rowSelector === undefined) rowSelector = pick(modules("RecentGamesContainer", "RecentGamesInnerContainer"), "RecentGamesInnerContainer");
  const element = target as Element | null;
  if (!rowSelector || !element?.closest?.(rowSelector)) return null;
  const art = element.querySelector?.("img")?.getAttribute("src") ?? "";
  return /(?:assets|customimages)\/(\d+)/.exec(art)?.[1] ?? null;
}

/** Lets Steam open every page but `appId`'s, once, for a few seconds. */
function skipPage(appId: string) {
  const navigator = (globalThis as unknown as { SteamUIStore?: Windows }).SteamUIStore?.WindowStore?.GamepadUIMainWindowInstance?.Navigator;
  const open = navigator?.App;
  if (!navigator || typeof open !== "function") return;
  const restore = () => {
    try { if (navigator.App === skip) navigator.App = open; } catch { /* Steam changed */ }
  };
  const skip = (id: number | string, ...rest: unknown[]) => {
    if (String(id) === appId) {
      restore();
      return undefined;
    }
    return open.call(navigator, id, ...rest);
  };
  navigator.App = skip;
  setTimeout(restore, SKIP_MS);
}

function gameRunning(): boolean {
  try { return !!(Router as unknown as { MainRunningApp?: unknown })?.MainRunningApp; } catch { return false; }
}

function onOk(event: Event) {
  try {
    const id = homeGame(event.target);
    if (!id || gameRunning() || barChosen()) return;
    const app = store()?.GetAppOverviewByAppID(Number(id));
    const run = apps()?.RunGame;
    if (!app?.installed || !app.gameid || app.BIsUnreleased?.() || typeof run !== "function") return;
    event.stopPropagation();
    event.preventDefault();
    try { skipPage(id); } catch { /* the page shows, as in Steam */ }
    run.call(apps(), app.gameid, "", -1, 100);
  } catch (error) {
    safety.failed("pages", error);
  }
}

function onButton(event: Event) {
  try {
    if ((event as CustomEvent<{ button?: number }>).detail?.button !== BUTTON_X || barChosen()) return;
    const id = homeGame(event.target);
    if (!id) return;
    event.stopPropagation();
    event.preventDefault();
    Navigation.Navigate(`/library/app/${id}`);
  } catch (error) {
    safety.failed("pages", error);
  }
}

/** Listens for A and X on the home row while `on`. */
export function useQuickStart(on: boolean) {
  useEffect(() => {
    if (!on) return;
    let document: Document | null = null;
    const attach = () => {
      const current = mainDocument();
      if (current === document) return;
      detach();
      document = current;
      document?.addEventListener("vgp_onok", onOk, true);
      document?.addEventListener("vgp_onbuttondown", onButton, true);
    };
    const detach = () => {
      try {
        document?.removeEventListener("vgp_onok", onOk, true);
        document?.removeEventListener("vgp_onbuttondown", onButton, true);
      } catch { /* window gone */ }
      document = null;
    };
    attach();
    const timer = setInterval(attach, CHECK_MS);
    return () => {
      clearInterval(timer);
      detach();
    };
  }, [on]);
}
