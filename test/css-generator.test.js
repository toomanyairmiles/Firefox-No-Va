"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const { buildUserChromeCss, clampRadius, readableTextColor, hexToOklch } = require("../src/shared/css-generator.js");

const { DEFAULT_SETTINGS } = require("../src/shared/palettes.js");

test("returns an empty string when nothing is customised", () => {
  assert.equal(buildUserChromeCss({ tabRadius: null, customShades: {}, accent: "nova" }), "");
});

test("sets the tab radius, and pill shapes only when asked", () => {
  const tabsOnly = buildUserChromeCss({ tabRadius: 0, customShades: {} });
  assert.match(tabsOnly, /--tab-border-radius: 0px !important;/);
  assert.doesNotMatch(tabsOnly, /--toolbarbutton-border-radius/);
  assert.doesNotMatch(tabsOnly, /--button-border-radius/);

  const both = buildUserChromeCss({ tabRadius: 12, classicShapes: true, customShades: {} });
  assert.match(both, /--tab-border-radius: 12px !important;/);
  assert.match(both, /--toolbarbutton-border-radius: 12px !important;/);
  assert.match(both, /--button-border-radius: 12px !important;/);
  assert.match(both, /--input-search-border-radius: 12px !important;/);
  assert.match(both, /--border-radius-small: 4px !important;/);
});

