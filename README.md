# Stitch

Put phones side by side and they become one table. The puck slides from one screen onto the next.

- `index.html` is the whole game, one file, no internet needed once loaded.
- **Try it on this screen:** virtual phones on a desk. Play air hockey against the computer and drag or turn the phones while you play.
- **Real phones:** one phone turns on its hotspot, the others join it. Phones pair by scanning a QR code, then you swipe one finger off one screen and onto the next to stitch them.

Built from scratch during Minimum Hack (Dec 2026). Work in progress.

## Develop
`node build.js` inlines `src/` into `index.html`. Tests: `node test/table.test.js`, `node test/stuck.js`, browser tests in `test/*.js` (Playwright).
