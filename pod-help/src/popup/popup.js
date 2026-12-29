'use strict';

(function () {
  const T = window.PodHelpTime;

  const ui = {
    statusBadge: document.getElementById('statusBadge'),
    watchSection: document.getElementById('watchSection'),
    nonWatchSection: document.getElementById('nonWatchSection'),
    videoTitle: document.getElementById('videoTitle'),
    videoTime: document.getElementById('videoTime'),
    videoRange: document.getElementById('videoRange'),
    togglePanelBtn: document.getElementById('togglePanelBtn'),
    setFromNowBtn: document.getElementById('setFromNowBtn'),
    setToNowBtn: document.getElementById('setToNowBtn'),
    trimNowBtn: document.getElementById('trimNowBtn'),
    recordingNotice: document.getElementById('recordingNotice'),
    recNoticeText: document.getElementById('recNoticeText'),
    stopRecBtn: document.getElementById('stopRecBtn'),
    openSidePanelBtn: document.getElementById('openSidePanelBtn'),
    openYoutubeBtn: document.getElementById('openYoutubeBtn'),
    openSidePanelIdleBtn: document.getElementById('openSidePanelIdleBtn'),
    autoOpenToggle: document.getElementById('autoOpenToggle'),
    formatSelect: document.getElementById('formatSelect'),
    bitrateSelect: document.getElementById('bitrateSelect'),
    historySection: document.getElementById('historySection'),
    historyList: document.getElementById('historyList'),
    errorBar: document.getElementById('errorBar')
  };

  let activeTabId = null;
  let currentState = null;

  function showError(msg) {
    if (!msg) {
      ui.errorBar.classList.add('hidden');
      ui.errorBar.textContent = '';
      return;
    }
    ui.errorBar.textContent = msg;
    ui.errorBar.classList.remove('hidden');
  }

  function renderState(state) {
    currentState = state;
    if (!state) return;

    const isOn = Boolean(state.enabled);
    const isRec = Boolean(state.recording);

    ui.statusBadge.textContent = isRec ? 'REC' : isOn ? 'ON' : 'OFF';
    ui.statusBadge.classList.toggle('on', isOn && !isRec);
    ui.statusBadge.classList.toggle('rec', isRec);

    ui.videoTitle.textContent = state.videoTitle || 'YouTube Video';
    ui.videoTime.textContent = `${T.formatTimecode(state.currentTime)} / ${T.formatTimecode(state.duration)}`;
    ui.videoRange.textContent = `${T.formatTimecode(state.startSec)} → ${T.formatTimecode(state.endSec)}`;

    ui.togglePanelBtn.textContent = isOn ? 'Turn Off Panel Beside Video' : 'Turn On Beside Video';
    ui.togglePanelBtn.classList.toggle('is-on', isOn);

    ui.trimNowBtn.disabled = isRec;
    ui.recordingNotice.classList.toggle('hidden', !isRec);
    if (isRec && state.recordingProgress) {
      const pct = Math.round(state.recordingProgress.percent || 0);
      ui.recNoticeText.textContent = `Capturing ${pct}% (${T.formatTimecode(state.recordingProgress.elapsed)})`;
    }
  }

  function renderHistory(history) {
    ui.historyList.textContent = '';
    if (!Array.isArray(history) || history.length === 0) {
      ui.historySection.classList.add('hidden');
      return;
    }
    ui.historySection.classList.remove('hidden');
    for (const item of history.slice(0, 6)) {
      const li = document.createElement('li');
      li.className = 'history-item';

      const name = document.createElement('div');
      name.className = 'history-name';
      name.textContent = item.filename || item.videoTitle || 'Clip';
      name.title = item.filename || '';

      const sub = document.createElement('div');
      sub.className = 'history-sub mono';
      const rangeSpan = document.createElement('span');
      rangeSpan.textContent = `${T.formatTimecode(item.startSec)} → ${T.formatTimecode(item.endSec)}`;
      const sizeSpan = document.createElement('span');
      sizeSpan.textContent = T.formatBytes(item.sizeBytes);
      sub.append(rangeSpan, sizeSpan);

      li.append(name, sub);
      ui.historyList.appendChild(li);
    }
  }

  async function sendTabCommand(payload) {
    showError('');
    const resp = await chrome.runtime.sendMessage({
      type: 'POD_HELP_COMMAND_ACTIVE_TAB',
      tabId: activeTabId,
      payload
    });
    if (!resp || !resp.ok) {
      showError(resp && resp.error ? resp.error : 'Could not communicate with YouTube tab.');
      return null;
    }
    if (resp.state) renderState(resp.state);
    return resp;
  }

  async function openChromeSidePanel() {
    const resp = await chrome.runtime.sendMessage({ type: 'POD_HELP_OPEN_SIDEPANEL' });
    if (resp && resp.ok) {
      window.close();
    } else {
      showError(resp && resp.error ? resp.error : 'Could not open Side Panel.');
    }
  }

  async function saveSetting(patch) {
    await chrome.runtime.sendMessage({ type: 'POD_HELP_SAVE_SETTINGS', patch });
  }

  async function init() {
    const [ctx, histResp] = await Promise.all([
      chrome.runtime.sendMessage({ type: 'POD_HELP_GET_ACTIVE_CONTEXT' }),
      chrome.runtime.sendMessage({ type: 'POD_HELP_GET_HISTORY' })
    ]);

    if (ctx && ctx.settings) {
      ui.autoOpenToggle.checked = Boolean(ctx.settings.autoOpen);
      ui.formatSelect.value = ctx.settings.format || 'auto';
      ui.bitrateSelect.value = String(ctx.settings.bitrateMbps || 6);
    }

    if (histResp && histResp.ok) {
      renderHistory(histResp.history);
    }

    if (ctx && ctx.isWatchPage) {
      activeTabId = ctx.tabId;
      ui.watchSection.classList.remove('hidden');
      ui.nonWatchSection.classList.add('hidden');
      renderState(ctx.state || { enabled: false });
    } else {
      ui.watchSection.classList.add('hidden');
      ui.nonWatchSection.classList.remove('hidden');
      ui.statusBadge.textContent = 'IDLE';
    }
  }

  ui.togglePanelBtn.addEventListener('click', () => sendTabCommand({ type: 'POD_HELP_TOGGLE' }));
  ui.setFromNowBtn.addEventListener('click', async () => {
    await sendTabCommand({ type: 'POD_HELP_SET_ENABLED', enabled: true });
    await sendTabCommand({ type: 'POD_HELP_SET_NOW', which: 'start' });
  });
  ui.setToNowBtn.addEventListener('click', async () => {
    await sendTabCommand({ type: 'POD_HELP_SET_ENABLED', enabled: true });
    await sendTabCommand({ type: 'POD_HELP_SET_NOW', which: 'end' });
  });
  ui.trimNowBtn.addEventListener('click', () => sendTabCommand({ type: 'POD_HELP_START_TRIM' }));
  ui.stopRecBtn.addEventListener('click', () => sendTabCommand({ type: 'POD_HELP_STOP_TRIM' }));
  ui.openSidePanelBtn.addEventListener('click', openChromeSidePanel);
  ui.openSidePanelIdleBtn.addEventListener('click', openChromeSidePanel);

  ui.openYoutubeBtn.addEventListener('click', () => {
    chrome.tabs.create({ url: 'https://www.youtube.com/' });
    window.close();
  });

  ui.autoOpenToggle.addEventListener('change', (e) => saveSetting({ autoOpen: e.target.checked }));
  ui.formatSelect.addEventListener('change', (e) => saveSetting({ format: e.target.value }));
  ui.bitrateSelect.addEventListener('change', (e) => saveSetting({ bitrateMbps: Number(e.target.value) }));

  chrome.runtime.onMessage.addListener((msg) => {
    if (msg && msg.type === 'POD_HELP_BROADCAST_STATE' && msg.tabId === activeTabId) {
      renderState(msg.state);
    }
  });

  init().catch((err) => showError(err && err.message ? err.message : 'Initialization error.'));
})();
