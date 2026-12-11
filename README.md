# Nova Tab Styler

A Firefox add-on for the Nova design that lets you:

- **Pick a colour palette for tab groups.** New groups are coloured from your palette automatically, and one click recolours every open group.
- **Change tab corner roundness and tab group shades.** The add-on builds a `userChrome.css` file for you to install, with a live preview.

## What an add-on can and can't do

| Feature | How it works | Why |
| --- | --- | --- |
| Tab group palettes | Directly, through the [`tabGroups` API](https://developer.mozilla.org/en-US/docs/Mozilla/Add-ons/WebExtensions/API/tabGroups) | Works on release Firefox 140+ |
| Palette colours | Limited to Firefox's 9 named colours (blue, cyan, grey, green, orange, pink, purple, red, yellow) | The API doesn't accept custom colours |
| Tab roundness | Generated `userChrome.css` that you install once by hand | No WebExtension or theme API controls corner radius. See [bug 2078334](https://bugzilla.mozilla.org/show_bug.cgi?id=2078334) |
| Custom group shades | Generated `userChrome.css` | Same reason as above |

The CSS overrides Nova's internal tokens (`--tab-border-radius`, `--toolbarbutton-border-radius` and `--tab-group-<colour>*` from `browser/themes/shared/tabbrowser/tab.tokens.css`). Mozilla doesn't treat these as a public API, so a Firefox update could rename them.

## Notes

- Groups re-created by session restore in the first 5 seconds after startup are left alone, so saved colours aren't repainted. A group you reopen later from the tab group menu does count as new and gets a palette colour.
- The add-on needs only the `tabGroups` and `storage` permissions and collects no data.

## Development

```sh
npm install
npm test        # unit tests for palette logic and CSS generation
npm run lint    # web-ext lint
npm start       # launch Firefox with the add-on loaded
npm run build   # zip for addons.mozilla.org
```

To try it without npm, open `about:debugging#/runtime/this-firefox`, click **Load Temporary Add-on…** and pick `manifest.json`.
