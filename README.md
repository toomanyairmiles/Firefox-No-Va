# Moz No Va

_Fixing the Nova disaster so you can work again._

Moz No Va is an unofficial add-on for Firefox. It isn't made or endorsed by Mozilla.

A Firefox add-on that brings back the look of Firefox before the Nova redesign. Out of the box every setting aims at the classic look.

- **Tab group colours.** New groups are coloured in Firefox's classic order automatically, or from another palette (Rainbow, Warm, Cool, High contrast, Calm or your own). One click recolours every open group.
- **Full classic restore.** Every Firefox design token that Nova changed (about 270: colours, sizes, spacing, corner radii) is set back to its pre-Nova value, plus the flat toolbar background and the plain selected tab. Colours are only restored with Firefox's built-in themes, so an installed theme keeps its own.
- **Classic address bar and layout.** Firefox's own pre-Nova rules for the address bar, its suggestions dropdown (the whole classic dropdown stylesheet), tabs, toolbars and menus, copied from Firefox's source.
- **Classic shapes.** 4px tab corners (Firefox's pre-Nova value), tab group labels at their old smaller size with matching corners instead of pills, and squared-off buttons, search fields and menus.
- **Classic colours.** Pre-Nova tab group shades, and an accent colour of your choice (classic Firefox blue by default) in place of Nova's purple.

## What an add-on can and can't do

| Feature | How it works | Why |
| --- | --- | --- |
| Tab group palettes | Directly, through the [`tabGroups` API](https://developer.mozilla.org/en-US/docs/Mozilla/Add-ons/WebExtensions/API/tabGroups) | Works on release Firefox 140+ |
| Palette colours | Limited to Firefox's 9 named colours (blue, cyan, grey, green, orange, pink, purple, red, yellow) | The API doesn't accept custom colours |
| Roundness, pill shapes | Generated `userChrome.css` that you install once by hand | No WebExtension or theme API controls corner radius. See [bug 2078334](https://bugzilla.mozilla.org/show_bug.cgi?id=2078334) |
| Group shades, accent colour | Generated `userChrome.css` | Themes can't set the accent colour in Nova, and the API has no shades |

The CSS overrides Nova's internal design tokens, checked against `mozilla-firefox/firefox`:

- `--tab-border-radius`, `--toolbarbutton-border-radius`, `--button-border-radius`, `--input-search-border-radius`, `--panel-menuitem-border-radius`, `--popup-border-radius` and `--border-radius-xsmall/small/medium`, plus the `.tab-group-label` radius.
- `--tab-group-<colour>{,-hover,-invert,-text,-text-invert}`. Classic shades use the literal pre-Nova values from Firefox 150's `tokens-shared.css`, because Nova redefines the `--color-*` palette.
- `--color-violet-*` and `--color-violet-desaturated-*`, re-hued with CSS relative colours so the accent keeps Nova's contrast.

- With the full restore on, every pre-Nova token value from Firefox's generated `*.tokens.css` sheets, extracted by `tools/build-classic-tokens.mjs` into `src/shared/classic-tokens.js`. Regenerate it after a Firefox update with `npm run update-tokens -- <git ref>`.

The generated CSS uses cascade layers so that your own settings win over the restored tokens, and it leaves high-contrast and forced-colours modes alone.

Mozilla doesn't treat these as a public API, so a Firefox update could rename them.

### What can't be restored

- `browser.nova.enabled` is locked to `true` in current Firefox, so Nova can't simply be switched off.
- The classic rules are copied from Firefox's `@media not -moz-pref("browser.nova.enabled")` blocks and from `urlbar/view-proton.css` by `tools/build-classic-rules.mjs`. Where Nova sets a property that the classic rules never touched, Nova's value stays, so the address bar dropdown and menus are close to the old look but not identical.
- Platform-specific sheets (macOS, Windows, Linux) aren't copied, because userChrome.css would apply them on every platform. The sidebar isn't covered yet.
- About 30 tokens exist only in Nova (for example its toolbar gradient and violet-grey palette). They have no classic value, so they're neutralised where they show rather than restored.
- Built-in pages such as Settings and about:addons use components that userChrome.css can't reach.

## Notes

- Groups re-created by session restore in the first 5 seconds after startup are left alone, so saved colours aren't repainted. A group you reopen later from the tab group menu does count as new and gets a palette colour.
- The add-on needs only the `tabGroups` and `storage` permissions and collects no data.
- The icon ("rewind to start" on orange) is original artwork.

## Issues

Found a problem or have an idea? [Open an issue](https://github.com/toomanyairmiles/Firefox-No-Va/issues).

## Credits

Made by Claude and Toomanyairmiles.

## Licence

[Mozilla Public License 2.0](LICENSE). The classic tokens and rules in `src/shared/classic-tokens.js` and `src/shared/classic-rules.js` are extracted from Firefox's source code, which is also MPL-2.0.

## Development

```sh
npm install
npm test        # unit tests for palette logic and CSS generation
npm run lint    # web-ext lint
npm start       # launch Firefox with the add-on loaded
npm run build   # zip for addons.mozilla.org
```

To try it without npm, open `about:debugging#/runtime/this-firefox`, click **Load Temporary Add-on…** and pick `manifest.json`.
