import { findSP } from "@decky/ui";
import { CSSProperties, Component, ReactNode, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { brightnessAt, shadeFor } from "./contrast";
import { ROOT, Status, findStatus, hiddenArea, hide, restoreAll, statusChildren } from "./native";
import { useSettings } from "./settings";
import { CSS } from "./styles";
import { LOW_BATTERY, formatClock, formatRemaining, useBattery, useClock, useOnline } from "./system";
import { safety } from "./safety";
import { useWaves } from "./waves";

const LOOK_MS = 1000;
const REMAINING_MS = 4000;
const MAX_ITEM_WIDTH = 420;

type Place = { top: number; height: number; right: number; contrast: number | null };

function steamDocument(): Document | null {
  try { return findSP()?.document ?? null; } catch { return null; }
}

/** Keeps Steam's status items hidden and says where AMV draws its own; null while they are not found. */
function useStatusPlace(document: Document | null, active: boolean, keepAvatar: boolean, autoContrast: boolean): Place | null {
  const [place, setPlace] = useState<Place | null>(null);
  useEffect(() => {
    if (!document || !active) { restoreAll(document); setPlace(null); return; }
    let status: Status | null = null;
    let last = "";
    const look = () => {
      try {
        if (!status || !status.row.isConnected) status = findStatus(document);
        const rowRect = status?.row.getBoundingClientRect();
        if (!status || !rowRect || !rowRect.height || rowRect.top < 0) {
          if (last) { last = ""; restoreAll(document); setPlace(null); }
          return;
        }
        const width = document.defaultView?.innerWidth ?? 1280;
        // Only small items of the top strip are ever hidden; anything bigger means the row is wrong.
        const items = statusChildren(status).filter(item => item.getBoundingClientRect().width < MAX_ITEM_WIDTH);
        if (!keepAvatar && status.avatar) items.push(status.avatar);
        if (status.avatar && keepAvatar) status.avatar.removeAttribute("data-amv-hidden");
        hide(items);
        const area = hiddenArea(items, width);
        if (!area) return;
        const contrast = autoContrast ? brightnessAt(document, width - area.right - 60, rowRect.bottom + 14) : null;
        const next = { top: rowRect.top, height: rowRect.height, right: Math.max(8, area.right), contrast };
        const key = JSON.stringify(next);
        if (key !== last) { last = key; setPlace(next); }
      } catch (error) {
        restoreAll(document);
        setPlace(null);
        safety.failed("topbar", error);
      }
    };
    look();
    const timer = setInterval(look, LOOK_MS);
    return () => { clearInterval(timer); restoreAll(document); };
  }, [document, active, keepAvatar, autoContrast]);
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
  const place = useStatusPlace(document, settings.enabled, settings.top.avatar, settings.auto_contrast);
  const battery = useBattery();
  const online = useOnline();
  const now = useClock();
  const waves = useWaves(settings.enabled && settings.top.waves);
  const [showRemaining, setShowRemaining] = useState(false);
  const remainingTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => () => clearTimeout(remainingTimer.current), []);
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
    <div className="amv-bar" style={{ ...style, right: place.right }}>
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
    restoreAll(this.props.document);
    safety.failed("topbar", error);
  }
  render() { return this.state.broken ? null : this.props.children; }
}

/** Always mounted in Steam's window (a Decky global component). */
export function TopBar() {
  const settings = useSettings();
  const [host, setHost] = useState<HTMLElement | null>(null);
  const document = steamDocument();
  const off = safety.useOff("topbar");
  useEffect(() => {
    if (!document?.body) return;
    const style = document.createElement("style");
    style.setAttribute(ROOT, "");
    style.textContent = CSS;
    document.head.appendChild(style);
    const element = document.createElement("div");
    element.setAttribute(ROOT, "");
    document.body.appendChild(element);
    setHost(element);
    return () => {
      restoreAll(document);
      style.remove();
      element.remove();
      setHost(null);
    };
  }, [document]);
  if (!document || !host || !settings.enabled || off) return null;
  return createPortal(<Guard document={document}><Bar document={document} /></Guard>, host);
}
