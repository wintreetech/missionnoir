# UI changes: floating header, stacked logo, sound

## Home page header
- Hidden when the site first opens, so the hero image fills the screen.
- On the first scroll it appears as one floating bar (logo, menu and account buttons merged together)
  and then stays for the rest of the visit, including when moving to other pages and back.
- Opening the site again, or reloading it, starts with the header hidden.
- Keyboard users who tab into it, and an open mobile menu, make it visible straight away.
- Other pages keep the normal sticky header.
- Code: `HeaderShell` in `src/components/cinematic.tsx`; styles at the end of `src/app/cinematic.css`.
  `FLOAT_TOP` sets how far the visitor scrolls before it appears.

## Logo
- Icon on top, MISSION NOIR underneath, with a short rise/drop animation. A compact version is used in the floating bar.

## Sound (no audio files; everything is generated with the Web Audio API, about 7 KB)
- Opening score on the home page: 15 seconds of rain, distant thunder, a low drone, a heartbeat pulse and a slow
  minor-key melody, then a fade out. Plays once per browser visit. `src/lib/noir-score.ts` (volume: `VOLUME` and `output.gain`).
- Browsers block sound until the visitor clicks, taps or presses a key, so the score starts on that first gesture.
- Interface sounds: a light tick on hover over menu items, links and buttons; a click on press; a soft blip the first
  time each section scrolls into view. Rate-limited and quiet. `src/lib/sound.ts`.
- Sound on/off button fixed at the bottom-left of every page. The choice is remembered in the browser.
  `src/components/sound-system.tsx`. Add `data-sound="off"` to any element that should stay silent.
