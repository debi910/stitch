# Changelog

## 2026-12-06
- Tiny QR encoder (byte mode, level L, versions 1-10). OpenCV decodes 8/8 test codes from 5 to 270 characters.
- Offline WebRTC pairing with a 92-character signal (ICE user/password, DTLS fingerprint, local IP:port). Two Chrome pages with all network requests blocked link up; median round trip 0.3 ms on one machine.
- Link test page (16 KB, single file): host shows a QR, joiner scans it and shows an answer QR, host scans that. Paste fallback where there is no camera scanner. Checked end to end in two headless Chrome pages.
- Table engine: places a phone from one swipe across the seam (all 16 edge pairs tested), air hockey on any shape the phones make, computer player. Bot-vs-bot games finish on side-by-side, end-to-end, offset, turned and three-in-a-row layouts.
- Game page (index.html): one-screen mode with virtual phones you drag and turn while the game runs; real-phone mode where the host phone runs the physics and streams the puck to the others. Two browser pages paired, stitched by a simulated swipe and played with matching state.
- Fix: the puck got stuck against walls and in corners on the computer's phone. The bot now picks a push direction with room on both sides, and a puck that stays in one spot for 1.5 s is served again. In 5 minutes of bot-vs-bot play the longest pin dropped from 2.9 s to 0.8 s (test/stuck.js).
- UI polish: new home screen with level, XP bar, 13 missions, 5 unlockable puck skins and 3 computer levels (Pro and Legend unlock by winning). Game feel: sparks on hits, screen shake, short hit-stop on hard hits, puck stretch and heat trail, seam ripples, goal bursts with SEAM SHOT / BANK SHOT callouts, 3-2-1-GO countdown, end card with stats and XP. Vibration patterns for hits, goals, wins and stitching; synth sound effects; both can be turned off. Progress is saved on the device. index.html is 84,953 bytes.
- Installable app: web manifest, icon and a service worker, so Stitch can be added to the home screen on Android and iPhone and opens with no internet after the first visit (checked: reload with the network off still loads and plays). Install button on Android/iPhone. Everything served is 93,365 bytes.
- Menu redesign with a sewn denim look: cream clothing-label buttons with stitched edges, HOST and JOIN as jean pockets, missions as patches you sew on, puck skins as sewing buttons, thread XP bar, condensed type and a serif tagline. Pairing screen, banners and end card match it.
- Corners act like a shallow dish: a slow puck tucked into a corner drifts back out. Longest pin in 5 minutes of bot play: 0.4 s (was 0.8 s).
- Build strips indentation and comment lines. index.html 84,706 bytes; everything served 91,825 bytes.
- Smoother two-phone play (test/smooth.js: CPU slowed 4x like a mid-range phone, host updates delayed by a random 0-25 ms like a phone hotspot, puck moved on a fixed circle):
  - Drawing: the felt is painted once into a cached layer and glows use soft gradients instead of canvas blur. Frame time went from 49 ms to 19 ms on the slowed host (about 20 to 53 frames per second).
  - Joining phone: keeps the host's recent snapshots and draws about 25-110 ms in the past (adapts to measured jitter), blending between them. Puck judder went from 12.8 px to 1.1 px per frame (median).
  - Host phone: the other player's paddle glides to each new position instead of jumping; the joining phone sends its finger once per frame. Red paddle judder on the host went from 13.9 px to 4.8 px (no slowdown).
- Fix: a phone that loaded an older cached copy (offline on the hotspot) and a phone on the new copy read each other's messages wrongly: the puck vanished on the joining phone and its paddle sat on the edge. Phones now swap a protocol version when they pair and both show "different versions, reload on both phones" instead of starting a broken game (test/version.js covers new+old, old+new, new+new). The home screen shows the build time.
- In-game badge on real phones: live round trip between the phones ("phone to phone 4 ms · no server · no internet needed"), measured once a second. Measured for the write-up: our pairing code is 92 characters vs 587 for the standard WebRTC offer it replaces (6.4x smaller).
- Offline start: the app waited forever on a phone joined to a hotspot with no internet (the request hangs instead of failing). It now falls back to the saved copy after 1.5 s (opens in ~1.5 s in a test where the network never answers; the old version timed out after 20 s).
- Solo mode shows the idea at once: two virtual phones lined up edge to edge and bigger (about 170 px each on a 390 px screen), the first puck drifts from your phone across the seam (crossed in 6 of 6 test runs), and a bright one-time hint "Drag on the blue phone to hit the puck" until your first hit.
- Arrow keys or WASD move your paddle in solo mode. Screen shake is off when the system asks for reduced motion. GOAL!/+1 text sits above the big score instead of on it.

## 2026-12-07 (submission)
- README for judges: try-it line, real two-phone GIF, exact sizes, offline notes, fallbacks, tests.
