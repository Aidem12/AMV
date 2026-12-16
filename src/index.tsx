import { definePlugin, routerHook } from "@decky/api";
import { ButtonItem, PanelSection, PanelSectionRow, ToggleField, staticClasses } from "@decky/ui";
import { useState } from "react";
import { IoChevronDown, IoChevronForward, IoSparklesOutline } from "react-icons/io5";
import { TOP_ITEMS, TopItem } from "./api";
import { strings } from "./i18n";
import { MAIN_ENTRIES, QUICK_ENTRIES, releaseFocus } from "./entries";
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

/** Lets the user hide entries of both side menus; folded away until asked for, so the panel stays short. */
function MenuEntries() {
  const t = strings();
  const settings = useSettings();
  const [open, setOpen] = useState(false);
  const toggle = (list: "hide_main" | "hide_quick", key: string, visible: boolean) => {
    const current = settings[list].filter(item => item !== key);
    void updateSettings({ [list]: visible ? current : [...current, key] });
  };
  const hidden = settings.hide_main.length + settings.hide_quick.length;
  const plugins = open ? pluginNames() : [];
  const togglePlugin = (name: string, on: boolean) => {
    const current = settings.quick_plugins.filter(item => item !== name);
    void updateSettings({ quick_plugins: on ? [...current, name] : current });
  };
  return <PanelSection>
    <PanelSectionRow>
      <ButtonItem layout="below" onClick={() => setOpen(!open)}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", width: "100%" }}>
          <span>{t.menuEntries}{hidden ? ` · ${hidden}` : ""}</span>
          {open ? <IoChevronDown /> : <IoChevronForward />}
        </div>
      </ButtonItem>
    </PanelSectionRow>
    {open && <>
      <PanelSectionRow><div className={staticClasses.PanelSectionTitle}>{t.steamMenu}</div></PanelSectionRow>
      {MAIN_ENTRIES.map(key => <PanelSectionRow key={`m-${key}`}>
        <ToggleField label={t.main[key] ?? key} checked={!settings.hide_main.includes(key)}
          onChange={visible => toggle("hide_main", key, visible)} />
      </PanelSectionRow>)}
      <PanelSectionRow><div className={staticClasses.PanelSectionTitle}>{t.quickAccess}</div></PanelSectionRow>
      {QUICK_ENTRIES.map(key => <PanelSectionRow key={`q-${key}`}>
        <ToggleField label={t.quick[key] ?? key} checked={!settings.hide_quick.includes(key)}
          onChange={visible => toggle("hide_quick", key, visible)} />
      </PanelSectionRow>)}
      {plugins.length > 0 && <PanelSectionRow><div className={staticClasses.PanelSectionTitle}>{t.quickPlugins}</div></PanelSectionRow>}
      {plugins.map(name => <PanelSectionRow key={`p-${name}`}>
        <ToggleField label={name} checked={settings.quick_plugins.includes(name)}
          onChange={on => togglePlugin(name, on)} />
      </PanelSectionRow>)}
    </>}
  </PanelSection>;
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
    },
  };
});
