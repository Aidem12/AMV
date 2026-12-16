import { useEffect, useState } from "react";
import { Settings, SettingsChanges, getSettings, setSettings } from "./api";

export const DEFAULTS: Settings = {
  enabled: true,
  safe_mode: true,
  auto_contrast: true,
  battery_percent: true,
  menus: true,
  pages: true,
  hide_main: [],
  hide_quick: [],
  quick_plugins: [],
  top: { clock: true, battery: true, wifi: true, waves: true, avatar: false },
};

let current: Settings = DEFAULTS;
const listeners = new Set<() => void>();

function publish(next: Settings) {
  current = next;
  for (const listener of [...listeners]) {
    try { listener(); } catch { /* a closed view */ }
  }
}

export function settings(): Settings { return current; }

export async function loadSettings() {
  try {
    const value = await getSettings();
    if (value) publish(value);
  } catch {
    // The defaults stay; the next change tries to save again.
  }
}

/** Shown at once, then confirmed (or corrected) by what the backend saved. */
export async function updateSettings(changes: SettingsChanges) {
  publish({ ...current, ...changes, top: { ...current.top, ...(changes.top ?? {}) } });
  try {
    const saved = await setSettings(changes);
    if (saved) publish(saved);
  } catch {
    // Kept for this session.
  }
}

export function useSettings(): Settings {
  const [, setTick] = useState(0);
  useEffect(() => {
    const listener = () => setTick(tick => tick + 1);
    listeners.add(listener);
    return () => { listeners.delete(listener); };
  }, []);
  return current;
}
