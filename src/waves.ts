import { useEffect, useState } from "react";

// What Waves is playing. Waves publishes a small object on the shared window (both plugins run in the
// same Steam window); without Waves, or with an older one, the chip simply does not show.

export type NowPlaying = { title: string; artist: string; cover: string | null; playing: boolean };

type Bridge = {
  version: number;
  current: () => NowPlaying | null;
  toggle: () => void;
  subscribe: (listener: () => void) => () => void;
};

const LOOK_EVERY_MS = 5000;

function bridge(): Bridge | null {
  const value = (globalThis as unknown as { WavesNowPlaying?: Bridge }).WavesNowPlaying;
  return value && typeof value.current === "function" && typeof value.subscribe === "function" ? value : null;
}

function read(source: Bridge | null): NowPlaying | null {
  try { return source?.current() ?? null; } catch { return null; }
}

export function useWaves(enabled: boolean): { now: NowPlaying | null; toggle: () => void } {
  const [now, setNow] = useState<NowPlaying | null>(null);
  const [source, setSource] = useState<Bridge | null>(null);
  useEffect(() => {
    if (!enabled) { setSource(null); return; }
    // Waves can load after Vitrum: look for it again now and then until it is there.
    const look = () => { const found = bridge(); if (found) setSource(found); return !!found; };
    if (look()) return;
    const timer = setInterval(() => { if (look()) clearInterval(timer); }, LOOK_EVERY_MS);
    return () => clearInterval(timer);
  }, [enabled]);
  useEffect(() => {
    if (!source) { setNow(null); return; }
    setNow(read(source));
    let stop: (() => void) | undefined;
    try { stop = source.subscribe(() => setNow(read(source))); } catch { /* an older Waves */ }
    return () => { try { stop?.(); } catch { /* already gone */ } };
  }, [source]);
  return { now, toggle: () => { try { source?.toggle(); } catch { /* Waves went away */ } } };
}
