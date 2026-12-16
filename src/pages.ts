import { useEffect } from "react";
import { safety } from "./safety";
import { useSettings } from "./settings";
import { mainDocument, modules, pick, placeSheet, removeSheet, rule } from "./steam";

// The main window's look: rounded game capsules with a soft white ring when selected, a white pill
// for Play (the only solid white element), glass for the other buttons and sections, a search field
// that floats as a pill, and a footer that fades instead of a dark strip. Only colours, radii,
// shadows and transforms change; Steam's layout and navigation stay its own.

const KEY = "pages";
const CHECK_MS = 3000;
const EASE = "cubic-bezier(.2, .8, .2, 1)";
const RING = "0 0 0 2px rgba(255, 255, 255, .85)";
const PILL = "background: rgba(255, 255, 255, .2) !important; box-shadow: inset 0 0 0 1px rgba(255, 255, 255, .45) !important;";
const SOFT = "background: rgba(255, 255, 255, .12) !important; box-shadow: inset 0 0 0 1px rgba(255, 255, 255, .14);";

let cached = "";

/** Steam's style modules do not change while it runs, so the sheet is built once. */
function sheet(): string {
  return cached || (cached = pagesCss());
}

export function pagesCss(): string {
  const search = modules("SearchAndTitleContainer", "SearchFieldBackground", "SearchBox");
  const capsule = modules("LibraryItemBox", "Capsule", "AppPortraitBanner");
  const art = modules("GreyBackground", "LandscapeImage", "Container");
  const carousel = modules("BasicGameCarouselItem", "CarouselCapsuleBackgroundGlow");
  const events = modules("EventPreviewContainer");
  const footer = modules("BasicFooter", "FooterLegend");
  const tabs = modules("GamepadTabbedPage", "Tab", "Selected", "TabRow");
  const friends = modules("FriendsPlayingNowBadge");
  const play = modules("PlayButtonContainer", "PlayButton");
  const buttons = modules("MenuButton", "ControllerConfigButton");
  const details = modules("ScrollContainer", "Glassy", "HeaderLoaded");
  const root = modules("AppDetailsRoot");
  const sections = modules("AppDetailsSectionContainer");
  const box = pick(capsule, "LibraryItemBox");
  const home = modules("RecentSection", "TabbedContent");
  const recent = modules("RecentGamesContainer", "RecentGamesInnerContainer", "RecentGamesBackgroundImages");

  return [
    rule([pick(search, "SearchAndTitleContainer")], c => `${c} { background: transparent !important; } ${c} svg { color: #fff !important; fill: #fff; }`),
    rule([pick(search, "SearchFieldBackground")], f => `${f} { background: rgba(10, 10, 12, .55) !important; border: 1px solid rgba(255, 255, 255, .16);
      border-radius: 18px !important; top: 3px !important; bottom: 3px !important; left: 10px !important; right: 6px !important;
      width: auto !important; height: auto !important; backdrop-filter: blur(24px) saturate(1.4); }`),
    rule([pick(search, "SearchBox")], b => `${b} { color: #fff !important; background: transparent !important; } ${b}::placeholder { color: rgba(255, 255, 255, .55) !important; }`),

    rule([box], b => `${b} { border-radius: 14px !important; transition: transform .35s ${EASE}, box-shadow .35s ease, outline-color .2s ease; }
      ${b} img { border-radius: 14px !important; }
      ${b}.gpfocus { outline: 2px solid rgba(255, 255, 255, .85) !important; outline-offset: 3px; box-shadow: 0 18px 40px rgba(0, 0, 0, .55) !important; }`),
    rule([box, pick(art, "Container")], (b, c) => `${b} ${c} { border-radius: 14px !important; overflow: hidden; }`),
    rule([pick(carousel, "CarouselCapsuleBackgroundGlow")], g => `${g} { border-radius: 40px !important; }`),
    rule([pick(capsule, "AppPortraitBanner")], b => `${b} { background: rgba(255, 255, 255, .22) !important; backdrop-filter: blur(12px);
      box-shadow: none !important; border-radius: 0 0 10px 10px; color: #fff !important; }`),
    // Home, in two parts. The first fills the screen: the selected game's art behind, a smaller row of
    // games low on the screen (as on a console) and the game's name large above it. Going down reaches
    // the second part, Steam's news / friends / recommended tabs, and the first scrolls away.
    rule([pick(home, "TabbedContent")], t => `${t} { margin-top: 0 !important; }`),
    rule([pick(home, "RecentSection")], r => `${r} { height: 100vh !important; }`),
    rule([pick(recent, "RecentGamesContainer")], c => `${c} { height: 100vh !important; box-sizing: border-box; display: flex;
      flex-direction: column; justify-content: flex-end; padding-bottom: 44px !important; }`),
    rule([pick(recent, "RecentGamesBackgroundContainer"), pick(recent, "RecentGamesBackgroundImages")], (c, i) =>
      `${c}, ${i} { height: 100% !important; } ${i} > *, ${i} img { height: 100% !important; object-fit: cover; }`),
    rule([pick(recent, "RecentGamesHeader")], h => `${h} { display: none !important; }`),
    // The button legend at the bottom is left out on the home screen (the buttons work the same).
    rule([pick(home, "RecentSection"), pick(footer, "BasicFooter")], (r, f) => `body:has(${r}) ${f} { display: none !important; }`),
    rule([pick(recent, "RecentGamesInnerContainer"), pick(carousel, "BasicGameCarousel")], (inner, grid) => `${inner} { zoom: .72; }
      ${inner} ${grid} { height: 400px !important; }
      ${inner} .ReactVirtualized__Grid__innerScrollContainer { overflow: visible !important; max-height: none !important; transform: translateY(128px); }`),
    rule([pick(recent, "RecentGamesInnerContainer"), pick(carousel, "CarouselGameLabelWrapper"), pick(carousel, "CarouselGameLabel"),
      pick(carousel, "CarouselGameLabelMessage")], (inner, wrap, label, message) => `
      ${inner} ${wrap} { position: absolute; left: 4px; bottom: calc(100% + 14px); width: 1000px !important; height: auto !important;
        transform: none !important; animation: amv-title-in .45s ${EASE} both; }
      ${inner} ${label}, ${inner} ${message}, ${inner} ${message} > * { height: auto !important; overflow: visible !important; }
      ${inner} ${message} { width: auto !important; }
      ${inner} ${message} > :first-child { font-size: 44px !important; line-height: 1.15 !important; font-weight: 700;
        letter-spacing: -.5px; white-space: nowrap; text-shadow: 0 2px 12px rgba(0, 0, 0, .5); }`),
    rule([pick(recent, "RecentGamesInnerContainer"), pick(carousel, "SubMessage")], (inner, sub) =>
      `${inner} ${sub} { font-size: 15px !important; letter-spacing: 2px; opacity: .75; margin-top: 6px; }`),
    "@keyframes amv-title-in { from { opacity: 0; transform: translateY(8px); } to { opacity: 1; transform: none; } }",
    rule([pick(events, "EventPreviewContainer")], e => `${e} { border-radius: 14px !important; overflow: hidden; }`),
    rule([pick(footer, "BasicFooter")], f => `${f} { background: linear-gradient(to top, rgba(0, 0, 0, .45), rgba(0, 0, 0, 0)) !important; }`),
    rule([pick(tabs, "Tab"), pick(tabs, "Selected")], (t, s) => `${t}${s} { ${PILL} }
      ${t}.gpfocus { background: rgba(255, 255, 255, .32) !important; color: #fff !important; }`),
    rule([pick(friends, "FriendsPlayingNowBadge")], f => `${f} { background: rgba(255, 255, 255, .18) !important; }`),

    rule([pick(play, "PlayButtonContainer")], c => `${c} { border-radius: 16px !important; overflow: hidden; background: rgba(255, 255, 255, .12) !important;
      transition: transform .25s ${EASE}, box-shadow .25s ease; }
      ${c}:has(.gpfocus) { transform: scale(1.03); box-shadow: ${RING}, 0 12px 30px rgba(0, 0, 0, .45) !important; }`),
    rule([pick(play, "PlayButton")], p => `${p} { background: #fff !important; color: #0a0a0c !important; border-radius: 16px 0 0 16px !important; }
      ${p} * { color: #0a0a0c !important; } ${p} svg { fill: #0a0a0c; }`),
    rule([pick(buttons, "MenuButton")], m => `${m} { border-radius: 14px !important; ${SOFT} transition: background .2s ease, transform .25s ${EASE}; }
      ${m}.gpfocus { ${PILL} transform: scale(1.05); }`),
    rule([pick(details, "ScrollContainer"), pick(details, "Glassy")], (s, g) => `${s}${g} { background: transparent !important; }`),
    rule([pick(root, "AppDetailsRoot")], r => `${r} { background: transparent !important; }`),
    rule([pick(sections, "AppDetailsSectionContainer")], s => `${s} { border-radius: 16px !important; background: rgba(255, 255, 255, .06) !important;
      box-shadow: inset 0 0 0 1px rgba(255, 255, 255, .08); overflow: hidden; }`),
    // Steam's generic buttons (settings, dialogs): rounded like the rest.
    ".DialogButton { border-radius: 12px !important; }",
  ].filter(Boolean).join("\n");
}

export function usePages(on: boolean) {
  useEffect(() => {
    if (!on) return;
    let placed: Document | null = null;
    const check = () => {
      try {
        const document = mainDocument();
        if (!document) return;
        if (placed && placed !== document) removeSheet(placed, KEY);
        const css = sheet();
        if (css) placeSheet(document, KEY, css);
        placed = document;
      } catch (error) {
        safety.failed("pages", error);
      }
    };
    check();
    const timer = setInterval(check, CHECK_MS);
    return () => { clearInterval(timer); removeSheet(placed, KEY); };
  }, [on]);
}

/** A Decky global component that draws nothing: it only keeps the pages dressed. */
export function Pages() {
  const settings = useSettings();
  const off = safety.useOff("pages");
  usePages(settings.enabled && settings.pages && !off);
  return null;
}
