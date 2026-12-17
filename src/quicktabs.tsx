import { staticClasses } from "@decky/ui";
import { Component, ReactNode, useEffect } from "react";
import { PLUGIN_ID, arrangeBy } from "./order";
import { safety } from "./safety";
import { QUICK_ACCESS, mainDocument, modules, pick, windowDocument } from "./steam";

// Plugins as tabs of their own in Quick Access, next to Steam's (notifications, settings…), so a plugin
// opens in one press instead of through Decky's list.
//
// Decky already hooks Quick Access to add its own tab: each time the menu draws, Decky's tabs hook
// receives Steam's list of tabs. Vitrum wraps that hook while it runs and, after Decky's turn, puts one tab
// per chosen plugin in the list (and takes away the ones no longer chosen). The plugin's own panel is
// shown inside, as in Decky. When Vitrum stops, its tabs leave the list and the hook is Decky's again.
//
// Decky 4 draws its tabs from a component it binds once, so wrapping its hook changes nothing there.
// Its own way to add tabs (`add`) is not used: a tab added after Quick Access first drew is pushed again
// on every draw, and the list keeps growing. Steam keeps the same list of tabs from one opening to the
// next, so Vitrum finds that list (through React) and arranges it directly, as it did inside the hook; the
// change shows the next time the menu opens. Decky counts only its own tabs there, so Vitrum's don't
// disturb it.

type DeckyPlugin = { name: string; content?: ReactNode; icon?: ReactNode; titleView?: ReactNode };
type Tab = { key: number; title: ReactNode; tab: ReactNode; panel: ReactNode; amv?: string };
type TabsHook = { render: (tabs: Tab[], visible: boolean) => unknown; qamState?: unknown };
type Loader = { plugins?: DeckyPlugin[]; tabsHook?: TabsHook };

const FIRST_KEY = 2000;
const keys = new Map<string, number>();
let wanted: string[] = [];
let order: string[] = [];
// Where each tab first was, so Steam's order can be put back when Vitrum stops.
const firstPlace = new Map<number, number>();

const tabId = (tab: Tab) => tab?.amv ? PLUGIN_ID + tab.amv : String(tab?.key);

function sortInPlace(tabs: Tab[], next: Tab[]) {
  next.forEach((tab, index) => { if (tabs[index] !== tab) tabs[index] = tab; });
}
let wrapped: { hook: TabsHook; own: boolean; original: TabsHook["render"]; wrapper: TabsHook["render"] } | null = null;
let lastTabs: Tab[] | null = null;

function loader(): Loader | undefined {
  return (globalThis as unknown as { DeckyPluginLoader?: Loader }).DeckyPluginLoader;
}

/** The plugins that can be added (Vitrum itself is left out: it already lives in Decky's tab). */
export function pluginNames(): string[] {
  try {
    return (loader()?.plugins ?? []).map(plugin => plugin.name).filter(name => !!name && name !== "Vitrum");
  } catch {
    return [];
  }
}

/** Steam needs a number for each tab; each plugin keeps its number for the session. */
function keyFor(name: string): number {
  let key = keys.get(name);
  if (key === undefined) {
    key = FIRST_KEY + keys.size;
    keys.set(name, key);
  }
  return key;
}

/** A plugin whose panel fails shows nothing instead of taking Quick Access down with it. */
class Guard extends Component<{ children: ReactNode }, { broken: boolean }> {
  state = { broken: false };
  static getDerivedStateFromError() { return { broken: true }; }
  componentDidCatch(error: unknown) { console.error("[Vitrum] plugin tab failed", error); }
  render() { return this.state.broken ? null : this.props.children; }
}

function makeTab(plugin: DeckyPlugin, name: string): Tab {
  return {
    key: keyFor(name),
    title: plugin.titleView ?? <div className={staticClasses.Title}>{name}</div>,
    tab: plugin.icon ?? <span>{name.slice(0, 1)}</span>,
    panel: <Guard>{plugin.content}</Guard>,
    amv: name,
  };
}

/** Decky 4: its hook is a component bound once, recognised by the state it keeps. */
function boundHook(): boolean {
  const hook = loader()?.tabsHook;
  return !!hook && !!hook.qamState;
}

type Fiber = { child?: Fiber; sibling?: Fiber; return?: Fiber; memoizedProps?: { tabs?: unknown } };
const MAX_NODES = 100_000;

