import { definePlugin, routerHook } from "@decky/api";
import { ButtonItem, PanelSection, PanelSectionRow, ReorderableEntry, ReorderableList, ToggleField, staticClasses } from "@decky/ui";
import { useMemo, useState } from "react";
import { IoChevronDown, IoChevronForward, IoSparklesOutline } from "react-icons/io5";
import { TOP_ITEMS, TopItem } from "./api";
import { strings } from "./i18n";
import { MAIN_ENTRIES, QUICK_ENTRIES, releaseFocus } from "./entries";
import { releaseMainPlugins } from "./mainplugins";
import { PLUGIN_ID } from "./order";
import { Menus } from "./menus";
import { pluginNames, releaseTabs } from "./quicktabs";
import { Pages } from "./pages";
import { safety } from "./safety";
import { loadSettings, updateSettings, useSettings } from "./settings";
import { removeEverything } from "./steam";
import { TopBar } from "./topbar";

const BAR = "AMVTopBar";
const MENUS = "AMVMenus";
const PAGES = "AMVPages";

type Side = {
  title: string;
  entries: readonly string[];
  labels: Record<string, string>;
  hidden: "hide_main" | "hide_quick";
  plugins: "main_plugins" | "quick_plugins";
  order: "order_main" | "order_quick";
  /** Where added plugins go by default (before this entry), and entries that always stay put. */
  before?: string;
};

// Decky's own tab can be moved but never hidden (AMV is reached through it).
const NEVER_HIDDEN = ["999"];

/** What the menu shows now, in the order chosen (anything new goes where AMV would put it). */
function shownInOrder(side: Side, hidden: string[], added: string[], saved: string[]): string[] {
  const entries = side.entries.filter(key => !hidden.includes(key));
  const plugins = added.map(name => PLUGIN_ID + name);
  const at = side.before ? entries.indexOf(side.before) : -1;
  const base = at < 0 ? [...entries, ...plugins] : [...entries.slice(0, at), ...plugins, ...entries.slice(at)];
  const rank = (id: string) => { const index = saved.indexOf(id); return index < 0 ? saved.length + base.indexOf(id) : index; };
  return [...base].sort((a, b) => rank(a) - rank(b));
}

/** The menu's entries as a list to reorder (select one, press A, move it with the D-pad, press A again). */
function OrderList({ side, ids }: { side: Side; ids: string[] }) {
  const key = ids.join("\n");
  const entries = useMemo<ReorderableEntry<string>[]>(() => ids.map((id, position) => ({
    label: id.startsWith(PLUGIN_ID) ? id.slice(PLUGIN_ID.length) : side.labels[id] ?? id,
    data: id,
    position,
  })), [key]);
  return <ReorderableList<string> entries={entries} animate={true}
    onSave={list => void updateSettings({ [side.order]: [...list].sort((a, b) => a.position - b.position).map(entry => entry.data as string) })} />;
}

/**
 * One side menu: its own entries (on = shown) and then every plugin (on = added to that menu). Folded
 * away until asked for, so the panel stays short; the title counts what differs from Steam.
 */
function SidePanel({ side }: { side: Side }) {
  const settings = useSettings();
  const [open, setOpen] = useState(false);
  const hidden = settings[side.hidden];
  const added = settings[side.plugins];
  const showEntry = (key: string, visible: boolean) => {
    const current = hidden.filter(item => item !== key);
    void updateSettings({ [side.hidden]: visible ? current : [...current, key] });
  };
  const addPlugin = (name: string, on: boolean) => {
    const current = added.filter(item => item !== name);
    void updateSettings({ [side.plugins]: on ? [...current, name] : current });
  };
  const plugins = open ? pluginNames() : [];
  const changes = hidden.length + added.length;
  const ids = shownInOrder(side, hidden, added, settings[side.order]);
  return <PanelSection>
    <PanelSectionRow>
      <ButtonItem layout="below" onClick={() => setOpen(!open)}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", width: "100%" }}>
          <span>{side.title}{changes ? ` · ${changes}` : ""}</span>
          {open ? <IoChevronDown /> : <IoChevronForward />}
        </div>
      </ButtonItem>
    </PanelSectionRow>
    {open && <>
      {side.entries.filter(key => !NEVER_HIDDEN.includes(key)).map(key => <PanelSectionRow key={`e-${key}`}>
        <ToggleField label={side.labels[key] ?? key} checked={!hidden.includes(key)}
          onChange={visible => showEntry(key, visible)} />
      </PanelSectionRow>)}
      {plugins.length > 0 && <PanelSectionRow><div className={staticClasses.PanelSectionTitle}>{strings().plugins}</div></PanelSectionRow>}
      {plugins.map(name => <PanelSectionRow key={`p-${name}`}>
        <ToggleField label={name} checked={added.includes(name)}
          onChange={on => addPlugin(name, on)} />
      </PanelSectionRow>)}
      {ids.length > 1 && <>
        <PanelSectionRow><div className={staticClasses.PanelSectionTitle}>{strings().order}</div></PanelSectionRow>
        <OrderList side={side} ids={ids} />
      </>}
    </>}
  </PanelSection>;
}

