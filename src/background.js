/* global NovaPalettes */
"use strict";

const { DEFAULT_SETTINGS, getPaletteColors, pickColor, assignInOrder } = NovaPalettes;

// Session restore re-creates saved groups at startup. Leave those alone so
// we don't repaint colours the user already chose.
const STARTUP_GRACE_MS = 5000;
let ignoreCreatedUntil = 0;

browser.runtime.onStartup.addListener(() => {
  ignoreCreatedUntil = Date.now() + STARTUP_GRACE_MS;
});

async function getSettings() {
  const stored = await browser.storage.local.get(DEFAULT_SETTINGS);
  return { ...DEFAULT_SETTINGS, ...stored };
}

browser.tabGroups.onCreated.addListener(async group => {
  if (Date.now() < ignoreCreatedUntil) {
    return;
  }
  const settings = await getSettings();
  if (!settings.autoApply) {
    return;
  }
  const others = await browser.tabGroups.query({ windowId: group.windowId });
  const inUse = others.filter(g => g.id !== group.id).map(g => g.color);
  const color = pickColor(getPaletteColors(settings), inUse);
  if (color !== group.color) {
    try {
      await browser.tabGroups.update(group.id, { color });
    } catch (e) {
      // The group may already be gone (e.g. created and closed by another add-on).
      console.warn("Nova Tab Styler: could not colour new group", e);
    }
  }
});

/* Recolour every open group, walking each window's tab strip left to right. */
async function applyPaletteToAllGroups() {
  const settings = await getSettings();
  const palette = getPaletteColors(settings);
  const tabs = await browser.tabs.query({});
  tabs.sort((a, b) => a.windowId - b.windowId || a.index - b.index);

  const orderByWindow = new Map();
  for (const tab of tabs) {
    if (tab.groupId === undefined || tab.groupId === -1) {
      continue;
    }
    const order = orderByWindow.get(tab.windowId) || [];
    if (!order.includes(tab.groupId)) {
      order.push(tab.groupId);
    }
    orderByWindow.set(tab.windowId, order);
  }

  let updated = 0;
  for (const order of orderByWindow.values()) {
    const colors = assignInOrder(palette, order.length);
    for (let i = 0; i < order.length; i++) {
      await browser.tabGroups.update(order[i], { color: colors[i] });
      updated++;
    }
  }
  return { updated };
}

browser.runtime.onMessage.addListener(message => {
  if (message && message.type === "apply-palette-to-all") {
    return applyPaletteToAllGroups();
  }
  return undefined;
});
