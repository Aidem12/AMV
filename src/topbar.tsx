import { CSSProperties, Component, ReactNode, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { brightnessAt, shadeFor } from "./contrast";
import { Place, TopChoice, chipYieldCss, findPlace, headerCss } from "./native";
import { useSettings } from "./settings";
import { CSS } from "./styles";
import { LOW_BATTERY, formatClock, formatRemaining, useBattery, useClock, useOnline } from "./system";
import { safety } from "./safety";
import { ROOT, mainDocument, placeSheet, removeSheet } from "./steam";
import { useWaves } from "./waves";

const LOOK_MS = 1000;
const REMAINING_MS = 4000;
const HIDE_KEY = "header";

type Spot = Place & { contrast: number | null };

/** Hides Steam's status items that AMV replaces and says where AMV draws its own; null while not found. */
let barWidth = 0;

function useStatusPlace(document: Document, top: TopChoice, autoContrast: boolean): Spot | null {
  const [place, setPlace] = useState<Spot | null>(null);
  const { clock, battery, wifi, avatar } = top;
  useEffect(() => {
    const choice = { clock, battery, wifi, avatar };
    let last = "";
    const look = () => {
      try {
        const css = headerCss(choice, barWidth);
        const found = css ? findPlace(document, choice) : null;
        if (!found) {
          removeSheet(document, HIDE_KEY);
          if (last) { last = ""; setPlace(null); }
          return;
        }
        placeSheet(document, HIDE_KEY, css);
        const width = document.defaultView?.innerWidth ?? 1280;
        const contrast = autoContrast ? brightnessAt(document, width - found.right - 60, found.top + found.height + 14) : null;
        const next = { ...found, contrast };
        const key = JSON.stringify(next);
        if (key !== last) { last = key; setPlace(next); }
      } catch (error) {
        removeSheet(document, HIDE_KEY);
        setPlace(null);
        safety.failed("topbar", error);
      }
    };
    look();
    const timer = setInterval(look, LOOK_MS);
    return () => {
      clearInterval(timer);
      removeSheet(document, HIDE_KEY);
    };
  }, [document, clock, battery, wifi, avatar, autoContrast]);
  return place;
}

function BatteryIcon({ level, charging }: { level: number; charging: boolean }) {
  const fill = Math.max(2, Math.round(20 * level));
  return <svg className="amv-battery-icon" width="30" height="16" viewBox="0 0 30 16" aria-hidden="true">
    <rect x="1" y="1" width="25" height="14" rx="4" fill="none" stroke="currentColor" strokeWidth="1.8" opacity=".9" />
    <rect x="27.5" y="5" width="2" height="6" rx="1" fill="currentColor" opacity=".9" />
    <rect className="amv-battery-level" x="3.5" y="3.5" width={fill} height="9" rx="2" fill="currentColor" />
    {charging && <path className="amv-bolt" d="M15 1.5 9.5 9h4l-1.5 5.5L18 7h-4z" fill="currentColor"
      stroke="rgba(0,0,0,.55)" strokeWidth="1" strokeLinejoin="round" />}
  </svg>;
}

function WifiIcon() {
  return <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2"
    strokeLinecap="round" aria-hidden="true">
    <path d="M3 9.5a14 14 0 0 1 18 0" /><path d="M6.5 13a9 9 0 0 1 11 0" /><path d="M10 16.5a4 4 0 0 1 4 0" />
    <circle cx="12" cy="19.5" r="1" fill="currentColor" />
  </svg>;
}

function Bar({ document }: { document: Document }) {
  const settings = useSettings();
  const place = useStatusPlace(document, settings.top, settings.auto_contrast);
  const battery = useBattery();
  const online = useOnline();
  const now = useClock();
  const waves = useWaves(settings.enabled && settings.top.waves);
  const [showRemaining, setShowRemaining] = useState(false);
  const remainingTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const bar = useRef<HTMLDivElement | null>(null);
  useEffect(() => () => clearTimeout(remainingTimer.current), []);
  // Steam's bar keeps room for AMV's items as wide as they are now (read each second with the place).
  useEffect(() => {
    const element = bar.current;
    const observer = element && typeof ResizeObserver !== "undefined"
      ? new ResizeObserver(() => { barWidth = element.offsetWidth; }) : null;
    if (element) { barWidth = element.offsetWidth; observer?.observe(element); }
    return () => observer?.disconnect();
  });
  if (!place) return null;

  const top = settings.top;
  const low = !!battery && !battery.charging && battery.level <= LOW_BATTERY;
  const remaining = showRemaining && battery && !battery.charging && battery.seconds > 0;
  const tapBattery = () => {
    setShowRemaining(true);
    clearTimeout(remainingTimer.current);
    remainingTimer.current = setTimeout(() => setShowRemaining(false), REMAINING_MS);
  };
  const style = { top: place.top, height: place.height, "--amv-shade": String(shadeFor(place.contrast)) } as CSSProperties;

  return <>
    {top.waves && waves.now && <div className="amv-chip" style={{ top: place.top, height: place.height }}>
      <button className="amv-chip-inner" onClick={waves.toggle} aria-label={waves.now.playing ? "Pause" : "Play"}>
        {waves.now.cover ? <img src={waves.now.cover} alt="" /> : <span className="amv-chip-art" />}
        <span className="amv-chip-title">{waves.now.title}</span>
        {waves.now.artist && <span className="amv-chip-artist">{waves.now.artist}</span>}
        <span className={`amv-chip-state ${waves.now.playing ? "amv-playing" : ""}`} aria-hidden="true">
          <i /><i /><i />
        </span>
      </button>
    </div>}
    <div className="amv-bar" ref={bar} style={{ ...style, right: place.right }}>
      <span className="amv-shade" aria-hidden="true" />
      {top.wifi && online && <span className="amv-item amv-wifi" role="img" aria-label="Wi-Fi"><WifiIcon /></span>}
      {top.battery && battery && <button className={`amv-item amv-battery ${low ? "amv-low" : ""} ${battery.charging ? "amv-charging" : ""}`}
        onClick={tapBattery} aria-label={`${Math.round(battery.level * 100)}%`}>
        {(settings.battery_percent || remaining) && <span key={remaining ? "time" : "level"} className="amv-swap">
          {remaining ? formatRemaining(battery.seconds) : `${Math.round(battery.level * 100)}%`}
        </span>}
        <BatteryIcon level={battery.level} charging={battery.charging} />
      </button>}
      {top.clock && <span className="amv-item amv-clock">{formatClock(now)}</span>}
    </div>
  </>;
}

/** A failure while drawing puts Steam's own bar back instead of breaking the screen. */
class Guard extends Component<{ document: Document; children: ReactNode }, { broken: boolean }> {
  state = { broken: false };
  static getDerivedStateFromError() { return { broken: true }; }
  componentDidCatch(error: unknown) {
    removeSheet(this.props.document, HIDE_KEY);
    safety.failed("topbar", error);
  }
  render() { return this.state.broken ? null : this.props.children; }
}

/** Always mounted in Steam's window (a Decky global component). */
export function TopBar() {
  const settings = useSettings();
  const [host, setHost] = useState<HTMLElement | null>(null);
  const document = mainDocument();
  const off = safety.useOff("topbar");
  useEffect(() => {
    if (!document?.body) return;
    placeSheet(document, "bar", CSS + chipYieldCss());
    const element = document.createElement("div");
    element.setAttribute(ROOT, "");
    document.body.appendChild(element);
    setHost(element);
    return () => {
      removeSheet(document, HIDE_KEY);
      removeSheet(document, "bar");
      element.remove();
      setHost(null);
    };
  }, [document]);
  if (!document || !host || !settings.enabled || off) return null;
  return createPortal(<Guard document={document}><Bar document={document} /></Guard>, host);
}
