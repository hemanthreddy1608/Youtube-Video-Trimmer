# Pod Help — YouTube Video Trimmer (Chrome Extension)

A Manifest V3 Chrome extension (**Pod Help**) that adds a side-by-side trimmer directly next to YouTube videos so you can pick **From where → To where** while watching and download trimmed clips directly in your browser.

## Repository Structure

- [`pod-help/`](./pod-help/) — Complete unpacked Chrome extension (Manifest V3)
  - `manifest.json` — Extension manifest (`Pod Help`)
  - `src/content/` — YouTube player integration, Shadow DOM side-by-side trimmer UI, and `captureStream()` + `MediaRecorder` clip engine
  - `src/popup/` — Toolbar popup toggle, format/quality settings, and recent clips
  - `src/sidepanel/` — Chrome native Side Panel integration
  - `src/background/` — MV3 service worker and badge/state sync
  - `src/shared/` — Timecode parsing/formatting, filename sanitization, and `yt-dlp` command helper
  - `assets/` — Extension icons (`16x16`, `32x32`, `48x48`, `128x128`)
- [`scripts/`](./scripts/) — Build, test, and packaging utilities (`generate-icons.js`, `test-extension.js`, `package-zip.js`)
- `YouTube Trimmer.zip` — Ready-to-extract extension bundle

## Quick Install in Chrome

1. Download or extract `YouTube Trimmer.zip` (or use the [`pod-help/`](./pod-help/) folder directly).
2. Open `chrome://extensions` in Chrome and enable **Developer mode**.
3. Click **Load unpacked** and select the folder containing `manifest.json`.
4. Open any YouTube video, click the **Pod Help** extension icon (or the trim icon inside the YouTube player bar), set **FROM** and **TO**, and click **Trim & Download Clip**.

## Development & Packaging

Run automated tests and rebuild the distributable zip (requires Node.js):

```bash
node scripts/test-extension.js
node scripts/package-zip.js
```
