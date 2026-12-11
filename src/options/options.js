/* global NovaPalettes, NovaCss, NovaPaletteUi */
"use strict";

const { GROUP_COLORS, SWATCH_HEX } = NovaPalettes;
const $ = id => document.getElementById(id);

let settings;

async function save(changes) {
  Object.assign(settings, changes);
  await browser.storage.local.set(changes);
}

function renderPalettes() {
  NovaPaletteUi.renderPalettePicker($("palettes"), settings, paletteId => {
    settings.paletteId = paletteId;
    $("custom-palette").disabled = paletteId !== "custom";
  });
  $("custom-palette").disabled = settings.paletteId !== "custom";
}

function renderCustomPalette() {
  const container = $("custom-colors");
  container.textContent = "";
  for (const color of GROUP_COLORS) {
    const label = document.createElement("label");
    label.className = "custom-color";
    const box = document.createElement("input");
    box.type = "checkbox";
    box.checked = settings.customColors.includes(color);
    box.addEventListener("change", async () => {
      const next = settings.customColors.filter(c => c !== color);
      if (box.checked) {
        next.push(color);
      }
      await save({ customColors: next });
      renderPalettes();
    });
    label.append(box, NovaPaletteUi.swatchRow([color]), document.createTextNode(color));
    container.append(label);
  }
}

function renderShades() {
  const container = $("shades");
  container.textContent = "";
  for (const color of GROUP_COLORS) {
    const row = document.createElement("label");
    row.className = "shade";

    const enabled = document.createElement("input");
    enabled.type = "checkbox";
    const current = settings.customShades[color];
    enabled.checked = NovaCss.isHex(current);

    const picker = document.createElement("input");
    picker.type = "color";
    picker.value = enabled.checked ? current : SWATCH_HEX[color];
    picker.disabled = !enabled.checked;
    picker.setAttribute("aria-label", `Custom shade for ${color}`);

    const update = async () => {
      picker.disabled = !enabled.checked;
      const shades = { ...settings.customShades };
      if (enabled.checked) {
        shades[color] = picker.value;
      } else {
        delete shades[color];
      }
      await save({ customShades: shades });
      refreshOutput();
    };
    enabled.addEventListener("change", update);
    picker.addEventListener("input", update);

    const name = document.createElement("span");
    name.textContent = color;
    row.append(enabled, name, picker);
    container.append(row);
  }
}

function renderPreview() {
  const preview = $("preview");
  preview.textContent = "";
  const radius = settings.tabRadius === null ? 8 : NovaCss.clampRadius(settings.tabRadius);
  preview.style.setProperty("--preview-radius", `${radius}px`);

  const groups = NovaPalettes.getPaletteColors(settings).slice(0, 4);
  groups.forEach((color, i) => {
    const shade = settings.customShades[color] || SWATCH_HEX[color];
    const label = document.createElement("span");
    label.className = "preview-label";
    label.style.backgroundColor = shade;
    label.style.color = NovaCss.readableTextColor(shade);
    label.textContent = `Group ${i + 1}`;
    preview.append(label);

    for (let t = 0; t < 2; t++) {
      const tab = document.createElement("span");
      tab.className = "preview-tab";
      if (i === 0 && t === 0) {
        tab.classList.add("selected");
      }
      tab.style.borderBottomColor = shade;
      tab.textContent = "New Tab";
      preview.append(tab);
    }
  });
}

function refreshOutput() {
  const css = NovaCss.buildUserChromeCss(settings);
  $("css-output").value = css || "/* Nothing to change yet: pick a roundness or a custom shade above. */";
  $("copy-css").disabled = !css;
  $("download-css").disabled = !css;
  renderPreview();
}

function initRadius() {
  const enabled = $("radius-enabled");
  const slider = $("radius");
  const value = $("radius-value");
  const roundButtons = $("round-buttons");

  enabled.checked = settings.tabRadius !== null;
  slider.value = settings.tabRadius ?? 8;
  slider.disabled = !enabled.checked;
  roundButtons.disabled = !enabled.checked;
  roundButtons.checked = settings.roundOtherButtons;
  value.textContent = `${slider.value}px`;

  const update = async () => {
    slider.disabled = !enabled.checked;
    roundButtons.disabled = !enabled.checked;
    value.textContent = `${slider.value}px`;
    await save({
      tabRadius: enabled.checked ? Number(slider.value) : null,
      roundOtherButtons: roundButtons.checked,
    });
    refreshOutput();
  };
  enabled.addEventListener("change", update);
  slider.addEventListener("input", update);
  roundButtons.addEventListener("change", update);
}

function initActions() {
  const autoApply = $("auto-apply");
  autoApply.checked = settings.autoApply;
  autoApply.addEventListener("change", () => save({ autoApply: autoApply.checked }));

  $("apply-all").addEventListener("click", async () => {
    const status = $("apply-status");
    status.textContent = "Applying…";
    try {
      const { updated } = await NovaPaletteUi.applyToOpenGroups();
      status.textContent = updated === 1 ? "Recoloured 1 group." : `Recoloured ${updated} groups.`;
    } catch (e) {
      status.textContent = "Couldn't recolour groups.";
      console.error(e);
    }
  });

  $("copy-css").addEventListener("click", async () => {
    await navigator.clipboard.writeText($("css-output").value);
    $("css-status").textContent = "Copied.";
  });

  $("download-css").addEventListener("click", () => {
    const blob = new Blob([$("css-output").value], { type: "text/css" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "userChrome.css";
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  });
}

async function init() {
  settings = await NovaPaletteUi.loadSettings();
  settings.customShades = { ...settings.customShades };
  renderPalettes();
  renderCustomPalette();
  renderShades();
  initRadius();
  initActions();
  refreshOutput();

  // Keep the preview in step when the popup changes the palette.
  browser.storage.onChanged.addListener((changes, area) => {
    if (area === "local" && changes.paletteId) {
      settings.paletteId = changes.paletteId.newValue;
      renderPalettes();
      renderPreview();
    }
  });
}

init();
