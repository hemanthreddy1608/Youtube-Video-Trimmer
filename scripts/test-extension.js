'use strict';

const assert = require('assert');
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');

const EXT_DIR = path.resolve(__dirname, '..', 'pod-help');
const T = require(path.join(EXT_DIR, 'src', 'shared', 'timecode.js'));

function runTests() {
  let passed = 0;
  function test(name, fn) {
    fn();
    passed++;
    console.log(`PASS: ${name}`);
  }

  test('manifest.json exists and is valid MV3 with required assets', () => {
    const manifestPath = path.join(EXT_DIR, 'manifest.json');
    const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
    assert.strictEqual(manifest.manifest_version, 3);
    assert.strictEqual(manifest.name, 'Pod Help');
    assert.ok(manifest.action && manifest.action.default_popup);
    assert.ok(manifest.side_panel && manifest.side_panel.default_path);
    assert.ok(manifest.background && manifest.background.service_worker);
    assert.ok(Array.isArray(manifest.content_scripts) && manifest.content_scripts.length === 1);

    const filesToCheck = [
      ...Object.values(manifest.icons),
      manifest.action.default_popup,
      manifest.side_panel.default_path,
      manifest.background.service_worker,
      ...manifest.content_scripts[0].js,
      ...manifest.content_scripts[0].css
    ];

    for (const rel of filesToCheck) {
      const full = path.join(EXT_DIR, rel);
      assert.ok(fs.existsSync(full), `Missing manifest file: ${rel}`);
    }
  });

  test('all JS files pass Node syntax check', () => {
    const jsFiles = [
      'src/shared/timecode.js',
      'src/background/service-worker.js',
      'src/content/recorder.js',
      'src/content/content.js',
      'src/popup/popup.js',
      'src/sidepanel/sidepanel.js'
    ];
    for (const rel of jsFiles) {
      execFileSync(process.execPath, ['--check', path.join(EXT_DIR, rel)]);
    }
  });

  test('content scripts avoid Trusted Types & CSP sinks (innerHTML / eval / inline style tags)', () => {
    const forbidden = ['.innerHTML', '.outerHTML', 'insertAdjacentHTML', 'eval(', 'new Function'];
    for (const rel of ['src/content/content.js', 'src/content/recorder.js', 'src/popup/popup.js', 'src/sidepanel/sidepanel.js']) {
      const src = fs.readFileSync(path.join(EXT_DIR, rel), 'utf8');
      for (const token of forbidden) {
        assert.strictEqual(src.includes(token), false, `${rel} must not contain ${token}`);
      }
    }
  });

  test('formatTimecode formats MM:SS, H:MM:SS, and decimals cleanly', () => {
    assert.strictEqual(T.formatTimecode(0), '00:00');
    assert.strictEqual(T.formatTimecode(75), '01:15');
    assert.strictEqual(T.formatTimecode(3665), '1:01:05');
    assert.strictEqual(T.formatTimecode(65, { forceHours: true }), '0:01:05');
    assert.strictEqual(T.formatTimecode(12.4, { showDecimals: true }), '00:12.4');
    assert.strictEqual(T.formatTimecode(-5), '00:00');
    assert.strictEqual(T.formatTimecode(NaN), '00:00');
  });

  test('parseTimecode handles colon formats, human durations, seconds, and rejects invalid input', () => {
    assert.strictEqual(T.parseTimecode('01:15'), 75);
    assert.strictEqual(T.parseTimecode('1:02:03'), 3723);
    assert.strictEqual(T.parseTimecode('90'), 90);
    assert.strictEqual(T.parseTimecode('45.5'), 45.5);
    assert.strictEqual(T.parseTimecode('2m30s'), 150);
    assert.strictEqual(T.parseTimecode('1h1m5s'), 3665);
    assert.strictEqual(T.parseTimecode('12:75'), null);
    assert.strictEqual(T.parseTimecode('abc'), null);
    assert.strictEqual(T.parseTimecode(''), null);
    assert.strictEqual(T.parseTimecode('-10'), null);
  });

  test('validateTrimRange checks ordering, min duration, and clamps to duration', () => {
    const ok = T.validateTrimRange(15, 45, 120);
    assert.deepStrictEqual(ok, {
      valid: true,
      start: 15,
      end: 45,
      clipDuration: 30,
      error: null
    });

    const clamped = T.validateTrimRange(10, 150, 120);
    assert.strictEqual(clamped.valid, true);
    assert.strictEqual(clamped.end, 120);
    assert.strictEqual(clamped.clipDuration, 110);

    const inverted = T.validateTrimRange(50, 30, 120);
    assert.strictEqual(inverted.valid, false);

    const tooShort = T.validateTrimRange(10, 10.2, 120);
    assert.strictEqual(tooShort.valid, false);
  });

  test('extractYouTubeVideoId parses watch, shorts, live, and youtu.be URLs', () => {
    assert.strictEqual(T.extractYouTubeVideoId('https://www.youtube.com/watch?v=dQw4w9WgXcQ&t=42s'), 'dQw4w9WgXcQ');
    assert.strictEqual(T.extractYouTubeVideoId('https://www.youtube.com/shorts/abcDEF12345'), 'abcDEF12345');
    assert.strictEqual(T.extractYouTubeVideoId('https://www.youtube.com/live/liveID999?si=1'), 'liveID999');
    assert.strictEqual(T.extractYouTubeVideoId('https://youtu.be/xyz987654'), 'xyz987654');
    assert.strictEqual(T.extractYouTubeVideoId('https://www.youtube.com/'), null);
    assert.strictEqual(T.extractYouTubeVideoId('https://example.com/watch?v=123'), null);
  });

  test('buildOutputFilename sanitizes unsafe filename chars and formats time range', () => {
    const name = T.buildOutputFilename('How to Build: A "Great" Extension? - YouTube', 75, 130, 'mp4');
    assert.strictEqual(name, 'PodHelp_How_to_Build_A_Great_Extension_01m15s-02m10s.mp4');
    assert.strictEqual(/[\\/:*?"<>|]/.test(name), false);
  });

  test('buildYtDlpCommand and formatBytes produce expected output', () => {
    const cmd = T.buildYtDlpCommand('https://www.youtube.com/watch?v=abc123', 65, 185, 'mp4');
    assert.ok(cmd.includes('*0:01:05-0:03:05'));
    assert.ok(cmd.includes('--merge-output-format mp4'));
    assert.strictEqual(T.formatBytes(1536), '1.5 KB');
    assert.strictEqual(T.formatBytes(5 * 1024 * 1024), '5.00 MB');
  });

  test('recorder.js exports clean format resolution helpers in sandboxed global', () => {
    globalThis.MediaRecorder = {
      isTypeSupported: (mime) => mime.includes('webm')
    };
    require(path.join(EXT_DIR, 'src', 'content', 'recorder.js'));
    const info = globalThis.PodHelpRecorder.getSupportedFormats();
    assert.strictEqual(info.mp4Supported, false);
    assert.strictEqual(info.webmSupported, true);
    assert.strictEqual(info.defaultFormat, 'webm');
    const resolved = globalThis.PodHelpRecorder.resolveRecordingMime('mp4');
    assert.strictEqual(resolved.ext, 'webm');
  });

  console.log(`\nAll ${passed} tests passed!`);
}

runTests();
