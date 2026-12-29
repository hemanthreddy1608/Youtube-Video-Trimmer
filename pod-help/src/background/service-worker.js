'use strict';

importScripts('../shared/timecode.js');

const DEFAULT_SETTINGS = {
  autoOpen: false,
  format: 'auto', // 'auto' | 'mp4' | 'webm'
  bitrateMbps: 6,
  autoUnmute: true,
  dockMode: 'auto' // 'auto' | 'sidebar' | 'floating'
};

const TAB_STATES = new Map(); // tabId -> { enabled, status, videoTitle, ... }

function isSupportedYouTubeUrl(url) {
  if (!url || typeof url !== 'string') return false;
  return Boolean(self.PodHelpTime.extractYouTubeVideoId(url));
}

async function getSettings() {
  const data = await chrome.storage.local.get(['podHelpSettings']);
  return Object.assign({}, DEFAULT_SETTINGS, data.podHelpSettings || {});
}

async function saveSettings(patch) {
  const current = await getSettings();
  const next = Object.assign({}, current, patch);
  await chrome.storage.local.set({ podHelpSettings: next });
  return next;
}

async function updateBadgeForTab(tabId, state) {
  if (!tabId) return;
  try {
    if (state && state.recording) {
      await chrome.action.setBadgeText({ tabId, text: 'REC' });
      await chrome.action.setBadgeBackgroundColor({ tabId, color: '#e11d48' });
    } else if (state && state.enabled) {
      await chrome.action.setBadgeText({ tabId, text: 'ON' });
      await chrome.action.setBadgeBackgroundColor({ tabId, color: '#0d9488' });
    } else {
      await chrome.action.setBadgeText({ tabId, text: '' });
    }
  } catch (_) {
    // Tab may have closed
  }
}

async function ensureContentScriptInjected(tabId) {
  try {
    const ping = await chrome.tabs.sendMessage(tabId, { type: 'POD_HELP_PING' });
    if (ping && ping.ok) return true;
  } catch (_) {
    // Content script not running yet on this pre-existing tab; inject now
  }

  try {
    await chrome.scripting.insertCSS({
      target: { tabId },
      files: ['src/content/content.css']
    });
    await chrome.scripting.executeScript({
      target: { tabId },
      files: [
        'src/shared/timecode.js',
        'src/content/recorder.js',
        'src/content/content.js'
      ]
    });
    return true;
  } catch (err) {
    console.warn('Pod Help failed to inject content script:', err);
    return false;
  }
}

async function queryActiveTab() {
  const tabs = await chrome.tabs.query({ active: true, currentWindow: true });
  return tabs[0] || null;
}

async function sendToTab(tabId, message) {
  const ok = await ensureContentScriptInjected(tabId);
  if (!ok) {
    return { ok: false, error: 'Unable to connect to the YouTube tab. Try reloading the page.' };
  }
  try {
    return await chrome.tabs.sendMessage(tabId, message);
  } catch (err) {
    return { ok: false, error: err && err.message ? err.message : 'Tab communication error.' };
  }
}

function broadcastStateUpdate(tabId, state) {
  chrome.runtime.sendMessage({
    type: 'POD_HELP_BROADCAST_STATE',
    tabId,
    state
  }).catch(() => {
    // Popup or side panel may not be open
  });
}

chrome.runtime.onInstalled.addListener(async () => {
  const existing = await chrome.storage.local.get(['podHelpSettings']);
  if (!existing.podHelpSettings) {
    await chrome.storage.local.set({ podHelpSettings: DEFAULT_SETTINGS });
  }
});

chrome.tabs.onRemoved.addListener((tabId) => {
  TAB_STATES.delete(tabId);
});

