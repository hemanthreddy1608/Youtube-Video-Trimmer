(function (root) {
  'use strict';

  function pad2(num) {
    return String(Math.floor(num)).padStart(2, '0');
  }

  /**
   * Formats seconds into MM:SS or H:MM:SS (with optional tenths).
   */
  function formatTimecode(seconds, options) {
    const opts = options || {};
    if (typeof seconds !== 'number' || !Number.isFinite(seconds) || seconds < 0) {
      return '00:00';
    }

    const total = Math.max(0, seconds);
    const roundedTotal = opts.showDecimals ? total : Math.floor(total);
    const hrs = Math.floor(roundedTotal / 3600);
    const mins = Math.floor((roundedTotal % 3600) / 60);
    const secs = roundedTotal % 60;

    let secStr;
    if (opts.showDecimals) {
      const whole = Math.floor(secs);
      const tenth = Math.floor((secs - whole) * 10);
      secStr = `${pad2(whole)}.${tenth}`;
    } else {
      secStr = pad2(secs);
    }

    if (hrs > 0 || opts.forceHours) {
      return `${hrs}:${pad2(mins)}:${secStr}`;
    }
    return `${pad2(mins)}:${secStr}`;
  }

  /**
   * Formats seconds safely for filenames (no colons).
   */
  function formatFileTimestamp(seconds) {
    if (typeof seconds !== 'number' || !Number.isFinite(seconds) || seconds < 0) {
      return '00m00s';
    }
    const whole = Math.floor(seconds);
    const hrs = Math.floor(whole / 3600);
    const mins = Math.floor((whole % 3600) / 60);
    const secs = whole % 60;
    if (hrs > 0) {
      return `${hrs}h${pad2(mins)}m${pad2(secs)}s`;
    }
    return `${pad2(mins)}m${pad2(secs)}s`;
  }

  /**
   * Parses MM:SS, HH:MM:SS, raw seconds ("90", "45.5"), or "1m30s" into seconds.
   * Returns null if input is invalid.
   */
  function parseTimecode(input) {
    if (typeof input === 'number') {
      return Number.isFinite(input) && input >= 0 ? input : null;
    }
    if (typeof input !== 'string') return null;
    const raw = input.trim();
    if (!raw) return null;

    // Support human forms like "1h2m30s" or "2m15s" or "45s"
    const humanMatch = raw.match(/^(?:(\d+)h)?\s*(?:(\d+)m)?\s*(?:(\d+(?:\.\d+)?)s)?$/i);
    if (humanMatch && (humanMatch[1] || humanMatch[2] || humanMatch[3])) {
      const h = Number(humanMatch[1] || 0);
      const m = Number(humanMatch[2] || 0);
      const s = Number(humanMatch[3] || 0);
      const total = h * 3600 + m * 60 + s;
      return Number.isFinite(total) && total >= 0 ? total : null;
    }

    // Support plain seconds like "125" or "125.5"
    if (/^\d+(?:\.\d+)?$/.test(raw)) {
      const val = Number(raw);
      return Number.isFinite(val) && val >= 0 ? val : null;
    }

    // Support colon-separated MM:SS or HH:MM:SS (with optional decimal seconds)
    const parts = raw.split(':');
    if (parts.length < 2 || parts.length > 3) return null;

    for (let i = 0; i < parts.length; i++) {
      const p = parts[i].trim();
      const isLast = i === parts.length - 1;
      const pattern = isLast ? /^\d{1,2}(?:\.\d+)?$/ : /^\d+$/;
      if (!pattern.test(p)) return null;
    }

    const nums = parts.map((p) => Number(p.trim()));
    if (nums.some((n) => !Number.isFinite(n) || n < 0)) return null;

    if (parts.length === 2) {
      const [m, s] = nums;
      if (s >= 60) return null;
      return m * 60 + s;
    }
    const [h, m, s] = nums;
    if (m >= 60 || s >= 60) return null;
    return h * 3600 + m * 60 + s;
  }

  /**
   * Validates and clamps a [start, end] clip selection against optional video duration.
   */
  function validateTrimRange(startSec, endSec, durationSec) {
    if (typeof startSec !== 'number' || !Number.isFinite(startSec) || startSec < 0) {
      return { valid: false, error: 'Start time ("From") must be 00:00 or greater.' };
    }
    if (typeof endSec !== 'number' || !Number.isFinite(endSec) || endSec <= 0) {
      return { valid: false, error: 'End time ("To") must be greater than 00:00.' };
    }

    const hasDuration = typeof durationSec === 'number' && Number.isFinite(durationSec) && durationSec > 0;
    const clampedStart = hasDuration ? Math.min(startSec, durationSec) : startSec;
    const clampedEnd = hasDuration ? Math.min(endSec, durationSec) : endSec;

    if (clampedEnd <= clampedStart) {
      return { valid: false, error: '"To" time must be after "From" time.' };
    }
    const clipDuration = clampedEnd - clampedStart;
    if (clipDuration < 0.5) {
      return { valid: false, error: 'Clip duration must be at least 0.5 seconds.' };
    }

    return {
      valid: true,
      start: clampedStart,
      end: clampedEnd,
      clipDuration,
      error: null
    };
  }

  /**
   * Extracts YouTube video ID from watch, shorts, live, or youtu.be URLs.
   */
  function extractYouTubeVideoId(urlStr) {
    if (!urlStr || typeof urlStr !== 'string') return null;
    try {
      const u = new URL(urlStr);
      const host = u.hostname.replace(/^www\./, '').toLowerCase();
      if (host === 'youtu.be') {
        const id = u.pathname.replace(/^\/+/, '').split('/')[0];
        return id || null;
      }
      if (host.endsWith('youtube.com')) {
        if (u.pathname === '/watch') {
          return u.searchParams.get('v') || null;
        }
        const shortOrLive = u.pathname.match(/^\/(shorts|live|embed)\/([^/?#]+)/);
        if (shortOrLive) {
          return shortOrLive[2] || null;
        }
      }
    } catch (_) {
      return null;
    }
    return null;
  }

  /**
   * Sanitizes video title and builds a clean output filename.
   */
  function buildOutputFilename(title, startSec, endSec, ext) {
    const cleanExt = String(ext || 'mp4').replace(/[^a-z0-9]/gi, '').toLowerCase() || 'mp4';
    const base = String(title || 'YouTube_Video')
      .replace(/\s*-\s*YouTube\s*$/i, '')
      .replace(/[\\/:*?"<>|\u0000-\u001F]/g, '')
      .replace(/\s+/g, '_')
      .replace(/^_+|_+$/g, '')
      .slice(0, 64) || 'YouTube_Clip';

    const fromTag = formatFileTimestamp(startSec);
    const toTag = formatFileTimestamp(endSec);
    return `PodHelp_${base}_${fromTag}-${toTag}.${cleanExt}`;
  }

  /**
   * Generates a yt-dlp CLI command for ultra-fast downloading of long clips if needed.
   */
  function buildYtDlpCommand(videoUrl, startSec, endSec, format) {
    const url = videoUrl || 'https://www.youtube.com/watch?v=VIDEO_ID';
    const startStr = formatTimecode(startSec, { forceHours: true });
    const endStr = formatTimecode(endSec, { forceHours: true });
    const ext = format === 'webm' ? 'webm' : 'mp4';
    return `yt-dlp --download-sections "*${startStr}-${endStr}" -f "bv*+ba/b" --merge-output-format ${ext} "${url}"`;
  }

  function formatBytes(bytes) {
    if (typeof bytes !== 'number' || !Number.isFinite(bytes) || bytes <= 0) return '0 B';
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    if (bytes < 1024 * 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
    return `${(bytes / (1024 * 1024 * 1024)).toFixed(2)} GB`;
  }

  const api = {
    formatTimecode,
    formatFileTimestamp,
    parseTimecode,
    validateTrimRange,
    extractYouTubeVideoId,
    buildOutputFilename,
    buildYtDlpCommand,
    formatBytes
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  } else {
    root.PodHelpTime = api;
  }
})(typeof globalThis !== 'undefined' ? globalThis : self);
