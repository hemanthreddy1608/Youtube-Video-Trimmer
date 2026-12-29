(function () {
  'use strict';

  if (window.__podHelpLoaded) return;
  window.__podHelpLoaded = true;

  const T = globalThis.PodHelpTime;
  const R = globalThis.PodHelpRecorder;

  const SVG_NS = 'http://www.w3.org/2000/svg';

  const PANEL_CSS = `
    :host {
      all: initial;
      display: block;
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Inter, Arial, sans-serif;
      color: #f8fafc;
      --ph-bg: #0f1420;
      --ph-surface: #161d2e;
      --ph-surface-2: #1e293b;
      --ph-border: rgba(148, 163, 184, 0.18);
      --ph-text: #f8fafc;
      --ph-muted: #94a3b8;
      --ph-teal: #2dd4bf;
      --ph-teal-dark: #0d9488;
      --ph-coral: #f43f5e;
      --ph-sky: #38bdf8;
      --ph-amber: #fbbf24;
    }

    *, *::before, *::after {
      box-sizing: border-box;
    }

    .ph-card {
      background: linear-gradient(180deg, #131a29 0%, #0d121d 100%);
      border: 1px solid var(--ph-border);
      border-radius: 14px;
      color: var(--ph-text);
      font-size: 13px;
      line-height: 1.4;
      overflow: hidden;
      box-shadow: 0 12px 32px rgba(0, 0, 0, 0.45);
      display: flex;
      flex-direction: column;
      max-height: inherit;
    }

    .ph-header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      padding: 11px 14px;
      background: rgba(255, 255, 255, 0.03);
      border-bottom: 1px solid var(--ph-border);
    }

    .ph-brand {
      display: flex;
      align-items: center;
      gap: 8px;
      min-width: 0;
    }

    .ph-logo {
      width: 22px;
      height: 22px;
      flex-shrink: 0;
    }

    .ph-title {
      font-size: 14px;
      font-weight: 700;
      letter-spacing: -0.01em;
      color: #ffffff;
    }

    .ph-badge {
      font-size: 10px;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.05em;
      padding: 2px 7px;
      border-radius: 999px;
      background: rgba(45, 212, 191, 0.14);
      color: var(--ph-teal);
      border: 1px solid rgba(45, 212, 191, 0.3);
    }

    .ph-badge.rec {
      background: rgba(244, 63, 94, 0.18);
      color: #fb7185;
      border-color: rgba(244, 63, 94, 0.45);
      animation: ph-pulse 1.2s infinite;
    }

    @keyframes ph-pulse {
      0%, 100% { opacity: 1; }
      50% { opacity: 0.55; }
    }

    .ph-header-actions {
      display: flex;
      align-items: center;
      gap: 4px;
    }

    .ph-icon-btn {
      appearance: none;
      border: 1px solid transparent;
      background: transparent;
      color: var(--ph-muted);
      width: 28px;
      height: 28px;
      border-radius: 8px;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      cursor: pointer;
      transition: background 0.15s, color 0.15s, border-color 0.15s;
    }

    .ph-icon-btn:hover {
      background: rgba(255, 255, 255, 0.08);
      color: #ffffff;
    }

    .ph-icon-btn.close:hover {
      background: rgba(244, 63, 94, 0.18);
      color: #fda4af;
    }

    .ph-body {
      padding: 13px 14px;
      display: flex;
      flex-direction: column;
      gap: 12px;
      overflow-y: auto;
      scrollbar-width: thin;
      scrollbar-color: rgba(148, 163, 184, 0.3) transparent;
    }

    .ph-meta {
      background: var(--ph-surface);
      border: 1px solid var(--ph-border);
      border-radius: 10px;
      padding: 9px 11px;
      display: flex;
      flex-direction: column;
      gap: 5px;
    }

    .ph-video-title {
      font-size: 12px;
      font-weight: 600;
      color: #e2e8f0;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }

    .ph-meta-row {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      font-size: 11px;
      color: var(--ph-muted);
    }

    .ph-mono {
      font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
      font-variant-numeric: tabular-nums;
    }

    .ph-res-pill {
      padding: 1px 6px;
      border-radius: 6px;
      background: rgba(56, 189, 248, 0.12);
      color: var(--ph-sky);
      font-weight: 600;
      font-size: 10px;
    }

    .ph-banner {
      padding: 8px 10px;
      border-radius: 9px;
      font-size: 11.5px;
      line-height: 1.35;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
    }

    .ph-banner.warn {
      background: rgba(251, 191, 36, 0.12);
      border: 1px solid rgba(251, 191, 36, 0.35);
      color: #fde68a;
    }

    .ph-banner.error {
      background: rgba(244, 63, 94, 0.14);
      border: 1px solid rgba(244, 63, 94, 0.38);
      color: #fecdd3;
    }

    .ph-banner.success {
      background: rgba(45, 212, 191, 0.12);
      border: 1px solid rgba(45, 212, 191, 0.35);
      color: #99f6e4;
    }

    .ph-banner.hidden {
      display: none;
    }

    .ph-section-label {
      display: flex;
      align-items: center;
      justify-content: space-between;
      font-size: 11px;
      font-weight: 600;
      color: var(--ph-muted);
      text-transform: uppercase;
      letter-spacing: 0.05em;
    }

    /* Timeline Slider */
    .ph-timeline-wrap {
      padding: 6px 2px 2px;
      user-select: none;
    }

    .ph-track {
      position: relative;
      height: 12px;
      border-radius: 999px;
      background: #1e293b;
      border: 1px solid rgba(148, 163, 184, 0.22);
      cursor: pointer;
      touch-action: none;
    }

    .ph-range-fill {
      position: absolute;
      top: 0;
      bottom: 0;
      background: linear-gradient(90deg, rgba(45, 212, 191, 0.75), rgba(56, 189, 248, 0.75));
      border-radius: 999px;
      pointer-events: none;
    }

    .ph-playhead {
      position: absolute;
      top: -4px;
      bottom: -4px;
      width: 2px;
      background: #ffffff;
      box-shadow: 0 0 6px rgba(255, 255, 255, 0.8);
      pointer-events: none;
      transform: translateX(-1px);
    }

    .ph-thumb {
      position: absolute;
      top: 50%;
      width: 16px;
      height: 20px;
      border-radius: 5px;
      transform: translate(-50%, -50%);
      cursor: ew-resize;
      border: 2px solid #0f1420;
      box-shadow: 0 2px 8px rgba(0, 0, 0, 0.5);
      transition: transform 0.1s ease;
      touch-action: none;
    }

    .ph-thumb:hover, .ph-thumb.dragging {
      transform: translate(-50%, -50%) scale(1.12);
    }

    .ph-thumb.start {
      background: var(--ph-teal);
    }

    .ph-thumb.end {
      background: var(--ph-coral);
    }

    .ph-timeline-ticks {
      display: flex;
      justify-content: space-between;
      margin-top: 5px;
      font-size: 10.5px;
      color: var(--ph-muted);
    }

    /* From / To Grid */
    .ph-range-grid {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 9px;
    }

    .ph-time-card {
      background: var(--ph-surface);
      border: 1px solid var(--ph-border);
      border-radius: 10px;
      padding: 9px;
      display: flex;
      flex-direction: column;
      gap: 7px;
    }

    .ph-time-card.start-card {
      border-top: 2px solid var(--ph-teal);
    }

    .ph-time-card.end-card {
      border-top: 2px solid var(--ph-coral);
    }

    .ph-card-head {
      display: flex;
      align-items: center;
      justify-content: space-between;
      font-size: 11px;
      font-weight: 700;
      color: #cbd5e1;
    }

    .ph-jump-link {
      appearance: none;
      background: transparent;
      border: none;
      color: var(--ph-sky);
      font-size: 10.5px;
      font-weight: 600;
      cursor: pointer;
      padding: 0;
    }

    .ph-jump-link:hover {
      text-decoration: underline;
    }

    .ph-time-input {
      width: 100%;
      background: #0b101b;
      border: 1px solid rgba(148, 163, 184, 0.25);
      border-radius: 7px;
      padding: 6px 8px;
      color: #ffffff;
      font-size: 14px;
      font-weight: 600;
      text-align: center;
      outline: none;
      transition: border-color 0.15s;
    }

    .ph-time-input:focus {
      border-color: var(--ph-teal);
    }

    .ph-time-input.invalid {
      border-color: var(--ph-coral);
    }

    .ph-nudge-row {
      display: flex;
      align-items: center;
      gap: 5px;
    }

    .ph-mini-btn {
      appearance: none;
      flex: 1;
      background: rgba(255, 255, 255, 0.05);
      border: 1px solid rgba(148, 163, 184, 0.16);
      color: #cbd5e1;
      border-radius: 6px;
      padding: 4px 0;
      font-size: 11px;
      font-weight: 600;
      cursor: pointer;
      transition: background 0.15s, color 0.15s;
    }

    .ph-mini-btn:hover {
      background: rgba(255, 255, 255, 0.11);
      color: #ffffff;
    }

    .ph-now-btn {
      appearance: none;
      width: 100%;
      border-radius: 7px;
      padding: 6px 8px;
      font-size: 11.5px;
      font-weight: 600;
      cursor: pointer;
      border: 1px solid transparent;
      transition: filter 0.15s, transform 0.1s;
    }

    .ph-now-btn.start {
      background: rgba(45, 212, 191, 0.14);
      border-color: rgba(45, 212, 191, 0.32);
      color: var(--ph-teal);
    }

    .ph-now-btn.end {
      background: rgba(244, 63, 94, 0.14);
      border-color: rgba(244, 63, 94, 0.32);
      color: #fda4af;
    }

    .ph-now-btn:hover {
      filter: brightness(1.15);
    }

    /* Preview & Summary Bar */
    .ph-action-bar {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      background: var(--ph-surface);
      border: 1px solid var(--ph-border);
      border-radius: 10px;
      padding: 8px 10px;
    }

    .ph-clip-len {
      display: flex;
      flex-direction: column;
      gap: 1px;
    }

    .ph-clip-len small {
      font-size: 10px;
      color: var(--ph-muted);
      text-transform: uppercase;
      letter-spacing: 0.04em;
    }

    .ph-clip-len strong {
      font-size: 13px;
      color: var(--ph-teal);
    }

    .ph-bar-btns {
      display: flex;
      align-items: center;
      gap: 6px;
    }

    .ph-sec-btn {
      appearance: none;
      background: rgba(255, 255, 255, 0.06);
      border: 1px solid rgba(148, 163, 184, 0.22);
      color: #e2e8f0;
      border-radius: 8px;
      padding: 6px 10px;
      font-size: 11.5px;
      font-weight: 600;
      cursor: pointer;
      display: inline-flex;
      align-items: center;
      gap: 5px;
      transition: background 0.15s;
    }

    .ph-sec-btn:hover {
      background: rgba(255, 255, 255, 0.12);
    }

    .ph-sec-btn.active {
      background: rgba(56, 189, 248, 0.18);
      border-color: rgba(56, 189, 248, 0.45);
      color: #7dd3fc;
    }

    /* Options Grid */
    .ph-options-grid {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 8px;
    }

    .ph-field {
      display: flex;
      flex-direction: column;
      gap: 4px;
    }

    .ph-field label {
      font-size: 10.5px;
      font-weight: 600;
      color: var(--ph-muted);
    }

    .ph-select {
      width: 100%;
      background: var(--ph-surface);
      border: 1px solid rgba(148, 163, 184, 0.25);
      color: #f8fafc;
      border-radius: 8px;
      padding: 6px 8px;
      font-size: 12px;
      outline: none;
      cursor: pointer;
    }

    .ph-checkbox-row {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      font-size: 11.5px;
      color: #cbd5e1;
    }

    .ph-checkbox-label {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      cursor: pointer;
      user-select: none;
    }

    .ph-checkbox-label input {
      accent-color: var(--ph-teal);
      cursor: pointer;
    }

    /* Primary CTA */
    .ph-primary-btn {
      appearance: none;
      width: 100%;
      border: none;
      border-radius: 10px;
      padding: 11px 14px;
      font-size: 13.5px;
      font-weight: 700;
      color: #042f2e;
      background: linear-gradient(135deg, #2dd4bf 0%, #38bdf8 100%);
      cursor: pointer;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 8px;
      box-shadow: 0 6px 20px rgba(45, 212, 191, 0.28);
      transition: transform 0.12s, filter 0.15s;
    }

    .ph-primary-btn:hover:not(:disabled) {
      filter: brightness(1.07);
      transform: translateY(-1px);
    }

    .ph-primary-btn:disabled {
      opacity: 0.5;
      cursor: not-allowed;
      transform: none;
    }

    /* Progress View */
    .ph-progress-box {
      background: var(--ph-surface);
      border: 1px solid rgba(45, 212, 191, 0.35);
      border-radius: 10px;
      padding: 11px;
      display: flex;
      flex-direction: column;
      gap: 8px;
    }

    .ph-progress-box.hidden {
      display: none;
    }

    .ph-progress-top {
      display: flex;
      justify-content: space-between;
      font-size: 12px;
      font-weight: 600;
    }

    .ph-progress-bar-bg {
      height: 8px;
      border-radius: 999px;
      background: #0b101b;
      overflow: hidden;
    }

    .ph-progress-bar-fill {
      height: 100%;
      width: 0%;
      background: linear-gradient(90deg, var(--ph-teal), var(--ph-coral));
      transition: width 0.15s linear;
    }

    .ph-progress-status {
      font-size: 11px;
      color: var(--ph-muted);
    }

    .ph-progress-actions {
      display: grid;
      grid-template-columns: 1fr auto;
      gap: 8px;
    }

    .ph-stop-save-btn {
      appearance: none;
      background: rgba(45, 212, 191, 0.16);
      border: 1px solid rgba(45, 212, 191, 0.45);
      color: var(--ph-teal);
      border-radius: 8px;
      padding: 7px 10px;
      font-size: 12px;
      font-weight: 700;
      cursor: pointer;
    }

    .ph-cancel-btn {
      appearance: none;
      background: rgba(244, 63, 94, 0.14);
      border: 1px solid rgba(244, 63, 94, 0.38);
      color: #fda4af;
      border-radius: 8px;
      padding: 7px 12px;
      font-size: 12px;
      font-weight: 600;
      cursor: pointer;
    }

    /* Saved Moments */
    .ph-moments {
      border-top: 1px solid var(--ph-border);
      padding-top: 10px;
      display: flex;
      flex-direction: column;
      gap: 7px;
    }

    .ph-moments.hidden {
      display: none;
    }

    .ph-moment-list {
      display: flex;
      flex-direction: column;
      gap: 5px;
      max-height: 140px;
      overflow-y: auto;
    }

    .ph-moment-item {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      background: var(--ph-surface);
      border: 1px solid var(--ph-border);
      border-radius: 8px;
      padding: 6px 8px;
      font-size: 11.5px;
    }

    .ph-moment-info {
      display: flex;
      flex-direction: column;
      min-width: 0;
    }

    .ph-moment-label {
      font-weight: 600;
      color: #e2e8f0;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }

    .ph-moment-range {
      font-size: 10.5px;
      color: var(--ph-teal);
    }

    .ph-moment-actions {
      display: flex;
      align-items: center;
      gap: 4px;
      flex-shrink: 0;
    }

    .ph-link-btn {
      appearance: none;
      background: rgba(255, 255, 255, 0.08);
      border: none;
      color: #f8fafc;
      border-radius: 6px;
      padding: 4px 8px;
      font-size: 11px;
      font-weight: 600;
      cursor: pointer;
    }

    .ph-link-btn:hover {
      background: rgba(45, 212, 191, 0.22);
      color: var(--ph-teal);
    }

    .ph-del-btn {
      appearance: none;
      background: transparent;
      border: none;
      color: var(--ph-muted);
      cursor: pointer;
      padding: 3px 6px;
      font-size: 13px;
      border-radius: 5px;
    }

    .ph-del-btn:hover {
      color: #fda4af;
      background: rgba(244, 63, 94, 0.16);
    }

    /* CLI Accordion */
    .ph-cli-box {
      border-top: 1px solid var(--ph-border);
      padding-top: 8px;
    }

    .ph-cli-toggle {
      appearance: none;
      width: 100%;
      background: transparent;
      border: none;
      color: var(--ph-muted);
      font-size: 11px;
      font-weight: 600;
      display: flex;
      align-items: center;
      justify-content: space-between;
      cursor: pointer;
      padding: 2px 0;
    }

    .ph-cli-toggle:hover {
      color: #e2e8f0;
    }

    .ph-cli-body {
      margin-top: 7px;
      display: flex;
      flex-direction: column;
      gap: 6px;
    }

    .ph-cli-body.hidden {
      display: none;
    }

    .ph-cli-code {
      background: #090d16;
      border: 1px solid var(--ph-border);
      border-radius: 8px;
      padding: 8px;
      font-size: 10.5px;
      color: #a5f3fc;
      word-break: break-all;
      line-height: 1.4;
    }
  `;

  function el(tag, props, children) {
    const node = document.createElement(tag);
    if (props) {
      for (const [k, v] of Object.entries(props)) {
        if (v === undefined || v === null) continue;
        if (k === 'className') node.className = v;
        else if (k === 'textContent') node.textContent = v;
        else if (k === 'title') node.title = v;
        else if (k === 'type') node.type = v;
        else if (k === 'value') node.value = v;
        else if (k === 'checked') node.checked = Boolean(v);
        else if (k === 'disabled') node.disabled = Boolean(v);
        else if (k.startsWith('on') && typeof v === 'function') {
          node.addEventListener(k.slice(2).toLowerCase(), v);
        } else {
          node.setAttribute(k, String(v));
        }
      }
    }
    if (Array.isArray(children)) {
      for (const child of children) {
        if (child !== null && child !== undefined) {
          node.appendChild(typeof child === 'string' ? document.createTextNode(child) : child);
        }
      }
    }
    return node;
  }

  function createSvg(width, height, viewBox, paths) {
    const svg = document.createElementNS(SVG_NS, 'svg');
    svg.setAttribute('width', String(width));
    svg.setAttribute('height', String(height));
    svg.setAttribute('viewBox', viewBox);
    svg.setAttribute('fill', 'none');
    for (const def of paths) {
      const shape = document.createElementNS(SVG_NS, def.tag || 'path');
      for (const [k, v] of Object.entries(def)) {
        if (k !== 'tag') shape.setAttribute(k, String(v));
      }
      svg.appendChild(shape);
    }
    return svg;
  }

  function createBrandLogoSvg() {
    return createSvg(22, 22, '0 0 24 24', [
      { tag: 'rect', x: '1', y: '1', width: '22', height: '22', rx: '6', fill: '#111827', stroke: '#334155', 'stroke-width': '1.2' },
      { d: 'M8 6.5H5.8V17.5H8', stroke: '#2dd4bf', 'stroke-width': '2.1', 'stroke-linecap': 'round', 'stroke-linejoin': 'round' },
      { d: 'M16 6.5H18.2V17.5H16', stroke: '#2dd4bf', 'stroke-width': '2.1', 'stroke-linecap': 'round', 'stroke-linejoin': 'round' },
      { tag: 'polygon', points: '10,8.5 15.5,12 10,15.5', fill: '#f43f5e' }
    ]);
  }

  function createPlayerButtonIcon() {
    return createSvg(22, 22, '0 0 24 24', [
      { d: 'M7 6H5V18H7', stroke: '#2dd4bf', 'stroke-width': '2.2', 'stroke-linecap': 'round', 'stroke-linejoin': 'round' },
      { d: 'M17 6H19V18H17', stroke: '#2dd4bf', 'stroke-width': '2.2', 'stroke-linecap': 'round', 'stroke-linejoin': 'round' },
      { tag: 'polygon', points: '10,8.5 15.5,12 10,15.5', fill: '#ffffff' }
    ]);
  }

  class PodHelpController {
    constructor() {
      this.enabled = false;
      this.videoId = null;
      this.videoTitle = '';
      this.duration = 0;
      this.currentTime = 0;
      this.startSec = 0;
      this.endSec = 30;
      this.loopPreview = false;
      this.isPreviewing = false;
      this.isRecording = false;
      this.recordingProgress = null;
      this.recordingHandle = null;
      this.lastDownload = null;
      this.lastDownloadUrl = null;
      this.moments = [];
      this.settings = {
        autoOpen: false,
        format: 'auto',
        bitrateMbps: 6,
        autoUnmute: true,
        dockMode: 'auto'
      };
      this.dockOverride = null; // null | 'sidebar' | 'floating'
      this.errorMessage = '';
      this.cliOpen = false;
      this.dragMode = null; // 'start' | 'end' | null
      this.lastStateBroadcastAt = 0;

      this.host = null;
      this.shadow = null;
      this.ui = {};
      this.attachedVideo = null;
      this.videoListeners = [];

      this.init();
    }

    async init() {
      await this.loadSettings();
      this.buildPanelHost();
      this.setupGlobalListeners();
      this.handleRouteChange(true);
    }

    async loadSettings() {
      try {
        const data = await chrome.storage.local.get(['podHelpSettings']);
        if (data && data.podHelpSettings) {
          this.settings = Object.assign({}, this.settings, data.podHelpSettings);
        }
      } catch (_) {}
    }

    async saveSettingsPatch(patch) {
      this.settings = Object.assign({}, this.settings, patch);
      try {
        await chrome.runtime.sendMessage({ type: 'POD_HELP_SAVE_SETTINGS', patch });
      } catch (_) {}
    }

    getVideoElement() {
      return document.querySelector('video.html5-main-video') || document.querySelector('video');
    }

    getVideoTitle() {
      const h1 = document.querySelector('ytd-watch-metadata h1 yt-formatted-string, #title h1 yt-formatted-string');
      const text = h1 ? h1.textContent.trim() : '';
      if (text) return text;
      return document.title.replace(/\s*-\s*YouTube\s*$/i, '').trim() || 'YouTube Video';
    }

    buildPanelHost() {
      const existing = document.getElementById('pod-help-host');
      if (existing) existing.remove();

      this.host = document.createElement('div');
      this.host.id = 'pod-help-host';
      this.host.className = 'pod-help-hidden pod-help-sidebar-mode';

      this.shadow = this.host.attachShadow({ mode: 'open' });
      const sheet = new CSSStyleSheet();
      sheet.replaceSync(PANEL_CSS);
      this.shadow.adoptedStyleSheets = [sheet];

      const formats = R.getSupportedFormats();

      // Header
      this.ui.statusBadge = el('span', { className: 'ph-badge', textContent: 'Active' });
      this.ui.dockBtn = el('button', {
        className: 'ph-icon-btn',
        title: 'Switch Sidebar / Floating Dock',
        onClick: () => this.toggleDockMode()
      }, [
        createSvg(15, 15, '0 0 24 24', [
          { tag: 'rect', x: '3', y: '4', width: '18', height: '16', rx: '2', stroke: 'currentColor', 'stroke-width': '2' },
          { d: 'M14 4V20', stroke: 'currentColor', 'stroke-width': '2' }
        ])
      ]);

      this.ui.sidePanelBtn = el('button', {
        className: 'ph-icon-btn',
        title: 'Open in Chrome Side Panel',
        onClick: () => {
          chrome.runtime.sendMessage({ type: 'POD_HELP_OPEN_SIDEPANEL' }).catch(() => {});
        }
      }, [
        createSvg(15, 15, '0 0 24 24', [
          { d: 'M15 3H21V9', stroke: 'currentColor', 'stroke-width': '2', 'stroke-linecap': 'round', 'stroke-linejoin': 'round' },
          { d: 'M10 14L21 3', stroke: 'currentColor', 'stroke-width': '2', 'stroke-linecap': 'round' },
          { d: 'M19 13V19C19 20.1 18.1 21 17 21H5C3.9 21 3 20.1 3 19V7C3 5.9 3.9 5 5 5H11', stroke: 'currentColor', 'stroke-width': '2', 'stroke-linecap': 'round' }
        ])
      ]);

      this.ui.closeBtn = el('button', {
        className: 'ph-icon-btn close',
        title: 'Turn off Pod Help',
        onClick: () => this.setEnabled(false)
      }, [
        createSvg(15, 15, '0 0 24 24', [
          { d: 'M18 6L6 18M6 6L18 18', stroke: 'currentColor', 'stroke-width': '2.2', 'stroke-linecap': 'round' }
        ])
      ]);

      const header = el('div', { className: 'ph-header' }, [
        el('div', { className: 'ph-brand' }, [
          el('div', { className: 'ph-logo' }, [createBrandLogoSvg()]),
          el('span', { className: 'ph-title', textContent: 'Pod Help' }),
          this.ui.statusBadge
        ]),
        el('div', { className: 'ph-header-actions' }, [
          this.ui.dockBtn,
          this.ui.sidePanelBtn,
          this.ui.closeBtn
        ])
      ]);

      // Video metadata box
      this.ui.videoTitle = el('div', { className: 'ph-video-title', textContent: 'Loading YouTube video...' });
      this.ui.nowPlayingTime = el('span', { className: 'ph-mono', textContent: '00:00 / 00:00' });
      this.ui.resolutionPill = el('span', { className: 'ph-res-pill', textContent: 'HD' });
      const metaBox = el('div', { className: 'ph-meta' }, [
        this.ui.videoTitle,
        el('div', { className: 'ph-meta-row' }, [
          el('span', {}, ['Watching: ', this.ui.nowPlayingTime]),
          this.ui.resolutionPill
        ])
      ]);

      // Ad / Error / Success Banners
      this.ui.adBanner = el('div', { className: 'ph-banner warn hidden' }, [
        el('span', { textContent: 'Ad playing — waiting for main video before trimming.' })
      ]);

      this.ui.errorBanner = el('div', { className: 'ph-banner error hidden' });
      this.ui.errorText = el('span');
      const dismissErr = el('button', {
        className: 'ph-del-btn',
        textContent: '×',
        onClick: () => {
          this.errorMessage = '';
          this.renderStatusBanners();
        }
      });
      this.ui.errorBanner.append(this.ui.errorText, dismissErr);

      this.ui.successBanner = el('div', { className: 'ph-banner success hidden' });
      this.ui.successText = el('span');
      this.ui.downloadAgainBtn = el('button', {
        className: 'ph-link-btn',
        textContent: 'Save Again',
        onClick: () => {
          if (this.lastDownloadUrl && this.lastDownload) {
            R.triggerBlobDownload(this.lastDownloadUrl, this.lastDownload.filename);
          }
        }
      });
      this.ui.successBanner.append(this.ui.successText, this.ui.downloadAgainBtn);

      // Timeline slider
      this.ui.rangeFill = el('div', { className: 'ph-range-fill' });
      this.ui.playhead = el('div', { className: 'ph-playhead' });
      this.ui.thumbStart = el('div', { className: 'ph-thumb start', title: 'Drag to adjust From time' });
      this.ui.thumbEnd = el('div', { className: 'ph-thumb end', title: 'Drag to adjust To time' });
      this.ui.track = el('div', { className: 'ph-track' }, [
        this.ui.rangeFill,
        this.ui.playhead,
        this.ui.thumbStart,
        this.ui.thumbEnd
      ]);
      this.ui.tickStart = el('span', { className: 'ph-mono', textContent: '00:00' });
      this.ui.tickEnd = el('span', { className: 'ph-mono', textContent: '00:00' });

      const timelineSection = el('div', {}, [
        el('div', { className: 'ph-section-label' }, [
          el('span', { textContent: 'Select From Where → To Where' })
        ]),
        el('div', { className: 'ph-timeline-wrap' }, [
          this.ui.track,
          el('div', { className: 'ph-timeline-ticks' }, [this.ui.tickStart, this.ui.tickEnd])
        ])
      ]);

      // From & To inputs
      this.ui.startInput = el('input', {
        className: 'ph-time-input ph-mono',
        type: 'text',
        value: '00:00',
        title: 'Enter start time (e.g. 01:25 or 1:02:10)'
      });
      this.ui.endInput = el('input', {
        className: 'ph-time-input ph-mono',
        type: 'text',
        value: '00:30',
        title: 'Enter end time (e.g. 02:10 or 1:03:00)'
      });

      this.bindTimeInput(this.ui.startInput, 'start');
      this.bindTimeInput(this.ui.endInput, 'end');

      const fromCard = el('div', { className: 'ph-time-card start-card' }, [
        el('div', { className: 'ph-card-head' }, [
          el('span', { textContent: 'FROM (Start)' }),
          el('button', {
            className: 'ph-jump-link',
            textContent: 'Jump',
            onClick: () => this.seekVideo(this.startSec)
          })
        ]),
        this.ui.startInput,
        el('div', { className: 'ph-nudge-row' }, [
          el('button', { className: 'ph-mini-btn', textContent: '-5s', onClick: () => this.nudgeTime('start', -5) }),
          el('button', { className: 'ph-mini-btn', textContent: '-1s', onClick: () => this.nudgeTime('start', -1) }),
          el('button', { className: 'ph-mini-btn', textContent: '+1s', onClick: () => this.nudgeTime('start', 1) }),
          el('button', { className: 'ph-mini-btn', textContent: '+5s', onClick: () => this.nudgeTime('start', 5) })
        ]),
        el('button', {
          className: 'ph-now-btn start',
          textContent: 'Set Current Time',
          onClick: () => this.setMarkerToNow('start')
        })
      ]);

      const toCard = el('div', { className: 'ph-time-card end-card' }, [
        el('div', { className: 'ph-card-head' }, [
          el('span', { textContent: 'TO (End)' }),
          el('button', {
            className: 'ph-jump-link',
            textContent: 'Jump',
            onClick: () => this.seekVideo(this.endSec)
          })
        ]),
        this.ui.endInput,
        el('div', { className: 'ph-nudge-row' }, [
          el('button', { className: 'ph-mini-btn', textContent: '-5s', onClick: () => this.nudgeTime('end', -5) }),
          el('button', { className: 'ph-mini-btn', textContent: '-1s', onClick: () => this.nudgeTime('end', -1) }),
          el('button', { className: 'ph-mini-btn', textContent: '+1s', onClick: () => this.nudgeTime('end', 1) }),
          el('button', { className: 'ph-mini-btn', textContent: '+5s', onClick: () => this.nudgeTime('end', 5) })
        ]),
        el('button', {
          className: 'ph-now-btn end',
          textContent: 'Set Current Time',
          onClick: () => this.setMarkerToNow('end')
        })
      ]);

      const rangeGrid = el('div', { className: 'ph-range-grid' }, [fromCard, toCard]);

      // Preview & Save Moment bar
      this.ui.clipLengthText = el('strong', { className: 'ph-mono', textContent: '00:30' });
      this.ui.previewBtn = el('button', {
        className: 'ph-sec-btn',
        textContent: 'Preview',
        onClick: () => this.togglePreview()
      });
      this.ui.saveMomentBtn = el('button', {
        className: 'ph-sec-btn',
        textContent: '+ Moment',
        title: 'Bookmark this interesting segment',
        onClick: () => this.saveCurrentMoment()
      });

      const actionBar = el('div', { className: 'ph-action-bar' }, [
        el('div', { className: 'ph-clip-len' }, [
          el('small', { textContent: 'Clip Length' }),
          this.ui.clipLengthText
        ]),
        el('div', { className: 'ph-bar-btns' }, [
          this.ui.previewBtn,
          this.ui.saveMomentBtn
        ])
      ]);

      // Format, Quality, Unmute, Loop
      const formatOptions = [];
      if (formats.mp4Supported) {
        formatOptions.push(el('option', { value: 'mp4', textContent: 'MP4 (H.264)' }));
      }
      formatOptions.push(el('option', { value: 'webm', textContent: 'WebM (VP9)' }));

      this.ui.formatSelect = el('select', {
        className: 'ph-select',
        onChange: (e) => {
          this.saveSettingsPatch({ format: e.target.value });
          this.renderCliCommand();
        }
      }, formatOptions);
      this.ui.formatSelect.value =
        this.settings.format === 'mp4' && formats.mp4Supported ? 'mp4'
        : this.settings.format === 'webm' ? 'webm'
        : formats.defaultFormat;

      this.ui.bitrateSelect = el('select', {
        className: 'ph-select',
        onChange: (e) => this.saveSettingsPatch({ bitrateMbps: Number(e.target.value) })
      }, [
        el('option', { value: '8', textContent: 'High (8 Mbps)' }),
        el('option', { value: '6', textContent: 'Balanced (6 Mbps)' }),
        el('option', { value: '2.5', textContent: 'Compact (2.5 Mbps)' })
      ]);
      this.ui.bitrateSelect.value = String(this.settings.bitrateMbps || 6);

      const optionsGrid = el('div', { className: 'ph-options-grid' }, [
        el('div', { className: 'ph-field' }, [
          el('label', { textContent: 'Output Format' }),
          this.ui.formatSelect
        ]),
        el('div', { className: 'ph-field' }, [
          el('label', { textContent: 'Video Quality' }),
          this.ui.bitrateSelect
        ])
      ]);

      this.ui.autoUnmuteCheck = el('input', {
        type: 'checkbox',
        checked: this.settings.autoUnmute !== false,
        onChange: (e) => this.saveSettingsPatch({ autoUnmute: e.target.checked })
      });
      this.ui.loopCheck = el('input', {
        type: 'checkbox',
        checked: this.loopPreview,
        onChange: (e) => { this.loopPreview = e.target.checked; }
      });

      const checkboxesRow = el('div', { className: 'ph-checkbox-row' }, [
        el('label', { className: 'ph-checkbox-label' }, [
          this.ui.autoUnmuteCheck,
          el('span', { textContent: 'Auto-unmute for audio' })
        ]),
        el('label', { className: 'ph-checkbox-label' }, [
          this.ui.loopCheck,
          el('span', { textContent: 'Loop preview' })
        ])
      ]);

      // Primary Download Button
      this.ui.trimBtn = el('button', {
        className: 'ph-primary-btn',
        onClick: () => this.startTrimAndDownload()
      }, [
        createSvg(16, 16, '0 0 24 24', [
          { d: 'M12 3V15M12 15L7 10M12 15L17 10', stroke: '#042f2e', 'stroke-width': '2.3', 'stroke-linecap': 'round', 'stroke-linejoin': 'round' },
          { d: 'M4 17V19C4 20.1 4.9 21 6 21H18C19.1 21 20 20.1 20 19V17', stroke: '#042f2e', 'stroke-width': '2.2', 'stroke-linecap': 'round' }
        ]),
        el('span', { textContent: 'Trim & Download Clip' })
      ]);

      // Recording Progress Card
      this.ui.progressLabel = el('span', { textContent: '0% captured' });
      this.ui.progressTimer = el('span', { className: 'ph-mono', textContent: '00:00 / 00:30' });
      this.ui.progressFill = el('div', { className: 'ph-progress-bar-fill' });
      this.ui.progressStatus = el('div', { className: 'ph-progress-status', textContent: 'Preparing capture...' });
      this.ui.progressBox = el('div', { className: 'ph-progress-box hidden' }, [
        el('div', { className: 'ph-progress-top' }, [this.ui.progressLabel, this.ui.progressTimer]),
        el('div', { className: 'ph-progress-bar-bg' }, [this.ui.progressFill]),
        this.ui.progressStatus,
        el('div', { className: 'ph-progress-actions' }, [
          el('button', {
            className: 'ph-stop-save-btn',
            textContent: 'Stop & Save Now',
            onClick: () => this.stopRecordingEarly()
          }),
          el('button', {
            className: 'ph-cancel-btn',
            textContent: 'Cancel',
            onClick: () => this.cancelRecording()
          })
        ])
      ]);

      // Saved Moments List
      this.ui.momentsContainer = el('div', { className: 'ph-moments hidden' });
      this.ui.momentsList = el('div', { className: 'ph-moment-list' });
      this.ui.momentsContainer.append(
        el('div', { className: 'ph-section-label' }, [el('span', { textContent: 'Saved Moments' })]),
        this.ui.momentsList
      );

      // CLI Fallback Accordion
      this.ui.cliChevron = el('span', { textContent: '+' });
      this.ui.cliCode = el('div', { className: 'ph-cli-code ph-mono' });
      this.ui.cliCopyBtn = el('button', {
        className: 'ph-sec-btn',
        textContent: 'Copy yt-dlp Command',
        onClick: () => this.copyCliCommand()
      });
      this.ui.cliBody = el('div', { className: 'ph-cli-body hidden' }, [
        this.ui.cliCode,
        this.ui.cliCopyBtn
      ]);
      const cliBox = el('div', { className: 'ph-cli-box' }, [
        el('button', {
          className: 'ph-cli-toggle',
          onClick: () => {
            this.cliOpen = !this.cliOpen;
            this.ui.cliChevron.textContent = this.cliOpen ? '−' : '+';
            this.ui.cliBody.classList.toggle('hidden', !this.cliOpen);
            if (this.cliOpen) this.renderCliCommand();
          }
        }, [
          el('span', { textContent: 'Long clip? Fast CLI command (yt-dlp)' }),
          this.ui.cliChevron
        ]),
        this.ui.cliBody
      ]);

      const body = el('div', { className: 'ph-body' }, [
        metaBox,
        this.ui.adBanner,
        this.ui.errorBanner,
        this.ui.successBanner,
        timelineSection,
        rangeGrid,
        actionBar,
        optionsGrid,
        checkboxesRow,
        this.ui.trimBtn,
        this.ui.progressBox,
        this.ui.momentsContainer,
        cliBox
      ]);

      const card = el('div', { className: 'ph-card' }, [header, body]);
      this.shadow.appendChild(card);
      this.bindTimelinePointerEvents();
    }

    bindTimeInput(input, which) {
      const commit = () => {
        const parsed = T.parseTimecode(input.value);
        if (parsed === null) {
          input.classList.add('invalid');
          return;
        }
        input.classList.remove('invalid');
        this.updateBound(which, parsed);
      };
      input.addEventListener('change', commit);
      input.addEventListener('blur', commit);
      input.addEventListener('keydown', (ev) => {
        ev.stopPropagation(); // Keep typing in input from triggering YouTube hotkeys (J/K/L/Space/0-9)
        if (ev.key === 'Enter') {
          commit();
          input.blur();
        }
      });
      input.addEventListener('keyup', (ev) => ev.stopPropagation());
    }

    bindTimelinePointerEvents() {
      const computeSecFromPointer = (clientX) => {
        const rect = this.ui.track.getBoundingClientRect();
        if (!rect.width || this.duration <= 0) return 0;
        const ratio = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
        return Math.round(ratio * this.duration * 10) / 10;
      };

      const startDrag = (which, ev) => {
        ev.preventDefault();
        ev.stopPropagation();
        this.dragMode = which;
        const thumb = which === 'start' ? this.ui.thumbStart : this.ui.thumbEnd;
        thumb.classList.add('dragging');
        if (thumb.setPointerCapture) {
          try { thumb.setPointerCapture(ev.pointerId); } catch (_) {}
        }
      };

      this.ui.thumbStart.addEventListener('pointerdown', (ev) => startDrag('start', ev));
      this.ui.thumbEnd.addEventListener('pointerdown', (ev) => startDrag('end', ev));

      window.addEventListener('pointermove', (ev) => {
        if (!this.dragMode) return;
        const sec = computeSecFromPointer(ev.clientX);
        this.updateBound(this.dragMode, sec);
      });

      const endDrag = () => {
        if (!this.dragMode) return;
        this.ui.thumbStart.classList.remove('dragging');
        this.ui.thumbEnd.classList.remove('dragging');
        this.dragMode = null;
      };
      window.addEventListener('pointerup', endDrag);
      window.addEventListener('pointercancel', endDrag);

      this.ui.track.addEventListener('pointerdown', (ev) => {
        if (ev.target === this.ui.thumbStart || ev.target === this.ui.thumbEnd) return;
        const sec = computeSecFromPointer(ev.clientX);
        if (ev.shiftKey) {
          const distStart = Math.abs(sec - this.startSec);
          const distEnd = Math.abs(sec - this.endSec);
          this.updateBound(distStart <= distEnd ? 'start' : 'end', sec);
        } else {
          this.seekVideo(sec);
        }
      });
    }

    setupGlobalListeners() {
      document.addEventListener('yt-navigate-finish', () => this.handleRouteChange(false));
      document.addEventListener('yt-page-data-updated', () => this.syncVideoMetadata());
      window.addEventListener('popstate', () => this.handleRouteChange(false));
      window.addEventListener('resize', () => this.placeHostInPage());

      // Periodic safety check for YouTube SPA updates, Theater mode toggle, and player button
      setInterval(() => {
        const currentVid = T.extractYouTubeVideoId(window.location.href);
        if (currentVid !== this.videoId) {
          this.handleRouteChange(false);
        } else if (currentVid) {
          this.ensurePlayerButton();
          this.syncVideoMetadata();
          if (this.enabled) {
            this.placeHostInPage();
          }
        }
      }, 1200);

      chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
        if (!message || !message.type) return false;
        (async () => {
          switch (message.type) {
            case 'POD_HELP_PING':
              sendResponse({ ok: true });
              return;
            case 'POD_HELP_GET_STATE':
              this.syncVideoMetadata();
              sendResponse({ ok: true, state: this.getPublicState() });
              return;
            case 'POD_HELP_TOGGLE':
              await this.setEnabled(!this.enabled);
              sendResponse({ ok: true, state: this.getPublicState() });
              return;
            case 'POD_HELP_SET_ENABLED':
              await this.setEnabled(Boolean(message.enabled));
              sendResponse({ ok: true, state: this.getPublicState() });
              return;
            case 'POD_HELP_SET_RANGE':
              if (typeof message.startSec === 'number') this.updateBound('start', message.startSec);
              if (typeof message.endSec === 'number') this.updateBound('end', message.endSec);
              sendResponse({ ok: true, state: this.getPublicState() });
              return;
            case 'POD_HELP_SET_NOW':
              this.setMarkerToNow(message.which === 'end' ? 'end' : 'start');
              sendResponse({ ok: true, state: this.getPublicState() });
              return;
            case 'POD_HELP_SEEK':
              this.seekVideo(Number(message.seconds) || 0);
              sendResponse({ ok: true, state: this.getPublicState() });
              return;
            case 'POD_HELP_PREVIEW':
              this.togglePreview();
              sendResponse({ ok: true, state: this.getPublicState() });
              return;
            case 'POD_HELP_START_TRIM':
              if (!this.enabled) await this.setEnabled(true);
              this.startTrimAndDownload();
              sendResponse({ ok: true, state: this.getPublicState() });
              return;
            case 'POD_HELP_STOP_TRIM':
              this.stopRecordingEarly();
              sendResponse({ ok: true, state: this.getPublicState() });
              return;
            case 'POD_HELP_CANCEL_TRIM':
              this.cancelRecording();
              sendResponse({ ok: true, state: this.getPublicState() });
              return;
            case 'POD_HELP_SAVE_MOMENT':
              await this.saveCurrentMoment();
              sendResponse({ ok: true, state: this.getPublicState() });
              return;
            case 'POD_HELP_LOAD_MOMENT': {
              const target = this.moments.find((m) => m.id === message.id);
              if (target) this.loadMoment(target);
              sendResponse({ ok: true, state: this.getPublicState() });
              return;
            }
            case 'POD_HELP_DELETE_MOMENT':
              await this.deleteMoment(message.id);
              sendResponse({ ok: true, state: this.getPublicState() });
              return;
            case 'POD_HELP_APPLY_SETTINGS':
              if (message.settings) {
                this.settings = Object.assign({}, this.settings, message.settings);
                this.syncSettingsInputs();
                this.placeHostInPage();
              }
              sendResponse({ ok: true, state: this.getPublicState() });
              return;
            default:
              sendResponse({ ok: false, error: 'Unsupported command.' });
          }
        })();
        return true;
      });
    }

    syncSettingsInputs() {
      const formats = R.getSupportedFormats();
      if (this.ui.formatSelect) {
        this.ui.formatSelect.value =
          this.settings.format === 'mp4' && formats.mp4Supported ? 'mp4'
          : this.settings.format === 'webm' ? 'webm'
          : formats.defaultFormat;
      }
      if (this.ui.bitrateSelect) {
        this.ui.bitrateSelect.value = String(this.settings.bitrateMbps || 6);
      }
      if (this.ui.autoUnmuteCheck) {
        this.ui.autoUnmuteCheck.checked = this.settings.autoUnmute !== false;
      }
    }

    async handleRouteChange(isInitial) {
      const nextId = T.extractYouTubeVideoId(window.location.href);
      const changed = nextId !== this.videoId;
      if (changed) {
        this.stopPreview();
        if (this.isRecording) this.cancelRecording();
        this.errorMessage = '';
        this.clearLastDownload();
        this.videoId = nextId;
      }

      if (!nextId) {
        if (this.host) this.host.classList.add('pod-help-hidden');
        this.broadcastState(true);
        return;
      }

      this.ensurePlayerButton();
      this.attachToVideo();
      this.syncVideoMetadata();

      if (changed) {
        await this.loadMomentsForVideo(nextId);
        this.initDefaultRangeForVideo();
      }

      if (isInitial && this.settings.autoOpen && !this.enabled) {
        this.enabled = true;
      }

      this.applyVisibility();
      this.renderAll();
      this.broadcastState(true);
    }

    initDefaultRangeForVideo() {
      const video = this.getVideoElement();
      const dur = video && Number.isFinite(video.duration) && video.duration > 0 ? video.duration : 0;
      const now = video && Number.isFinite(video.currentTime) ? Math.floor(video.currentTime) : 0;

      if (dur > 0) {
        const start = now >= 2 && now < dur - 2 ? now : 0;
        const end = Math.min(dur, start + 30);
        this.startSec = Math.max(0, Math.min(start, Math.max(0, dur - 1)));
        this.endSec = Math.max(this.startSec + Math.min(1, dur - this.startSec), end);
      } else {
        this.startSec = 0;
        this.endSec = 30;
      }
    }

    attachToVideo() {
      const video = this.getVideoElement();
      if (!video || video === this.attachedVideo) return;

      while (this.videoListeners.length > 0) {
        const off = this.videoListeners.pop();
        try { off(); } catch (_) {}
      }
      this.attachedVideo = video;

      const onTimeUpdate = () => {
        this.currentTime = Number.isFinite(video.currentTime) ? video.currentTime : 0;
        if (Number.isFinite(video.duration) && video.duration > 0 && this.duration !== video.duration) {
          this.duration = video.duration;
          if (this.endSec > this.duration || (this.startSec === 0 && this.endSec === 30 && this.duration < 30)) {
            this.endSec = Math.min(this.duration, Math.max(this.startSec + 1, this.endSec));
          }
          this.renderRangeDisplay();
        }
        if (this.isPreviewing && this.currentTime >= this.endSec - 0.05) {
          if (this.loopPreview) {
            video.currentTime = this.startSec;
          } else {
            video.pause();
            this.stopPreview();
          }
        }
        this.renderClockAndPlayhead();
        this.broadcastState(false);
      };

      const onLoadedMetadata = () => {
        this.syncVideoMetadata();
        if (this.duration > 0 && this.endSec > this.duration) {
          this.endSec = this.duration;
        }
        this.renderAll();
      };

      video.addEventListener('timeupdate', onTimeUpdate);
      video.addEventListener('loadedmetadata', onLoadedMetadata);
      video.addEventListener('durationchange', onLoadedMetadata);
      video.addEventListener('resize', onLoadedMetadata);

      this.videoListeners.push(() => {
        video.removeEventListener('timeupdate', onTimeUpdate);
        video.removeEventListener('loadedmetadata', onLoadedMetadata);
        video.removeEventListener('durationchange', onLoadedMetadata);
        video.removeEventListener('resize', onLoadedMetadata);
      });
    }

    syncVideoMetadata() {
      this.attachToVideo();
      const video = this.getVideoElement();
      this.videoTitle = this.getVideoTitle();
      if (video) {
        if (Number.isFinite(video.duration) && video.duration > 0) {
          this.duration = video.duration;
        }
        if (Number.isFinite(video.currentTime)) {
          this.currentTime = video.currentTime;
        }
      }
      if (this.ui.videoTitle) {
        this.ui.videoTitle.textContent = this.videoTitle;
        this.ui.videoTitle.title = this.videoTitle;
      }
      if (this.ui.resolutionPill) {
        if (video && video.videoHeight > 0) {
          this.ui.resolutionPill.textContent = `${video.videoHeight}p`;
          this.ui.resolutionPill.title = `Capturing at ${video.videoWidth}x${video.videoHeight}`;
        } else {
          this.ui.resolutionPill.textContent = 'Video';
        }
      }
      this.renderStatusBanners();
    }

    ensurePlayerButton() {
      if (!this.videoId) return;
      const rightControls = document.querySelector('.ytp-right-controls');
      if (!rightControls) return;
      let btn = rightControls.querySelector('.pod-help-ytp-btn');
      if (!btn) {
        btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'ytp-button pod-help-ytp-btn';
        btn.title = 'Pod Help: Trim & Download Clip';
        btn.setAttribute('aria-label', 'Toggle Pod Help Video Trimmer');
        btn.appendChild(createPlayerButtonIcon());
        btn.addEventListener('click', (ev) => {
          ev.preventDefault();
          ev.stopPropagation();
          this.setEnabled(!this.enabled);
        });
        rightControls.prepend(btn);
      }
      btn.classList.toggle('pod-help-active', this.enabled);
    }

    shouldUseFloatingMode() {
      if (this.dockOverride === 'floating') return true;
      if (this.dockOverride === 'sidebar') {
        const sec = document.querySelector('#secondary-inner');
        return !sec;
      }
      if (this.settings.dockMode === 'floating') return true;

      const flexy = document.querySelector('ytd-watch-flexy');
      if (flexy && flexy.hasAttribute('theater')) return true;

      const primary = document.querySelector('#primary');
      const secondary = document.querySelector('#secondary');
      const secondaryInner = document.querySelector('#secondary-inner');
      if (!primary || !secondary || !secondaryInner) return true;

      const pRect = primary.getBoundingClientRect();
      const sRect = secondary.getBoundingClientRect();
      // If #secondary wrapped below #primary or is too narrow/hidden, dock as floating side panel
      if (sRect.width < 260 || sRect.left < pRect.right - 40) return true;
      return false;
    }

    placeHostInPage() {
      if (!this.host || !this.videoId || !this.enabled) return;

      const floating = this.shouldUseFloatingMode();
      if (floating) {
        this.host.classList.remove('pod-help-sidebar-mode');
        this.host.classList.add('pod-help-floating-mode');
        if (this.host.parentElement !== document.body) {
          document.body.appendChild(this.host);
        }
      } else {
        const secondaryInner = document.querySelector('#secondary-inner');
        if (secondaryInner) {
          this.host.classList.remove('pod-help-floating-mode');
          this.host.classList.add('pod-help-sidebar-mode');
          if (this.host.parentElement !== secondaryInner || secondaryInner.firstElementChild !== this.host) {
            secondaryInner.prepend(this.host);
          }
        } else {
          this.host.classList.remove('pod-help-sidebar-mode');
          this.host.classList.add('pod-help-floating-mode');
          if (this.host.parentElement !== document.body) {
            document.body.appendChild(this.host);
          }
        }
      }
    }

    toggleDockMode() {
      const currentlyFloating = this.host && this.host.classList.contains('pod-help-floating-mode');
      this.dockOverride = currentlyFloating ? 'sidebar' : 'floating';
      this.placeHostInPage();
    }

    async setEnabled(val) {
      this.enabled = Boolean(val);
      if (!this.enabled) {
        this.stopPreview();
      } else {
        this.syncVideoMetadata();
      }
      this.applyVisibility();
      this.ensurePlayerButton();
      this.renderAll();
      this.broadcastState(true);
    }

    applyVisibility() {
      if (!this.host) return;
      if (this.enabled && this.videoId) {
        this.placeHostInPage();
        this.host.classList.remove('pod-help-hidden');
      } else {
        this.host.classList.add('pod-help-hidden');
      }
    }

    updateBound(which, rawSeconds) {
      const sec = Math.max(0, Number(rawSeconds) || 0);
      const maxDur = this.duration > 0 ? this.duration : Number.POSITIVE_INFINITY;
      const clamped = Math.min(sec, maxDur);

      if (which === 'start') {
        this.startSec = Math.round(clamped * 10) / 10;
        if (this.startSec >= this.endSec) {
          this.endSec = Math.min(maxDur, this.startSec + 1);
        }
      } else {
        this.endSec = Math.round(clamped * 10) / 10;
        if (this.endSec <= this.startSec) {
          this.startSec = Math.max(0, this.endSec - 1);
        }
      }
      this.errorMessage = '';
      this.renderRangeDisplay();
      if (this.cliOpen) this.renderCliCommand();
      this.broadcastState(true);
    }

    nudgeTime(which, deltaSec) {
      const base = which === 'start' ? this.startSec : this.endSec;
      this.updateBound(which, base + deltaSec);
    }

    setMarkerToNow(which) {
      const video = this.getVideoElement();
      const now = video && Number.isFinite(video.currentTime) ? video.currentTime : this.currentTime;
      const rounded = Math.round(now * 10) / 10;
      if (which === 'start') {
        this.startSec = rounded;
        if (this.endSec <= this.startSec) {
          const maxDur = this.duration > 0 ? this.duration : Number.POSITIVE_INFINITY;
          this.endSec = Math.min(maxDur, this.startSec + 15);
        }
      } else {
        this.endSec = rounded;
        if (this.endSec <= this.startSec) {
          this.startSec = Math.max(0, this.endSec - 15);
        }
      }
      this.errorMessage = '';
      this.renderRangeDisplay();
      if (this.cliOpen) this.renderCliCommand();
      this.broadcastState(true);
    }

    seekVideo(seconds) {
      const video = this.getVideoElement();
      if (!video) return;
      const maxDur = Number.isFinite(video.duration) && video.duration > 0 ? video.duration : seconds;
      video.currentTime = Math.max(0, Math.min(seconds, maxDur));
      this.currentTime = video.currentTime;
      this.renderClockAndPlayhead();
    }

    togglePreview() {
      if (this.isRecording) return;
      if (this.isPreviewing) {
        const video = this.getVideoElement();
        if (video && !video.paused) video.pause();
        this.stopPreview();
        return;
      }
      const check = T.validateTrimRange(this.startSec, this.endSec, this.duration);
      if (!check.valid) {
        this.errorMessage = check.error;
        this.renderStatusBanners();
        return;
      }
      const video = this.getVideoElement();
      if (!video) return;
      this.errorMessage = '';
      this.isPreviewing = true;
      video.currentTime = check.start;
      video.play().catch(() => {});
      this.renderPreviewButton();
      this.renderStatusBanners();
      this.broadcastState(true);
    }

    stopPreview() {
      if (!this.isPreviewing) return;
      this.isPreviewing = false;
      this.renderPreviewButton();
      this.broadcastState(true);
    }

    clearLastDownload() {
      if (this.lastDownloadUrl) {
        try { URL.revokeObjectURL(this.lastDownloadUrl); } catch (_) {}
      }
      this.lastDownloadUrl = null;
      this.lastDownload = null;
    }

    startTrimAndDownload() {
      if (this.isRecording) return;
      this.stopPreview();

      const video = this.getVideoElement();
      if (!video) {
        this.errorMessage = 'Video player not ready. Start watching the video first.';
        this.renderStatusBanners();
        return;
      }
      if (R.isAdCurrentlyPlaying()) {
        this.errorMessage = 'An ad is currently playing. Wait or skip the ad before trimming.';
        this.renderStatusBanners();
        return;
      }

      const check = T.validateTrimRange(this.startSec, this.endSec, this.duration);
      if (!check.valid) {
        this.errorMessage = check.error;
        this.renderStatusBanners();
        return;
      }

      this.errorMessage = '';
      this.clearLastDownload();
      this.isRecording = true;
      this.recordingProgress = {
        elapsed: 0,
        clipDuration: check.clipDuration,
        percent: 0,
        status: 'Initializing stream capture...'
      };
      this.renderAll();
      this.broadcastState(true);

      const selectedFormat = this.ui.formatSelect ? this.ui.formatSelect.value : this.settings.format;
      const bitrateMbps = this.ui.bitrateSelect ? Number(this.ui.bitrateSelect.value) : (this.settings.bitrateMbps || 6);
      const autoUnmute = this.ui.autoUnmuteCheck ? this.ui.autoUnmuteCheck.checked : true;

      this.recordingHandle = R.startClipCapture(video, {
        startSec: check.start,
        endSec: check.end,
        format: selectedFormat,
        bitrateMbps,
        autoUnmute,
        onStatus: (statusText) => {
          if (!this.isRecording) return;
          if (!this.recordingProgress) this.recordingProgress = { elapsed: 0, clipDuration: check.clipDuration, percent: 0 };
          this.recordingProgress.status = statusText;
          this.renderRecordingUI();
          this.broadcastState(false);
        },
        onProgress: (prog) => {
          if (!this.isRecording) return;
          const prevStatus = this.recordingProgress ? this.recordingProgress.status : '';
          this.recordingProgress = Object.assign({}, prog, { status: prevStatus });
          this.renderRecordingUI();
          this.broadcastState(false);
        },
        onComplete: (result) => {
          this.isRecording = false;
          this.recordingHandle = null;
          this.recordingProgress = null;

          const filename = T.buildOutputFilename(this.videoTitle, check.start, check.end, result.ext);
          const blobUrl = URL.createObjectURL(result.blob);
          this.lastDownloadUrl = blobUrl;
          this.lastDownload = {
            filename,
            sizeBytes: result.sizeBytes,
            ext: result.ext,
            startSec: check.start,
            endSec: check.end,
            clipDuration: check.clipDuration,
            videoId: this.videoId,
            videoTitle: this.videoTitle
          };

          R.triggerBlobDownload(blobUrl, filename);

          chrome.runtime.sendMessage({
            type: 'POD_HELP_RECORD_DOWNLOAD',
            entry: this.lastDownload
          }).catch(() => {});

          this.renderAll();
          this.broadcastState(true);
        },
        onError: (err) => {
          this.isRecording = false;
          this.recordingHandle = null;
          this.recordingProgress = null;
          this.errorMessage = err && err.message ? err.message : 'Failed to capture video clip.';
          this.renderAll();
          this.broadcastState(true);
        }
      });
    }

    stopRecordingEarly() {
      if (this.recordingHandle) {
        this.recordingHandle.stopAndSave();
      }
    }

    cancelRecording() {
      if (this.recordingHandle) {
        this.recordingHandle.cancel();
        this.recordingHandle = null;
      }
      this.isRecording = false;
      this.recordingProgress = null;
      this.renderAll();
      this.broadcastState(true);
    }

    async loadMomentsForVideo(videoId) {
      this.moments = [];
      if (!videoId) return;
      try {
        const data = await chrome.storage.local.get(['podHelpMoments']);
        const all = data && data.podHelpMoments ? data.podHelpMoments : {};
        this.moments = Array.isArray(all[videoId]) ? all[videoId] : [];
      } catch (_) {
        this.moments = [];
      }
    }

    async persistMoments() {
      if (!this.videoId) return;
      try {
        const data = await chrome.storage.local.get(['podHelpMoments']);
        const all = data && data.podHelpMoments ? data.podHelpMoments : {};
        all[this.videoId] = this.moments;
        await chrome.storage.local.set({ podHelpMoments: all });
      } catch (_) {}
    }

    async saveCurrentMoment() {
      if (!this.videoId) return;
      const check = T.validateTrimRange(this.startSec, this.endSec, this.duration);
      if (!check.valid) {
        this.errorMessage = check.error;
        this.renderStatusBanners();
        return;
      }
      const nextIdx = this.moments.length + 1;
      const item = {
        id: `${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        label: `Part ${nextIdx}`,
        startSec: check.start,
        endSec: check.end
      };
      this.moments = [item, ...this.moments].slice(0, 25);
      await this.persistMoments();
      this.renderMoments();
      this.broadcastState(true);
    }

    async deleteMoment(id) {
      this.moments = this.moments.filter((m) => m.id !== id);
      await this.persistMoments();
      this.renderMoments();
      this.broadcastState(true);
    }

    loadMoment(moment) {
      this.startSec = moment.startSec;
      this.endSec = moment.endSec;
      this.seekVideo(moment.startSec);
      this.renderRangeDisplay();
      if (this.cliOpen) this.renderCliCommand();
      this.broadcastState(true);
    }

    renderAll() {
      this.renderStatusBanners();
      this.renderClockAndPlayhead();
      this.renderRangeDisplay();
      this.renderPreviewButton();
      this.renderRecordingUI();
      this.renderMoments();
      if (this.cliOpen) this.renderCliCommand();
    }

    renderStatusBanners() {
      if (!this.ui.adBanner) return;
      const isAd = R.isAdCurrentlyPlaying();
      this.ui.adBanner.classList.toggle('hidden', !isAd);

      if (this.errorMessage) {
        this.ui.errorText.textContent = this.errorMessage;
        this.ui.errorBanner.classList.remove('hidden');
      } else {
        this.ui.errorBanner.classList.add('hidden');
      }

      if (this.lastDownload && !this.isRecording) {
        this.ui.successText.textContent = `Downloaded (${T.formatBytes(this.lastDownload.sizeBytes)})`;
        this.ui.successBanner.classList.remove('hidden');
      } else {
        this.ui.successBanner.classList.add('hidden');
      }
    }

    renderClockAndPlayhead() {
      if (!this.ui.nowPlayingTime) return;
      this.ui.nowPlayingTime.textContent = `${T.formatTimecode(this.currentTime)} / ${T.formatTimecode(this.duration)}`;
      if (this.ui.playhead && this.duration > 0) {
        const pct = Math.max(0, Math.min(100, (this.currentTime / this.duration) * 100));
        this.ui.playhead.style.left = `${pct}%`;
        this.ui.playhead.style.display = 'block';
      } else if (this.ui.playhead) {
        this.ui.playhead.style.display = 'none';
      }
    }

    renderRangeDisplay() {
      if (!this.ui.startInput) return;
      if (document.activeElement !== this.ui.startInput && this.shadow.activeElement !== this.ui.startInput) {
        this.ui.startInput.value = T.formatTimecode(this.startSec);
        this.ui.startInput.classList.remove('invalid');
      }
      if (document.activeElement !== this.ui.endInput && this.shadow.activeElement !== this.ui.endInput) {
        this.ui.endInput.value = T.formatTimecode(this.endSec);
        this.ui.endInput.classList.remove('invalid');
      }

      const check = T.validateTrimRange(this.startSec, this.endSec, this.duration);
      this.ui.clipLengthText.textContent = check.valid ? T.formatTimecode(check.clipDuration) : '--:--';
      this.ui.tickStart.textContent = '00:00';
      this.ui.tickEnd.textContent = T.formatTimecode(this.duration);

      const dur = this.duration > 0 ? this.duration : Math.max(this.endSec, 1);
      const startPct = Math.max(0, Math.min(100, (this.startSec / dur) * 100));
      const endPct = Math.max(startPct, Math.min(100, (this.endSec / dur) * 100));

      this.ui.rangeFill.style.left = `${startPct}%`;
      this.ui.rangeFill.style.width = `${Math.max(0.5, endPct - startPct)}%`;
      this.ui.thumbStart.style.left = `${startPct}%`;
      this.ui.thumbEnd.style.left = `${endPct}%`;
    }

    renderPreviewButton() {
      if (!this.ui.previewBtn) return;
      this.ui.previewBtn.textContent = this.isPreviewing ? 'Stop Preview' : 'Preview';
      this.ui.previewBtn.classList.toggle('active', this.isPreviewing);
    }

    renderRecordingUI() {
      if (!this.ui.statusBadge) return;
      this.ui.statusBadge.textContent = this.isRecording ? 'REC' : 'Active';
      this.ui.statusBadge.classList.toggle('rec', this.isRecording);
      this.ui.trimBtn.disabled = this.isRecording;
      this.ui.trimBtn.style.display = this.isRecording ? 'none' : 'inline-flex';
      this.ui.progressBox.classList.toggle('hidden', !this.isRecording);

      if (this.isRecording && this.recordingProgress) {
        const pct = Math.round(this.recordingProgress.percent || 0);
        this.ui.progressLabel.textContent = `${pct}% captured`;
        this.ui.progressTimer.textContent = `${T.formatTimecode(this.recordingProgress.elapsed)} / ${T.formatTimecode(this.recordingProgress.clipDuration)}`;
        this.ui.progressFill.style.width = `${pct}%`;
        this.ui.progressStatus.textContent = this.recordingProgress.status || 'Capturing clip...';
      }
    }

    renderMoments() {
      if (!this.ui.momentsContainer) return;
      this.ui.momentsList.textContent = '';
      if (!this.moments.length) {
        this.ui.momentsContainer.classList.add('hidden');
        return;
      }
      this.ui.momentsContainer.classList.remove('hidden');
      for (const m of this.moments) {
        const row = el('div', { className: 'ph-moment-item' }, [
          el('div', { className: 'ph-moment-info' }, [
            el('span', { className: 'ph-moment-label', textContent: m.label }),
            el('span', {
              className: 'ph-moment-range ph-mono',
              textContent: `${T.formatTimecode(m.startSec)} → ${T.formatTimecode(m.endSec)}`
            })
          ]),
          el('div', { className: 'ph-moment-actions' }, [
            el('button', {
              className: 'ph-link-btn',
              textContent: 'Load',
              onClick: () => this.loadMoment(m)
            }),
            el('button', {
              className: 'ph-del-btn',
              textContent: '×',
              title: 'Remove moment',
              onClick: () => this.deleteMoment(m.id)
            })
          ])
        ]);
        this.ui.momentsList.appendChild(row);
      }
    }

    renderCliCommand() {
      if (!this.ui.cliCode) return;
      const fmt = this.ui.formatSelect ? this.ui.formatSelect.value : 'mp4';
      const cleanUrl = this.videoId ? `https://www.youtube.com/watch?v=${this.videoId}` : window.location.href;
      this.ui.cliCode.textContent = T.buildYtDlpCommand(cleanUrl, this.startSec, this.endSec, fmt);
    }

    async copyCliCommand() {
      const cmd = this.ui.cliCode ? this.ui.cliCode.textContent : '';
      if (!cmd) return;
      try {
        await navigator.clipboard.writeText(cmd);
        this.ui.cliCopyBtn.textContent = 'Copied!';
        setTimeout(() => {
          if (this.ui.cliCopyBtn) this.ui.cliCopyBtn.textContent = 'Copy yt-dlp Command';
        }, 1500);
      } catch (_) {}
    }

    getPublicState() {
      const formats = R.getSupportedFormats();
      const video = this.getVideoElement();
      return {
        enabled: this.enabled,
        videoId: this.videoId,
        videoTitle: this.videoTitle,
        duration: this.duration,
        currentTime: this.currentTime,
        startSec: this.startSec,
        endSec: this.endSec,
        isPreviewing: this.isPreviewing,
        recording: this.isRecording,
        recordingProgress: this.recordingProgress,
        isAdPlaying: R.isAdCurrentlyPlaying(),
        resolution: video && video.videoHeight ? `${video.videoHeight}p` : null,
        errorMessage: this.errorMessage,
        lastDownload: this.lastDownload,
        moments: this.moments,
        supportedFormats: formats
      };
    }

    broadcastState(force) {
      const now = Date.now();
      if (!force && now - this.lastStateBroadcastAt < 450) return;
      this.lastStateBroadcastAt = now;
      try {
        chrome.runtime.sendMessage({
          type: 'POD_HELP_STATE_CHANGED',
          state: this.getPublicState()
        }).catch(() => {});
      } catch (_) {}
    }
  }

  new PodHelpController();
})();
