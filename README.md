# AMV

A minimal glass look for Steam Deck Gaming Mode, in black, grays, white and transparency.

## What it changes

### Top bar

- Transparent top bar with the clock, the battery (it changes while charging, pulses below 15 %, and a tap
  shows the time left) and Wi-Fi (it disappears with no connection).
- The song playing in [Waves](https://github.com/Aidem12/Waves), with play/pause.
- The profile picture is hidden (it can be shown again).
- Automatic contrast: over a bright picture the bar darkens its soft shade so the text stays readable.
- Safe mode: if a Steam or Decky update changes something AMV relies on, that piece switches off and
  Steam's own interface comes back. "Try again" in the panel turns it back on.

Search and notifications stay Steam's own buttons, in one evenly spaced group with AMV's items, all in
the same type and on the same line. While a side menu is open, the top band and the button legend at the
bottom are rounded glass pills. The song shows on the home screen only, and steps
aside while the search is in use, a side menu or an options menu is open or the volume popup shows.

### Side menus
- The STEAM menu and Quick Access become translucent glass, so the game or page behind shows through.
- The selection is the icon and the words lighting up and leaning in (as in Waves), with no box around
  them; the current page keeps a white mark.
- The STEAM menu's options slide in one after another each time it opens.
- With a game running the glass is deeper, so a bright game behind never washes the text out; the game's
  own menu (resume, controller, notes, recordings, exit) is the same grey as the STEAM menu.
- AMV's panel has a section for each menu ("Right panel" for Quick Access, "Left panel" for the STEAM
  menu), folded away until opened. In each, Steam's entries can be hidden (the gamepad skips them; the
  running game and Decky's tab are never hidden) and any Decky plugin can be added: as a tab of its own
  in Quick Access, or as an entry of the STEAM menu that opens it. Each section also has the menu's
  order: select an entry, press A, move it with the D-pad and press A again.
- Both side menus float as rounded glass cards with a gap around them. Inside Quick Access (Steam's
  options and every plugin's) the chosen option has no grey box: its words light up and lean in.
- Options menus (a game's options, power) and confirmation windows (restart, shut down…) are rounded glass
  cards with the same selection.

### Home and game pages
- Game capsules show only their art (no compatibility, update or "new" badges), rounded, with a soft
  white ring around the selected one, which rises a little. "See more in the library" is a glass card
  with the same ring.
- Changing game on home, the new art fades in over the old one; option menus, Quick Access options and
  the panels' content slide in one after another.
- Optional quick start ("Start with A"): on the home row A starts the selected game straight away and X
  opens its page. Touch still opens the page; a game not installed, or any game while another is running,
  keeps Steam's usual A.
- Home, in two parts: first the selected game's art fills the whole screen, with a row of games low on
  the screen (with room between the capsules) and the game's logo halfway between the top bar and the row
  (its name when it has no logo), as on a console. Logos are measured and drawn at about the same size,
  whatever their shape. Going down reaches Steam's news / friends / recommended tabs. The button legend
  is left out on the home screen.
- Game page, in two parts as well: the art fills the screen with the logo, and Play, the controller and
  the game settings along the bottom; going down reaches activity / your stuff / community / info. Play is
  a white pill (the only solid white element), the other buttons and sections are glass.
- The search field floats as a glass pill and the footer fades instead of a dark strip.

Each part has its own switch in AMV's panel.

Coming next: reordering entries.

## How it stays safe

- AMV never changes Steam's files. It hides Steam's status items while it runs and shows them again when
  it stops, fails or is uninstalled.
- It does not depend on Steam's hashed class names (they change with updates). It asks Steam's own style
  modules for the readable names behind them (`Clock`, `Menu`, `PlayButton`…), through Decky's class map.
  When a name is not found, that rule is left out and that part keeps Steam's own look.
- The STEAM and Quick Access menus are windows of their own; AMV reaches them through Steam's gamepad
  navigation trees and adds a style sheet to each, removed again when AMV stops.
- To skip hidden menu entries, AMV wraps Steam's "can this take focus?" check while it runs and gives it
  back untouched when it stops.
- No network, no telemetry, no credentials. Settings are kept in Decky's settings folder.

## Build

```
pnpm install
pnpm run build
python3 tools/package.py   # out/AMV-v<version>.zip
```

Install the ZIP from Decky (Settings → Developer → Install Plugin from ZIP).
