import { definePlugin, routerHook } from "@decky/api";
import { ButtonItem, PanelSection, PanelSectionRow, ToggleField, staticClasses } from "@decky/ui";
import { IoSparklesOutline } from "react-icons/io5";
import { TOP_ITEMS, TopItem } from "./api";
import { strings } from "./i18n";
import { restoreAll } from "./native";
import { safety } from "./safety";
import { loadSettings, updateSettings, useSettings } from "./settings";
import { TopBar } from "./topbar";

const GLOBAL = "AMVTopBar";

function Panel() {
  const t = strings();
  const settings = useSettings();
  const off = safety.useOff("topbar");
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
  routerHook.addGlobalComponent(GLOBAL, TopBar);
  return {
    name: "AMV",
    titleView: <div className={staticClasses.Title}>AMV</div>,
    content: <Panel />,
    icon: <IoSparklesOutline />,
    onDismount() {
      routerHook.removeGlobalComponent(GLOBAL);
      // Steam's own items come back even if the bar did not get the chance to clean up.
      try { restoreAll((globalThis as unknown as { document?: Document }).document); } catch { /* no window */ }
    },
  };
});
