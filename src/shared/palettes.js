/* Palette data and colour-picking logic shared by the background script,
 * the popup, the options page and the tests.
 *
 * Firefox's tabGroups API only accepts these nine named colours, so a
 * "palette" here is an ordered subset of them. */

(function (root) {
  "use strict";

  const GROUP_COLORS = [
    "blue",
    "purple",
    "cyan",
    "orange",
    "yellow",
    "pink",
    "green",
    "red",
    "grey",
  ];

  // Approximate preview colours for the swatches in our own pages. Firefox
  // draws the real groups from its own tokens, not from these values.
  const SWATCH_HEX = {
    blue: "#0060df",
    purple: "#9059ff",
    cyan: "#008ea4",
    orange: "#e25920",
    yellow: "#c5a000",
    pink: "#e31587",
    green: "#2ac3a2",
    red: "#e22850",
    grey: "#6c6c79",
  };

  const PRESET_PALETTES = [
    {
      // The order Firefox itself uses when it picks a colour for a new group.
      id: "classic",
      name: "Classic",
      colors: ["blue", "purple", "cyan", "orange", "yellow", "pink", "green", "grey", "red"],
    },
    {
      id: "rainbow",
      name: "Rainbow",
      colors: ["red", "orange", "yellow", "green", "cyan", "blue", "purple", "pink", "grey"],
    },
    {
      id: "warm",
      name: "Warm",
      colors: ["red", "orange", "yellow", "pink"],
    },
    {
      id: "cool",
      name: "Cool",
      colors: ["blue", "cyan", "green", "purple"],
    },
    {
      id: "contrast",
      name: "High contrast",
      colors: ["blue", "orange", "green", "pink", "yellow", "purple", "red", "cyan", "grey"],
    },
    {
      id: "calm",
      name: "Calm",
      colors: ["grey", "blue", "green"],
    },
  ];

  // Out of the box everything aims at the pre-Nova look.
  const DEFAULT_SETTINGS = {
    paletteId: "classic",
    customColors: ["blue", "green", "orange"],
    autoApply: true,
    // CSS generator settings. A tabRadius of null leaves Firefox's own.
    tabRadius: 4,
    classicTokens: true,
    classicUrlbar: true,
    classicLayoutRules: true,
    classicShapes: true,
    classicGroupLabels: true,
    classicShades: true,
    accent: "blue",
    accentCustom: "#0061e0",
    customShades: {},
  };

  function isGroupColor(value) {
    return GROUP_COLORS.includes(value);
  }

  function getPaletteColors(settings) {
    if (settings.paletteId === "custom") {
      const colors = (settings.customColors || []).filter(isGroupColor);
      return colors.length ? colors : PRESET_PALETTES[0].colors;
    }
    const preset = PRESET_PALETTES.find(p => p.id === settings.paletteId);
    return (preset || PRESET_PALETTES[0]).colors;
  }

  /* Pick the palette colour used least by the other groups in the window.
   * Ties go to whichever comes first in the palette, so a fresh window walks
   * through the palette in order. */
  function pickColor(paletteColors, colorsInUse) {
    const counts = new Map(paletteColors.map(c => [c, 0]));
    for (const c of colorsInUse) {
      if (counts.has(c)) {
        counts.set(c, counts.get(c) + 1);
      }
    }
    let best = paletteColors[0];
    for (const c of paletteColors) {
      if (counts.get(c) < counts.get(best)) {
        best = c;
      }
    }
    return best;
  }

  /* Colours for groups listed in tab-strip order: cycle through the palette. */
  function assignInOrder(paletteColors, groupCount) {
    return Array.from({ length: groupCount }, (_, i) => paletteColors[i % paletteColors.length]);
  }

  const api = {
    GROUP_COLORS,
    SWATCH_HEX,
    PRESET_PALETTES,
    DEFAULT_SETTINGS,
    isGroupColor,
    getPaletteColors,
    pickColor,
    assignInOrder,
  };

  if (typeof module !== "undefined" && module.exports) {
    module.exports = api;
  } else {
    root.NovaPalettes = api;
  }
})(typeof globalThis !== "undefined" ? globalThis : this);
