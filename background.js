'use strict';

// Keep in sync with manifest.json content_scripts[0].js
const CONTENT_FILES = [
  'src/boot.js',
  'src/selector.js',
  'src/store.js',
  'src/engine.js',
  'src/ui-style.js',
  'src/ui.js',
  'src/main.js',
];
const TOGGLE = { type: 'persist-inspect:toggle' };

async function toggle(tab) {
  if (!tab || tab.id == null) return;
  try {
    await chrome.tabs.sendMessage(tab.id, TOGGLE);
    return;
  } catch {
    // No live content script (tab predates install/reload, or extension was reloaded).
  }
  try {
    await chrome.scripting.executeScript({ target: { tabId: tab.id }, files: CONTENT_FILES });
    await chrome.tabs.sendMessage(tab.id, TOGGLE);
  } catch {
    // chrome://, the Web Store and similar pages refuse injection.
    await chrome.action.setBadgeBackgroundColor({ tabId: tab.id, color: '#FF6B81' });
    await chrome.action.setBadgeText({ tabId: tab.id, text: '×' });
    setTimeout(() => chrome.action.setBadgeText({ tabId: tab.id, text: '' }).catch(() => {}), 1500);
  }
}

chrome.action.onClicked.addListener(toggle);

chrome.commands.onCommand.addListener((command, tab) => {
  if (command === 'toggle-panel') toggle(tab);
});

chrome.runtime.onMessage.addListener((msg, sender) => {
  if (!msg || msg.type !== 'persist-inspect:badge') return;
  const tabId = sender.tab && sender.tab.id;
  if (tabId == null) return;
  const count = Number.isInteger(msg.count) && msg.count > 0 ? msg.count : 0;
  chrome.action.setBadgeBackgroundColor({ tabId, color: '#B46BFF' }).catch(() => {});
  chrome.action.setBadgeText({ tabId, text: count ? String(count) : '' }).catch(() => {});
});
