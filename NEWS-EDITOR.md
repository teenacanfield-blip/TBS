# The site editor

`editor.html` is where you write news, list the games you are still making, and
change what the home page says about the studio. It writes one file,
`studio.js`, and the site reads everything from there.

No coding, no accounts, no server. It runs in your browser and saves to the
website folder on your computer.

---

## Opening it

Open `editor.html` from the website folder in **Chrome or Edge**. Double-clicking
the file works, and so does `thirstybearstudios.com/editor.html`.

The first time, press **Connect folder** and pick the website folder (the one
with `index.html` and `games.js` in it). The browser asks if the page may edit
files there; say yes. Next time it is one click on **Reconnect**.

Other browsers can still use the editor, but they cannot write into a folder.
There, use **Download** and put the downloaded `studio.js` into the website
folder yourself.

The editor is not linked from the site and search engines are told to skip it.
Anyone who finds it can only change their own copy in their own browser. It
cannot touch the live site.

## What you can edit

| Tab | What it changes |
| --- | --- |
| **News** | Posts on the News tab, the three newest on the home page, and the News box on each game's page. |
| **Coming soon** | The cards under **Coming next** on the home page. |

A coming-soon game can also have a trailer. Put the video in `trailers/` and
add `"trailer": "trailers/name.mp4"` (and a `"poster"` picture) to that game in
`studio.js`; the editor keeps those lines when it saves. If that game is the
featured one on the **Studio** tab, its trailer fills the big spot at the top of
the home page.
| **Studio** | The studio's name, motto and blurb, and which game gets the “New from…” label. |

A post marked **Draft** is saved but stays off the site until you untick it.

## Importing

Drop files anywhere on the editor, or press **Import…**

| You drop | What happens |
| --- | --- |
| A `.txt`, `.md`, `.html` or Word `.docx` file | Becomes a new draft post. The first line or heading is the title. If you have an empty post open, it fills that one instead. |
| Several text files at once | One draft post each. |
| A picture (`.png`, `.jpg`, `.gif`, `.webp`) | Becomes the open post's cover, or goes into its text if it already has one. On a coming-soon game, it becomes the card picture. |
| A saved `studio.js` | Replaces everything in the editor, after asking. |

Inside a post, **+ Text file** and **+ Picture** put a file in at the cursor.

**Pasting** from Word, Google Docs or a web page keeps the headings, lists,
bold, italic and links. Pasting a picture (say, a screenshot) adds it.

Pictures are shrunk to at most 1600 pixels on their longest side. With a folder
connected, each one is saved as its own file in `news-images/`. Without one,
pictures are stored inside `studio.js`, which works but makes the file bigger,
so connect the folder if you use a lot of them.

## Formatting

The toolbar does this for you, but these are the marks it uses:

```
## A heading
### A smaller heading
**bold**   *italic*   [a link](https://example.com)
- a list item
1. a numbered item
> a quote
---              (a divider line)
![caption](news-images/picture.jpg)
```

A blank line starts a new paragraph. HTML typed into a post is shown as text,
never run.

## Saving and publishing

Your work is kept in the browser as you type, so closing the tab loses nothing.
The top bar says whether the website folder is up to date.

**Save to site** (or `Ctrl+S`) writes `studio.js` into the website folder and
bumps the version number in `index.html` so visitors' browsers fetch the new
copy. That is everything on your computer. To put it online, run these in the
website folder:

```bash
git add -A
```

```bash
git commit -m "News update"
```

```bash
git push
```

The live site updates about a minute later.

**Preview site** opens the real site showing your unsaved changes. Only you see
that, in that browser.

## If something goes wrong

**“That is not the website folder.”** You picked a folder without `index.html`
and `games.js` at the top. Pick the one above it, or the right one.

**The live site still shows old news after a push.** The version number did not
change, so browsers are using a cached copy. Save once more from the editor with
the folder connected (that bumps it), or run `bump-version.ps1`, then push again.

**The editor shows changes you did not expect.** It keeps unsaved work from last
time and says so in a banner at the top. **Throw them away** goes back to what
`studio.js` says now.
