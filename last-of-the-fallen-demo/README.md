# Last of the Fallen: website demo

The **Play the demo** buttons on the home page open this folder. It is the full
game with two extra scripts that cut it down to the first dungeon:

| File | What it does |
| --- | --- |
| `js/demo.js` | After the Threshold and the Contest of Warriors, the road leads straight into the first dungeon, The Mossy Undercroft, not to Lanternrest. Every way out is closed, the title menu drops Map and Online Co-op, and stilling the boss shows an end-of-demo page with the Steam date. |
| `js/demo_store.js` | Keeps the demo's saves apart (every key is stored as `lotfdemo.<key>`). |

Everything else (`index.html`, `about.txt`, `img/`, the rest of `js/`) is a copy
of the game. To update the demo after changing the game, run this from the top
of the site:

```
node last-of-the-fallen-demo/build-demo.js "D:\Last of the Fallen\public"
```

It copies the game again and keeps the four demo files (the two scripts above,
`build-demo.js` and this README). It only copies the scripts the game's
`index.html` loads, so the Boss Studio and other tools stay out.

The buttons come from `"demo": "last-of-the-fallen-demo/"` on Last of the Fallen
in `studio.js`. Take that line out and the buttons go back to the trailer.
