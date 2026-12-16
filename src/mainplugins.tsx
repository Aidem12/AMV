import { Navigation, QuickAccessTab } from "@decky/ui";
import { ReactNode, useEffect } from "react";
import { safety } from "./safety";

// Plugins as entries of the STEAM menu (left), next to Steam's own (home, library, settings…). Choosing
// one opens Quick Access on that plugin's panel, as Decky's list would.
//
// Steam builds that menu with a fixed list of entries. Every element Steam draws goes through the shared
// JSX helper Decky exposes (SP_JSX); while AMV runs and some plugin is chosen, AMV looks at each list that
// helper builds, and only the STEAM menu's (a column menu whose entries include Steam's "power" entry)
// gets one more entry per plugin, drawn by Steam's own entry component, so it looks, moves and takes the
// gamepad like the others. Anything else passes through untouched. When AMV stops, the helper is Steam's
// again; if another plugin wrapped it after AMV, AMV's wrapper only stops adding.

type DeckyPlugin = { name: string; icon?: ReactNode };
type Loader = { plugins?: DeckyPlugin[]; deckyState?: { setActivePlugin?: (name: string) => void } };
type Element = { key?: string | null; type?: unknown };
type Jsx = (type: unknown, props: Record<string, unknown>, key?: unknown) => unknown;
type Runtime = { jsx: Jsx; jsxs: Jsx };

const KEY_PREFIX = "amv-plugin-";
const ANCHOR = "power";
let wanted: string[] = [];
let wrapped: { runtime: Runtime; original: Jsx; wrapper: Jsx } | null = null;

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
    console.error("[AMV] could not open plugin", error);
  }
}

/** The STEAM menu's entries with AMV's plugin entries before "power"; null for any other list. */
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
  if (!added.length) return null;
  return { ...props, children: [[...list.slice(0, anchor), ...added, ...list.slice(anchor)], ...children.slice(1)] };
}

function wrap(): boolean {
  if (wrapped) return true;
  const shared = runtime();
  if (!shared || typeof shared.jsxs !== "function" || typeof shared.jsx !== "function") return false;
  const original = shared.jsxs;
  const wrapper: Jsx = function (this: unknown, type, props, key) {
    if (wanted.length && wrapped?.wrapper === wrapper && props) {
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

/** Gives Steam its JSX helper back (or, if another plugin wrapped it after AMV, just stops adding). */
export function releaseMainPlugins() {
  wanted = [];
  if (!wrapped) return;
  if (wrapped.runtime.jsxs === wrapped.wrapper) wrapped.runtime.jsxs = wrapped.original;
  wrapped = null;
}

/** Keeps an entry in the STEAM menu for each plugin in `names` while `on` (shown from its next opening). */
export function useMainPlugins(on: boolean, names: string[]) {
  const list = names.join("\n");
  useEffect(() => {
    if (!on || !list) return;
    wanted = list.split("\n");
    try {
      wrap();
    } catch (error) {
      safety.failed("menus", error);
    }
    return () => releaseMainPlugins();
  }, [on, list]);
}
