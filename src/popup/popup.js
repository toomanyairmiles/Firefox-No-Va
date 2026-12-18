/* global NovaPaletteUi */
"use strict";

const status = document.getElementById("status");

async function init() {
  const settings = await NovaPaletteUi.loadSettings();
  NovaPaletteUi.renderPalettePicker(document.getElementById("palettes"), settings);

  const autoApply = document.getElementById("auto-apply");
  autoApply.checked = settings.autoApply;
  autoApply.addEventListener("change", () => {
    browser.storage.local.set({ autoApply: autoApply.checked });
  });

  document.getElementById("apply-all").addEventListener("click", async () => {
    status.textContent = "Applying…";
    try {
      const { updated } = await NovaPaletteUi.applyToOpenGroups();
      status.textContent = updated === 1 ? "Recoloured 1 group." : `Recoloured ${updated} groups.`;
    } catch (e) {
      status.textContent = "Couldn't recolour groups.";
      console.error(e);
    }
  });

  document.getElementById("open-options").addEventListener("click", () => {
    browser.runtime.openOptionsPage();
    window.close();
  });
}

init();
