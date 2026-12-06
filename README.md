# Stitch

Put phones side by side and they become one table. The puck slides from one screen onto the next.

- `index.html` is the whole game, one file, no internet needed once loaded.
- **Try it on this screen:** virtual phones on a desk. Play air hockey against the computer and drag or turn the phones while you play.
- **Real phones:** one phone turns on its hotspot, the others join it. Phones pair by scanning a QR code, then you swipe one finger off one screen and onto the next to stitch them.

Built from scratch during the Minimalist Hack / Minimum Hack (minimum-hack.devpost.com, Dec 5-7 2026).

- **Play:** https://debi910.github.io/stitch/ (installable, works with the network off after the first load)
- **Size:** `index.html` is 89,076 bytes; everything served (game, manifest, service worker, icons) is about 95 KB, with no CDN and no external requests.
- **How the phones talk:** WebRTC data channels over a phone hotspot, no server and no internet. The pairing code is 92 characters instead of the usual 587-character WebRTC offer, so it fits in a small QR code.
- AI assistance (Claude) was used for coding help and the video voiceover.

## Develop
`node build.js` inlines `src/` into `index.html`. Tests: `node test/table.test.js`, `node test/stuck.js`, browser tests in `test/*.js` (Playwright).
