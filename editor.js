/* The site editor.
 *
 * Edits the three lists in studio.js (the studio blurb, coming-soon games and
 * news posts), imports text and pictures, previews everything with the site's
 * own styles, and writes a new studio.js.
 *
 * Where the work is kept:
 *   - As you type, everything is saved in this browser (localStorage), so
 *     closing the tab loses nothing.
 *   - "Save to site" writes studio.js into the site folder on this computer.
 *     That needs Chrome or Edge, which can be given a folder to write to. In
 *     other browsers, "Download" gives you the file to drop in by hand.
 *   - Nothing goes online until the folder is pushed to GitHub, the same as
 *     any other change to the site (see NEWS-EDITOR.md).
 *
 * Nothing here talks to a server. Pictures are shrunk in the browser and either
 * saved into the site folder (news-images/) or, with no folder, tucked into
 * studio.js itself.
 */
(() => {
  'use strict';

  const DRAFT_KEY = 'tbs.editor.draft.v1';
  const esc = NewsMark.esc;
  const $ = (id) => document.getElementById(id);
  const TAGS = ['Release', 'Update', 'Announcement', 'Devlog', 'Event', 'Behind the scenes'];
  const MAX_PIC = 1600;            // longest side, in pixels, after shrinking
  const PIC_DIR = 'news-images';   // where pictures go in the site folder

  /* ============================================================ the data */

  const clone = (x) => JSON.parse(JSON.stringify(x));
  const fromSite = () => ({
    studio: clone(typeof STUDIO !== 'undefined' ? STUDIO : { name: 'Thirsty Bear Studios', tagline: '', about: [], featured: '' }),
    upcoming: clone(typeof UPCOMING !== 'undefined' ? UPCOMING : []),
    news: clone(typeof NEWS !== 'undefined' ? NEWS : []),
  });

  // The content only, for "has anything changed?" (the file text also carries a date).
  const snap = (d) => JSON.stringify([d.studio, d.upcoming, d.news]);

  const site = fromSite();          // what studio.js said when this page loaded
  let data = clone(site);           // what is being edited
  let section = 'news';
  let selected = { news: null, upcoming: null };
  let savedSnap = snap(site);       // the last content we know is in the folder
  const previewUrls = {};           // picture path -> blob: URL, for pictures not yet online

  // A draft from last time wins over the file, but say so.
  let restoredDraft = null;
  try {
    const d = JSON.parse(localStorage.getItem(DRAFT_KEY) || 'null');
    if (d && d.data && d.data.studio && snap(d.data) !== snap(site)) {
      data = d.data;
      restoredDraft = d;
    }
  } catch (e) { /* a broken draft is simply ignored */ }

  function keepDraft() {
    try {
      localStorage.setItem(DRAFT_KEY, JSON.stringify({ data, at: Date.now() }));
    } catch (e) {
      status('This browser is full, so the draft could not be kept. Save to the site soon.', 'bad');
      return;
    }
    status();
  }

  const dirty = () => snap(data) !== savedSnap;

  /* ===================================================== studio.js text */

  function fileText(d) {
    const day = new Date().toISOString().slice(0, 10);
    const json = (x) => JSON.stringify(x, null, 2);
    return `/* Studio content: the words about the studio, the games still being made,
 * and the news.
 *
 * The site editor (editor.html) writes this file for you, so there is no need
 * to edit it by hand. If you do, keep it valid JSON inside each \`= ... ;\`.
 * Saved by the editor: ${day}
 */

const STUDIO = ${json(d.studio)};

const UPCOMING = ${json(d.upcoming)};

const NEWS = ${json(d.news)};
`;
  }

  // Read a studio.js back in without running it: find each `const X =` and
  // parse the JSON that follows, bracket-matched so text inside strings is safe.
  function parseStudioJs(text) {
    const grab = (name) => {
      const m = new RegExp('const\\s+' + name + '\\s*=\\s*').exec(text);
      if (!m) return undefined;
      let i = m.index + m[0].length;
      const open = text[i], close = open === '[' ? ']' : '}';
      if (open !== '[' && open !== '{') return undefined;
      let depth = 0, inStr = false;
      for (let j = i; j < text.length; j++) {
        const c = text[j];
        if (inStr) { if (c === '\\') j++; else if (c === '"') inStr = false; continue; }
        if (c === '"') inStr = true;
        else if (c === open) depth++;
        else if (c === close && --depth === 0) return JSON.parse(text.slice(i, j + 1));
      }
      return undefined;
    };
    const out = { studio: grab('STUDIO'), upcoming: grab('UPCOMING'), news: grab('NEWS') };
    if (!out.studio && !out.upcoming && !out.news) throw new Error('That file has no STUDIO, UPCOMING or NEWS in it.');
    return {
      studio: out.studio || data.studio,
      upcoming: out.upcoming || data.upcoming,
      news: out.news || data.news,
    };
  }

  /* ========================================================= little bits */

  function slugify(s) {
    return String(s || '').toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60) || 'post';
  }
  function uniqueId(base, list, self) {
    let id = slugify(base), n = 2;
    while (list.some((x) => x !== self && x.id === id)) id = `${slugify(base)}-${n++}`;
    return id;
  }
  const today = () => {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  };
  const sortedNews = () => data.news.slice().sort((a, b) => String(b.date).localeCompare(String(a.date)));
  const gameName = (id) => {
    const g = (typeof GAMES !== 'undefined' ? GAMES : []).find((x) => x.id === id) || data.upcoming.find((x) => x.id === id);
    return g ? g.title : '';
  };

  function status(msg, kind) {
    const el = $('ed-status');
    if (msg) { el.textContent = msg; el.className = 'ed-status ' + (kind || ''); return; }
    if (dirty()) { el.textContent = 'Changes kept in this browser · not saved to the site yet'; el.className = 'ed-status dirty'; }
    else { el.textContent = 'Everything is saved to the site folder'; el.className = 'ed-status'; }
  }

  // Swap any picture paths we only have locally for their in-memory copies.
  function fixPictures(root) {
    root.querySelectorAll('img').forEach((img) => {
      const src = img.getAttribute('src');
      if (previewUrls[src]) img.src = previewUrls[src];
    });
  }

  /* ========================================================== the folder */
  /* Chrome and Edge can be handed a folder to read and write. The handle is
     kept in IndexedDB so next time it is one click to reconnect. */

  const canFolder = 'showDirectoryPicker' in window;
  let folder = null, folderOk = false;

  const idb = (mode, fn) => new Promise((res, rej) => {
    const open = indexedDB.open('tbs-editor', 1);
    open.onupgradeneeded = () => open.result.createObjectStore('kv');
    open.onerror = () => rej(open.error);
    open.onsuccess = () => {
      const tx = open.result.transaction('kv', mode);
      const req = fn(tx.objectStore('kv'));
      tx.oncomplete = () => res(req && req.result);
      tx.onerror = () => rej(tx.error);
    };
  });

  async function loadFolder() {
    if (!canFolder) return;
    try {
      folder = await idb('readonly', (s) => s.get('folder')) || null;
      if (folder) folderOk = (await folder.queryPermission({ mode: 'readwrite' })) === 'granted';
    } catch (e) { folder = null; }
  }

  async function isSiteFolder(dir) {
    try { await dir.getFileHandle('games.js'); await dir.getFileHandle('index.html'); return true; }
    catch (e) { return false; }
  }

  async function connectFolder() {
    try {
      const dir = await window.showDirectoryPicker({ id: 'tbs-site', mode: 'readwrite' });
      if (!(await isSiteFolder(dir))) {
        alertBox('That is not the website folder',
          `<p>The folder you picked has no <code>index.html</code> and <code>games.js</code> in it.</p>
           <p>Pick the folder the website lives in: the one with <code>index.html</code>, <code>games.js</code> and <code>studio.js</code> at the top.</p>`);
        return false;
      }
      folder = dir; folderOk = true;
      await idb('readwrite', (s) => s.put(dir, 'folder'));
      // If the folder's studio.js is newer than what this page loaded, offer it.
      await checkFolderFile();
      drawFolder();
      return true;
    } catch (e) {
      if (e && e.name !== 'AbortError') alertBox('Could not open that folder', `<p>${esc(e.message || e)}</p>`);
      return false;
    }
  }

  async function reconnect() {
    if (!folder) return connectFolder();
    try {
      folderOk = (await folder.requestPermission({ mode: 'readwrite' })) === 'granted';
    } catch (e) { folderOk = false; }
    if (folderOk) await checkFolderFile();
    drawFolder();
    return folderOk;
  }

  // The folder's studio.js may be newer than the one this page loaded (say the
  // editor was opened from the live site). If nothing has been edited yet, open
  // the folder's version; either way, that file is now what "saved" means.
  async function checkFolderFile() {
    let onDisk;
    try {
      const fh = await folder.getFileHandle('studio.js');
      onDisk = parseStudioJs(await (await fh.getFile()).text());
    } catch (e) { return; /* no studio.js yet, or unreadable: the first save makes one */ }
    savedSnap = snap(onDisk);
    if (snap(data) === snap(site) && snap(onDisk) !== snap(site)) {
      data = onDisk;
      selected = { news: null, upcoming: null };
      keepDraft();
    }
    drawAll();
  }

  function drawFolder() {
    const el = $('ed-folder');
    if (!canFolder) {
      el.className = 'ed-folder';
      el.innerHTML = `<span><b>This browser cannot save into a folder.</b> Use <b>Download</b> and put
        <code>studio.js</code> into the website folder yourself, or open this page in Chrome or Edge.</span>`;
      return;
    }
    if (folder && folderOk) {
      el.className = 'ed-folder on';
      el.innerHTML = `<span><b>Connected to the “${esc(folder.name)}” folder.</b> Save to site writes
        <code>studio.js</code> there, and pictures go in <code>${PIC_DIR}/</code>.</span>
        <div class="row"><button type="button" class="btn ghost small" data-act="folder-change">Use a different folder</button></div>`;
    } else if (folder) {
      el.className = 'ed-folder';
      el.innerHTML = `<span><b>Last time you used the “${esc(folder.name)}” folder.</b> The browser needs you to say yes again before it can write there.</span>
        <div class="row"><button type="button" class="btn play small" data-act="folder-reconnect">Reconnect</button>
        <button type="button" class="btn ghost small" data-act="folder-change">Pick another</button></div>`;
    } else {
      el.className = 'ed-folder';
      el.innerHTML = `<span><b>Connect your website folder</b> so Save writes straight into it. Pick the folder
        with <code>index.html</code> and <code>games.js</code> in it.</span>
        <div class="row"><button type="button" class="btn play small" data-act="folder-change">Connect folder</button></div>`;
    }
  }

  async function writeFile(dir, name, contents) {
    const fh = await dir.getFileHandle(name, { create: true });
    const w = await fh.createWritable();
    await w.write(contents);
    await w.close();
  }

  // Bump every ?v= in index.html one past the highest, so visitors' browsers
  // fetch the new studio.js instead of a cached copy. Same rule as bump-version.ps1.
  async function bumpIndex(dir) {
    try {
      const fh = await dir.getFileHandle('index.html');
      const text = await (await fh.getFile()).text();
      const nums = [...text.matchAll(/\?v=(\d+)/g)].map((m) => +m[1]);
      if (!nums.length) return null;
      const next = Math.max(...nums) + 1;
      await writeFile(dir, 'index.html', text.replace(/\?v=\d+/g, `?v=${next}`));
      return next;
    } catch (e) { return null; }
  }

  /* ========================================================= saving */

  async function saveToSite() {
    if (!canFolder) return download();
    if (!folder || !folderOk) {
      const ok = folder ? await reconnect() : await connectFolder();
      if (!ok) return;
    }
    const problems = check();
    if (problems.length && !(await askBox('Save anyway?',
      `<p>A few things look unfinished:</p><ul>${problems.map((p) => `<li>${esc(p)}</li>`).join('')}</ul>`,
      'Save anyway', 'Go back'))) return;

    try {
      const text = fileText(data);
      await writeFile(folder, 'studio.js', text);
      const v = await bumpIndex(folder);
      savedSnap = snap(data);
      keepDraft();
      status(`Saved to the “${folder.name}” folder at ${new Date().toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}`);
      publishHelp(v);
    } catch (e) {
      status('Could not save: ' + (e.message || e), 'bad');
    }
  }

  function download() {
    const blob = new Blob([fileText(data)], { type: 'text/javascript' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'studio.js';
    document.body.appendChild(a);
    a.click();
    setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
    const pics = JSON.stringify(data).includes(`"${PIC_DIR}/`);
    alertBox('studio.js downloaded',
      `<p>Put the downloaded <code>studio.js</code> into the website folder, replacing the one there.</p>
       ${pics ? `<p>Some pictures were saved into a connected folder earlier. Make sure the <code>${PIC_DIR}</code> folder goes along with it.</p>` : ''}
       <p>Then bump the version numbers and publish:</p>
       <pre>powershell -ExecutionPolicy Bypass -File bump-version.ps1
git add -A
git commit -m "News update"
git push</pre>`);
  }

  function publishHelp(v) {
    alertBox('Saved to your website folder',
      `<p><code>studio.js</code> is saved${v ? `, and the page's version number is now ${v} so visitors get the new copy` : ''}.
       It is not online yet. To publish it, open a terminal in the website folder and run:</p>
       <pre>git add -A
git commit -m "News update"
git push</pre>
       <p>The live site updates about a minute later.</p>`);
  }

  function check() {
    const out = [];
    for (const p of data.news) {
      if (p.draft) continue;
      if (!p.title.trim()) out.push('A news post has no title.');
      else if (!p.body.trim()) out.push(`“${p.title}” has no text yet.`);
      if (!/^\d{4}-\d{2}-\d{2}$/.test(p.date || '')) out.push(`“${p.title || 'A post'}” has no date.`);
    }
    for (const u of data.upcoming) if (!u.title.trim()) out.push('A coming-soon game has no name.');
    if (!data.studio.name.trim()) out.push('The studio has no name.');
    return out;
  }

  /* ================================================================ dialogs */

  const dlg = $('ed-dialog');
  function box(title, body, buttons) {
    return new Promise((resolve) => {
      $('ed-dialog-title').textContent = title;
      $('ed-dialog-body').innerHTML = body;
      const row = $('ed-dialog-buttons');
      row.innerHTML = '';
      buttons.forEach(([label, val, cls]) => {
        const b = document.createElement('button');
        b.type = 'button'; b.className = 'btn small ' + (cls || 'ghost'); b.textContent = label;
        b.onclick = () => { dlg.close(); resolve(val); };
        row.appendChild(b);
      });
      dlg.onclose = () => resolve(undefined);
      dlg.showModal();
    });
  }
  const alertBox = (t, b) => box(t, b, [['OK', true, 'play']]);
  const askBox = (t, b, yes, no) => box(t, b, [[yes, true, 'play'], [no || 'Cancel', false]]);

  /* ========================================================== importing */

  // A tiny ZIP reader: just enough to pull word/document.xml out of a .docx.
  async function unzip(buf, want) {
    const dv = new DataView(buf);
    let e = buf.byteLength - 22;
    while (e >= 0 && dv.getUint32(e, true) !== 0x06054b50) e--;
    if (e < 0) throw new Error('That Word file looks damaged.');
    const count = dv.getUint16(e + 10, true);
    let p = dv.getUint32(e + 16, true);
    const dec = new TextDecoder();
    for (let i = 0; i < count; i++) {
      if (dv.getUint32(p, true) !== 0x02014b50) break;
      const method = dv.getUint16(p + 10, true), size = dv.getUint32(p + 20, true);
      const nlen = dv.getUint16(p + 28, true), xlen = dv.getUint16(p + 30, true), clen = dv.getUint16(p + 32, true);
      const local = dv.getUint32(p + 42, true);
      // Some zip tools on Windows write folder\file instead of folder/file.
      const name = dec.decode(new Uint8Array(buf, p + 46, nlen)).replace(/\\/g, '/');
      if (name === want) {
        const start = local + 30 + dv.getUint16(local + 26, true) + dv.getUint16(local + 28, true);
        const raw = new Uint8Array(buf, start, size);
        if (method === 0) return dec.decode(raw);
        if (method !== 8 || typeof DecompressionStream === 'undefined') throw new Error('This browser cannot open that Word file.');
        const out = new Blob([raw]).stream().pipeThrough(new DecompressionStream('deflate-raw'));
        return await new Response(out).text();
      }
      p += 46 + nlen + xlen + clen;
    }
    throw new Error('That does not look like a Word document.');
  }

  // Word paragraphs -> post text. Headings, lists, bold and italic survive.
  function docxToText(xml) {
    const doc = new DOMParser().parseFromString(xml, 'application/xml');
    const W = 'http://schemas.openxmlformats.org/wordprocessingml/2006/main';
    const on = (rPr, tag) => {
      const el = rPr && rPr.getElementsByTagNameNS(W, tag)[0];
      if (!el) return false;
      const v = el.getAttributeNS(W, 'val');
      return v !== '0' && v !== 'false';
    };
    const lines = [];
    for (const p of doc.getElementsByTagNameNS(W, 'p')) {
      const style = (p.getElementsByTagNameNS(W, 'pStyle')[0] || { getAttributeNS: () => '' }).getAttributeNS(W, 'val') || '';
      const isList = p.getElementsByTagNameNS(W, 'numPr').length > 0 || /List/i.test(style);
      let text = '';
      for (const r of p.getElementsByTagNameNS(W, 'r')) {
        const rPr = r.getElementsByTagNameNS(W, 'rPr')[0];
        let t = '';
        for (const n of r.childNodes) {
          if (n.localName === 't') t += n.textContent;
          else if (n.localName === 'tab') t += ' ';
          else if (n.localName === 'br') t += '\n';
        }
        if (!t) continue;
        const b = on(rPr, 'b'), i = on(rPr, 'i');
        if (t.trim() && (b || i)) {
          const lead = t.match(/^\s*/)[0], trail = t.match(/\s*$/)[0], core = t.trim();
          t = lead + (b ? '**' : '') + (i ? '*' : '') + core + (i ? '*' : '') + (b ? '**' : '') + trail;
        }
        text += t;
      }
      text = text.replace(/\*\*\*\*/g, '');   // two bold runs side by side become one
      if (/^(Title|Heading1|Heading 1)$/i.test(style)) lines.push('', '## ' + text.replace(/\*/g, ''), '');
      else if (/^Heading\s?[2-9]$/i.test(style)) lines.push('', '### ' + text.replace(/\*/g, ''), '');
      else if (isList && text.trim()) lines.push('- ' + text.trim());
      else lines.push(text, '');
    }
    return tidy(lines.join('\n'));
  }

  // HTML (a saved page, or rich text pasted from Google Docs / Word) -> post text.
  const BLOCKS = 'p,div,h1,h2,h3,h4,h5,h6,ul,ol,li,blockquote,hr,section,article,figure,table,tr,td,th,header,footer';
  function htmlToText(html) {
    const doc = new DOMParser().parseFromString(html, 'text/html');
    doc.querySelectorAll('script,style,head,meta,link,noscript').forEach((n) => n.remove());
    const out = [];
    let line = '';
    const end = () => { if (line.trim()) out.push(line.replace(/[ \t]+/g, ' ').trim()); line = ''; };
    const gap = () => { end(); if (out.length && out[out.length - 1] !== '') out.push(''); };

    function inline(n) {
      if (n.nodeType === 3) return n.textContent.replace(/\s+/g, ' ');
      if (n.nodeType !== 1) return '';
      const tag = n.tagName.toLowerCase();
      const st = (n.getAttribute('style') || '').toLowerCase();
      let inner = [...n.childNodes].map(inline).join('');
      if (tag === 'br') return '\n';
      if (tag === 'img') {
        const src = NewsMark.safeUrl(n.getAttribute('src'), true);
        return src ? `\n![${(n.getAttribute('alt') || '').replace(/[\[\]]/g, '')}](${src})\n` : '';
      }
      if (!inner.trim()) return inner;
      const bold = (tag === 'b' || tag === 'strong') ? !/font-weight:\s*(normal|400)/.test(st) : /font-weight:\s*(bold|[6-9]00)/.test(st);
      const ital = tag === 'i' || tag === 'em' || /font-style:\s*italic/.test(st);
      const wrap = (s, m) => { const a = s.match(/^\s*/)[0], z = s.match(/\s*$/)[0]; return a + m + s.trim() + m + z; };
      if (tag === 'a') {
        const href = NewsMark.safeUrl(n.getAttribute('href'), false);
        if (href && !href.startsWith('#')) inner = `[${inner.trim()}](${href})`;
      }
      if (tag === 'code') inner = '`' + inner + '`';
      if (bold) inner = wrap(inner, '**');
      if (ital) inner = wrap(inner, '*');
      return inner;
    }

    function block(n, listTag) {
      if (n.nodeType === 3) { line += n.textContent.replace(/\s+/g, ' '); return; }
      if (n.nodeType !== 1) return;
      const tag = n.tagName.toLowerCase();
      if (/^h[1-6]$/.test(tag)) { gap(); out.push((tag <= 'h2' ? '## ' : '### ') + n.textContent.replace(/\s+/g, ' ').trim()); gap(); return; }
      if (tag === 'ul' || tag === 'ol') { gap(); [...n.children].forEach((c, i) => block(c, tag === 'ol' ? i + 1 : '-')); gap(); return; }
      if (tag === 'li') { end(); const t = [...n.childNodes].map(inline).join('').replace(/\s+/g, ' ').trim(); if (t) out.push((typeof listTag === 'number' ? listTag + '. ' : '- ') + t); return; }
      if (tag === 'blockquote') { gap(); n.textContent.split(/\n+/).map((s) => s.trim()).filter(Boolean).forEach((s) => out.push('> ' + s)); gap(); return; }
      if (tag === 'hr') { gap(); out.push('---'); gap(); return; }
      // Anything holding blocks is walked into, whatever it is. Google Docs wraps
      // a whole paste in one <b>, and Word in <span>s, so the tag alone says little.
      if (n.querySelector(BLOCKS)) { gap(); [...n.childNodes].forEach((c) => block(c)); gap(); return; }
      if (/^(p|div|section|article|main|body|figure|table|tr|td|th|header|footer)$/.test(tag)) {
        gap(); line += inline(n); gap(); return;
      }
      line += inline(n);
    }

    block(doc.body);
    end();
    return tidy(out.join('\n'));
  }

  const tidy = (s) => s.replace(/\r\n?/g, '\n').replace(/[ \t]+\n/g, '\n').replace(/\n{3,}/g, '\n\n').trim();

  async function fileToText(file) {
    const name = file.name.toLowerCase();
    if (name.endsWith('.docx')) return docxToText(await unzip(await file.arrayBuffer(), 'word/document.xml'));
    const text = await file.text();
    if (name.endsWith('.html') || name.endsWith('.htm')) return htmlToText(text);
    return tidy(text);
  }

  // First heading or first line is the title; the rest is the text.
  function splitTitle(text, fallback) {
    const lines = text.split('\n');
    const i = lines.findIndex((l) => l.trim());
    if (i < 0) return { title: fallback, body: '' };
    const first = lines[i].replace(/^#+\s*/, '').replace(/\*+/g, '').trim();
    if (first.length > 120) return { title: fallback, body: text };
    return { title: first, body: tidy(lines.slice(i + 1).join('\n')) };
  }

  const isPic = (f) => /^image\/(png|jpeg|gif|webp)$/.test(f.type);
  const isText = (f) => /\.(txt|md|markdown|html?|docx)$/i.test(f.name);
  const isStudio = (f) => /\.(js|json)$/i.test(f.name);

  async function importFiles(files) {
    files = [...files];
    if (!files.length) return;
    const pics = files.filter(isPic), texts = files.filter(isText), studios = files.filter(isStudio);
    const skipped = files.filter((f) => !isPic(f) && !isText(f) && !isStudio(f));

    for (const f of studios) {
      try {
        const next = parseStudioJs(await f.text());
        if (await askBox('Replace everything with this file?',
          `<p><b>${esc(f.name)}</b> has ${next.news.length} news post${next.news.length === 1 ? '' : 's'} and
           ${next.upcoming.length} coming-soon game${next.upcoming.length === 1 ? '' : 's'}.
           Loading it replaces what is in the editor now.</p>`, 'Load it')) {
          data = next; selected = { news: null, upcoming: null };
          keepDraft(); drawAll();
        }
      } catch (e) { alertBox(`Could not read ${f.name}`, `<p>${esc(e.message)}</p>`); }
    }

    // Text into the open post's body, if one is open and it is a single file.
    // Otherwise each file becomes its own new draft post.
    const openPost = section === 'news' && current();
    if (texts.length === 1 && openPost && openPost.body.trim() === '') {
      try {
        const text = await fileToText(texts[0]);
        const { title, body } = splitTitle(text, texts[0].name.replace(/\.[^.]+$/, ''));
        if (!openPost.title.trim() || openPost.title === 'New post') {
          openPost.title = title; openPost.body = body;
          openPost.id = uniqueId(title, data.news, openPost);
          selected.news = openPost.id;   // the address changed, so keep it open
        }
        else openPost.body = text;
        changed(true);
      } catch (e) { alertBox(`Could not read ${texts[0].name}`, `<p>${esc(e.message)}</p>`); }
    } else if (texts.length === 1 && openPost) {
      const choice = await box(`Import ${texts[0].name}`,
        `<p>Add its text to “${esc(openPost.title)}” where the cursor is, or make it a new post?</p>`,
        [['Add to this post', 'insert', 'play'], ['New post', 'new'], ['Cancel', null]]);
      if (choice === 'insert') {
        try { insertBlock(await fileToText(texts[0])); }
        catch (e) { alertBox(`Could not read ${texts[0].name}`, `<p>${esc(e.message)}</p>`); }
      } else if (choice === 'new') await textsToPosts(texts);
    } else if (texts.length) {
      await textsToPosts(texts);
    }

    if (pics.length) {
      if (section === 'upcoming' && current()) {
        await setPicture(current(), 'image', pics[0]);
      } else {
        if (section !== 'news' || !current()) { newPost(); }
        const p = current();
        for (const f of pics) {
          const src = await storePicture(f, p.id);
          if (!src) continue;
          if (!p.cover) { p.cover = src; changed(true); }
          else insertBlock(`![](${src})`);
        }
      }
    }

    if (skipped.length) {
      alertBox('Some files were skipped', `<p>The editor can import text (.txt, .md, .html), Word (.docx), pictures (.png, .jpg, .gif, .webp) and a saved studio.js.</p>
        <ul>${skipped.map((f) => `<li>${esc(f.name)}</li>`).join('')}</ul>`);
    }
  }

  async function textsToPosts(texts) {
    let last = null;
    for (const f of texts) {
      try {
        const { title, body } = splitTitle(await fileToText(f), f.name.replace(/\.[^.]+$/, ''));
        last = addPost({ title, body, draft: true });
      } catch (e) { alertBox(`Could not read ${f.name}`, `<p>${esc(e.message)}</p>`); }
    }
    if (last) {
      section = 'news'; selected.news = last.id;
      changed(true);
      if (texts.length > 1) status(`${texts.length} files imported as draft posts. Untick “Draft” on each one when it is ready.`);
    }
  }

  /* ========================================================== pictures */

  async function shrink(file) {
    if (file.type === 'image/gif') return { blob: file, ext: 'gif' };   // keep animations
    let bmp;
    try { bmp = await createImageBitmap(file); } catch (e) { throw new Error('That picture could not be opened.'); }
    const scale = Math.min(1, MAX_PIC / Math.max(bmp.width, bmp.height));
    if (scale === 1 && file.size < 350 * 1024) return { blob: file, ext: file.type.split('/')[1].replace('jpeg', 'jpg') };
    const c = document.createElement('canvas');
    c.width = Math.round(bmp.width * scale); c.height = Math.round(bmp.height * scale);
    const g = c.getContext('2d');
    g.fillStyle = '#0a0d13'; g.fillRect(0, 0, c.width, c.height);  // see-through parts go site-dark, not black
    g.imageSmoothingQuality = 'high';
    g.drawImage(bmp, 0, 0, c.width, c.height);
    const blob = await new Promise((r) => c.toBlob(r, 'image/jpeg', 0.86));
    return { blob, ext: 'jpg' };
  }

  const toDataUrl = (blob) => new Promise((res, rej) => {
    const r = new FileReader(); r.onload = () => res(r.result); r.onerror = () => rej(r.error); r.readAsDataURL(blob);
  });

  // Returns what to put in the post: a path in the site folder, or the picture itself.
  async function storePicture(file, nameHint) {
    let pic;
    try { pic = await shrink(file); }
    catch (e) { alertBox('Could not use that picture', `<p>${esc(e.message)}</p>`); return ''; }

    if (folder && folderOk) {
      try {
        const dir = await folder.getDirectoryHandle(PIC_DIR, { create: true });
        const base = slugify(nameHint || file.name.replace(/\.[^.]+$/, '')).slice(0, 40);
        const name = `${base}-${Date.now().toString(36).slice(-5)}.${pic.ext}`;
        await writeFile(dir, name, pic.blob);
        const path = `${PIC_DIR}/${name}`;
        previewUrls[path] = URL.createObjectURL(pic.blob);
        return path;
      } catch (e) { /* fall through and keep it inside the file instead */ }
    }

    if (pic.blob.size > 700 * 1024) {
      alertBox('That picture is big', `<p>Without a connected folder, pictures are kept inside <code>studio.js</code>,
        and this one is ${(pic.blob.size / 1024 / 1024).toFixed(1)} MB even after shrinking. Connect your website folder
        first and pictures are saved as their own files instead.</p>`);
    }
    return toDataUrl(pic.blob);
  }

  async function setPicture(item, field, file) {
    const src = await storePicture(file, item.id);
    if (src) { item[field] = src; changed(true); }
  }

  /* ============================================================= posts */

  function addPost(fields) {
    const p = Object.assign({ id: '', title: 'New post', date: today(), tag: 'Update', game: '', cover: '', summary: '', body: '', draft: true }, fields);
    p.id = uniqueId(p.title, data.news, p);
    data.news.unshift(p);
    return p;
  }
  function newPost() {
    const p = addPost({});
    section = 'news'; selected.news = p.id;
    changed(true);
    setTimeout(() => { const t = document.querySelector('[data-f="title"]'); if (t) { t.focus(); t.select(); } }, 0);
    return p;
  }
  function newUpcoming() {
    const d = { id: '', title: 'Untitled game', tagline: '', status: 'In the works', blurb: '', accent: '#7ce6ff', accentDark: '#06222b', motif: 'mystery', image: '' };
    d.id = uniqueId(d.title, data.upcoming, d);
    data.upcoming.push(d);
    section = 'upcoming'; selected.upcoming = d.id;
    changed(true);
  }

  function current() {
    if (section === 'news') return data.news.find((p) => p.id === selected.news) || null;
    if (section === 'upcoming') return data.upcoming.find((d) => d.id === selected.upcoming) || null;
    return null;
  }

  /* ============================================================ drawing */

  function drawTabs() {
    document.querySelectorAll('[data-section]').forEach((b) => {
      b.classList.toggle('on', b.dataset.section === section);
      b.setAttribute('aria-selected', b.dataset.section === section);
    });
  }

  function drawList() {
    const el = $('ed-list');
    if (section === 'news') {
      if (!selected.news && data.news.length) selected.news = sortedNews()[0].id;
      el.innerHTML = `<button type="button" class="btn play small ed-new" data-act="new-post">+ New post</button>` +
        (data.news.length ? sortedNews().map((p) => `
          <button type="button" class="ed-item ${p.id === selected.news ? 'on' : ''}" data-pick="${esc(p.id)}">
            <b>${esc(p.title || 'Untitled')}</b>
            <span>${esc(p.date || 'no date')}${p.tag ? ' · ' + esc(p.tag) : ''}${p.draft ? ' · <span class="ed-draft">draft</span>' : ''}</span>
          </button>`).join('') : `<p class="ed-help" style="color:var(--text-mute);font-size:13px">No posts yet. Make one, or drop a text file here.</p>`);
    } else if (section === 'upcoming') {
      if (!selected.upcoming && data.upcoming.length) selected.upcoming = data.upcoming[0].id;
      el.innerHTML = `<button type="button" class="btn play small ed-new" data-act="new-upcoming">+ Add a game</button>` +
        data.upcoming.map((d) => `
          <button type="button" class="ed-item ${d.id === selected.upcoming ? 'on' : ''}" data-pick="${esc(d.id)}">
            <b>${esc(d.title || 'Untitled')}</b><span>${esc(d.status || '')}</span>
          </button>`).join('');
    } else {
      el.innerHTML = `<p style="color:var(--text-mute);font-size:13px;margin:4px 2px">The name, line and words about the studio on the home page, and which game is featured at the top.</p>`;
    }
  }

  const opt = (val, label, cur) => `<option value="${esc(val)}" ${val === cur ? 'selected' : ''}>${esc(label)}</option>`;
  const gameOptions = (cur, none) => {
    const games = typeof GAMES !== 'undefined' ? GAMES : [];
    return opt('', none, cur) +
      `<optgroup label="Games on the site">${games.map((g) => opt(g.id, g.title, cur)).join('')}</optgroup>` +
      (data.upcoming.length ? `<optgroup label="Coming soon">${data.upcoming.map((d) => opt(d.id, d.title, cur)).join('')}</optgroup>` : '');
  };

  function picField(label, field, item, help) {
    const src = item[field];
    const shown = src ? (previewUrls[src] || NewsMark.safeUrl(src, true)) : '';
    return `
    <div class="ed-field">
      <span class="ed-label">${label}</span>
      <div class="ed-pic">
        <span class="ed-pic-thumb">${shown ? `<img src="${esc(shown)}" alt="">` : ''}</span>
        <button type="button" class="btn ghost small" data-act="pick-pic" data-field="${field}">${src ? 'Change picture' : 'Choose picture'}</button>
        ${src ? `<button type="button" class="btn ghost small" data-act="clear-pic" data-field="${field}">Remove</button>` : ''}
      </div>
      ${help ? `<span class="ed-help">${help}</span>` : ''}
    </div>`;
  }

  function drawMain() {
    const el = $('ed-main');
    if (section === 'studio') {
      const s = data.studio;
      el.innerHTML = `
      <h2>Studio</h2>
      <p class="ed-lead">Shown in “The studio” box on the home page and in the page title.</p>
      <div class="ed-form">
        <div class="ed-two">
          <div class="ed-field"><label for="f-name">Studio name</label>
            <input type="text" id="f-name" data-s="name" value="${esc(s.name || '')}" maxlength="60"></div>
          <div class="ed-field"><label for="f-tagline">One-line motto</label>
            <input type="text" id="f-tagline" data-s="tagline" value="${esc(s.tagline || '')}" maxlength="90"></div>
        </div>
        <div class="ed-field"><label for="f-about">About the studio</label>
          <textarea id="f-about" data-s="about" rows="8">${esc((s.about || []).join('\n\n'))}</textarea>
          <span class="ed-help">Leave a blank line between paragraphs.</span></div>
        <div class="ed-field"><label for="f-featured">Featured game</label>
          <select id="f-featured" data-s="featured">${gameOptions(s.featured || '', 'None')}</select>
          <span class="ed-help">Its banner says “New from ${esc(s.name || 'the studio')}”. The big banner at the top shows the first game in games.js.</span></div>
      </div>`;
      return;
    }

    const item = current();
    if (!item) {
      el.innerHTML = `<div class="empty"><b>${section === 'news' ? 'No post open' : 'No game open'}</b>
        ${section === 'news' ? 'Pick one on the left, start a new one, or drop a text file anywhere on this page.' : 'Add a game that is still being made.'}</div>`;
      return;
    }

    if (section === 'news') {
      const p = item;
      el.innerHTML = `
      <h2>${esc(p.title || 'Untitled')}</h2>
      <p class="ed-lead">Shows at <code>#/news/${esc(p.id)}</code>${p.draft ? ' once you untick Draft' : ''}.</p>
      <div class="ed-form">
        <div class="ed-field"><label for="f-title">Title</label>
          <input type="text" id="f-title" data-f="title" value="${esc(p.title)}" maxlength="120"></div>
        <div class="ed-three">
          <div class="ed-field"><label for="f-date">Date</label>
            <input type="date" id="f-date" data-f="date" value="${esc(p.date || '')}"></div>
          <div class="ed-field"><label for="f-tag">Label</label>
            <input type="text" id="f-tag" data-f="tag" value="${esc(p.tag || '')}" list="ed-tags" maxlength="24">
            <datalist id="ed-tags">${TAGS.map((t) => `<option value="${esc(t)}">`).join('')}</datalist></div>
          <div class="ed-field"><label for="f-game">About which game</label>
            <select id="f-game" data-f="game">${gameOptions(p.game || '', 'The whole studio')}</select></div>
        </div>
        <div class="ed-field"><label for="f-summary">Short summary</label>
          <input type="text" id="f-summary" data-f="summary" value="${esc(p.summary || '')}" maxlength="220">
          <span class="ed-help">One sentence for the news cards. Leave empty to use the start of the text.</span></div>
        ${picField('Cover picture', 'cover', p, 'Optional. Without one, the post uses the art of the game it is about.')}
        <div class="ed-field">
          <label for="f-body">Text</label>
          <div class="ed-toolbar" role="toolbar" aria-label="Formatting">
            <button type="button" data-fmt="bold" title="Bold"><b>B</b></button>
            <button type="button" data-fmt="italic" title="Italic"><i>I</i></button>
            <button type="button" data-fmt="h" title="Heading">H</button>
            <button type="button" data-fmt="list" title="List">• List</button>
            <button type="button" data-fmt="quote" title="Quote">“ ”</button>
            <button type="button" data-fmt="link" title="Link">Link</button>
            <button type="button" data-fmt="hr" title="Divider line">—</button>
            <span class="sep"></span>
            <button type="button" data-act="insert-pic" title="Put a picture where the cursor is">+ Picture</button>
            <button type="button" data-act="import-text" title="Put a text, Markdown, HTML or Word file in">+ Text file</button>
          </div>
          <textarea id="f-body" class="ed-body" data-f="body" spellcheck="true">${esc(p.body || '')}</textarea>
          <span class="ed-help">Paste from Word or Google Docs and the headings, lists, bold and links come along.
            Marks: <code>## Heading</code> · <code>**bold**</code> · <code>*italic*</code> · <code>- list</code> · <code>[link](https://…)</code></span>
        </div>
        <label class="ed-check"><input type="checkbox" data-f="draft" ${p.draft ? 'checked' : ''}> Draft: keep this off the site for now</label>
        <div class="ed-foot">
          <button type="button" class="btn ghost small" data-act="dup">Make a copy</button>
          <button type="button" class="btn ghost small ed-danger" data-act="delete">Delete post</button>
        </div>
      </div>`;
      return;
    }

    const d = item;
    const motifs = (Art.motifNames || ['star']);
    el.innerHTML = `
    <h2>${esc(d.title || 'Untitled')}</h2>
    <p class="ed-lead">A game that is still being made. Shows under “Coming next” on the home page.</p>
    <div class="ed-form">
      <div class="ed-two">
        <div class="ed-field"><label for="u-title">Name</label>
          <input type="text" id="u-title" data-u="title" value="${esc(d.title)}" maxlength="60"></div>
        <div class="ed-field"><label for="u-status">Badge</label>
          <input type="text" id="u-status" data-u="status" value="${esc(d.status || '')}" list="ed-status-options" maxlength="24">
          <datalist id="ed-status-options"><option value="In the works"><option value="Coming soon"><option value="Announced"><option value="Demo soon"><option value="Out next month"></datalist></div>
      </div>
      <div class="ed-field"><label for="u-tagline">One line</label>
        <input type="text" id="u-tagline" data-u="tagline" value="${esc(d.tagline || '')}" maxlength="80"></div>
      <div class="ed-field"><label for="u-blurb">A few sentences</label>
        <textarea id="u-blurb" data-u="blurb" rows="4" maxlength="400">${esc(d.blurb || '')}</textarea></div>
      <div class="ed-two">
        <div class="ed-field"><label for="u-accent">Colour</label>
          <input type="color" id="u-accent" data-u="accent" value="${esc(d.accent || '#7ce6ff')}"></div>
        <div class="ed-field"><label for="u-motif">Drawn picture</label>
          <select id="u-motif" data-u="motif">${motifs.map((m) => opt(m, m, d.motif || 'mystery')).join('')}</select>
          <span class="ed-help">Used when there is no picture below.</span></div>
      </div>
      ${picField('Picture', 'image', d, 'Optional: a screenshot or concept art. Replaces the drawn picture.')}
      <div class="ed-foot">
        <button type="button" class="btn ghost small" data-act="up">Move up</button>
        <button type="button" class="btn ghost small" data-act="down">Move down</button>
        <button type="button" class="btn ghost small ed-danger" data-act="delete">Remove</button>
      </div>
    </div>`;
  }

  function drawPreview() {
    const el = $('ed-preview');
    const note = $('ed-preview-note');
    if (section === 'studio') {
      const s = data.studio;
      note.textContent = 'Home page';
      // The tagline doubles as the big headline at the top of the home page.
      const m = String(s.tagline || '').match(/^(.+?[.!?])\s+(.+)$/);
      const [w1, w2] = m ? [m[1], m[2]] : [s.tagline || s.name || '', ''];
      el.innerHTML = `
        <p class="ed-preview-cap">Top of the home page</p>
        <header class="page-head ed-mini-head"><h1>${esc(w1)}${w2 ? ` <span class="w2">${esc(w2)}</span>` : ''}</h1>
          ${(s.about || [])[0] ? `<p>${esc(s.about[0])}</p>` : ''}</header>
        <p class="ed-preview-cap">Bottom of the home page</p>
        <section class="studio ed-mini-studio">
          <div class="studio-intro">
            <span class="eyebrow">The studio</span>
            <h2>${esc(s.name || ' ')}</h2>
            ${s.tagline ? `<p class="studio-tag">${esc(s.tagline)}</p>` : ''}
          </div>
          <div class="studio-about">${(s.about || []).map((p) => `<p>${esc(p)}</p>`).join('')}</div>
        </section>`;
      return;
    }
    const item = current();
    if (!item) { el.innerHTML = ''; note.textContent = ''; return; }

    if (section === 'upcoming') {
      note.textContent = 'Card on the home page';
      const d = item;
      const src = d.image ? (previewUrls[d.image] || NewsMark.safeUrl(d.image, true)) : '';
      // Same tile as the Coming next shelf on the site (app.js upcomingCard).
      const t = d.title || ' ';
      const longest = t.length <= 12 ? t.length : Math.max(...t.split(' ').map((w) => w.length));
      el.innerHTML = `<div class="grid"><div class="card soon up-card" style="--game:${esc(d.accent)}">
        <div class="card-art">${src ? `<img class="news-img" src="${esc(src)}" alt="">`
          : Art.demoCapsule(d) + `<span class="card-logo" style="--logo-w:${Math.min(168, longest * 15)}px">${Art.text(t, { u: 3, wrap: 12 })}</span>`}</div>
        <span class="card-badge">${esc(d.status || 'Coming soon')}</span>
        <div class="card-body">
          <b class="card-title">${esc(t)}</b>
          <span class="card-tag">${esc(d.tagline || '')}</span>
          ${d.blurb ? `<p class="up-blurb">${esc(d.blurb)}</p>` : ''}
        </div>
        <span class="btn card-btn soon-pill">${esc(d.status || 'Coming soon')}</span></div></div>`;
      return;
    }

    const p = item;
    note.textContent = p.draft ? 'Draft: not shown on the site' : 'As it will look';
    const games = typeof GAMES !== 'undefined' ? GAMES : [];
    const g = games.find((x) => x.id === p.game);
    const u = data.upcoming.find((x) => x.id === p.game);
    const accent = g ? `--game:${g.accent}` : u ? `--game:${u.accent}` : '';
    const cover = p.cover ? (previewUrls[p.cover] || NewsMark.safeUrl(p.cover, true)) : '';
    const art = (wide) => cover ? `<img class="news-img" src="${esc(cover)}" alt="">`
      : g ? Art.hero(g.id) : Art.demoHero(u || { id: p.id || 'x', title: p.title || 'x', accent: '#ffb347', motif: 'lantern' });
    const date = (() => { const d = new Date(p.date + 'T12:00:00'); return isNaN(d) ? esc(p.date || '') : d.toLocaleDateString(undefined, { year: 'numeric', month: 'long', day: 'numeric' }); })();
    const meta = `<span class="news-meta">${p.tag ? `<span class="news-tag">${esc(p.tag)}</span>` : ''}<span>${date}</span></span>`;

    el.innerHTML = `<div style="${accent}">
      <p class="ed-preview-cap">News card</p>
      <div class="news-card" style="${accent}">
        <span class="news-card-art">${art(true)}</span>
        <span class="news-card-body">${meta}<b class="news-title">${esc(p.title)}</b>
          <span class="news-sum">${esc(p.summary || NewsMark.plain(p.body).slice(0, 160))}</span></span>
      </div>
      <p class="ed-preview-cap">The post</p>
      <article class="post">
        <div class="post-art">${art(true)}</div>
        <header class="post-head">${meta}<h1 class="post-title">${esc(p.title)}</h1>
          ${p.summary ? `<p class="post-sum">${esc(p.summary)}</p>` : ''}</header>
        <div class="post-body nm">${NewsMark.render(p.body)}</div>
        ${g ? `<div class="panel post-game" style="--game:${g.accent}"><b>${esc(g.title)}</b><span>${esc(g.tagline)}</span></div>` : ''}
      </article></div>`;
    fixPictures(el);
  }

  function drawAll() {
    drawTabs(); drawList(); drawMain(); drawPreview(); status();
  }

  // Typing redraws the list and preview but not the form, so the cursor stays put.
  let previewTimer = null;
  function changed(full) {
    keepDraft();
    if (full) { drawAll(); return; }
    drawList();
    clearTimeout(previewTimer);
    previewTimer = setTimeout(drawPreview, 120);
  }

  /* ======================================================= text editing */

  const body = () => document.getElementById('f-body');

  function insertAtCursor(text) {
    const t = body(), p = current();
    if (!t || !p) return;
    const a = t.selectionStart ?? t.value.length, b = t.selectionEnd ?? t.value.length;
    t.focus();
    t.setRangeText(text, a, b, 'end');
    p.body = t.value;
    changed();
  }

  // For whole blocks (a picture, an imported file, pasted paragraphs): make sure
  // they start and end on a line of their own, with no doubled-up blank lines.
  function insertBlock(text) {
    const t = body();
    if (!t) return;
    const before = t.value.slice(0, t.selectionStart), after = t.value.slice(t.selectionEnd);
    const lead = !before.trim() ? '' : before.endsWith('\n\n') ? '' : before.endsWith('\n') ? '\n' : '\n\n';
    const tail = !after.trim() ? '\n' : after.startsWith('\n\n') ? '' : after.startsWith('\n') ? '\n' : '\n\n';
    insertAtCursor(lead + text.trim() + tail);
  }

  function format(kind) {
    const t = body(), p = current();
    if (!t || !p) return;
    const a = t.selectionStart, b = t.selectionEnd, sel = t.value.slice(a, b);
    const lineStart = t.value.lastIndexOf('\n', a - 1) + 1;
    const wrap = (m, ph) => { t.setRangeText(m + (sel || ph) + m, a, b, 'select'); if (!sel) t.setSelectionRange(a + m.length, a + m.length + ph.length); };
    const prefix = (pre) => {
      const lines = t.value.slice(lineStart, b).split('\n').map((l) => (l.startsWith(pre) ? l.slice(pre.length) : pre + l));
      t.setRangeText(lines.join('\n'), lineStart, b, 'end');
    };
    t.focus();
    if (kind === 'bold') wrap('**', 'bold words');
    else if (kind === 'italic') wrap('*', 'slanted words');
    else if (kind === 'h') prefix('## ');
    else if (kind === 'list') prefix('- ');
    else if (kind === 'quote') prefix('> ');
    else if (kind === 'hr') t.setRangeText('\n\n---\n\n', a, b, 'end');
    else if (kind === 'link') {
      const url = prompt('Link to (starts with https://):', 'https://');
      if (!url || url === 'https://') return;
      if (!NewsMark.safeUrl(url, false)) { alert('That address will not work as a link.'); return; }
      t.setRangeText(`[${sel || 'link text'}](${url.trim()})`, a, b, 'end');
    }
    p.body = t.value;
    changed();
  }

  /* ================================================================ events */

  let pickFor = null;   // what the hidden file input is choosing for
  const ACCEPT_ALL = $('ed-file').accept;

  function chooseFiles(purpose, accept) {
    pickFor = purpose;
    const inp = $('ed-file');
    inp.accept = accept;
    inp.multiple = purpose === 'import';
    inp.value = '';
    inp.click();
  }

  $('ed-file').addEventListener('change', async (e) => {
    const files = [...e.target.files];
    const why = pickFor; pickFor = null;
    if (!files.length) return;
    const item = current();
    if (why && why.startsWith('pic:') && item) await setPicture(item, why.slice(4), files[0]);
    else if (why === 'insert-pic' && item) {
      for (const f of files.filter(isPic)) { const src = await storePicture(f, item.id); if (src) insertBlock(`![](${src})`); }
    } else if (why === 'import-text' && item) {
      try { insertBlock(await fileToText(files[0])); }
      catch (err) { alertBox(`Could not read ${files[0].name}`, `<p>${esc(err.message)}</p>`); }
    } else await importFiles(files);
  });

  document.addEventListener('click', async (e) => {
    const tab = e.target.closest('[data-section]');
    if (tab) { section = tab.dataset.section; drawAll(); return; }

    const pick = e.target.closest('[data-pick]');
    if (pick) { selected[section] = pick.dataset.pick; drawAll(); return; }

    const fmt = e.target.closest('[data-fmt]');
    if (fmt) { format(fmt.dataset.fmt); return; }

    const act = e.target.closest('[data-act]');
    if (!act) return;
    const item = current();
    switch (act.dataset.act) {
      case 'new-post': newPost(); break;
      case 'new-upcoming': newUpcoming(); break;
      case 'pick-pic': chooseFiles('pic:' + act.dataset.field, 'image/png,image/jpeg,image/gif,image/webp'); break;
      case 'clear-pic': if (item) { item[act.dataset.field] = ''; changed(true); } break;
      case 'insert-pic': chooseFiles('insert-pic', 'image/png,image/jpeg,image/gif,image/webp'); break;
      case 'import-text': chooseFiles('import-text', '.txt,.md,.markdown,.html,.htm,.docx'); break;
      case 'folder-change': await connectFolder(); break;
      case 'folder-reconnect': await reconnect(); break;
      case 'dup':
        if (item) { const c = addPost({ ...clone(item), title: item.title + ' (copy)', draft: true }); selected.news = c.id; changed(true); }
        break;
      case 'delete':
        if (!item) break;
        if (await askBox(section === 'news' ? 'Delete this post?' : 'Remove this game?',
          `<p>“${esc(item.title)}” will be gone from the editor. It stays on the live site until you save and publish.</p>`,
          section === 'news' ? 'Delete' : 'Remove')) {
          const list = section === 'news' ? data.news : data.upcoming;
          list.splice(list.indexOf(item), 1);
          selected[section] = null;
          changed(true);
        }
        break;
      case 'up': case 'down': {
        const i = data.upcoming.indexOf(item), j = i + (act.dataset.act === 'up' ? -1 : 1);
        if (item && j >= 0 && j < data.upcoming.length) { [data.upcoming[i], data.upcoming[j]] = [data.upcoming[j], data.upcoming[i]]; changed(true); }
        break;
      }
      case 'keep-draft': $('ed-banner').hidden = true; break;
      case 'drop-draft':
        if (await askBox('Throw away your unsaved changes?', '<p>The editor goes back to what is in the site’s studio.js now. This cannot be undone.</p>', 'Throw them away')) {
          data = clone(site); savedSnap = snap(site); selected = { news: null, upcoming: null };
          localStorage.removeItem(DRAFT_KEY);
          $('ed-banner').hidden = true;
          drawAll();
        }
        break;
    }
  });

  // Every field writes straight into the data as you type.
  document.addEventListener('input', (e) => {
    const t = e.target;
    const item = current();
    if (t.dataset.f && item) {
      const f = t.dataset.f;
      item[f] = t.type === 'checkbox' ? t.checked : t.value;
      if (f === 'title') {
        const h = document.querySelector('.ed-main h2');
        if (h) h.textContent = t.value || 'Untitled';
        // The address follows the title until the post has been on the site.
        if (!site.news.some((p) => p.id === item.id)) {
          item.id = uniqueId(t.value, data.news, item);
          selected.news = item.id;
          const lead = document.querySelector('.ed-main .ed-lead code');
          if (lead) lead.textContent = '#/news/' + item.id;
        }
      }
      changed(f === 'draft' || f === 'game');
    } else if (t.dataset.u && item) {
      item[t.dataset.u] = t.value;
      if (t.dataset.u === 'title') {
        const h = document.querySelector('.ed-main h2'); if (h) h.textContent = t.value || 'Untitled';
        if (!site.upcoming.some((d) => d.id === item.id)) { item.id = uniqueId(t.value, data.upcoming, item); selected.upcoming = item.id; }
      }
      changed(t.dataset.u === 'motif');
    } else if (t.dataset.s) {
      const k = t.dataset.s;
      data.studio[k] = k === 'about' ? t.value.split(/\n\s*\n/).map((s) => s.replace(/\s+/g, ' ').trim()).filter(Boolean) : t.value;
      changed();
    }
  });
  document.addEventListener('change', (e) => { if (e.target.matches('select, input[type="date"]')) changed(true); });

  // Pasting rich text (Word, Google Docs, a web page) keeps its shape; pasting a picture adds it.
  document.addEventListener('paste', async (e) => {
    if (e.target.id !== 'f-body') return;
    const cd = e.clipboardData;
    const pics = [...cd.files].filter(isPic);
    if (pics.length) {
      e.preventDefault();
      const p = current();
      for (const f of pics) { const src = await storePicture(f, p && p.id); if (src) insertBlock(`![](${src})`); }
      return;
    }
    const html = cd.getData('text/html');
    if (html && /<(p|h[1-6]|li|b|strong|i|em|a|br)\b/i.test(html)) {
      e.preventDefault();
      const text = htmlToText(html);
      if (text.includes('\n')) insertBlock(text); else insertAtCursor(text);
    }
  });

  // Ctrl+S saves.
  addEventListener('keydown', (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') { e.preventDefault(); saveToSite(); }
    if ((e.ctrlKey || e.metaKey) && e.target.id === 'f-body') {
      if (e.key.toLowerCase() === 'b') { e.preventDefault(); format('bold'); }
      if (e.key.toLowerCase() === 'i') { e.preventDefault(); format('italic'); }
    }
  });

  // Drag files anywhere.
  let dragDepth = 0;
  const hasFiles = (e) => [...(e.dataTransfer && e.dataTransfer.types || [])].includes('Files');
  addEventListener('dragenter', (e) => { if (!hasFiles(e)) return; e.preventDefault(); dragDepth++; $('ed-dropzone').hidden = false; });
  addEventListener('dragover', (e) => { if (hasFiles(e)) e.preventDefault(); });
  addEventListener('dragleave', () => { if (--dragDepth <= 0) { dragDepth = 0; $('ed-dropzone').hidden = true; } });
  addEventListener('drop', (e) => {
    if (!hasFiles(e)) return;
    e.preventDefault(); dragDepth = 0; $('ed-dropzone').hidden = true;
    importFiles(e.dataTransfer.files);
  });

  $('ed-save').addEventListener('click', saveToSite);
  $('ed-download').addEventListener('click', download);
  $('ed-import-btn').addEventListener('click', () => chooseFiles('import', ACCEPT_ALL));
  $('ed-preview-site').addEventListener('click', () => {
    keepDraft();
    const p = section === 'news' && current();
    window.open('index.html?preview=1' + (p ? '#/news/' + encodeURIComponent(p.id) : '#/home'), '_blank');
  });

  addEventListener('beforeunload', (e) => {
    // The draft is kept either way; this only warns if the site file is behind.
    if (dirty()) { e.preventDefault(); e.returnValue = ''; }
  });

  /* ================================================================ start */

  document.getElementById('ed-brand').innerHTML = Art.text('Site', { u: 2 }) + Art.text('Editor', { u: 2 });

  if (restoredDraft) {
    const when = new Date(restoredDraft.at).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' });
    const b = $('ed-banner');
    b.hidden = false;
    b.innerHTML = `<span><b>You have changes from ${esc(when)} that are not saved to the site yet.</b> They are open now.</span>
      <div class="row"><button type="button" class="btn ghost small" data-act="keep-draft">Keep going</button>
      <button type="button" class="btn ghost small ed-danger" data-act="drop-draft">Throw them away</button></div>`;
  }

  loadFolder().then(async () => {
    if (folder && folderOk) await checkFolderFile();
    drawFolder();
  });
  drawAll();
})();
