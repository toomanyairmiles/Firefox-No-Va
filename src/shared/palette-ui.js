/* global NovaPalettes */
/* Palette picker used by both the popup and the options page. */
"use strict";

(function (root) {
  const { PRESET_PALETTES, SWATCH_HEX, DEFAULT_SETTINGS, getPaletteColors } = NovaPalettes;

  async function loadSettings() {
    const stored = await browser.storage.local.get(DEFAULT_SETTINGS);
    return { ...DEFAULT_SETTINGS, ...stored };
  }

  function swatchRow(colors) {
    const row = document.createElement("span");
    row.className = "swatches";
    for (const c of colors) {
      const dot = document.createElement("span");
      dot.className = "swatch";
      dot.style.backgroundColor = SWATCH_HEX[c];
      dot.title = c;
      row.append(dot);
    }
    return row;
  }

  /* Renders one radio per palette (plus "Custom") into `container`.
   * Calls onChange(paletteId) after saving the choice. */
  function renderPalettePicker(container, settings, onChange) {
    container.textContent = "";
    const options = [
      ...PRESET_PALETTES,
      { id: "custom", name: "Custom", colors: getPaletteColors({ ...settings, paletteId: "custom" }) },
    ];
    for (const palette of options) {
      const label = document.createElement("label");
      label.className = "palette-option";

      const radio = document.createElement("input");
      radio.type = "radio";
      radio.name = "palette";
      radio.value = palette.id;
      radio.checked = settings.paletteId === palette.id;
      radio.addEventListener("change", async () => {
        await browser.storage.local.set({ paletteId: palette.id });
        if (onChange) {
          onChange(palette.id);
        }
      });

      const name = document.createElement("span");
      name.className = "palette-name";
      name.textContent = palette.name;

      label.append(radio, name, swatchRow(palette.colors));
      container.append(label);
    }
  }

  async function applyToOpenGroups() {
    return browser.runtime.sendMessage({ type: "apply-palette-to-all" });
  }

  root.NovaPaletteUi = { loadSettings, renderPalettePicker, swatchRow, applyToOpenGroups };
})(globalThis);