chrome.tabs.onUpdated.addListener((tabId, changeInfo, tab) => {
  if (changeInfo.url && !isSupportedYouTubeUrl(changeInfo.url)) {
    const prev = TAB_STATES.get(tabId);
    if (prev && prev.enabled) {
      TAB_STATES.set(tabId, Object.assign({}, prev, { enabled: false, recording: false }));
      updateBadgeForTab(tabId, { enabled: false });
    }
  }
});

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (!message || !message.type) return false;

  (async () => {
    switch (message.type) {
      case 'POD_HELP_STATE_CHANGED': {
        const tabId = sender.tab ? sender.tab.id : message.tabId;
        if (tabId) {
          TAB_STATES.set(tabId, message.state || {});
          await updateBadgeForTab(tabId, message.state || {});
          broadcastStateUpdate(tabId, message.state || {});
        }
        sendResponse({ ok: true });
        return;
      }

      case 'POD_HELP_GET_ACTIVE_CONTEXT': {
        const tab = await queryActiveTab();
        const settings = await getSettings();
        if (!tab || !tab.id) {
          sendResponse({ ok: true, hasTab: false, isWatchPage: false, settings });
          return;
        }
        const videoId = self.PodHelpTime.extractYouTubeVideoId(tab.url || '');
        const isWatchPage = Boolean(videoId);
        if (!isWatchPage) {
          sendResponse({
            ok: true,
            hasTab: true,
            tabId: tab.id,
            url: tab.url || '',
            isWatchPage: false,
            videoId: null,
            settings,
            state: null
          });
          return;
        }
        const resp = await sendToTab(tab.id, { type: 'POD_HELP_GET_STATE' });
        const state = resp && resp.state ? resp.state : (TAB_STATES.get(tab.id) || { enabled: false });
        TAB_STATES.set(tab.id, state);
        await updateBadgeForTab(tab.id, state);
        sendResponse({
          ok: true,
          hasTab: true,
          tabId: tab.id,
          url: tab.url || '',
          isWatchPage: true,
          videoId,
          settings,
          state
        });
        return;
      }

      case 'POD_HELP_COMMAND_ACTIVE_TAB': {
        const tab = message.tabId
          ? await chrome.tabs.get(message.tabId).catch(() => null)
          : await queryActiveTab();
        if (!tab || !tab.id) {
          sendResponse({ ok: false, error: 'No active browser tab found.' });
          return;
        }
        if (!isSupportedYouTubeUrl(tab.url || '')) {
          sendResponse({ ok: false, error: 'Open a YouTube video page first.' });
          return;
        }
        const resp = await sendToTab(tab.id, message.payload);
        if (resp && resp.state) {
          TAB_STATES.set(tab.id, resp.state);
          await updateBadgeForTab(tab.id, resp.state);
          broadcastStateUpdate(tab.id, resp.state);
        }
        sendResponse(resp || { ok: false });
        return;
      }

      case 'POD_HELP_SAVE_SETTINGS': {
        const next = await saveSettings(message.patch || {});
        const tab = await queryActiveTab();
        if (tab && tab.id && isSupportedYouTubeUrl(tab.url || '')) {
          await sendToTab(tab.id, { type: 'POD_HELP_APPLY_SETTINGS', settings: next });
        }
        sendResponse({ ok: true, settings: next });
        return;
      }

      case 'POD_HELP_RECORD_DOWNLOAD': {
        const data = await chrome.storage.local.get(['podHelpHistory']);
        const history = Array.isArray(data.podHelpHistory) ? data.podHelpHistory : [];
        const entry = Object.assign({}, message.entry, { downloadedAt: Date.now() });
        const nextHistory = [entry, ...history].slice(0, 20);
        await chrome.storage.local.set({ podHelpHistory: nextHistory });
        sendResponse({ ok: true, history: nextHistory });
        return;
      }

      case 'POD_HELP_GET_HISTORY': {
        const data = await chrome.storage.local.get(['podHelpHistory']);
        sendResponse({ ok: true, history: Array.isArray(data.podHelpHistory) ? data.podHelpHistory : [] });
        return;
      }

      case 'POD_HELP_OPEN_SIDEPANEL': {
        const tab = await queryActiveTab();
        if (tab && tab.windowId !== undefined && chrome.sidePanel && chrome.sidePanel.open) {
          await chrome.sidePanel.open({ windowId: tab.windowId });
          sendResponse({ ok: true });
        } else {
          sendResponse({ ok: false, error: 'Chrome Side Panel API unavailable.' });
        }
        return;
      }

      default:
        sendResponse({ ok: false, error: 'Unknown message type.' });
    }
  })().catch((err) => {
    sendResponse({ ok: false, error: err && err.message ? err.message : String(err) });
  });

  return true;
});
