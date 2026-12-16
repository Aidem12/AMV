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
  main_plugins: [],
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

const LOAD_TRIES = 20;
const LOAD_WAIT_MS = 1500;

/**
 * Reads the saved settings. At boot AMV's backend can still be starting, so a failed read is tried
 * again a few times (otherwise the hidden entries and the other choices would only come back after
 * the next change).
 */
export async function loadSettings() {
  for (let attempt = 0; attempt < LOAD_TRIES; attempt++) {
    try {
      const value = await getSettings();
      if (value) {
        publish(value);
        return;
      }
    } catch {
      // Not ready yet.
    }
    await new Promise(resolve => setTimeout(resolve, LOAD_WAIT_MS));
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
