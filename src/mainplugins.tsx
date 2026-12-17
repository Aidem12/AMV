import { Navigation, QuickAccessTab } from "@decky/ui";
import { ReactNode, useEffect } from "react";
import { PLUGIN_ID, arrangeBy } from "./order";
import { safety } from "./safety";

// Plugins as entries of the STEAM menu (left), next to Steam's own (home, library, settings…). Choosing
// one opens Quick Access on that plugin's panel, as Decky's list would.
//
// Steam builds that menu with a fixed list of entries. Every element Steam draws goes through the shared
// JSX helper Decky exposes (SP_JSX); while Vitrum runs and some plugin is chosen, Vitrum looks at each list that
// helper builds, and only the STEAM menu's (a column menu whose entries include Steam's "power" entry)
// gets one more entry per plugin, drawn by Steam's own entry component, so it looks, moves and takes the
// gamepad like the others. Anything else passes through untouched. When Vitrum stops, the helper is Steam's
// again; if another plugin wrapped it after Vitrum, Vitrum's wrapper only stops adding.

type DeckyPlugin = { name: string; icon?: ReactNode };
type Loader = { plugins?: DeckyPlugin[]; deckyState?: { setActivePlugin?: (name: string) => void } };
type Element = { key?: string | null; type?: unknown };
type Jsx = (type: unknown, props: Record<string, unknown>, key?: unknown) => unknown;
type Runtime = { jsx: Jsx; jsxs: Jsx };

const KEY_PREFIX = "amv-plugin-";
const ANCHOR = "power";
let wanted: string[] = [];
let order: string[] = [];
let wrapped: { runtime: Runtime; original: Jsx; wrapper: Jsx } | null = null;
// Vitrum's pieces can run in more than one window at once: the helper is given back only when the last one
// stops, and taken again if it was given back while one still needs it.
let users = 0;
let rewraps = 0;
const CHECK_MS = 2000;
const MAX_REWRAPS = 20;

function loader(): Loader | undefined {
  return (globalThis as unknown as { DeckyPluginLoader?: Loader }).DeckyPluginLoader;
}

function runtime(): Runtime | undefined {
  return (globalThis as unknown as { SP_JSX?: Runtime }).SP_JSX;
}

function openPlugin(name: string) {
  try {
    loader()?.deckyState?.setActivePlugin?.(name);
    Navigation.OpenQuickAccessMenu(QuickAccessTab.Decky);
  } catch (error) {
    console.error("[Vitrum] could not open plugin", error);
  }
}

/** The STEAM menu's entries with Vitrum's plugin entries before "power"; null for any other list. */
function withPlugins(props: Record<string, unknown>, jsx: Jsx): Record<string, unknown> | null {
  if (props.role !== "menu" || props["flow-children"] !== "column") return null;
  const children = props.children;
  if (!Array.isArray(children) || !Array.isArray(children[0])) return null;
  const list = children[0] as Element[];
  const anchor = list.findIndex(element => element?.key === ANCHOR);
  const entry = list[anchor]?.type;
  if (anchor < 0 || !entry) return null;
  const plugins = loader()?.plugins ?? [];
  const added = wanted.flatMap(name => {
    const plugin = plugins.find(candidate => candidate.name === name);
    if (!plugin) return [];
    return [jsx(entry, {
      label: name,
      icon: plugin.icon ?? <span>{name.slice(0, 1)}</span>,
      action: () => openPlugin(name),
      onGamepadFocus: () => undefined,
    }, KEY_PREFIX + name)];
  });
  if (!added.length && !order.length) return null;
  const entries = arrangeBy([...list.slice(0, anchor), ...(added as Element[]), ...list.slice(anchor)], entryId, order);
  return { ...props, children: [entries, ...children.slice(1)] };
}

function entryId(element: Element): string | null {
  const key = element?.key;
  if (typeof key !== "string") return null;
  return key.startsWith(KEY_PREFIX) ? PLUGIN_ID + key.slice(KEY_PREFIX.length) : key;
}

function wrap(): boolean {
  if (wrapped && wrapped.runtime === runtime() && wrapped.runtime.jsxs === wrapped.wrapper) return true;
  if (wrapped) {
    // Someone put another helper in its place: Vitrum's old one, if still called, only passes through.
    if (rewraps >= MAX_REWRAPS) return true;
    rewraps++;
    wrapped = null;
  }
  const shared = runtime();
  if (!shared || typeof shared.jsxs !== "function" || typeof shared.jsx !== "function") return false;
  const original = shared.jsxs;
  const wrapper: Jsx = function (this: unknown, type, props, key) {
    if ((wanted.length || order.length) && wrapped?.wrapper === wrapper && props) {
      try {
        const changed = withPlugins(props, shared.jsx);
        if (changed) return original.call(this, type, changed, key);
      } catch (error) {
        safety.failed("menus", error);
      }
    }
    return original.call(this, type, props, key);
  };
  shared.jsxs = wrapper;
  wrapped = { runtime: shared, original, wrapper };
  return true;
}

/** Gives Steam its JSX helper back (or, if another plugin wrapped it after Vitrum, just stops adding). */
export function releaseMainPlugins() {
  users = 0;
  rewraps = 0;
  wanted = [];
  order = [];
  if (!wrapped) return;
  if (wrapped.runtime.jsxs === wrapped.wrapper) wrapped.runtime.jsxs = wrapped.original;
  wrapped = null;
}

/**
 * Keeps an entry in the STEAM menu for each plugin in `names`, and the entries in `sequence`, while `on`
 * (shown from the menu's next opening).
 */
export function useMainPlugins(on: boolean, names: string[], sequence: string[]) {
  const list = names.join("\n");
  const ordered = sequence.join("\n");
  useEffect(() => {
    if (!on || (!list && !ordered)) return;
    wanted = list ? list.split("\n") : [];
    order = ordered ? ordered.split("\n") : [];
    users++;
    const keep = () => {
      try {
        wrap();
      } catch (error) {
        safety.failed("menus", error);
      }
    };
    keep();
    const timer = setInterval(keep, CHECK_MS);
    return () => {
      clearInterval(timer);
      users = Math.max(0, users - 1);
      if (!users) releaseMainPlugins();
    };
  }, [on, list, ordered]);
}
