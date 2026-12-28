// ===== Cloud saves =====
// On the game's claude.ai link, browser storage can be blocked or cleared (it lives in a sandboxed frame), which lost saves.
// So every saved key (save slots, co-op characters, the Enemy Book, achievements, controls) is also kept on Claude's servers,
// privately, for the signed-in player, and brought back when the game opens. Anywhere else (the USB copy, a local server)
// claude.use doesn't exist and the game keeps using the browser alone, as before.
'use strict';
const Cloud = { on: false, db: null, col: null, pending: new Map(), busy: false, fails: 0, restored: 0 };
{
  const META = '__lotf_t', SYNC = k => /^gloam_/.test(k);
  const meta = (() => { try { return JSON.parse(store.raw.get(META)) || {}; } catch (e) { return {}; } })();
  const keepMeta = () => { try { store.raw.set(META, JSON.stringify(meta)); } catch (e) { } };
  // every change is stamped with its time, so the newer copy wins when the browser and the server disagree
  store.onChange((k, v) => { if (!SYNC(k)) return; meta[k] = Date.now(); keepMeta(); Cloud.pending.set(k, v); Cloud.flush(); });
  Cloud.flush = async () => {
    if (!Cloud.on || Cloud.busy || !Cloud.pending.size) return;
    const [k, v] = Cloud.pending.entries().next().value; Cloud.pending.delete(k); Cloud.busy = true;
    try { const d = Cloud.db.doc(Cloud.col + '/' + k); if (v === null) await d.delete(); else await d.set({ v, t: meta[k] || Date.now() }); Cloud.fails = 0; }
    catch (e) { if (!Cloud.pending.has(k)) Cloud.pending.set(k, v); Cloud.err = String(e && e.message || e); Cloud.fails++; }
    Cloud.busy = false;
    if (Cloud.pending.size) setTimeout(Cloud.flush, Cloud.fails ? Math.min(30000, 2000 * Cloud.fails) : 0);
  };
  // after a restore: things the game read at start-up read again
  Cloud.refresh = () => {
    try { if (typeof Ach !== 'undefined') Ach.got = JSON.parse(store.getItem('gloam_ach')) || {}; } catch (e) { }
    if (typeof Book !== 'undefined') Book.d = null;
    try { if (typeof PadMap !== 'undefined' && PadMap.load) PadMap.load(); } catch (e) { }
  };
  const start = async () => {
    if (!window.claude || typeof window.claude.use !== 'function') return; // not on the claude.ai link
    const [db, user] = await Promise.all([window.claude.use('db'), window.claude.use('user')]);
    if (!db || !user) return; // signed out, or the link can't reach the server: the browser alone keeps the saves
    const id = await user.id(); if (!id) return;
    Cloud.db = db; Cloud.col = 'data/users/' + id; // private to this player, even from the link's owner
    let snap = await db.collection(Cloud.col).get();
    for (let n = 0; n < 3 && snap.metadata && snap.metadata.fromCache; n++) { await new Promise(r => setTimeout(r, 2000)); snap = await db.collection(Cloud.col).get(); }
    const server = new Map(snap.docs.map(d => [d.id, d.data()]));
    for (const [k, { v, t }] of server) { // the server's copy wins where the browser has none, or an older one
      if (!SYNC(k) || typeof v !== 'string') continue;
      if (store.raw.get(k) === null || (t || 0) > (meta[k] || 0)) { if (store.raw.get(k) !== v) { store.raw.set(k, v); Cloud.restored++; } meta[k] = t || 0; }
    }
    keepMeta();
    for (const k of store.keys()) if (SYNC(k)) { const s = server.get(k); if (!s || (meta[k] || 0) > (s.t || 0)) Cloud.pending.set(k, store.raw.get(k)); } // the browser's newer things go up
    Cloud.on = true; Cloud.flush();
    if (Cloud.restored) Cloud.refresh();
  };
  Cloud.start = start;
  start().catch(e => { Cloud.err = String(e && e.message || e); });
  // when the page goes away (closed, or reloaded by an update), save where the player stands
  addEventListener('pagehide', () => { try { if (G.state === 'play' && G.save && G.save.created) saveGame(true); } catch (e) { } });
}
