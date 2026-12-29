'use strict';

(function () {
  const T = window.PodHelpTime;

  const ui = {
    badge: document.getElementById('spBadge'),
    idle: document.getElementById('spIdle'),
    watch: document.getElementById('spWatch'),
    openYt: document.getElementById('spOpenYt'),
    title: document.getElementById('spTitle'),
    clock: document.getElementById('spClock'),
    res: document.getElementById('spRes'),
    inPageToggle: document.getElementById('spInPageToggle'),
    jumpFrom: document.getElementById('spJumpFrom'),
    jumpTo: document.getElementById('spJumpTo'),
    fromInput: document.getElementById('spFromInput'),
    toInput: document.getElementById('spToInput'),
    nowFrom: document.getElementById('spNowFrom'),
    nowTo: document.getElementById('spNowTo'),
    clipLen: document.getElementById('spClipLen'),
    previewBtn: document.getElementById('spPreviewBtn'),
    saveMomentBtn: document.getElementById('spSaveMomentBtn'),
    downloadBtn: document.getElementById('spDownloadBtn'),
    progressBox: document.getElementById('spProgressBox'),
    pct: document.getElementById('spPct'),
    timer: document.getElementById('spTimer'),
    barFill: document.getElementById('spBarFill'),
    recStatus: document.getElementById('spRecStatus'),
    stopSaveBtn: document.getElementById('spStopSaveBtn'),
    cancelBtn: document.getElementById('spCancelBtn'),
    momentsCard: document.getElementById('spMomentsCard'),
    momentsList: document.getElementById('spMomentsList'),
    historyCard: document.getElementById('spHistoryCard'),
    historyList: document.getElementById('spHistoryList'),
    error: document.getElementById('spError')
  };

  let activeTabId = null;
  let state = null;

  function showError(msg) {
    if (!msg) {
      ui.error.classList.add('hidden');
      ui.error.textContent = '';
      return;
    }
    ui.error.textContent = msg;
    ui.error.classList.remove('hidden');
  }

  async function sendCmd(payload) {
    showError('');
    if (!activeTabId) return;
    const resp = await chrome.runtime.sendMessage({
      type: 'POD_HELP_COMMAND_ACTIVE_TAB',
      tabId: activeTabId,
      payload
    });
    if (!resp || !resp.ok) {
      showError(resp && resp.error ? resp.error : 'Unable to reach YouTube tab.');
      return;
    }
    if (resp.state) renderState(resp.state);
  }

  function renderState(s) {
    state = s;
    if (!s) return;

    ui.title.textContent = s.videoTitle || 'YouTube Video';
    ui.clock.textContent = `${T.formatTimecode(s.currentTime)} / ${T.formatTimecode(s.duration)}`;
    ui.res.textContent = s.resolution || 'Video';
    ui.inPageToggle.checked = Boolean(s.enabled);

    if (document.activeElement !== ui.fromInput) {
      ui.fromInput.value = T.formatTimecode(s.startSec);
    }
    if (document.activeElement !== ui.toInput) {
      ui.toInput.value = T.formatTimecode(s.endSec);
    }

    const check = T.validateTrimRange(s.startSec, s.endSec, s.duration);
    ui.clipLen.textContent = check.valid ? T.formatTimecode(check.clipDuration) : '--:--';
    ui.previewBtn.textContent = s.isPreviewing ? 'Stop' : 'Preview';

    const rec = Boolean(s.recording);
    ui.badge.textContent = rec ? 'REC' : s.enabled ? 'ACTIVE' : 'READY';
    ui.badge.classList.toggle('on', !rec && Boolean(s.enabled));
    ui.badge.classList.toggle('rec', rec);

    ui.downloadBtn.disabled = rec;
    ui.downloadBtn.classList.toggle('hidden', rec);
    ui.progressBox.classList.toggle('hidden', !rec);

    if (rec && s.recordingProgress) {
      const p = Math.round(s.recordingProgress.percent || 0);
      ui.pct.textContent = `${p}%`;
      ui.timer.textContent = `${T.formatTimecode(s.recordingProgress.elapsed)} / ${T.formatTimecode(s.recordingProgress.clipDuration)}`;
      ui.barFill.style.width = `${p}%`;
      ui.recStatus.textContent = s.recordingProgress.status || 'Capturing clip...';
    }

    if (s.errorMessage) showError(s.errorMessage);
    renderMoments(s.moments || []);
  }

  function renderMoments(moments) {
    ui.momentsList.textContent = '';
    if (!moments.length) {
      ui.momentsCard.classList.add('hidden');
      return;
    }
    ui.momentsCard.classList.remove('hidden');
    for (const m of moments) {
      const li = document.createElement('li');
      li.className = 'sp-item';
      const info = document.createElement('div');
      const title = document.createElement('div');
      title.className = 'sp-item-title';
      title.textContent = m.label;
      const sub = document.createElement('div');
      sub.className = 'sp-item-sub mono';
      sub.textContent = `${T.formatTimecode(m.startSec)} → ${T.formatTimecode(m.endSec)}`;
      info.append(title, sub);

      const loadBtn = document.createElement('button');
      loadBtn.className = 'sp-sec-btn';
      loadBtn.type = 'button';
      loadBtn.textContent = 'Load';
      loadBtn.addEventListener('click', () => sendCmd({ type: 'POD_HELP_LOAD_MOMENT', id: m.id }));

      li.append(info, loadBtn);
      ui.momentsList.appendChild(li);
    }
  }

  function renderHistory(history) {
    ui.historyList.textContent = '';
    if (!Array.isArray(history) || !history.length) {
      ui.historyCard.classList.add('hidden');
      return;
    }
    ui.historyCard.classList.remove('hidden');
    for (const h of history.slice(0, 6)) {
      const li = document.createElement('li');
      li.className = 'sp-item';
      const info = document.createElement('div');
      const title = document.createElement('div');
      title.className = 'sp-item-title';
      title.textContent = h.filename || h.videoTitle || 'Clip';
      const sub = document.createElement('div');
      sub.className = 'sp-item-sub mono';
      sub.textContent = `${T.formatTimecode(h.startSec)} → ${T.formatTimecode(h.endSec)} • ${T.formatBytes(h.sizeBytes)}`;
      info.append(title, sub);
      li.appendChild(info);
      ui.historyList.appendChild(li);
    }
  }

  async function refreshContext() {
    const [ctx, hist] = await Promise.all([
      chrome.runtime.sendMessage({ type: 'POD_HELP_GET_ACTIVE_CONTEXT' }),
      chrome.runtime.sendMessage({ type: 'POD_HELP_GET_HISTORY' })
    ]);
    if (hist && hist.ok) renderHistory(hist.history);

    if (ctx && ctx.isWatchPage) {
      activeTabId = ctx.tabId;
      ui.idle.classList.add('hidden');
      ui.watch.classList.remove('hidden');
      renderState(ctx.state || {});
    } else {
      activeTabId = null;
      ui.watch.classList.add('hidden');
      ui.idle.classList.remove('hidden');
      ui.badge.textContent = 'IDLE';
      ui.badge.classList.remove('on', 'rec');
    }
  }

  function bindInput(inputEl, field) {
    const commit = () => {
      const sec = T.parseTimecode(inputEl.value);
      if (sec === null) return;
      sendCmd(field === 'start' ? { type: 'POD_HELP_SET_RANGE', startSec: sec } : { type: 'POD_HELP_SET_RANGE', endSec: sec });
    };
    inputEl.addEventListener('change', commit);
    inputEl.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        commit();
        inputEl.blur();
      }
    });
  }

  bindInput(ui.fromInput, 'start');
  bindInput(ui.toInput, 'end');

  ui.openYt.addEventListener('click', () => chrome.tabs.create({ url: 'https://www.youtube.com/' }));
  ui.inPageToggle.addEventListener('change', (e) => sendCmd({ type: 'POD_HELP_SET_ENABLED', enabled: e.target.checked }));
  ui.jumpFrom.addEventListener('click', () => state && sendCmd({ type: 'POD_HELP_SEEK', seconds: state.startSec }));
  ui.jumpTo.addEventListener('click', () => state && sendCmd({ type: 'POD_HELP_SEEK', seconds: state.endSec }));
  ui.nowFrom.addEventListener('click', () => sendCmd({ type: 'POD_HELP_SET_NOW', which: 'start' }));
  ui.nowTo.addEventListener('click', () => sendCmd({ type: 'POD_HELP_SET_NOW', which: 'end' }));
  ui.previewBtn.addEventListener('click', () => sendCmd({ type: 'POD_HELP_PREVIEW' }));
  ui.saveMomentBtn.addEventListener('click', () => sendCmd({ type: 'POD_HELP_SAVE_MOMENT' }));
  ui.downloadBtn.addEventListener('click', () => sendCmd({ type: 'POD_HELP_START_TRIM' }));
  ui.stopSaveBtn.addEventListener('click', () => sendCmd({ type: 'POD_HELP_STOP_TRIM' }));
  ui.cancelBtn.addEventListener('click', () => sendCmd({ type: 'POD_HELP_CANCEL_TRIM' }));

  chrome.runtime.onMessage.addListener((msg) => {
    if (msg && msg.type === 'POD_HELP_BROADCAST_STATE' && msg.tabId === activeTabId) {
      renderState(msg.state);
      chrome.runtime.sendMessage({ type: 'POD_HELP_GET_HISTORY' }).then((h) => {
        if (h && h.ok) renderHistory(h.history);
      }).catch(() => {});
    }
  });

  chrome.tabs.onActivated.addListener(() => refreshContext());
  chrome.tabs.onUpdated.addListener((tabId, changeInfo) => {
    if (changeInfo.url || changeInfo.status === 'complete') {
      refreshContext();
    }
  });

  refreshContext().catch((err) => showError(err && err.message ? err.message : 'Failed to load side panel.'));
})();
