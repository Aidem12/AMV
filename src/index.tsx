import { definePlugin, routerHook } from "@decky/api";
import { ButtonItem, PanelSection, PanelSectionRow, ToggleField, staticClasses } from "@decky/ui";
import { IoSparklesOutline } from "react-icons/io5";
import { TOP_ITEMS, TopItem } from "./api";
import { strings } from "./i18n";
import { Menus } from "./menus";
import { Pages } from "./pages";
import { safety } from "./safety";
import { loadSettings, updateSettings, useSettings } from "./settings";
import { removeEverything } from "./steam";
import { TopBar } from "./topbar";

const BAR = "AMVTopBar";
const MENUS = "AMVMenus";
const PAGES = "AMVPages";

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
    },
  };
});
