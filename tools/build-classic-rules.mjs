#!/usr/bin/env node
/* Extracts Firefox's pre-Nova (Proton) layout rules from Firefox source and
 * writes src/shared/classic-rules.js.
 *
 * Firefox's stylesheets keep Proton styling in blocks guarded by
 * `@media not -moz-pref("browser.nova.enabled")`, and the address bar
 * dropdown keeps it in a whole separate sheet (view-proton.css) that is only
 * imported when Nova is off. This copies those rules, with their selectors,
 * and marks every declaration !important so a user stylesheet can apply them
 * over Nova's.
 *
 * Usage: node tools/build-classic-rules.mjs [git-ref]   (default: main) */

import { writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const REF = process.argv[2] || "main";
const BASE = `https://raw.githubusercontent.com/mozilla-firefox/firefox/${REF}/`;

// Grouped so the options page can switch each group on or off.
// Platform sheets (browser/themes/osx|windows|linux) are left out: they only
// load on their own platform, but userChrome.css applies everywhere.
const GROUPS = {
  urlbar: [
    "browser/themes/shared/urlbar/variables.css",
    "browser/themes/shared/urlbar.css",
    "browser/themes/shared/urlbar/view.css",
    "browser/themes/shared/urlbar/dynamic-results.css",
  ],
  chrome: [
    "browser/themes/shared/browser-shared.css",
    "browser/themes/shared/browser-colors.css",
    "browser/themes/shared/tabbrowser/tabs.css",
    "browser/themes/shared/toolbarbutton-icons.css",
    "browser/themes/shared/customizableui/panelUI-shared.css",
    "browser/themes/shared/controlcenter/panel.css",
    "toolkit/themes/shared/design-system/src/toolbar.css",
    "toolkit/themes/shared/design-system/src/panel.css",
  ],
};

const NOVA = String.raw`-moz-pref\(\s*"browser\.nova\.enabled"\s*\)`;
const NOT_NOVA = new RegExp(String.raw`^\(?\s*not\s+${NOVA}\s*\)?$`);
const NOT_NOVA_AND = new RegExp(String.raw`^\(\s*not\s+${NOVA}\s*\)\s+and\s+`);
const HAS_NOVA = new RegExp(NOVA);

/* ---- A small CSS parser that keeps nesting ---------------------------- */

function stripComments(css) {
  let out = "";
  for (let i = 0; i < css.length; i++) {
    const ch = css[i];
    if (ch === "/" && css[i + 1] === "*") {
      const end = css.indexOf("*/", i + 2);
      i = end === -1 ? css.length : end + 1;
      continue;
    }
    if (ch === '"' || ch === "'") {
      let j = i + 1;
      while (j < css.length && css[j] !== ch) {
        j += css[j] === "\\" ? 2 : 1;
      }
      out += css.slice(i, j + 1);
      i = j;
      continue;
    }
    out += ch;
  }
  return out;
}

/* Returns a list of nodes: { type: "decl", text } | { type: "block",
 * prelude, children } | { type: "statement", text } (e.g. @import). */
function parse(css) {
  css = stripComments(css);
  let i = 0;
  function readBlock() {
    const nodes = [];
    let buf = "";
    let parens = 0;
    while (i < css.length) {
      const ch = css[i++];
      if (ch === '"' || ch === "'") {
        let j = i;
        while (j < css.length && css[j] !== ch) {
          j += css[j] === "\\" ? 2 : 1;
        }
        buf += ch + css.slice(i, j + 1);
        i = j + 1;
      } else if (ch === "(") {
        parens++;
        buf += ch;
      } else if (ch === ")") {
        parens--;
        buf += ch;
      } else if (ch === "{" && parens === 0) {
        const prelude = buf.trim().replace(/\s+/g, " ");
        buf = "";
        nodes.push({ type: "block", prelude, children: readBlock() });
      } else if (ch === "}" && parens === 0) {
        pushText(nodes, buf);
        return nodes;
      } else if (ch === ";" && parens === 0) {
        pushText(nodes, buf);
        buf = "";
      } else {
        buf += ch;
      }
    }
    pushText(nodes, buf);
    return nodes;
  }
  return readBlock();
}

function pushText(nodes, text) {
  text = text.trim().replace(/\s+/g, " ");
  if (!text) {
    return;
  }
  nodes.push(text.startsWith("@") ? { type: "statement", text } : { type: "decl", text });
}

/* ---- Picking out the Proton rules -------------------------------------- */

function important(decl) {
  return /!\s*important$/i.test(decl) ? decl : `${decl} !important`;
}

/* Every declaration of a subtree, made !important. Nova-only blocks inside
 * are dropped; Proton-only ones are unwrapped. */
function markImportant(nodes) {
  const out = [];
  for (const node of nodes) {
    if (node.type === "decl") {
      out.push({ ...node, text: important(node.text) });
    } else if (node.type === "block") {
      const media = mediaQuery(node.prelude);
      if (media !== null && HAS_NOVA.test(media)) {
        const rest = protonCondition(media);
        if (rest === null) {
          continue; // Nova-only
        }
        const children = markImportant(node.children);
        out.push(...(rest === "" ? children : [{ ...node, prelude: `@media ${rest}`, children }]));
      } else if (node.prelude.startsWith("@layer")) {
        out.push(...markImportant(node.children)); // author layers mean nothing here
      } else if (/^@(keyframes|property|font-face)/.test(node.prelude)) {
        continue; // Firefox already defines these, and !important is invalid in them
      } else {
        out.push({ ...node, children: markImportant(node.children) });
      }
    }
  }
  return out;
}

function mediaQuery(prelude) {
  return prelude.startsWith("@media") ? prelude.slice(6).trim() : null;
}

/* For a media query mentioning the Nova pref: "" if it is plain "not Nova",
 * the other conditions if it is "(not Nova) and X", or null if it applies
 * only with Nova (or is too tangled to rewrite safely). */
function protonCondition(query) {
  if (NOT_NOVA.test(query)) {
    return "";
  }
  if (NOT_NOVA_AND.test(query)) {
    const rest = query.replace(NOT_NOVA_AND, "");
    return HAS_NOVA.test(rest) ? null : rest;
  }
  return null;
}

/* Walk a sheet; keep only Proton-only blocks, wrapped in their ancestors. */
function extractProton(nodes) {
  const out = [];
  for (const node of nodes) {
    if (node.type !== "block") {
      continue;
    }
    const media = mediaQuery(node.prelude);
    if (media !== null && HAS_NOVA.test(media)) {
      const rest = protonCondition(media);
      if (rest === null) {
        continue;
      }
      const children = markImportant(node.children);
      out.push(...(rest === "" ? children : [{ ...node, prelude: `@media ${rest}`, children }]));
    } else if (node.prelude.startsWith("@layer")) {
      out.push(...extractProton(node.children));
    } else if (node.prelude.startsWith("@property") || node.prelude.startsWith("@keyframes")) {
      continue; // already defined by Firefox
    } else {
      const children = extractProton(node.children);
      if (children.length) {
        out.push({ ...node, children });
      }
    }
  }
  return out;
}

function serialize(nodes, depth = 0) {
  const pad = "  ".repeat(depth);
  const lines = [];
  for (const node of nodes) {
    if (node.type === "decl") {
      lines.push(`${pad}${node.text};`);
    } else if (node.type === "block") {
      lines.push(`${pad}${node.prelude} {`, ...serialize(node.children, depth + 1), `${pad}}`);
    }
  }
  return lines;
}

async function fetchText(path) {
  const res = await fetch(BASE + path);
  if (!res.ok) {
    throw new Error(`${path}: HTTP ${res.status}`);
  }
  return res.text();
}

function chromeUrlToPath(url) {
  const m = /^chrome:\/\/browser\/skin\/(.+)$/.exec(url);
  return m ? `browser/themes/shared/${m[1]}` : null;
}

async function buildFile(path) {
  const nodes = parse(await fetchText(path));
  const parts = [];
  // Whole sheets imported only without Nova (the address bar dropdown).
  for (const node of nodes) {
    if (node.type !== "statement" || !node.text.startsWith("@import")) {
      continue;
    }
    const m = /^@import url\("([^"]+)"\)\s*(.*)$/.exec(node.text);
    if (!m || protonCondition(m[2].trim()) !== "") {
      continue;
    }
    const importPath = chromeUrlToPath(m[1]);
    if (!importPath) {
      continue;
    }
    const imported = parse(await fetchText(importPath));
    parts.push(`/* ${importPath} (whole sheet) */`, ...serialize(markImportant(imported.filter(n => n.type === "block"))));
  }
  const proton = extractProton(nodes);
  if (proton.length) {
    parts.push(`/* ${path} */`, ...serialize(proton));
  }
  return parts;
}

async function main() {
  const groups = {};
  for (const [group, files] of Object.entries(GROUPS)) {
    const lines = [];
    for (const file of files) {
      lines.push(...(await buildFile(file)));
    }
    groups[group] = lines.join("\n");
    console.log(`${group}: ${lines.length} lines`);
  }
  const data = { source: `mozilla-firefox/firefox@${REF}`, files: GROUPS, groups };
  const out = join(dirname(fileURLToPath(import.meta.url)), "../src/shared/classic-rules.js");
  writeFileSync(
    out,
    `/* GENERATED by tools/build-classic-rules.mjs from ${data.source}. Do not edit by hand.
 * Contains material from Firefox, licensed under the Mozilla Public License 2.0.
 * Firefox's pre-Nova (Proton) layout rules, marked !important. */
(function (root) {
  "use strict";
  const data = ${JSON.stringify(data, null, 2)};
  if (typeof module !== "undefined" && module.exports) {
    module.exports = data;
  } else {
    root.NovaClassicRules = data;
  }
})(typeof globalThis !== "undefined" ? globalThis : this);
`,
  );
}

main().catch(e => {
  console.error(e);
  process.exit(1);
});
