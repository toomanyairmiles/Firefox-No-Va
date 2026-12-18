/* Builds a userChrome.css that brings back the pre-Nova look: tab and button
 * roundness, tab group colours and the accent colour.
 *
 * WebExtensions cannot style Firefox's own UI, so this file is handed to the
 * user to install by hand. It overrides Nova's design tokens, taken from
 * browser/themes/shared/tabbrowser/tab.tokens.css in mozilla-firefox/firefox:
 *   --tab-border-radius                (tabs; defaults to the toolbar button radius)
 *   --toolbarbutton-border-radius      (toolbar buttons)
 *   --tab-group-<colour>[-hover|-invert|-text|-text-invert]
 *   --border-radius-*, --button-border-radius, --input-search-border-radius,
 *   --panel-menuitem-border-radius, --popup-border-radius
 *   --color-violet-* and --color-violet-desaturated-* (Nova's purple accent)
 * and the border-radius of .tab-group-label, which Nova draws as a pill.
 * These are internal to Firefox and may change in a future release. */

(function (root) {
  "use strict";

  // The API calls it "grey", Firefox's CSS calls it "gray".
  const CSS_COLOR_NAME = {
    blue: "blue",
    purple: "purple",
    cyan: "cyan",
    orange: "orange",
    yellow: "yellow",
    pink: "pink",
    green: "green",
    red: "red",
    grey: "gray",
  };

  const MAX_RADIUS = 24;

  // Pre-Nova (Proton) tabs used a 4px corner radius.
  const CLASSIC_RADIUS = 4;

  /* Pre-Nova tab group colours. Nova redefines Firefox's --color-* palette,
   * so these are the literal values the old palette used (Firefox 150's
   * tokens-shared.css), not var(--color-*) references. Each entry is
   * [shade 0, 20, 30, 70, 80]. */
  const CLASSIC_SCALE = {
    blue: ["oklch(97% 0.05 260)", "oklch(83% 0.17 260)", "oklch(76% 0.2 260)", "oklch(48% 0.2 260)", "oklch(41% 0.17 260)"],
    purple: ["oklch(97% 0.05 315)", "oklch(83% 0.14 315)", "oklch(76% 0.17 315)", "oklch(48% 0.2 315)", "oklch(41% 0.17 315)"],
    cyan: ["oklch(97% 0.05 205)", "oklch(83% 0.11 205)", "oklch(76% 0.14 205)", "oklch(48% 0.2 205)", "oklch(41% 0.17 205)"],
    orange: ["oklch(97% 0.05 50)", "oklch(86% 0.14 50)", "oklch(79% 0.17 50)", "oklch(48% 0.2 50)", "oklch(41% 0.17 50)"],
    yellow: ["oklch(97% 0.05 90)", "oklch(86% 0.14 90)", "oklch(79% 0.2 90)", "oklch(51% 0.23 90)", "oklch(41% 0.2 90)"],
    pink: ["oklch(97% 0.05 360)", "oklch(83% 0.14 360)", "oklch(76% 0.17 360)", "oklch(48% 0.2 360)", "oklch(41% 0.17 360)"],
    green: ["oklch(97% 0.05 145)", "oklch(83% 0.14 145)", "oklch(76% 0.17 145)", "oklch(48% 0.2 145)", "oklch(41% 0.17 145)"],
    red: ["oklch(97% 0.05 15)", "oklch(83% 0.14 15)", "oklch(76% 0.17 15)", "oklch(48% 0.2 15)", "oklch(41% 0.17 15)"],
  };
  const CLASSIC_DARK_TEXT = "#15141a";

  // Approximate sRGB of the classic light-mode label colours, for previews.
  const CLASSIC_PREVIEW_HEX = {
    blue: "#0053cb",
    purple: "#8627a8",
    cyan: "#007792",
    orange: "#ae2000",
    yellow: "#985500",
    pink: "#ad0059",
    green: "#007700",
    red: "#b20037",
    grey: "#5e6a77",
  };

  function isHex(value) {
    return typeof value === "string" && /^#[0-9a-f]{6}$/i.test(value);
  }

  function hexToRgb(hex) {
    const n = parseInt(hex.slice(1), 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }

  function relativeLuminance(hex) {
    const [r, g, b] = hexToRgb(hex).map(v => {
      const s = v / 255;
      return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
    });
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  }

  function contrastRatio(a, b) {
    const la = relativeLuminance(a);
    const lb = relativeLuminance(b);
    return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
  }

  /* Black or white, whichever reads better on the given background. */
  function readableTextColor(hex) {
    return contrastRatio(hex, "#ffffff") >= contrastRatio(hex, "#000000") ? "#ffffff" : "#000000";
  }

  function clampRadius(value) {
    const n = Number(value);
    if (!Number.isFinite(n)) {
      return null;
    }
    return Math.min(MAX_RADIUS, Math.max(0, Math.round(n)));
  }

  function shadeLines(apiColor, hex) {
    const name = CSS_COLOR_NAME[apiColor];
    const text = readableTextColor(hex);
    return [
      `  --tab-group-${name}: ${hex} !important;`,
      `  --tab-group-${name}-hover: color-mix(in srgb, ${hex} 85%, black) !important;`,
      `  --tab-group-${name}-invert: color-mix(in srgb, ${hex} 55%, white) !important;`,
      `  --tab-group-${name}-text: ${text} !important;`,
      `  --tab-group-${name}-text-invert: ${text === "#ffffff" ? "#000000" : "#ffffff"} !important;`,
    ];
  }

  /* Nova's purple scales (toolkit design tokens, Nova block). Almost all of
   * Nova's purple (buttons, focus, icons, text tint, the toolbar gradient)
   * comes from these, so re-hueing them recolours the whole UI. */
  const NOVA_VIOLET = {
    "violet-0": "#f5ecff", "violet-10": "#eaddff", "violet-20": "#d4c1ff",
    "violet-30": "#b89cff", "violet-40": "#9871ff", "violet-50": "#764edd",
    "violet-60": "#5939a8", "violet-70": "#3e2976", "violet-80": "#271c48",
    "violet-90": "#161423",
    "violet-desaturated-0": "#f2f0f8", "violet-desaturated-10": "#e7e1f8",
    "violet-desaturated-20": "#d2c8ec", "violet-desaturated-30": "#b6aad9",
    "violet-desaturated-40": "#9687c0", "violet-desaturated-50": "#75669f",
    "violet-desaturated-60": "#584a7d", "violet-desaturated-70": "#3e315f",
    "violet-desaturated-80": "#281d44", "violet-desaturated-90": "#180e30",
  };

  // Accent choices. "nova" leaves Firefox's purple alone.
  const ACCENTS = {
    blue: { name: "Classic Firefox blue", hex: "#0061e0" },
    grey: { name: "Neutral grey", hex: "#6c6c79" },
    teal: { name: "Teal", hex: "#008ea4" },
    green: { name: "Green", hex: "#2a9d4a" },
    orange: { name: "Orange", hex: "#e25920" },
    red: { name: "Red", hex: "#d7264c" },
    nova: { name: "Don't change (classic blue with the full restore, Nova purple without)", hex: "#764edd" },
  };

  function hexToOklch(hex) {
    const lin = hexToRgb(hex).map(v => {
      const s = v / 255;
      return s <= 0.04045 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
    });
    const [r, g, b] = lin;
    const l = Math.cbrt(0.4122214708 * r + 0.5363015049 * g + 0.0514770448 * b);
    const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
    const s2 = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
    const L = 0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s2;
    const A = 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s2;
    const B = 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s2;
    const C = Math.sqrt(A * A + B * B);
    let h = (Math.atan2(B, A) * 180) / Math.PI;
    if (h < 0) {
      h += 360;
    }
    return { L, C, h };
  }

  /* Re-hue Nova's purple scales to the accent's hue, keeping their lightness
   * so contrast stays as Firefox designed it. A near-grey accent drops the
   * colour entirely. Returns [] for Nova's own purple. */
  function accentLines(accentHex) {
    if (!isHex(accentHex)) {
      return [];
    }
    const { C, h } = hexToOklch(accentHex);
    const neutral = C < 0.03;
    const hue = Math.round(h);
    const lines = [];
    for (const [token, hex] of Object.entries(NOVA_VIOLET)) {
      const value = neutral ? `oklch(from ${hex} l 0 h)` : `oklch(from ${hex} l c ${hue})`;
      lines.push(`  --color-${token}: ${value} !important;`);
    }
    // The selected tab's purple-to-orange gradient becomes a single colour.
    lines.push("  --tab-border-color-selected-trailing: var(--color-violet-30) !important;");
    return lines;
  }

  function resolveAccentHex(settings) {
    if (!settings.accent || settings.accent === "nova") {
      return null;
    }
    if (settings.accent === "custom") {
      return isHex(settings.accentCustom) ? settings.accentCustom.toLowerCase() : null;
    }
    return ACCENTS[settings.accent] ? ACCENTS[settings.accent].hex : null;
  }

  /* Old look: dark label with pale text in light mode, light label with dark
   * text in dark mode. */
  function classicShadeLines(apiColor) {
    const name = CSS_COLOR_NAME[apiColor];
    let base, hover, invert, text, textInvert;
    if (apiColor === "grey") {
      base = "light-dark(#5e6a77, #99a6b4)";
      hover = "light-dark(#4b5560, #b3bfcc)";
      invert = "light-dark(#f2f9ff, #5e6a77)";
      text = `light-dark(#f2f9ff, ${CLASSIC_DARK_TEXT})`;
      textInvert = "light-dark(#5e6a77, #f2f9ff)";
    } else {
      const [c0, c20, c30, c70, c80] = CLASSIC_SCALE[apiColor];
      base = `light-dark(${c70}, ${c20})`;
      hover = `light-dark(${c80}, ${c30})`;
      invert = `light-dark(${c0}, ${c70})`;
      text = `light-dark(${c0}, ${CLASSIC_DARK_TEXT})`;
      textInvert = `light-dark(${c70}, ${c0})`;
    }
    return [
      `  --tab-group-${name}: ${base} !important;`,
      `  --tab-group-${name}-hover: ${hover} !important;`,
      `  --tab-group-${name}-invert: ${invert} !important;`,
      `  --tab-group-${name}-text: ${text} !important;`,
      `  --tab-group-${name}-text-invert: ${textInvert} !important;`,
    ];
  }

  /* Split a selector list on top-level commas. */
  function splitSelectors(list) {
    const parts = [];
    let depth = 0;
    let cur = "";
    for (const ch of list) {
      if (ch === "(") {
        depth++;
      } else if (ch === ")") {
        depth--;
      }
      if (ch === "," && depth === 0) {
        parts.push(cur.trim());
        cur = "";
      } else {
        cur += ch;
      }
    }
    parts.push(cur.trim());
    return parts;
  }

  // Tokens that only change shape or spacing. These are restored even with
  // a third-party theme; colour tokens are left to the theme.
  const SHAPE_TOKEN = /radius|margin|padding|size|width|height|space|gap|font|duration|offset|thickness|weight|line-height|inset/;
  const DEFAULT_THEME = ":is([theme-in-app], :not([lwtheme]))";

  /* Pre-Nova design tokens, grouped by their original layer and selector.
   * Selectors for shadow hosts are dropped: userChrome.css can't reach them. */
  function classicTokenRules(tokens) {
    const byLayer = new Map();
    for (const block of tokens.blocks) {
      const roots = splitSelectors(block.selector).filter(sel => sel.startsWith(":root"));
      if (!roots.length) {
        continue;
      }
      const shape = block.decls.filter(([name]) => SHAPE_TOKEN.test(name));
      const colour = block.decls.filter(([name]) => !SHAPE_TOKEN.test(name));
      const rules = byLayer.get(block.layer) || [];
      const emit = (selectors, decls) => {
        if (!decls.length) {
          return;
        }
        let body = [
          `${selectors.join(", ")} {`,
          ...decls.map(([name, value]) => `  ${name}: ${value} !important;`),
          "}",
        ];
        for (const query of [...block.media].reverse()) {
          body = [`@media ${query} {`, ...body.map(l => `  ${l}`), "}"];
        }
        rules.push(...body);
      };
      emit(roots, shape);
      emit(
        roots.map(sel => (sel.includes("lwtheme") ? sel : sel + DEFAULT_THEME)),
        colour,
      );
      byLayer.set(block.layer, rules);
    }
    return byLayer;
  }

  /* Nova look that isn't a token with a classic value. */
  function classicStructureRules() {
    return [
      `:root${DEFAULT_THEME} {`,
      "  /* Flat toolbar instead of Nova's gradient. */",
      "  --toolbox-background-image: none !important;",
      "  /* Pre-Nova line between the toolbar and the page. */",
      "  --chrome-content-separator-color: var(--card-border-color) !important;",
      "}",
      ":root {",
      "  /* No purple-to-orange gradient border on the selected tab. */",
      "  --tab-border-color-accent: linear-gradient(transparent, transparent) !important;",
      "}",
    ];
  }

  /* The accent on top of classic tokens: re-hue Firefox's classic blue/cyan
   * accent family. Classic blue is already what the classic tokens give. */
  function classicAccentLines(settings) {
    const hex = resolveAccentHex(settings);
    if (!hex || settings.accent === "blue") {
      return [];
    }
    const { C, h } = hexToOklch(hex);
    const tint = origin => (C < 0.03 ? `oklch(from ${origin} l 0 h)` : `oklch(from ${origin} l c ${Math.round(h)})`);
    const pair = (light, dark) => `light-dark(${tint(`var(--color-${light})`)}, ${tint(`var(--color-${dark})`)})`;
    return [
      `  --color-accent-primary: ${pair("blue-60", "cyan-30")} !important;`,
      `  --color-accent-primary-hover: ${pair("blue-70", "cyan-20")} !important;`,
      `  --color-accent-primary-active: ${pair("blue-80", "cyan-10")} !important;`,
      `  --color-accent-primary-selected: ${pair("blue-60", "cyan-30")} !important;`,
    ];
  }

  function indent(rules) {
    return rules.map(l => (l ? `  ${l}` : l));
  }

  /* Returns the userChrome.css text, or "" when nothing differs from Firefox.
   * `tokens` and `rules` are the generated classic-tokens and classic-rules
   * data, needed for settings.classicTokens, classicUrlbar and
   * classicLayoutRules. */
  function buildUserChromeCss(settings, tokens, rules) {
    const lines = [];
    const extraRules = [];
    const useClassicTokens = Boolean(settings.classicTokens && tokens);
    const ruleGroups = [];
    if (rules && settings.classicUrlbar) {
      ruleGroups.push(["urlbar", "Classic address bar and its dropdown", rules.groups.urlbar]);
    }
    if (rules && settings.classicLayoutRules) {
      ruleGroups.push(["chrome", "Other classic layout rules (tabs, toolbars, panels)", rules.groups.chrome]);
    }
    const radius = settings.tabRadius === null || settings.tabRadius === undefined
      ? null
      : clampRadius(settings.tabRadius);

    if (radius !== null) {
      lines.push(`  --tab-border-radius: ${radius}px !important;`);
      if (settings.classicShapes) {
        // Nova turns buttons, search fields and menus into pills and large
        // rounded cards. Put Firefox's pre-Nova scale back, with buttons and
        // fields matching the tab roundness.
        lines.push(
          "  --border-radius-xsmall: 2px !important;",
          "  --border-radius-small: 4px !important;",
          "  --border-radius-medium: 8px !important;",
          `  --button-border-radius: ${radius}px !important;`,
          `  --toolbarbutton-border-radius: ${radius}px !important;`,
          `  --input-search-border-radius: ${radius}px !important;`,
          "  --panel-menuitem-border-radius: 4px !important;",
          "  --popup-border-radius: 8px !important;",
        );
      }
      // Nova makes group labels pills with one sharp corner. Match the tabs
      // instead, 2px tighter like pre-Nova Firefox so the hover ring fits.
      extraRules.push(
        "",
        "/* Tab group labels */",
        ".tab-group-label {",
        `  border-radius: ${Math.max(radius - 2, 0)}px !important;`,
        "}",
        "#tabbrowser-tabs[orient=\"vertical\"] .tab-group-label-hover-highlight {",
        `  border-radius: ${radius}px !important;`,
        "}",
      );
    }

    if (settings.classicGroupLabels) {
      // Nova makes group labels as tall and wide as a tab. Pre-Nova Firefox
      // used a smaller label: max(1.5em, tab height - 14px), centred.
      // Horizontal tabs only: Nova's vertical tab strip sizes its hover
      // highlight around the new label size.
      extraRules.push(
        "",
        "/* Classic tab group label size. Nova sizes labels from",
        " * --tab-group-label-size (a full tab height), so shrink that too. */",
        "#tabbrowser-tabs[orient=\"horizontal\"] {",
        "  --tab-group-label-size: var(--tab-group-label-height) !important;",
        "  --tab-group-label-container-size: var(--tab-group-label-height) !important;",
        "}",
        "#tabbrowser-tabs[orient=\"horizontal\"] .tab-group-label {",
        "  line-height: calc(var(--tab-group-label-height) - var(--tab-group-line-thickness)) !important;",
        "  min-height: var(--tab-group-label-height) !important;",
        "  min-width: var(--tab-group-label-height) !important;",
        "  padding-inline: var(--tab-group-label-padding) !important;",
        "}",
      );
    }

    const shades = settings.customShades || {};
    for (const apiColor of Object.keys(CSS_COLOR_NAME)) {
      if (isHex(shades[apiColor])) {
        lines.push(...shadeLines(apiColor, shades[apiColor].toLowerCase()));
      } else if (settings.classicShades) {
        lines.push(...classicShadeLines(apiColor));
      }
    }

    lines.push(...(useClassicTokens ? classicAccentLines(settings) : accentLines(resolveAccentHex(settings))));

    if (!lines.length && !extraRules.length && !useClassicTokens && !ruleGroups.length) {
      return "";
    }

    const custom = [...(lines.length ? [":root {", ...lines, "}"] : []), ...extraRules];
    const out = [
      "/* Generated by Firefox No Va.",
      " * Needs toolkit.legacyUserProfileCustomizations.stylesheets = true in about:config,",
      " * and this file saved as <profile folder>/chrome/userChrome.css.",
      " * Overrides Firefox's internal Nova tokens, which may change in future versions. */",
      "",
    ];

    if (!useClassicTokens && !ruleGroups.length) {
      out.push(...custom, "");
      return out.join("\n");
    }

    // Important declarations in earlier layers win, so the order here is
    // "your settings" > Nova fixes > classic rules > classic tokens, and
    // within the classic tokens it mirrors Firefox's own order
    // (brand > browser theme > foundation).
    const tokenLayers = useClassicTokens ? classicTokenRules(tokens) : new Map();
    const order = ["tokens-foundation-brand", "tokens-browser-theme", "tokens-foundation"]
      .filter(l => tokenLayers.has(l));
    for (const l of tokenLayers.keys()) {
      if (!order.includes(l)) {
        order.push(l);
      }
    }
    const layerNames = [
      "nv-custom",
      ...(useClassicTokens ? ["nv-structure"] : []),
      ...ruleGroups.map(([id]) => `nv-rules-${id}`),
      ...order.map(l => `nv-${l}`),
    ];
    const source = (tokens || rules).source;
    out.push(`/* Pre-Nova values from ${source}. */`, `@layer ${layerNames.join(", ")};`, "");
    if (custom.length) {
      out.push("@layer nv-custom {", ...indent(custom), "}", "");
    }
    for (const [id, title, css] of ruleGroups) {
      out.push(`/* ${title} */`, `@layer nv-rules-${id} {`, ...indent(css.split("\n")), "}", "");
    }
    if (!useClassicTokens) {
      return out.join("\n");
    }
    // High-contrast and forced-colours modes keep Firefox's own handling.
    out.push("@media not ((forced-colors) or (prefers-contrast)) {");
    out.push(...indent(["@layer nv-structure {", ...indent(classicStructureRules()), "}"]));
    for (const l of order) {
      out.push("", ...indent([`@layer nv-${l} {`, ...indent(tokenLayers.get(l)), "}"]));
    }
    out.push("}", "");
    return out.join("\n");
  }

  const api = {
    CSS_COLOR_NAME,
    MAX_RADIUS,
    CLASSIC_RADIUS,
    CLASSIC_PREVIEW_HEX,
    ACCENTS,
    hexToOklch,
    resolveAccentHex,
    isHex,
    readableTextColor,
    clampRadius,
    buildUserChromeCss,
  };

  if (typeof module !== "undefined" && module.exports) {
    module.exports = api;
  } else {
    root.NovaCss = api;
  }
})(typeof globalThis !== "undefined" ? globalThis : this);
