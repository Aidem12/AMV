import { useEffect } from "react";
import { safety } from "./safety";
import { mainDocument, modules, placeSheet, removeSheet, rules } from "./steam";

/**
 * "Hide friends playing": no notice that a friend started a game (neither the toast nor its line among the
 * notifications), and no friend's picture on a game's cover when a friend plays it. Steam's notifications
 * pass through NotificationStore.ProcessNotification; while this is on, AMV lets every kind through but
 * "friend in game" (Steam's type 3), and puts Steam's own function back when it is turned off.
 */

const FRIEND_IN_GAME = 3;
const KEY = "friends";
const CHECK_MS = 2000;

type Note = { eType?: number };
type Store = { ProcessNotification?: (config: unknown, note: Note, state: unknown) => unknown };
const store = () => (globalThis as unknown as { NotificationStore?: Store }).NotificationStore;

function coverCss(): string {
  return rules(modules("FriendsBar", "IconsView"), c => `.${c.FriendsBar} { display: none !important; }`);
}

export function useQuietFriends(on: boolean) {
  useEffect(() => {
    if (!on) return;
    const notifications = store();
    const original = notifications?.ProcessNotification;
    let quiet: Store["ProcessNotification"];
    if (notifications && typeof original === "function") {
      quiet = function (this: unknown, config, note, state) {
        if (note?.eType === FRIEND_IN_GAME) return undefined;
        return original.call(this, config, note, state);
      };
      notifications.ProcessNotification = quiet;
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
      if (notifications && quiet && notifications.ProcessNotification === quiet) notifications.ProcessNotification = original;
    };
  }, [on]);
}
