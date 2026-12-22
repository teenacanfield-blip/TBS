# demos/

The Demos tab and its works-in-progress were taken off the site on 2026-12-22.
They are still in git history if any of them is ever wanted back.

What is left in here are two full games that happen to live in this folder.
Both are on the main shelf, listed in `GAMES` in `games.js` with an explicit
`url`, so moving them would mean changing that `url` too.

| Game | Folder |
| --- | --- |
| Big Swing Bonanza | `big-swing-bonanza` |
| 2B or Not 2B | `2b-or-not-2b` |

## Big Swing Bonanza needs the internet

It loads `three.js` from `cdnjs.cloudflare.com` when it starts (the Lilita One
font from Google Fonts is optional; it falls back to a system font). On wifi
that blocks CDNs, as some school and guest networks do, it opens to a blank
screen.

Its data is split so it can be edited without touching the engine: `roster.js`
is the players, `maps.js` is the 25 courses as lists of segments, and
`shop.js` is every price, reward and item. The shop's save lives in the
browser's localStorage under `bigswing.save.v1`, so tokens, cards and gear are
per browser, not per account. The M key or the speaker button mutes it, and
`?mute` on the URL starts it muted.

## 2B or Not 2B does not

It carries its own renderer in `gfx.js` (plain WebGL, one shader) because a
game set in a classroom is the last one that should go blank on a school
network. Nothing in that folder is fetched: the sound is synthesised, the level
is code, and there are no images.
