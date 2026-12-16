import { staticClasses } from "@decky/ui";
import { Component, ReactNode, useEffect } from "react";
import { safety } from "./safety";

// Plugins as tabs of their own in Quick Access, next to Steam's (notifications, settings…), so a plugin
// opens in one press instead of through Decky's list.
//
// Decky already hooks Quick Access to add its own tab: each time the menu draws, Decky's tabs hook
// receives Steam's list of tabs. AMV wraps that hook while it runs and, after Decky's turn, puts one tab
// per chosen plugin in the list (and takes away the ones no longer chosen). The plugin's own panel is
// shown inside, as in Decky. When AMV stops, its tabs leave the list and the hook is Decky's again.

type DeckyPlugin = { name: string; content?: ReactNode; icon?: ReactNode; titleView?: ReactNode };
type Tab = { key: number; title: ReactNode; tab: ReactNode; panel: ReactNode; amv?: string };
type TabsHook = { render: (tabs: Tab[], visible: boolean) => unknown };
type Loader = { plugins?: DeckyPlugin[]; tabsHook?: TabsHook };

const FIRST_KEY = 2000;
const keys = new Map<string, number>();
let wanted: string[] = [];
let wrapped: { hook: TabsHook; own: boolean; original: TabsHook["render"]; wrapper: TabsHook["render"] } | null = null;
let lastTabs: Tab[] | null = null;

function loader(): Loader | undefined {
  return (globalThis as unknown as { DeckyPluginLoader?: Loader }).DeckyPluginLoader;
}

/** The plugins that can be added (AMV itself is left out: it already lives in Decky's tab). */
export function pluginNames(): string[] {
  try {
    return (loader()?.plugins ?? []).map(plugin => plugin.name).filter(name => !!name && name !== "AMV");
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
  componentDidCatch(error: unknown) { console.error("[AMV] plugin tab failed", error); }
  render() { return this.state.broken ? null : this.props.children; }
}

function arrange(tabs: Tab[]) {
  lastTabs = tabs;
  const plugins = loader()?.plugins ?? [];
  for (let index = tabs.length - 1; index >= 0; index--) {
    const tab = tabs[index];
    if (tab?.amv && !wanted.includes(tab.amv)) tabs.splice(index, 1);
  }
  for (const name of wanted) {
    if (tabs.some(tab => tab?.amv === name)) continue;
    const plugin = plugins.find(candidate => candidate.name === name);
    if (!plugin?.content) continue;
    tabs.push({
      key: keyFor(name),
      title: plugin.titleView ?? <div className={staticClasses.Title}>{name}</div>,
      tab: plugin.icon ?? <span>{name.slice(0, 1)}</span>,
      panel: <Guard>{plugin.content}</Guard>,
      amv: name,
    });
  }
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

/** Takes AMV's tabs out of Steam's list and gives Decky its hook back. */
export function releaseTabs() {
  if (lastTabs) {
    for (let index = lastTabs.length - 1; index >= 0; index--) {
      if (lastTabs[index]?.amv) lastTabs.splice(index, 1);
    }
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

/** Keeps a Quick Access tab for each plugin in `names` while `on`. */
export function usePluginTabs(on: boolean, names: string[]) {
  const list = names.join("\n");
  useEffect(() => {
    if (!on || !list) return;
    wanted = list.split("\n");
    try {
      wrap();
    } catch (error) {
      safety.failed("menus", error);
    }
    return () => {
      wanted = [];
      releaseTabs();
    };
  }, [on, list]);
}
