// Injected into Steam's window. Cheap on purpose: no backdrop blur on the bar (it is transparent), only
// opacity and transform animations, and one soft gradient for the contrast shade.

export const CSS = `
@property --amv-shade { syntax: "<number>"; inherits: true; initial-value: .22; }
@property --amv-glow { syntax: "<number>"; inherits: true; initial-value: 0; }
.amv-bar, .amv-chip { position: fixed; z-index: 7000; display: flex; align-items: center; pointer-events: none;
  color: #fff; font-family: "Motiva Sans", Inter, system-ui, sans-serif; text-shadow: 0 1px 3px rgba(0, 0, 0, .45);
  font-size: 15px; font-weight: 600; line-height: 1; font-variant-numeric: tabular-nums; }
.amv-bar { gap: 18px; padding: 0; animation: amv-in .45s cubic-bezier(.2, .8, .2, 1) both; }
.amv-shade { position: absolute; inset: -6px -18px -6px -26px; z-index: -1; border-radius: 999px;
  background: radial-gradient(closest-side, rgba(255, 255, 255, var(--amv-glow, 0)), rgba(255, 255, 255, 0)),
    radial-gradient(closest-side, rgba(0, 0, 0, var(--amv-shade, .22)), rgba(0, 0, 0, 0));
  transition: opacity .6s ease; }
.amv-item { display: flex; align-items: center; gap: 8px; animation: amv-item-in .4s cubic-bezier(.2, .8, .2, 1) both; }
.amv-clock { letter-spacing: .2px; gap: 7px; }
.amv-slot { display: flex; flex: none; align-items: center; justify-content: center; }
.amv-bar > .amv-item { flex: none; white-space: nowrap; }
.amv-bar.amv-tight { gap: 10px; }
.amv-bar.amv-tighter .amv-date { display: none; }
/* Over a bright background the bar's ink turns near-black, with a light shade instead of a dark one; every
   part eases over to it. */
.amv-bar { transition: color .6s ease, text-shadow .6s ease, gap .35s ease, --amv-shade .6s ease, --amv-glow .6s ease; }
.amv-date, .amv-dot, .amv-download-arrow { transition: color .6s ease, background .6s ease, box-shadow .6s ease, border-color .6s ease; }
.amv-battery-icon, .amv-bell svg { transition: filter .6s ease; }
.amv-bar.amv-ink-dark { color: #101114; text-shadow: 0 1px 2px rgba(255, 255, 255, .35); }
.amv-bar.amv-ink-dark .amv-date { color: rgba(16, 17, 20, .62); }
.amv-bar.amv-ink-dark .amv-battery-icon, .amv-bar.amv-ink-dark .amv-bell svg { filter: drop-shadow(0 1px 2px rgba(255, 255, 255, .35)); }
.amv-bar.amv-ink-dark .amv-dot { background: #101114; box-shadow: 0 0 0 2px rgba(255, 255, 255, .45); }
.amv-bar.amv-ink-dark .amv-download-arrow { border-color: #101114; }
.amv-leaving { pointer-events: none; }
.amv-leaving * { pointer-events: none !important; }
.amv-date { color: rgba(255, 255, 255, .62); font-weight: 500; }
.amv-press { pointer-events: auto; position: relative; display: flex; align-items: center; justify-content: center;
  width: 30px; height: 30px; margin: 0 -4px; padding: 0; border: 0; border-radius: 50%; background: transparent;
  color: inherit; cursor: pointer; transition: background .2s ease, box-shadow .2s ease, transform .25s cubic-bezier(.2, .8, .2, 1);
  animation-fill-mode: backwards; }
.amv-download { position: relative; width: 30px; height: 30px; justify-content: center; margin: 0 -4px; }
.amv-download svg { position: absolute; inset: 0; }
.amv-download-progress { transition: stroke-dashoffset .8s cubic-bezier(.2, .8, .2, 1); }
.amv-download img { width: 18px; height: 18px; border-radius: 5px; object-fit: cover; }
.amv-download-arrow { width: 8px; height: 8px; border-right: 2px solid #fff; border-bottom: 2px solid #fff; transform: translateY(-2px) rotate(45deg); }
.amv-paused { opacity: .55; }
/* A full square sits lower to the eye than the top-heavy Wi-Fi and bell glyphs: a touch smaller and higher. */
.amv-game img { width: 20px; height: 20px; border-radius: 6px; object-fit: cover; box-shadow: 0 0 0 1px rgba(255, 255, 255, .18);
  transform: translateY(-1.5px); }
.amv-bell svg { filter: drop-shadow(0 1px 2px rgba(0, 0, 0, .4)); }
/* The profile picture: a small round picture at the end of the bar, without Steam's frame, close to the clock. */
.amv-bar > .amv-slot:has(.amv-avatar), .amv-bar > .amv-avatar { margin-left: -8px; }
.amv-avatar img { width: 26px; height: 26px; border-radius: 50%; object-fit: cover; display: block;
  box-shadow: 0 1px 3px rgba(0, 0, 0, .35); }
.amv-dot { position: absolute; top: 5px; right: 5px; width: 7px; height: 7px; border-radius: 50%; background: #fff;
  box-shadow: 0 0 0 2px rgba(0, 0, 0, .35); animation: amv-pop .45s cubic-bezier(.2, 1.4, .4, 1) both; }
.amv-press { transition: background .2s ease, box-shadow .2s ease, transform .35s cubic-bezier(.34, 1.36, .64, 1); }
.amv-press.amv-nav-focus { background: rgba(255, 255, 255, .18); box-shadow: inset 0 0 0 1px rgba(255, 255, 255, .3); transform: scale(1.08); }
.amv-game.amv-nav-focus img { box-shadow: 0 0 0 1.5px rgba(255, 255, 255, .9), 0 0 10px rgba(255, 255, 255, .45); }
.amv-chip-inner.amv-nav-focus { background: rgba(255, 255, 255, .24); border-color: rgba(255, 255, 255, .7);
  box-shadow: 0 0 12px rgba(255, 255, 255, .25); transform: scale(1.03); }
.amv-battery { pointer-events: auto; display: flex; align-items: center; gap: 8px; background: transparent; border: 0;
  padding: 6px 10px; margin: 0 -10px; border-radius: 999px; color: inherit; font: inherit; cursor: pointer; line-height: 1;
  transition: background .2s ease, box-shadow .2s ease, transform .3s cubic-bezier(.34, 1.36, .64, 1); }
.amv-battery.amv-nav-focus { background: rgba(255, 255, 255, .18); box-shadow: inset 0 0 0 1px rgba(255, 255, 255, .3); transform: scale(1.05); }
.amv-battery-icon { filter: drop-shadow(0 1px 2px rgba(0, 0, 0, .4)); }
.amv-battery-level { transition: width .6s cubic-bezier(.2, .8, .2, 1); }
.amv-bolt { animation: amv-pop .45s cubic-bezier(.2, 1.4, .4, 1) both; transform-origin: 14px 8px; }
.amv-low .amv-battery-icon { animation: amv-pulse 1.8s ease-in-out infinite; }
.amv-swap { animation: amv-swap .3s ease both; }
.amv-odo { display: inline-flex; align-items: baseline; font-variant-numeric: tabular-nums; }
.amv-odo-digit { display: inline-block; height: 1.2em; line-height: 1.2em; overflow: hidden; vertical-align: bottom;
  -webkit-mask-image: linear-gradient(transparent, #000 22%, #000 78%, transparent); }
.amv-odo-strip { display: flex; flex-direction: column; }
.amv-odo-strip > span { height: 1.2em; text-align: center; }
.amv-odo-moving { transition: transform .75s cubic-bezier(.22, 1, .36, 1); }
.amv-odo-char { line-height: 1.2em; white-space: pre; }

.amv-chip { left: 20px; transition: opacity .25s ease, transform .3s cubic-bezier(.2, .8, .2, 1); }
.amv-chip-inner { pointer-events: auto; display: flex; align-items: center; gap: 10px; height: 34px; max-width: 360px;
  padding: 0 14px 0 5px; border-radius: 17px; border: 1px solid rgba(255, 255, 255, .16);
  background: rgba(255, 255, 255, .1); color: #fff; font: inherit; cursor: pointer;
  animation: amv-in .45s cubic-bezier(.2, .8, .2, 1) backwards; transition: background .2s ease, transform .2s ease, border-color .2s ease, box-shadow .2s ease; }
.amv-chip-inner:active { transform: scale(.96); }
.amv-chip-inner img, .amv-chip-art { width: 24px; height: 24px; border-radius: 6px; object-fit: cover; flex: none;
  background: rgba(255, 255, 255, .2); }
.amv-chip-title { font-weight: 600; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.amv-chip-artist { font-weight: 500; color: rgba(255, 255, 255, .7); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.amv-chip-state { display: flex; align-items: flex-end; gap: 2px; height: 12px; flex: none; }
.amv-chip-state i { width: 3px; height: 4px; border-radius: 1px; background: #fff; }
.amv-playing i { animation: amv-eq .9s ease-in-out infinite alternate; }
.amv-playing i:nth-child(2) { animation-delay: -.3s; }
.amv-playing i:nth-child(3) { animation-delay: -.6s; }

@keyframes amv-in { from { opacity: 0; transform: translateY(-6px); } to { opacity: 1; transform: none; } }
/* Leaving with its menu, the bar fades and lifts a little. */
.amv-bar.amv-bar-out { animation: amv-out .26s ease forwards; pointer-events: none; }
.amv-bar.amv-bar-out * { pointer-events: none !important; }
@keyframes amv-out { from { opacity: 1; transform: none; } to { opacity: 0; transform: translateY(-4px); } }
@keyframes amv-item-in { from { opacity: 0; transform: scale(.85); } to { opacity: 1; transform: none; } }
@keyframes amv-pop { from { opacity: 0; transform: scale(.3); } to { opacity: 1; transform: none; } }
@keyframes amv-swap { from { opacity: 0; transform: translateY(4px); } to { opacity: 1; transform: none; } }
@keyframes amv-pulse { 0%, 100% { opacity: 1; } 50% { opacity: .35; } }
@keyframes amv-eq { from { height: 3px; } to { height: 12px; } }
@media (prefers-reduced-motion: reduce) { .amv-bar *, .amv-chip * { animation: none !important; } }
`;
