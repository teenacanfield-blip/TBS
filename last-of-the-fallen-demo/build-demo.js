// Rebuilds this demo folder from the full game, keeping the demo's own files.
//   node last-of-the-fallen-demo/build-demo.js "D:\Last of the Fallen\public"
// Copies the game's index.html, about.txt, img/ and only the scripts index.html loads, then adds the demo's two
// scripts (js/demo_store.js right after core.js, js/demo.js last) and the site's touch controls.
'use strict';
const fs = require('fs'), path = require('path');
const src = process.argv[2], out = __dirname;
if (!src || !fs.existsSync(path.join(src, 'index.html'))) { console.error('Give the game\'s public folder, the one with index.html in it.'); process.exit(1); }
const KEEP = ['build-demo.js', 'README.md', 'js/demo_store.js', 'js/demo.js'], kept = KEEP.map(f => [f, fs.readFileSync(path.join(out, f))]);
for (const e of fs.readdirSync(out)) fs.rmSync(path.join(out, e), { recursive: true, force: true });
fs.mkdirSync(path.join(out, 'js'), { recursive: true });
for (const [f, b] of kept) fs.writeFileSync(path.join(out, f), b);
let html = fs.readFileSync(path.join(src, 'index.html'), 'utf8');
const scripts = [...html.matchAll(/<script src="(js\/[^"?]+)[^"]*"><\/script>/g)].map(m => m[1]);
for (const s of scripts) { fs.mkdirSync(path.dirname(path.join(out, s)), { recursive: true }); fs.copyFileSync(path.join(src, s), path.join(out, s)); }
fs.copyFileSync(path.join(src, 'about.txt'), path.join(out, 'about.txt'));
fs.cpSync(path.join(src, 'img'), path.join(out, 'img'), { recursive: true });
const must = (re, what) => { if (!re.test(html)) throw new Error('index.html: no ' + what); };
must(/<script src="js\/core\.js"><\/script>/, 'core.js tag'); must(/<\/body>/, '</body>'); must(/<title>[^<]*<\/title>/, 'title');
html = html.replace(/<title>[^<]*<\/title>/, '<title>Last of the Fallen: Demo</title>');
html = html.replace('<script src="js/core.js"></script>', '<script src="js/core.js"></script>\n<script src="js/demo_store.js"></script>');
html = html.replace('</body>', `<!-- The website demo: the first dungeon only (js/demo.js). -->
<script src="js/demo.js"></script>
<!-- Touch controls for phones and tablets (the site's touch.js presses the game's own keys). -->
<script src="../touch.js?v=1"></script>
<script>window.TouchKeys && TouchKeys.start({
  stick: { keys: { up: 'KeyW', down: 'KeyS', left: 'KeyA', right: 'KeyD' } },
  buttons: [
    { label: 'JUMP', key: 'Space', big: true, at: { right: 24, bottom: 40 } },
    { label: 'HIT', key: 'KeyJ', big: true, at: { right: 116, bottom: 56 } },
    { label: 'DASH', key: 'KeyK', at: { right: 36, bottom: 140 } },
    { label: 'HEAL', key: 'KeyL', at: { right: 120, bottom: 150 } },
    { label: 'SKILL', key: 'KeyU', at: { right: 196, bottom: 70 } },
    { label: 'MENU', key: 'Escape', small: true, at: { right: 16, top: 16 } },
  ],
});</script>
</body>`);
fs.writeFileSync(path.join(out, 'index.html'), html);
console.log('Copied ' + scripts.length + ' game scripts. Run bump-version.ps1 if you changed the site too, then commit and push.');
