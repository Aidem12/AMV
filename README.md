# AMV

A minimal glass look for Steam Deck Gaming Mode, in black, grays, white and transparency.

## 0.1: top bar

- Transparent top bar with the clock, the battery (it changes while charging, pulses below 15 %, and a tap
  shows the time left) and Wi-Fi (it disappears with no connection).
- The song playing in [Waves](https://github.com/Aidem12/Waves), with play/pause.
- The profile picture is hidden (it can be shown again).
- Automatic contrast: over a bright picture the bar darkens its soft shade so the text stays readable.
- Safe mode: if a Steam or Decky update changes something AMV relies on, that piece switches off and
  Steam's own interface comes back. "Try again" in the panel turns it back on.

Search and notifications stay Steam's own buttons.

Coming next: side menus you can arrange (plugins mixed with Steam's options), home and game pages.

## How it stays safe

- AMV never changes Steam's files. It hides Steam's status items while it runs and shows them again when
  it stops, fails or is uninstalled.
- It does not depend on Steam's class names (they change with updates): it finds the clock and battery by
  what they show, and does nothing when it cannot find them.
- No network, no telemetry, no credentials. Settings are kept in Decky's settings folder.

## Build

```
pnpm install
pnpm run build
python3 tools/package.py   # out/AMV-v<version>.zip
```

Install the ZIP from Decky (Settings → Developer → Install Plugin from ZIP).
