# Thirsty Bear Studios

The studio's website at thirstybearstudios.com: the games, the news, and what is
coming next. It is also a launcher for the games, the shelf that Steam or the
Xbox app would give you, except it is yours and it is free.

The top of the home page is **Last of the Fallen**, which is coming to Steam on
PC on March 26, 2027. The home page shows its trailer
(`trailers/last-of-the-fallen.mp4`) and nothing on the site is
playable: the list in `games.js` is empty, so the Library and Dinorun tabs are
hidden until a game is added there. The old games and the demo were deleted on
2026-12-31; commit `43278f0` is the last one that has them.

Plain HTML, CSS and JavaScript. No build step, no dependencies, no image files.
Every piece of cover art on the site is drawn in code by `art.js`.

## News, coming soon, and the studio blurb

These live in `studio.js`, and you do not edit it by hand: open `editor.html`
in Chrome or Edge. It writes posts, imports text, Word files and pictures, and
saves `studio.js` back into this folder. See NEWS-EDITOR.md.

| File | What it holds |
| --- | --- |
| `studio.js` | The studio blurb, coming-soon games, and news posts. Written by the editor. |
| `newsmark.js` | Turns a post's text into a page. Shared by the site and the editor. |
| `editor.html`, `editor.js`, `editor.css` | The editor. |

## Opening it

Open `index.html` in a browser, or run the dev server and visit
<http://localhost:8123>. The hub is the front page of the whole site, so that
bare address is all anyone needs.

Hitting **Play** runs the game right there in the page, the way a launcher does.
A small pill floats at the top with **Exit game** and a session timer; it fades
out while you play and comes back when you move the mouse. `Shift+Esc` also
exits, and the arrow button on the pill opens the game in its own tab instead.

`Esc` on its own is left alone deliberately — both games use it for their own
menus.

## What it remembers

Time played, number of sessions, when you last played, and which games you have
pinned. All of it lives in your own browser (`localStorage`), on your own
device. There is no account and no server, so nothing is shared between people
or between browsers, and clearing browser data resets it.

## Adding a game

1. Put the game in its own folder here, so nothing it does can touch the other
   games.
2. Open `games.js` and add an entry to `GAMES`. Older entries are in the git
   history if you want one to copy.
3. Fill in the fields. The ones that matter:

| Field | What it is |
| --- | --- |
| `id` | A short name with dashes. Must be unique — it becomes the page address. |
| `title` | Shown everywhere. |
| `suffix` | Optional bit shown small and in the accent colour, like `.net`. |
| `tagline` | Five or six words. |
| `url` | Path to the game's HTML file, **relative to this folder**. |
| `accent` | The game's colour, used for buttons and highlights on its pages. |
| `accentDark` | A dark colour that stays readable *on top of* `accent`. |
| `short` | One or two sentences, for the home page banner and the cards. |
| `about` | An array of paragraphs for the detail page. |
| `genres`, `features` | Short words; they become the little pill labels. |
| `controls` | Pairs of `['key', 'what it does']`. |
| `stages` | Optional. Triples of `['number', 'name', 'description']`. |
| `stagesTitle` | Optional heading above that table — `The three worlds`, `The five stages`. Defaults to `Stages`. |
| `notes` | Optional. Honest caveats worth knowing before playing. |

4. Add cover art in `art.js`. Write a `yourGameScene(w, h, focal)` function
   alongside the two that are there, then add its `id` to `scene()`, `defs()`
   and `icon()`. `focal` is where the main subject sits across the frame — the
   wide banner passes `0.66` so the title text never covers it, the tall card
   passes `0.5`.

   If you would rather not draw a scene, the quickest shortcut is to make
   `defs()` return a gradient and have your scene return one full-size `<rect>`
   filled with it. The site works fine with a plain coloured card.

That is the whole job. Nothing else needs editing.

## Path gotcha

`url` is relative to this folder — the top of the site — so a game in its own
folder is `./folder/index.html`.

If the filename has spaces or punctuation in it, write it the way a URL wants
it: `./ufo-caveman/game%20load%20up!.html` — `%20` is a space.

## Publishing

See PUBLISHING.md for the full GitHub Pages and Cloudflare walkthrough.

