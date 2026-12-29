(function (root) {
  'use strict';

  const MP4_CANDIDATES = [
    'video/mp4;codecs=avc1.42E01E,mp4a.40.2',
    'video/mp4;codecs=avc1,mp4a.40.2',
    'video/mp4;codecs=avc1,opus',
    'video/mp4'
  ];

  const WEBM_CANDIDATES = [
    'video/webm;codecs=vp9,opus',
    'video/webm;codecs=vp8,opus',
    'video/webm;codecs=vp9',
    'video/webm'
  ];

  function pickSupportedMime(candidates) {
    if (typeof MediaRecorder === 'undefined' || typeof MediaRecorder.isTypeSupported !== 'function') {
      return null;
    }
    for (const mime of candidates) {
      try {
        if (MediaRecorder.isTypeSupported(mime)) return mime;
      } catch (_) {
        // Ignore invalid codec strings
      }
    }
    return null;
  }

  function getSupportedFormats() {
    const mp4Mime = pickSupportedMime(MP4_CANDIDATES);
    const webmMime = pickSupportedMime(WEBM_CANDIDATES);
    return {
      mp4Supported: Boolean(mp4Mime),
      webmSupported: Boolean(webmMime),
      mp4Mime,
      webmMime,
      defaultFormat: mp4Mime ? 'mp4' : 'webm'
    };
  }

  function resolveRecordingMime(preferredFormat) {
    const info = getSupportedFormats();
    if (preferredFormat === 'mp4' && info.mp4Mime) {
      return { mimeType: info.mp4Mime, ext: 'mp4' };
    }
    if (preferredFormat === 'webm' && info.webmMime) {
      return { mimeType: info.webmMime, ext: 'webm' };
    }
    if (info.mp4Mime) {
      return { mimeType: info.mp4Mime, ext: 'mp4' };
    }
    if (info.webmMime) {
      return { mimeType: info.webmMime, ext: 'webm' };
    }
    return { mimeType: '', ext: 'webm' };
  }

  function isAdCurrentlyPlaying() {
    const player = document.getElementById('movie_player');
    if (!player) return false;
    return (
      player.classList.contains('ad-showing') ||
      player.classList.contains('ad-interrupting') ||
      Boolean(player.querySelector('.ytp-ad-player-overlay'))
    );
  }

  function wait(ms) {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }

  function seekToTime(video, targetSec, timeoutMs) {
    const limit = timeoutMs || 6500;
    return new Promise((resolve, reject) => {
      if (!video) {
        reject(new Error('No video element found.'));
        return;
      }

      const clamped = Math.max(0, Math.min(targetSec, Number.isFinite(video.duration) ? video.duration : targetSec));
      if (Math.abs(video.currentTime - clamped) < 0.05 && video.readyState >= 2) {
        resolve();
        return;
      }

      let done = false;
      const timer = setTimeout(() => {
        if (done) return;
        done = true;
        cleanup();
        // Proceed if currentTime is close enough and data is ready
        if (video.readyState >= 2) {
          resolve();
        } else {
          reject(new Error('Timed out while seeking to start timestamp.'));
        }
      }, limit);

      function cleanup() {
        clearTimeout(timer);
        video.removeEventListener('seeked', onSeeked);
      }

      function onSeeked() {
        if (done) return;
        done = true;
        cleanup();
        resolve();
      }

      video.addEventListener('seeked', onSeeked);
      video.currentTime = clamped;
    });
  }

  async function waitForReadyPlay(video) {
    if (video.readyState >= 2 && !video.paused) return;
    await video.play();
    const deadline = Date.now() + 3000;
    while (Date.now() < deadline) {
      if (video.readyState >= 2 && !video.paused) return;
      await wait(60);
    }
  }

  function triggerBlobDownload(blobUrl, filename) {
    const a = document.createElement('a');
    a.style.display = 'none';
    a.href = blobUrl;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    setTimeout(() => {
      if (a.parentNode) a.parentNode.removeChild(a);
    }, 250);
  }

  /**
   * Starts capturing [startSec, endSec] directly from YouTube's <video> element.
   * Returns a handle with stopAndSave() and cancel().
   */
  function startClipCapture(video, options) {
    const opts = options || {};
    const startSec = Number(opts.startSec) || 0;
    const endSec = Number(opts.endSec) || 0;
    const clipDuration = Math.max(0.5, endSec - startSec);
    const bitrateMbps = Number(opts.bitrateMbps) || 6;
    const autoUnmute = opts.autoUnmute !== false;

    const onProgress = typeof opts.onProgress === 'function' ? opts.onProgress : () => {};
    const onStatus = typeof opts.onStatus === 'function' ? opts.onStatus : () => {};
    const onComplete = typeof opts.onComplete === 'function' ? opts.onComplete : () => {};
    const onError = typeof opts.onError === 'function' ? opts.onError : () => {};

    let cancelled = false;
    let finished = false;
    let isInternalPause = false;
    let recorder = null;
    let chunks = [];
    let pollTimer = null;
    let rafId = null;
    let cleanupFns = [];

    const origPlaybackRate = video ? video.playbackRate : 1;
    const origMuted = video ? video.muted : false;
    const origVolume = video ? video.volume : 1;

    function restorePlayerState() {
      if (!video) return;
      try {
        video.playbackRate = origPlaybackRate;
        video.muted = origMuted;
        video.volume = origVolume;
      } catch (_) {
        // Ignore if video detached
      }
    }

    function cleanup() {
      if (pollTimer) {
        clearInterval(pollTimer);
        pollTimer = null;
      }
      if (rafId) {
        cancelAnimationFrame(rafId);
        rafId = null;
      }
      while (cleanupFns.length > 0) {
        const fn = cleanupFns.pop();
        try {
          fn();
        } catch (_) {}
      }
    }

    function addListener(target, event, handler) {
      target.addEventListener(event, handler);
      cleanupFns.push(() => target.removeEventListener(event, handler));
    }

    function stopAndSave() {
      if (finished || cancelled) return;
      finished = true;
      cleanup();
      isInternalPause = true;
      try {
        if (video && !video.paused) video.pause();
      } catch (_) {}
      if (recorder && recorder.state !== 'inactive') {
        onStatus('Finalizing clip file...');
        try {
          recorder.stop();
        } catch (err) {
          restorePlayerState();
          onError(err);
        }
      } else {
        restorePlayerState();
      }
    }

    function cancel() {
      if (finished || cancelled) return;
      cancelled = true;
      finished = true;
      cleanup();
      isInternalPause = true;
      try {
        if (video && !video.paused) video.pause();
      } catch (_) {}
      if (recorder && recorder.state !== 'inactive') {
        try {
          recorder.stop();
        } catch (_) {}
      }
      chunks = [];
      restorePlayerState();
    }

    (async () => {
      if (!video) {
        throw new Error('YouTube video player was not found on this page.');
      }
      if (isAdCurrentlyPlaying()) {
        throw new Error('An ad is currently playing. Wait or skip the ad before trimming.');
      }
      const captureFn = video.captureStream || video.mozCaptureStream;
      if (typeof captureFn !== 'function') {
        throw new Error('This browser does not support video.captureStream().');
      }

      onStatus('Seeking to start timestamp...');
      isInternalPause = true;
      if (!video.paused) video.pause();
      video.playbackRate = 1.0;

      if (autoUnmute && (video.muted || video.volume === 0)) {
        video.muted = false;
        if (video.volume < 0.05) video.volume = 0.5;
      }

      await seekToTime(video, startSec);
      if (cancelled) return;

      onStatus('Starting video capture...');
      isInternalPause = false;
      await waitForReadyPlay(video);
      if (cancelled) return;

      // Capture stream after playback begins so media tracks are populated
      let stream = captureFn.call(video);
      if (!stream || stream.getVideoTracks().length === 0) {
        await wait(350);
        if (cancelled) return;
        stream = captureFn.call(video);
      }

      if (!stream || stream.getVideoTracks().length === 0) {
        throw new Error('Unable to capture video frames. This video may be DRM-protected.');
      }

      if (stream.getAudioTracks().length === 0) {
        await wait(250);
      }
      if (cancelled) return;

      const hasAudio = stream.getAudioTracks().length > 0;
      const { mimeType, ext } = resolveRecordingMime(opts.format);
      const recorderOpts = {
        videoBitsPerSecond: Math.round(bitrateMbps * 1000000)
      };
      if (mimeType) {
        recorderOpts.mimeType = mimeType;
      }

      chunks = [];
      recorder = new MediaRecorder(stream, recorderOpts);

      recorder.ondataavailable = (ev) => {
        if (!cancelled && ev.data && ev.data.size > 0) {
          chunks.push(ev.data);
        }
      };

      recorder.onerror = (ev) => {
        if (cancelled) return;
        cancelled = true;
        finished = true;
        cleanup();
        restorePlayerState();
        const msg = ev && ev.error && ev.error.message ? ev.error.message : 'MediaRecorder error occurred.';
        onError(new Error(msg));
      };

      recorder.onstop = () => {
        restorePlayerState();
        if (cancelled) return;
        const actualMime = recorder.mimeType || mimeType || (ext === 'mp4' ? 'video/mp4' : 'video/webm');
        const actualExt = actualMime.includes('mp4') ? 'mp4' : 'webm';
        const blob = new Blob(chunks, { type: actualMime });
        chunks = [];
        if (blob.size === 0) {
          onError(new Error('Recorded clip was empty. Keep the tab visible and ensure the video is playing.'));
          return;
        }
        onComplete({
          blob,
          mimeType: actualMime,
          ext: actualExt,
          sizeBytes: blob.size,
          hasAudio
        });
      };

      addListener(video, 'waiting', () => {
        if (finished || cancelled) return;
        if (recorder && recorder.state === 'recording') {
          try {
            recorder.pause();
            onStatus('Buffering YouTube stream (recording paused)...');
          } catch (_) {}
        }
      });

      addListener(video, 'playing', () => {
        if (finished || cancelled) return;
        if (isAdCurrentlyPlaying()) return;
        if (recorder && recorder.state === 'paused') {
          try {
            recorder.resume();
            onStatus(hasAudio ? 'Capturing clip... Keep this tab visible' : 'Capturing video (no audio track detected)...');
          } catch (_) {}
        }
      });

      addListener(video, 'pause', () => {
        if (finished || cancelled || isInternalPause) return;
        if (recorder && recorder.state === 'recording') {
          try {
            recorder.pause();
            onStatus('Playback paused — resume video or click Stop & Save');
          } catch (_) {}
        }
      });

      addListener(video, 'ended', () => {
        if (!finished && !cancelled) {
          stopAndSave();
        }
      });

      addListener(document, 'visibilitychange', () => {
        if (finished || cancelled) return;
        if (document.hidden) {
          onStatus('Tab hidden — switch back to avoid frame drops');
        }
      });

      recorder.start(250);
      onStatus(hasAudio ? 'Capturing clip... Keep this tab visible' : 'Capturing video (muted/no audio track)...');

      function checkProgress() {
        if (finished || cancelled) return;
        if (isAdCurrentlyPlaying()) {
          if (recorder && recorder.state === 'recording') {
            try {
              recorder.pause();
              onStatus('Ad interrupted playback — waiting to resume...');
            } catch (_) {}
          }
          return;
        }
        const current = video.currentTime;
        const elapsed = Math.max(0, Math.min(clipDuration, current - startSec));
        const percent = Math.min(100, (elapsed / clipDuration) * 100);
        onProgress({
          currentTime: current,
          elapsed,
          clipDuration,
          percent
        });
        if (current >= endSec - 0.04) {
          stopAndSave();
        }
      }

      function tickRaf() {
        if (finished || cancelled) return;
        checkProgress();
        rafId = requestAnimationFrame(tickRaf);
      }

      pollTimer = setInterval(checkProgress, 120);
      rafId = requestAnimationFrame(tickRaf);
    })().catch((err) => {
      if (cancelled) return;
      cancelled = true;
      finished = true;
      cleanup();
      restorePlayerState();
      onError(err instanceof Error ? err : new Error(String(err)));
    });

    return {
      stopAndSave,
      cancel
    };
  }

  root.PodHelpRecorder = {
    getSupportedFormats,
    resolveRecordingMime,
    isAdCurrentlyPlaying,
    seekToTime,
    triggerBlobDownload,
    startClipCapture
  };
})(typeof globalThis !== 'undefined' ? globalThis : self);
