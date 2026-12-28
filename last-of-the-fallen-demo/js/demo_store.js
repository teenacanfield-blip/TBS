// ===== Website demo: its own saves =====
// Loaded right after core.js. Every key the demo saves is stored as "lotfdemo.<key>", so the demo never reads or
// overwrites a save from anywhere else on this site (the full game was once playable here, and its saves are
// in the village, which the demo does not have).
'use strict';
{
  const P = 'lotfdemo.', r = store.raw, get = r.get, set = r.set, del = r.del, keys = r.keys;
  r.get = k => get(P + k);
  r.set = (k, v) => set(P + k, v);
  r.del = k => del(P + k);
  r.keys = () => keys().filter(k => k.startsWith(P)).map(k => k.slice(P.length));
}