test("tab group labels follow the radius, 2px tighter, never negative", () => {
  assert.match(
    buildUserChromeCss({ tabRadius: 4, customShades: {} }),
    /\.tab-group-label \{\n  border-radius: 2px !important;/,
  );
  assert.match(
    buildUserChromeCss({ tabRadius: 0, customShades: {} }),
    /\.tab-group-label \{\n  border-radius: 0px !important;/,
  );
  assert.doesNotMatch(buildUserChromeCss({ tabRadius: null, classicShades: true, customShades: {} }), /tab-group-label \{/);
});

test("defaults produce the classic look", () => {
  const css = buildUserChromeCss(DEFAULT_SETTINGS);
  assert.match(css, /--tab-border-radius: 4px !important;/);
  assert.match(css, /--button-border-radius: 4px !important;/);
  assert.match(css, /--tab-group-blue: light-dark\(oklch\(48% 0\.2 260\), oklch\(83% 0\.17 260\)\) !important;/);
  assert.match(css, /--color-violet-50: oklch\(from #764edd l c \d+\) !important;/);
});

test("custom shades win over classic shades", () => {
  const css = buildUserChromeCss({ tabRadius: null, classicShades: true, customShades: { red: "#123456" } });
  assert.match(css, /--tab-group-red: #123456 !important;/);
  assert.doesNotMatch(css, /--tab-group-red: light-dark/);
  assert.match(css, /--tab-group-gray: light-dark\(#5e6a77, #99a6b4\) !important;/);
});

test("accent: Nova leaves purple alone, grey removes colour, custom must be hex", () => {
  assert.doesNotMatch(buildUserChromeCss({ tabRadius: 4, accent: "nova", customShades: {} }), /--color-violet/);
  assert.match(buildUserChromeCss({ tabRadius: null, accent: "grey", customShades: {} }), /--color-violet-50: oklch\(from #764edd l 0 h\)/);
  assert.equal(buildUserChromeCss({ tabRadius: null, accent: "custom", accentCustom: "red; }", customShades: {} }), "");
  assert.match(
    buildUserChromeCss({ tabRadius: null, accent: "custom", accentCustom: "#00FF00", customShades: {} }),
    /--color-violet-50: oklch\(from #764edd l c 142\)/,
  );
});

test("clamps the radius to 0..24 and rejects junk", () => {
  assert.equal(clampRadius(-5), 0);
  assert.equal(clampRadius(99), 24);
  assert.equal(clampRadius(7.6), 8);
  assert.equal(clampRadius("abc"), null);
});

test("maps grey to Firefox's gray token and writes all five shade tokens", () => {
  const css = buildUserChromeCss({ tabRadius: null, customShades: { grey: "#112233" } });
  for (const suffix of ["", "-hover", "-invert", "-text", "-text-invert"]) {
    assert.match(css, new RegExp(`--tab-group-gray${suffix}: `));
  }
  assert.doesNotMatch(css, /--tab-group-grey/);
});

test("ignores shades that aren't 6-digit hex, so nothing can be injected", () => {
  const css = buildUserChromeCss({
    tabRadius: null,
    customShades: { red: "red; } * { display: none", blue: "#ABCDEF" },
  });
  assert.doesNotMatch(css, /display: none/);
  assert.match(css, /--tab-group-blue: #abcdef !important;/);
});

test("picks readable text colours", () => {
  assert.equal(readableTextColor("#000000"), "#ffffff");
  assert.equal(readableTextColor("#ffff00"), "#000000");
});

test("hexToOklch matches known values", () => {
  const { L, C, h } = hexToOklch("#ffffff");
  assert.ok(Math.abs(L - 1) < 0.001 && C < 0.001);
  const blue = hexToOklch("#0000ff");
  assert.ok(Math.abs(blue.h - 264) < 1, `hue ${blue.h}`);
});

test("classic group label size is restored for horizontal tabs only", () => {
  const css = buildUserChromeCss({ tabRadius: null, classicGroupLabels: true, customShades: {} });
  assert.match(css, /#tabbrowser-tabs\[orient="horizontal"\] \.tab-group-label \{/);
  assert.match(css, /min-height: var\(--tab-group-label-height\) !important;/);
  assert.match(css, /--tab-group-label-size: var\(--tab-group-label-height\) !important;/);
  assert.doesNotMatch(css, /:root \{/);
  assert.doesNotMatch(buildUserChromeCss({ tabRadius: 4, classicGroupLabels: false, customShades: {} }), /label-height/);
});

const tokens = require("../src/shared/classic-tokens.js");

test("classic tokens: layered so your settings beat the restored tokens", () => {
  const css = buildUserChromeCss({ ...DEFAULT_SETTINGS, classicTokens: true }, tokens);
  const order = css.match(/^@layer ([^{;]+);$/m)[1].split(", ");
  assert.equal(order[0], "nv-custom");
  assert.equal(order[1], "nv-structure");
  assert.ok(order.indexOf("nv-tokens-browser-theme") < order.indexOf("nv-tokens-foundation"));
  // Everything is inside a layer: unlayered !important would lose to layered.
  assert.doesNotMatch(css.replace(/\/\*[\s\S]*?\*\//g, ""), /^:root/m);
});

test("classic tokens: colours only for built-in themes, never for shadow hosts", () => {
  const css = buildUserChromeCss({ tabRadius: null, classicTokens: true, customShades: {} }, tokens);
  assert.doesNotMatch(css, /:host/);
  assert.match(css, /@media not \(\(forced-colors\) or \(prefers-contrast\)\)/);
  const at = css.indexOf("--color-accent-primary: ");
  assert.ok(at > 0, "accent token restored");
  const before = css.slice(0, at);
  const selector = before.slice(before.lastIndexOf("\n", before.lastIndexOf("{")) + 1, before.lastIndexOf("{"));
  assert.match(selector, /:is\(\[theme-in-app\], :not\(\[lwtheme\]\)\)/);
  assert.match(css, /--toolbox-background-image: none !important;/);
});

test("classic tokens: blue accent adds nothing, other accents re-hue the classic accent", () => {
  const blue = buildUserChromeCss({ tabRadius: null, classicTokens: true, accent: "blue", customShades: {} }, tokens);
  assert.doesNotMatch(blue, /oklch\(from #764edd/);
  assert.doesNotMatch(blue, /nv-custom \{/);
  const grey = buildUserChromeCss({ tabRadius: null, classicTokens: true, accent: "grey", customShades: {} }, tokens);
  assert.match(grey, /--color-accent-primary: light-dark\(oklch\(from var\(--color-blue-60\) l 0 h\)/);
});

test("generated token data covers the main things Nova changed", () => {
  const names = new Set(tokens.blocks.flatMap(b => b.decls.map(d => d[0])));
  for (const t of ["--button-border-radius", "--color-accent-primary", "--tab-margin-block", "--toolbar-background-color"]) {
    assert.ok(names.has(t), t);
  }
});

const rules = require("../src/shared/classic-rules.js");

test("classic rules: address bar and layout groups, each switchable, layered below your settings", () => {
  const css = buildUserChromeCss({ ...DEFAULT_SETTINGS, classicTokens: true, classicUrlbar: true, classicLayoutRules: true }, tokens, rules);
  const order = css.match(/^@layer ([^{;]+);$/m)[1].split(", ");
  assert.deepEqual(order.slice(0, 4), ["nv-custom", "nv-structure", "nv-rules-urlbar", "nv-rules-chrome"]);
  assert.match(css, /view-proton\.css \(whole sheet\)/);
  assert.doesNotMatch(css, /-moz-pref\("browser\.nova\.enabled"\)/);

  const noUrlbar = buildUserChromeCss({ ...DEFAULT_SETTINGS, classicTokens: false, classicUrlbar: false, classicLayoutRules: true }, tokens, rules);
  assert.doesNotMatch(noUrlbar, /nv-rules-urlbar/);
  assert.match(noUrlbar, /@layer nv-rules-chrome \{/);
});

test("classic rules: every declaration is important and none are Nova-only", () => {
  for (const css of Object.values(rules.groups)) {
    for (const line of css.split("\n")) {
      if (/^\s*[\w-]+\s*:.*;$/.test(line) && !/^\s*&?[:\w-]*\s*\{/.test(line)) {
        assert.match(line, /!important;$/, line);
      }
    }
    assert.doesNotMatch(css, /@keyframes|@property/);
  }
});
