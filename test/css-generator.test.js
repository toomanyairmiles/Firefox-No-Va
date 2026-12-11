"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const { buildUserChromeCss, clampRadius, readableTextColor } = require("../src/shared/css-generator.js");

test("returns an empty string when nothing is customised", () => {
  assert.equal(buildUserChromeCss({ tabRadius: null, customShades: {} }), "");
});

test("sets the tab radius, and toolbar buttons only when asked", () => {
  const tabsOnly = buildUserChromeCss({ tabRadius: 0, customShades: {} });
  assert.match(tabsOnly, /--tab-border-radius: 0px !important;/);
  assert.doesNotMatch(tabsOnly, /--toolbarbutton-border-radius/);

  const both = buildUserChromeCss({ tabRadius: 12, roundOtherButtons: true, customShades: {} });
  assert.match(both, /--tab-border-radius: 12px !important;/);
  assert.match(both, /--toolbarbutton-border-radius: 12px !important;/);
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
