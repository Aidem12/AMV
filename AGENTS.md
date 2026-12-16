# AMV: notes for agents

Decky Loader plugin that restyles Steam Deck Gaming Mode. Owner: Aidem12.

## Rules
- Do not merge into `main`, publish releases or force push without authorization. Pull requests go to
  `testing` first.
- Do not claim something was validated on a Steam Deck if it was only tested in WSL.
- No AI attribution: no `Co-Authored-By` trailers for agents and no "Generated with" lines in commits or
  pull requests. The owner is the only contributor.
- No external services, telemetry or credentials.
- Never change Steam's files. Everything AMV hides or adds must come back when it stops or fails.
- Never rely on Steam's class names. Find elements by what they show, and do nothing when unsure.
- Every Steam call is optional (`?.`, try/catch). A missing API hides one piece, never breaks the page.
- Keep it light: no backdrop blur on large surfaces that repaint, only opacity/transform animations,
  timers of one second or more.
- Few words in the interface: the motion explains it.

## Layout
- `main.py`, `backend/settings.py`: settings (`get_settings`, `set_settings`), cleaned on load and save.
- `src/index.tsx`: plugin entry, Quick Access panel, adds the `AMVTopBar` global component.
- `src/topbar.tsx`: the bar, drawn in Steam's window over the place of the hidden status items.
- `src/native.ts`: finds Steam's status row by its clock and battery text; hides and restores items.
- `src/safety.ts`: safe mode (a failing piece switches off and Steam's own comes back).
- `src/contrast.ts`: automatic contrast from the picture under the bar.
- `src/system.ts`: battery, network and clock from `SteamClient.System`.
- `src/waves.ts`: reads `window.WavesNowPlaying`, published by Waves 0.3.2+.

## Checks
`python3 -m unittest discover -s tests`, `pnpm exec tsc --noEmit`, `pnpm run build`,
`node --test tests/frontend.test.mjs`, `python3 tools/package.py`.
