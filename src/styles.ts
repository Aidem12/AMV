// Injected into Steam's window. Cheap on purpose: no backdrop blur on the bar (it is transparent), only
// opacity and transform animations, and one soft gradient for the contrast shade.

export const CSS = `
.amv-bar, .amv-chip { position: fixed; z-index: 7000; display: flex; align-items: center; pointer-events: none;
  color: #fff; font-family: "Motiva Sans", Inter, system-ui, sans-serif; text-shadow: 0 1px 3px rgba(0, 0, 0, .45); }
.amv-bar { gap: 18px; padding: 0 4px 0 14px; animation: amv-in .45s cubic-bezier(.2, .8, .2, 1) both; }
.amv-shade { position: absolute; inset: -6px -18px -6px -26px; z-index: -1; border-radius: 999px;
  background: radial-gradient(closest-side, rgba(0, 0, 0, var(--amv-shade, .22)), rgba(0, 0, 0, 0));
  transition: opacity .6s ease; }
.amv-item { display: flex; align-items: center; gap: 8px; animation: amv-item-in .4s cubic-bezier(.2, .8, .2, 1) both; }
.amv-clock { font-size: 17px; font-weight: 600; letter-spacing: .2px; font-variant-numeric: tabular-nums; }
.amv-battery { pointer-events: auto; background: none; border: 0; padding: 6px 0; color: inherit; font: inherit;
  font-size: 15px; font-weight: 600; cursor: pointer; font-variant-numeric: tabular-nums; }
.amv-battery-icon { filter: drop-shadow(0 1px 2px rgba(0, 0, 0, .4)); }
.amv-battery-level { transition: width .6s cubic-bezier(.2, .8, .2, 1); }
.amv-bolt { animation: amv-pop .45s cubic-bezier(.2, 1.4, .4, 1) both; transform-origin: 14px 8px; }
.amv-low .amv-battery-icon { animation: amv-pulse 1.8s ease-in-out infinite; }
.amv-swap { animation: amv-swap .3s ease both; }

.amv-chip { left: 20px; transition: opacity .25s ease, transform .3s cubic-bezier(.2, .8, .2, 1); }
.amv-chip-inner { pointer-events: auto; display: flex; align-items: center; gap: 10px; height: 34px; max-width: 300px;
  padding: 0 14px 0 5px; border-radius: 17px; border: 1px solid rgba(255, 255, 255, .16);
  background: rgba(255, 255, 255, .1); color: #fff; font: inherit; font-size: 13px; cursor: pointer;
  animation: amv-in .45s cubic-bezier(.2, .8, .2, 1) both; transition: background .2s ease, transform .2s ease; }
.amv-chip-inner:active { transform: scale(.96); }
.amv-chip-inner img, .amv-chip-art { width: 24px; height: 24px; border-radius: 6px; object-fit: cover; flex: none;
  background: rgba(255, 255, 255, .2); }
.amv-chip-title { font-weight: 600; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.amv-chip-artist { color: rgba(255, 255, 255, .7); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.amv-chip-state { display: flex; align-items: flex-end; gap: 2px; height: 12px; flex: none; }
.amv-chip-state i { width: 3px; height: 4px; border-radius: 1px; background: #fff; }
.amv-playing i { animation: amv-eq .9s ease-in-out infinite alternate; }
.amv-playing i:nth-child(2) { animation-delay: -.3s; }
.amv-playing i:nth-child(3) { animation-delay: -.6s; }

@keyframes amv-in { from { opacity: 0; transform: translateY(-6px); } to { opacity: 1; transform: none; } }
@keyframes amv-item-in { from { opacity: 0; transform: scale(.85); } to { opacity: 1; transform: none; } }
@keyframes amv-pop { from { opacity: 0; transform: scale(.3); } to { opacity: 1; transform: none; } }
@keyframes amv-swap { from { opacity: 0; transform: translateY(4px); } to { opacity: 1; transform: none; } }
@keyframes amv-pulse { 0%, 100% { opacity: 1; } 50% { opacity: .35; } }
@keyframes amv-eq { from { height: 3px; } to { height: 12px; } }
@media (prefers-reduced-motion: reduce) { .amv-bar *, .amv-chip * { animation: none !important; } }
`;