function MenuEntries() {
  const t = strings();
  return <>
    <SidePanel side={{ title: t.rightPanel, entries: [...QUICK_ENTRIES, "999"], labels: { ...t.quick, "999": "Decky" }, hidden: "hide_quick",
      plugins: "quick_plugins", order: "order_quick" }} />
    <SidePanel side={{ title: t.leftPanel, entries: MAIN_ENTRIES, labels: t.main, hidden: "hide_main", plugins: "main_plugins",
      order: "order_main", before: "power" }} />
  </>;
}

function Panel() {
  const t = strings();
  const settings = useSettings();
  const barOff = safety.useOff("topbar");
  const menusOff = safety.useOff("menus");
  const pagesOff = safety.useOff("pages");
  const off = barOff || menusOff || pagesOff;
  const label: Record<TopItem, string> = {
    clock: t.clock, battery: t.battery, wifi: t.wifi, waves: t.waves, avatar: t.avatar,
  };
  return <>
    <PanelSection>
      <PanelSectionRow>
        <ToggleField label={t.enabled} checked={settings.enabled}
          onChange={enabled => void updateSettings({ enabled })} />
      </PanelSectionRow>
      {off && <PanelSectionRow>
        <ButtonItem layout="below" onClick={() => safety.retry()}>{t.retry}</ButtonItem>
      </PanelSectionRow>}
    </PanelSection>
    {settings.enabled && <PanelSection>
      <PanelSectionRow>
        <ToggleField label={t.menus} checked={settings.menus}
          onChange={menus => void updateSettings({ menus })} />
      </PanelSectionRow>
      <PanelSectionRow>
        <ToggleField label={t.pages} checked={settings.pages}
          onChange={pages => void updateSettings({ pages })} />
      </PanelSectionRow>
      <PanelSectionRow>
        <ToggleField label={t.quickStart} checked={settings.quick_start}
          onChange={quick_start => void updateSettings({ quick_start })} />
      </PanelSectionRow>
    </PanelSection>}
    {settings.enabled && <MenuEntries />}
    {settings.enabled && <PanelSection title={t.topBar}>
      {TOP_ITEMS.map(item => <PanelSectionRow key={item}>
        <ToggleField label={label[item]} checked={settings.top[item]}
          onChange={value => void updateSettings({ top: { [item]: value } })} />
      </PanelSectionRow>)}
      {settings.top.battery && <PanelSectionRow>
        <ToggleField label={t.batteryPercent} checked={settings.battery_percent}
          onChange={battery_percent => void updateSettings({ battery_percent })} />
      </PanelSectionRow>}
      <PanelSectionRow>
        <ToggleField label={t.autoContrast} checked={settings.auto_contrast}
          onChange={auto_contrast => void updateSettings({ auto_contrast })} />
      </PanelSectionRow>
      <PanelSectionRow>
        <ToggleField label={t.safeMode} checked={settings.safe_mode}
          onChange={safe_mode => void updateSettings({ safe_mode })} />
      </PanelSectionRow>
    </PanelSection>}
  </>;
}

export default definePlugin(() => {
  void loadSettings();
  routerHook.addGlobalComponent(BAR, TopBar);
  routerHook.addGlobalComponent(MENUS, Menus);
  routerHook.addGlobalComponent(PAGES, Pages);
  return {
    name: "AMV",
    titleView: <div className={staticClasses.Title}>AMV</div>,
    content: <Panel />,
    icon: <IoSparklesOutline />,
    onDismount() {
      routerHook.removeGlobalComponent(BAR);
      routerHook.removeGlobalComponent(MENUS);
      routerHook.removeGlobalComponent(PAGES);
      // Steam's own look comes back even if a piece did not get the chance to clean up.
      removeEverything();
      releaseFocus();
      releaseTabs();
      releaseMainPlugins();
    },
  };
});
