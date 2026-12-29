# Pod Help — YouTube Video Clip Trimmer

**Pod Help** is a Chrome extension (Manifest V3) that lets you select **From where → To where** right beside any YouTube video while watching and download the trimmed clip directly in your browser.

## Features

- **Side-by-Side Trimmer Panel**: Docks directly beside the YouTube video player (and automatically switches to a floating right-side drawer in Theater mode or narrow windows).
- **Chrome Side Panel Mode**: Optionally open Pod Help in Chrome's native persistent right-hand Side Panel.
- **Easy From / To Selection**:
  - Click **Set Current Time** while watching to mark **From** and **To** timestamps on the fly.
  - Drag the dual-handle timeline slider or type exact `MM:SS` / `HH:MM:SS` timecodes.
  - Nudge bounds with `-5s / -1s / +1s / +5s` buttons or jump directly to either marker.
- **Preview & Saved Moments**: Preview/loop your cut before downloading, and bookmark multiple interesting parts (`+ Moment`) in a single video.
- **Direct Browser Trim & Download**: Captures the clean `<video>` stream locally using `captureStream()` + `MediaRecorder` in MP4 (H.264) or WebM (VP9) with zero external server required.
- **Fast CLI Fallback**: Includes a copyable `yt-dlp` `--download-sections` command if you ever need an instant trim for very long segments.

## How to Install in Chrome

1. Extract **`Pod-Help.zip`** into a folder (for example `Pod-Help/`).
2. Open Chrome and go to `chrome://extensions`.
3. Enable **Developer mode** (top-right toggle).
4. Click **Load unpacked** and select the extracted folder containing `manifest.json`.
5. Pin **Pod Help** in your Chrome toolbar, open any YouTube video, and click the **Pod Help** icon (or the trim icon in the YouTube player controls) to turn it on.

## Notes on Browser Capture

- Keep the YouTube tab visible while a clip is recording so Chrome renders frames at full FPS without throttling.
- DRM-protected rentals/movies cannot be captured via browser `captureStream()`.
