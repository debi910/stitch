# Stitch

Push two phones together and they become one air hockey table. No internet, no server, no account.

![Two real phones, one table](media/two-phones-gameplay.gif)

**Try it in 10 seconds:** open https://debi910.github.io/stitch/ on any computer or phone and press **Play** for the virtual-phone desk (you vs the bot; drag or turn the phones mid-game). No second phone needed.

**With two real phones:** phone A turns on its hotspot and hosts; phone B joins the hotspot and taps Join. They swap QR codes (no camera scanner? paste the code instead), then swipe one finger from one screen onto the other. That swipe stitches them into one table.

## How to play

![How to play Stitch, solo and with two phones](media/how-to-play.jpg)

Built from scratch during Minimum Hack (minimum-hack.devpost.com, Dec 5-7 2026).

## Size
- `index.html` is the whole game: **91,041 bytes** (check with `wc -c index.html`). No CDN, no external requests, no libraries.
- Everything the game loads (index.html, manifest, service worker, icons) is 98,550 bytes. The `media/` folder holds README footage only and is never loaded by the game.

## Works offline
- Solo: `index.html` alone runs from a saved file (file://), with no other files needed.
- Two phones: after one online visit a service worker keeps a copy. Install it with **Install** or Add to Home screen.
- On a hotspot with no internet the page opens from the saved copy within 1.5 s instead of hanging.

## How the phones talk
WebRTC data channels straight between the phones over the hotspot. Our own QR encoder carries a compact pairing code: 92 characters when the phone's IP is visible, about 125 when Chrome hides it behind a random .local name, instead of the usual 587-character WebRTC offer. The host runs the physics, and the other phone plays back its snapshots with a small adaptive delay (puck judder dropped from 12.8 px to 1.1 px per frame).

## Fallbacks
- No second phone: solo desk mode against the bot.
- No camera scanner (for example iPhone Safari): paste the pairing code.
- Phones on different versions: both show "reload on both phones" instead of a broken game.

## Tests
Node and Playwright, in `test/`:
- `table.test.js`: stitch geometry for every edge pair, plus bot-vs-bot games on several layouts.
- `stuck.js`: how long the puck stays pinned in corners in bot-vs-bot play.
- `qrtest.js` / `qrcheck.py`: codes from our QR encoder are decoded by OpenCV.
- `pairtest.js`, `linkpage.js`, `net.js`: two browser pages pair with only the compact codes (network blocked), stitch with a simulated swipe and play.
- `smooth.js`: judder on both phones with a slowed CPU and Wi-Fi-like jitter.
- `version.js`: version clash detection.
- `offline.js`, `hotspot.js`: opens with the network off, and with a network that never answers.
- `desk.js`, `shots.js`: solo mode and screenshots.

Build: `node build.js` inlines `src/` into `index.html`.

AI assistance (Claude) was used for coding help and the video voiceover.
