# Changelog

## 2026-12-06
- Tiny QR encoder (byte mode, level L, versions 1-10). OpenCV decodes 8/8 test codes from 5 to 270 characters.
- Offline WebRTC pairing with a 92-character signal (ICE user/password, DTLS fingerprint, local IP:port). Two Chrome pages with all network requests blocked link up; median round trip 0.3 ms on one machine.
- Link test page (16 KB, single file): host shows a QR, joiner scans it and shows an answer QR, host scans that. Paste fallback where there is no camera scanner. Checked end to end in two headless Chrome pages.
