import { useEffect } from "react";
import { safety } from "./safety";
import { mainDocument, modules, placeSheet, removeSheet, rules } from "./steam";

/**
 * "Hide friends playing": no notice that a friend started a game (no toast, no sound, no line among the
 * notifications, no count on the bell), and no friend's picture on a game's cover when a friend plays it.
 *
 * Steam's NotificationStore.ProcessNotification cannot be replaced (Steam makes it read-only), so Vitrum steps
 * into the helpers it calls, which live on the store's prototype: it gives the store its own copies that
 * answer "no" for Steam's "friend in game" notices (type 3) and pass everything else to Steam's, and it
 * takes those notices out of the notifications list as Steam announces the list changed. Turned off, the
 * copies are deleted and Steam's own helpers answer again. Anything that cannot be stepped into is left
 * alone: nothing here may break Steam's notifications.
 */

const FRIEND_IN_GAME = 3;
const KEY = "friends";
const CHECK_MS = 2000;

type Note = { eType?: number } | undefined;
type Callbacks = { Dispatch(...args: unknown[]): void };
type Store = {
  BShowToast(config: unknown, note: Note): boolean;
  ChooseSound(config: unknown, note: Note): unknown;
  OnNewNotificationReceived(note: Note): void;
  m_rgNotificationTray?: Array<{ eType?: number }>;
  m_cbkNotificationTray?: Callbacks;
};
const store = () => (globalThis as unknown as { NotificationStore?: Store }).NotificationStore;

function coverCss(): string {
  return rules(modules("FriendsBar", "IconsView"), c => `.${c.FriendsBar} { display: none !important; }`);
}

const friend = (note: Note) => note?.eType === FRIEND_IN_GAME;

/** Steps into the store's notices; returns how to step out again. */
function quietNotices(notifications: Store): () => void {
  const placed: Array<[object, string]> = [];
  const own = (target: object, key: string, value: unknown) => {
    try {
      if (Object.prototype.hasOwnProperty.call(target, key) || !Object.isExtensible(target)) return;
      Object.defineProperty(target, key, { value, writable: true, configurable: true });
      placed.push([target, key]);
    } catch { /* left to Steam */ }
  };
  const steam = Object.getPrototypeOf(notifications) as Store;
  if (typeof steam?.BShowToast === "function")
    own(notifications, "BShowToast", function (this: Store, config: unknown, note: Note) {
      return friend(note) ? false : steam.BShowToast.call(this, config, note);
    });
  if (typeof steam?.ChooseSound === "function")
    own(notifications, "ChooseSound", function (this: Store, config: unknown, note: Note) {
      return friend(note) ? null : steam.ChooseSound.call(this, config, note);
    });
  if (typeof steam?.OnNewNotificationReceived === "function")
    own(notifications, "OnNewNotificationReceived", function (this: Store, note: Note) {
      if (!friend(note)) steam.OnNewNotificationReceived.call(this, note);
    });
  const callbacks = notifications.m_cbkNotificationTray;
  const announce = callbacks && (Object.getPrototypeOf(callbacks) as Callbacks)?.Dispatch;
  if (callbacks && typeof announce === "function")
    own(callbacks, "Dispatch", function (this: Callbacks, ...args: unknown[]) {
      try {
        const tray = notifications.m_rgNotificationTray;
        if (Array.isArray(tray)) for (let i = tray.length - 1; i >= 0; i--) if (friend(tray[i])) tray.splice(i, 1);
      } catch { /* the list stays as Steam made it */ }
      return announce.apply(this, args);
    });
  return () => {
    for (const [target, key] of placed) {
      try { delete (target as Record<string, unknown>)[key]; } catch { /* Steam is going away */ }
    }
  };
}

export function useQuietFriends(on: boolean) {
  useEffect(() => {
    if (!on) return;
    let release = () => {};
    try {
      const notifications = store();
      if (notifications) release = quietNotices(notifications);
    } catch (error) {
      console.warn("[Vitrum] friends' notices left to Steam", error);
    }
    let placed: Document | null = null;
    const check = () => {
      try {
        const document = mainDocument();
        const css = coverCss();
        if (!document || !css) return;
        placeSheet(document, KEY, css);
        placed = document;
      } catch (error) {
        safety.failed("pages", error);
      }
    };
    check();
    const timer = setInterval(check, CHECK_MS);
    return () => {
      clearInterval(timer);
      if (placed) removeSheet(placed, KEY);
      release();
    };
  }, [on]);
}