/** Steam's list of Quick Access tabs: the one Decky's own tab is in. */
function steamTabs(): Tab[] | null {
  const menu = pick(modules("QuickAccessMenu", "Tab", "Selected"), "QuickAccessMenu");
  const document = windowDocument(QUICK_ACCESS) ?? mainDocument();
  const element = menu && document?.querySelector(menu);
  if (!element) return null;
  const key = Object.keys(element).find(name => name.startsWith("__reactFiber"));
  let fiber = key ? (element as unknown as Record<string, Fiber>)[key] : undefined;
  while (fiber?.return) fiber = fiber.return;
  const stack: Fiber[] = fiber ? [fiber] : [];
  for (let seen = 0; stack.length && seen < MAX_NODES; seen++) {
    const node = stack.pop()!;
    const tabs = node.memoizedProps?.tabs;
    if (Array.isArray(tabs) && tabs.some(tab => (tab as { decky?: boolean })?.decky)) return tabs as Tab[];
    if (node.sibling) stack.push(node.sibling);
    if (node.child) stack.push(node.child);
  }
  return null;
}

function arrange(tabs: Tab[]) {
  lastTabs = tabs;
  tabs.forEach((tab, index) => { if (!tab?.amv && !firstPlace.has(tab?.key)) firstPlace.set(tab?.key, index); });
  const plugins = loader()?.plugins ?? [];
  for (let index = tabs.length - 1; index >= 0; index--) {
    const tab = tabs[index];
    if (tab?.amv && !wanted.includes(tab.amv)) tabs.splice(index, 1);
  }
  for (const name of wanted) {
    if (tabs.some(tab => tab?.amv === name)) continue;
    const plugin = plugins.find(candidate => candidate.name === name);
    if (!plugin?.content) continue;
    tabs.push(makeTab(plugin, name));
  }
  sortInPlace(tabs, arrangeBy(tabs, tabId, order));
}

function wrap(): boolean {
  if (wrapped) return true;
  const hook = loader()?.tabsHook;
  if (!hook || typeof hook.render !== "function") return false;
  const own = Object.prototype.hasOwnProperty.call(hook, "render");
  const original = hook.render;
  const wrapper: TabsHook["render"] = function (this: TabsHook, tabs, visible) {
    const result = original.call(this, tabs, visible);
    if (wrapped?.wrapper === wrapper && Array.isArray(tabs)) {
      try { arrange(tabs); } catch (error) { safety.failed("menus", error); }
    }
    return result;
  };
  hook.render = wrapper;
  wrapped = { hook, own, original, wrapper };
  return true;
}

/** Takes Vitrum's tabs out of Steam's list and gives Decky its hook back. */
export function releaseTabs() {
  if (lastTabs) {
    for (let index = lastTabs.length - 1; index >= 0; index--) {
      if (lastTabs[index]?.amv) lastTabs.splice(index, 1);
    }
    const before = [...lastTabs].sort((a, b) => (firstPlace.get(a?.key) ?? 0) - (firstPlace.get(b?.key) ?? 0));
    sortInPlace(lastTabs, before);
    lastTabs = null;
  }
  if (!wrapped) return;
  const { hook, own, original, wrapper } = wrapped;
  if (hook.render === wrapper) {
    if (own) hook.render = original;
    else delete (hook as Partial<TabsHook>).render;
  }
  wrapped = null;
}

/** Keeps a Quick Access tab for each plugin in `names`, and the tabs in `sequence`, while `on`. */
export function usePluginTabs(on: boolean, names: string[], sequence: string[]) {
  const list = names.join("\n");
  const ordered = sequence.join("\n");
  useEffect(() => {
    if (!on || (!list && !ordered)) return;
    wanted = list ? list.split("\n") : [];
    order = ordered ? ordered.split("\n") : [];
    // Decky 4: Steam's list is arranged now and checked again now and then (Steam can build a new one,
    // and a plugin can load after Vitrum).
    const place = () => {
      try {
        const tabs = steamTabs();
        if (tabs) arrange(tabs);
      } catch (error) {
        safety.failed("menus", error);
      }
    };
    let timer: ReturnType<typeof setInterval> | undefined;
    try {
      if (boundHook()) {
        place();
        timer = setInterval(place, 2000);
      } else {
        wrap();
      }
    } catch (error) {
      safety.failed("menus", error);
    }
    return () => {
      if (timer) clearInterval(timer);
      wanted = [];
      order = [];
      releaseTabs();
    };
  }, [on, list, ordered]);
}
