# Firefox No Va

A Firefox add-on that brings back the look of Firefox before the Nova redesign. Out of the box every setting aims at the classic look.

- **Tab group colours.** New groups are coloured in Firefox's classic order automatically, or from another palette (Rainbow, Warm, Cool, High contrast, Calm or your own). One click recolours every open group.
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

Mozilla doesn't treat these as a public API, so a Firefox update could rename them.

## Notes

- Groups re-created by session restore in the first 5 seconds after startup are left alone, so saved colours aren't repainted. A group you reopen later from the tab group menu does count as new and gets a palette colour.
- The add-on needs only the `tabGroups` and `storage` permissions and collects no data.
- The icon is original artwork.

## Development

```sh
npm install
npm test        # unit tests for palette logic and CSS generation
npm run lint    # web-ext lint
npm start       # launch Firefox with the add-on loaded
npm run build   # zip for addons.mozilla.org
```

To try it without npm, open `about:debugging#/runtime/this-firefox`, click **Load Temporary Add-on…** and pick `manifest.json`.
