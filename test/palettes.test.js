"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const {
  GROUP_COLORS,
  PRESET_PALETTES,
  getPaletteColors,
  pickColor,
  assignInOrder,
} = require("../src/shared/palettes.js");

test("every preset uses only colours Firefox accepts", () => {
  for (const palette of PRESET_PALETTES) {
    for (const color of palette.colors) {
      assert.ok(GROUP_COLORS.includes(color), `${palette.id} uses ${color}`);
    }
  }
});

test("custom palette drops unknown colours and falls back when empty", () => {
  assert.deepEqual(
    getPaletteColors({ paletteId: "custom", customColors: ["red", "magenta", "blue"] }),
    ["red", "blue"],
  );
  assert.deepEqual(
    getPaletteColors({ paletteId: "custom", customColors: [] }),
    PRESET_PALETTES[0].colors,
  );
});

test("unknown palette id falls back to the first preset", () => {
  assert.deepEqual(getPaletteColors({ paletteId: "nope" }), PRESET_PALETTES[0].colors);
});

test("pickColor walks the palette in order in an empty window", () => {
  const palette = ["red", "orange", "yellow"];
  assert.equal(pickColor(palette, []), "red");
  assert.equal(pickColor(palette, ["red"]), "orange");
  assert.equal(pickColor(palette, ["red", "orange"]), "yellow");
  assert.equal(pickColor(palette, ["red", "orange", "yellow"]), "red");
});

test("pickColor picks the least-used colour and ignores colours outside the palette", () => {
  const palette = ["red", "orange", "yellow"];
  assert.equal(pickColor(palette, ["red", "red", "orange", "blue", "blue"]), "yellow");
  assert.equal(pickColor(palette, ["yellow", "red"]), "orange");
});

test("assignInOrder cycles through the palette", () => {
  assert.deepEqual(assignInOrder(["a", "b"], 5), ["a", "b", "a", "b", "a"]);
  assert.deepEqual(assignInOrder(["a"], 0), []);
});

test("the default palette is Firefox's own pre-Nova colour order", () => {
  const { DEFAULT_SETTINGS } = require("../src/shared/palettes.js");
  assert.equal(DEFAULT_SETTINGS.paletteId, "classic");
  assert.deepEqual(getPaletteColors(DEFAULT_SETTINGS), [
    "blue", "purple", "cyan", "orange", "yellow", "pink", "green", "grey", "red",
  ]);
});
