# runehunter.gg

A toy-sized Lumbridge you scroll through, with six creatures to catch, then the signs
hanging underneath it. GitHub Pages serves `docs/` as it is, so what is committed there
is what goes live. This folder is how those files are made.

| Path | What it is |
| --- | --- |
| `docs/index.html`, `docs/assets/hunt.css` | The page and its styles. Edit these directly. |
| `src/hunt.js` | Scroll, signs, the tray, throwing. Bundled to `docs/assets/hunt.js`. |
| `src/journey.js` | The walk as pure numbers: cameras, stops, the hunter's route, a throw. |
| `src/scene.js`, `world.js`, `cast.js`, `load.js` | The 3D half, bundled to `docs/assets/scene.js`. |
| `town/` | Grows the town: land, castle, village, plants, figures. `light.c` bakes the light. |
| `src/studio.js`, `pictures.mjs` | Photographs the town for the stills, portraits and trimmings. |
| `test/` | Checks for the walk, the wording and the page in a real browser. |

## Working on it

```sh
cd site
npm install
npm run town       # only after changing town/ (about three minutes; --draft for a quick look)
npm run build      # after changing src/
npm run pictures   # after either, so the stills match the 3D
npm test
node serve.mjs 8080
```

The town bake needs a C compiler. `pip install zopfli` makes the download a little
smaller and is optional; the pictures need Python with Pillow.

`?pictures` shows the version people get without WebGL, with data saver on, or when the
graphics driver is too slow. `?scene` forces the 3D town even on a software renderer.

## Rules the page keeps

- The layout of the town was measured from the real map. Every model is original, and
  nothing here comes from the game's files. No named OSRS characters, no game logos.
- The numbers in the field guide are checked against the plugin source by `npm test`.
- No analytics, no third-party requests. The Discord invite lives in `docs/discord/`.
- Works with a keyboard, with motion reduced, without WebGL and without JavaScript.
