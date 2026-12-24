// ===== The branching skill tree: each branch forks into two paths, then a three-way pick, then one of two capstones =====
'use strict';
// node: id, row (0-4), col (0 left, 1 middle, 2 right), name, text, cost, req (any one of), grp (only one per group)
const TREE2 = {
  blade: { name: 'Blade', col: '#ff9a70', desc: 'Your staff hits harder and faster.', paths: ['Duelist', 'Fury'], nodes: [
    { id: 'b_keen', row: 0, col: 1, name: 'Keen Edge', text: '+10% staff damage.', cost: 1 },
    { id: 'b_duel', row: 1, col: 0, name: "Duelist's Eye", text: '+8% critical chance.', cost: 1, req: ['b_keen'], grp: 'b1', path: 'Duelist' },
    { id: 'b_fury', row: 1, col: 2, name: 'Quick Hands', text: 'Swing 12% faster.', cost: 1, req: ['b_keen'], grp: 'b1', path: 'Fury' },
    { id: 'b_exec', row: 2, col: 0, name: 'Executioner', text: 'Critical hits deal 2.25x damage instead of 1.75x.', cost: 1, req: ['b_duel'] },
    { id: 'b_frenzy', row: 2, col: 2, name: 'Frenzy', text: 'Each hit in a quick string adds +4% damage, up to +20%. Stop hitting for 2 seconds and it fades.', cost: 1, req: ['b_fury'] },
    { id: 'b_heavy', row: 3, col: 0, name: 'Heavy Blows', text: '+15% staff damage.', cost: 1, req: ['b_exec', 'b_frenzy'], grp: 'b3' },
    { id: 'b_reach', row: 3, col: 1, name: 'Long Reach', text: 'Your staff reaches a quarter farther.', cost: 1, req: ['b_exec', 'b_frenzy'], grp: 'b3' },
    { id: 'b_sky', row: 3, col: 2, name: 'Skybreaker', text: 'Downward strikes deal +40% damage.', cost: 1, req: ['b_exec', 'b_frenzy'], grp: 'b3' },
    { id: 'b_reaper', row: 4, col: 0, name: 'Reaper', text: '+20% damage and +5% critical chance.', cost: 2, req: ['b_heavy', 'b_reach', 'b_sky'], grp: 'b4' },
    { id: 'b_blood', row: 4, col: 2, name: 'Bloodthirst', text: 'Every enemy you finish off heals you 2 health.', cost: 2, req: ['b_heavy', 'b_reach', 'b_sky'], grp: 'b4' }] },
  ward: { name: 'Bulwark', col: '#9ad0ff', desc: 'A tougher body and better protection.', paths: ['Juggernaut', 'Evader'], nodes: [
    { id: 'w_skin', row: 0, col: 1, name: 'Thick Skin', text: '+8 max health.', cost: 1 },
    { id: 'w_brace', row: 1, col: 0, name: 'Braced', text: '+2 defense.', cost: 1, req: ['w_skin'], grp: 'w1', path: 'Juggernaut' },
    { id: 'w_nimble', row: 1, col: 2, name: 'Nimble', text: 'Move 7% faster.', cost: 1, req: ['w_skin'], grp: 'w1', path: 'Evader' },
    { id: 'w_iron', row: 2, col: 0, name: 'Iron Heart', text: '+12 max health.', cost: 1, req: ['w_brace'] },
    { id: 'w_slip', row: 2, col: 2, name: 'Slip Away', text: 'Nothing can hurt you while you dash.', cost: 1, req: ['w_nimble'] },
    { id: 'w_fort', row: 3, col: 0, name: 'Fortress', text: '+3 defense.', cost: 1, req: ['w_iron', 'w_slip'], grp: 'w3' },
    { id: 'w_spite', row: 3, col: 1, name: 'Spiteful Shell', text: 'When you get hurt, a burst of light hits every enemy close to you.', cost: 1, req: ['w_iron', 'w_slip'], grp: 'w3' },
    { id: 'w_guard', row: 3, col: 2, name: 'Steady Guard', text: 'After a hit you stay safe 50% longer.', cost: 1, req: ['w_iron', 'w_slip'], grp: 'w3' },
    { id: 'w_armor', row: 4, col: 0, name: 'Born in Armor', text: 'No armor ever slows you down, whatever your path.', cost: 2, req: ['w_fort', 'w_spite', 'w_guard'], grp: 'w4' },
    { id: 'w_stand', row: 4, col: 2, name: 'Last Stand', text: 'Once in each area, a blow that would knock you down leaves you on 1 health instead.', cost: 2, req: ['w_fort', 'w_spite', 'w_guard'], grp: 'w4' }] },
  lantern: { name: 'Lantern', col: '#ffe08a', desc: 'Your skills burn brighter.', paths: ['Pyre', 'Ember'], nodes: [
    { id: 'l_kindle', row: 0, col: 1, name: 'Kindle', text: 'Skills deal 15% more damage.', cost: 1 },
    { id: 'l_pyre', row: 1, col: 0, name: 'Wildfire', text: 'Skills deal 25% more damage.', cost: 1, req: ['l_kindle'], grp: 'l1', path: 'Pyre' },
    { id: 'l_thrift', row: 1, col: 2, name: 'Thrift', text: 'Skills cost 20% less glow.', cost: 1, req: ['l_kindle'], grp: 'l1', path: 'Ember' },
    { id: 'l_sear', row: 2, col: 0, name: 'Searing', text: 'Skills land critical hits 15% more often.', cost: 1, req: ['l_pyre'] },
    { id: 'l_deep', row: 2, col: 2, name: 'Deep Flame', text: '+30 max glow.', cost: 1, req: ['l_thrift'] },
    { id: 'l_siphon', row: 3, col: 0, name: 'Glow Siphon', text: 'Staff hits give 50% more glow.', cost: 1, req: ['l_sear', 'l_deep'], grp: 'l3' },
    { id: 'l_hearth', row: 3, col: 1, name: 'Hearthlight', text: 'Your focus heals restore 40% more health.', cost: 1, req: ['l_sear', 'l_deep'], grp: 'l3' },
    { id: 'l_warm', row: 3, col: 2, name: 'Warm Glow', text: 'You enter every area with full glow.', cost: 1, req: ['l_sear', 'l_deep'], grp: 'l3' },
    { id: 'l_undying', row: 4, col: 0, name: 'Undying Flame', text: 'Glow slowly refills by itself. Skills +10%.', cost: 2, req: ['l_siphon', 'l_hearth', 'l_warm'], grp: 'l4' },
    { id: 'l_lord', row: 4, col: 2, name: 'Lantern Lord', text: 'Every skill you cast also heals you 1 health.', cost: 2, req: ['l_siphon', 'l_hearth', 'l_warm'], grp: 'l4' }] }
};
const TNODE = {}; for (const b in TREE2) for (const n of TREE2[b].nodes) { n.b = b; TNODE[n.id] = n; }
const RESPEC_GL = 15; // glimmer per point to unlearn the tree

function tHas(c, id) { return !!(c && c.tree && c.tree.n && c.tree.n[id]); }
function tSpent(c) { let s = 0; for (const id in ((c.tree && c.tree.n) || {})) if (c.tree.n[id] && TNODE[id]) s += TNODE[id].cost; return s; }
function tState(c, n) { // 'have' | 'open' | 'locked' | 'closed' (another choice in its group was taken)
  if (tHas(c, n.id)) return 'have';
  if (n.grp && TREE2[n.b].nodes.some(o => o.grp === n.grp && o.id !== n.id && tHas(c, o.id))) return 'closed';
  if (n.req && !n.req.some(r => tHas(c, r))) {
    // a node under a closed path is closed too
    if (n.req.every(r => tState(c, TNODE[r]) === 'closed')) return 'closed';
    return 'locked';
  }
  return 'open';
}

// old saves had a straight line of five per branch: give their points back
{ const o = ensureGear; ensureGear = function (c) {
  o(c); if (!c) return;
  if (!c.tree || c.tree.v !== 2) {
    const old = c.tree || {}, cost = [1, 1, 1, 1, 2]; let back = 0;
    for (const b of ['blade', 'ward', 'lantern']) for (let j = 0; j < Math.min(5, old[b] || 0); j++) back += cost[j];
    c.tree = { v: 2, n: {} }; c.treePts = (c.treePts || 0) + back; if (back) c.treeRefund = back;
  }
}; }

// ---------- what the nodes do ----------
{
  const P = Player.prototype, wrap = (name, fn) => { const o = P[name]; P[name] = function () { return fn.call(this, o.apply(this, arguments), arguments); }; };
  const H = (p, id) => tHas(p.char, id);
  wrap('maxHp', function (v) { return v + (H(this, 'w_skin') ? 8 : 0) + (H(this, 'w_iron') ? 12 : 0); });
  wrap('defense', function (v) { return v + (H(this, 'w_brace') ? 2 : 0) + (H(this, 'w_fort') ? 3 : 0); });
  wrap('damage', function (v) { return Math.round(v * (1 + (H(this, 'b_keen') ? 0.1 : 0) + (H(this, 'b_heavy') ? 0.15 : 0) + (H(this, 'b_reaper') ? 0.2 : 0))); });
  wrap('critChance', function (v) { return v + (H(this, 'b_duel') ? 0.08 : 0) + (H(this, 'b_reaper') ? 0.05 : 0) + (this._skillHit && H(this, 'l_sear') ? 0.15 : 0); });
  wrap('speed', function (v) { return v * (H(this, 'w_nimble') ? 1.07 : 1); });
  wrap('atkCool', function (v) { return Math.round(v * (H(this, 'b_fury') ? 0.88 : 1)); });
  wrap('maxGlow', function (v) { return v + (H(this, 'l_deep') ? 30 : 0); });
  wrap('attackBox', function (b) {
    if (!H(this, 'b_reach')) return b;
    if (this.atkDir === 'up') { b.y -= 7; b.h += 7; } else if (this.atkDir === 'down') b.h += 7; else { b.w += 7; if (this.face < 0) b.x -= 7; }
    return b;
  });
  P.skillMul = function () { return 1 + (H(this, 'l_kindle') ? 0.15 : 0) + (H(this, 'l_pyre') ? 0.25 : 0) + (H(this, 'l_undying') ? 0.1 : 0); };
  P.skillCost = function (S) { return Math.round(S.cost * (H(this, 'l_thrift') ? 0.8 : 1)); };

  const oa = P.applyHits; P.applyHits = function (hb, dmg, dir, opts) {
    this._skillHit = !!(opts && opts.skill); this._hitDir = dir; const g0 = this.glow;
    try { return oa.apply(this, arguments); } finally {
      if (!this._skillHit && this.glow > g0 && H(this, 'l_siphon')) this.glow = Math.min(this.maxGlow(), this.glow + (this.glow - g0) * 0.5);
      this._skillHit = false; this._hitDir = null;
    }
  };
  const oc = P.cast; P.cast = function () { const g0 = this.glow, r = oc.apply(this, arguments); if (this.glow < g0 && H(this, 'l_lord')) this.heal(1); return r; };
  const oh = P.heal; P.heal = function (n, quiet) { if (this.healT >= 52 && H(this, 'l_hearth')) n = Math.round(n * 1.4); return oh.call(this, n, quiet); };
  const ohu = P.hurt; P.hurt = function (raw, fromX, hazard) {
    if (!hazard && this.dashT > 0 && H(this, 'w_slip')) return; // Slip Away
    const hp0 = this.hp, r = ohu.apply(this, arguments);
    if (this.hp < hp0 && !this.remote) {
      if (H(this, 'w_guard')) this.inv = Math.max(this.inv, 120);
      if (!hazard && H(this, 'w_spite') && !this.downed) {
        FX.ring(this.cx, this.cy, '#9ad0ff', 44); Audio2.fx('clank', 0.6);
        const d = Math.round(this.damage() * 0.6) + 2;
        for (const e of G.enemies) if (!e.dead && Math.abs(e.cx - this.cx) < 52 && Math.abs(e.cy - this.cy) < 44) hitEnemy(e, d, [sign(e.cx - this.cx) || 1, 0], false, this);
      }
    }
    return r;
  };
  const od = P.die; P.die = function () {
    if (!this.remote && H(this, 'w_stand') && !this._standUsed) {
      this._standUsed = true; this.hp = 1; this.inv = 100; UI.toast((UI.locals().length > 1 ? this.char.name + ': ' : '') + 'Last Stand!');
      FX.ring(this.cx, this.cy, '#9ad0ff', 36); FX.burst(this.cx, this.cy, '#ffffff', 20); Audio2.fx('levelup', 0.6); return;
    }
    return od.apply(this, arguments);
  };
  const ou = P.update; P.update = function () {
    const r = ou.apply(this, arguments);
    if (!this.remote && !this.downed) {
      if (H(this, 'l_undying') && this.glow < this.maxGlow()) this.glow = Math.min(this.maxGlow(), this.glow + 0.03);
      if (this.frenzyT > 0 && --this.frenzyT === 0) this.frenzy = 0;
    }
    return r;
  };
}
// hits: executioner crits, frenzy stacks, skybreaker; and who landed the blow, for bloodthirst
{ const o = hitEnemy; hitEnemy = function (e, d, kb, crit, src) {
  if (src && src.char && !src.remote) {
    let m = 1;
    if (crit && tHas(src.char, 'b_exec')) m *= 2.25 / 1.75;
    if (src._hitDir === 'down' && !src._skillHit && tHas(src.char, 'b_sky')) m *= 1.4;
    if (tHas(src.char, 'b_frenzy')) { m *= 1 + 0.04 * (src.frenzy || 0); src.frenzy = Math.min(5, (src.frenzy || 0) + 1); src.frenzyT = 120; }
    d = Math.max(1, Math.round(d * m)); e.lastHitBy = src;
  }
  return o.call(this, e, d, kb, crit, src);
}; }
{ const o = killEnemy; killEnemy = function (e) {
  const r = o.apply(this, arguments), p = e.lastHitBy;
  if (p && p.char && !p.remote && !p.downed && tHas(p.char, 'b_blood')) { p.heal(2); FX.burst(p.cx, p.cy, '#ff6070', 6); }
  return r;
}; }
{ const o = loadRoom; loadRoom = function () {
  const r = o.apply(this, arguments);
  for (const p of G.players) if (!p.remote) { p._standUsed = false; p.frenzy = 0; if (tHas(p.char, 'l_warm')) p.glow = p.maxGlow(); }
  return r;
}; }
{ const o = fitOf; fitOf = function (c, type) {
  const f = o(c, type);
  if (f && tHas(c, 'w_armor') && (f.spdMul || f.atkMul)) return { defMul: f.defMul, note: f.defMul ? f.note : 'Born in Armor: this never slows you.' };
  return f;
}; }

// ---------- the screen ----------
function drawBranch(ctx, x, y, w, c, b, sel) {
  const T = TREE2[b], cols = [x + Math.round(w * 0.17), x + Math.round(w / 2), x + Math.round(w * 0.83)], rowY = r => y + 22 + r * 21;
  drawText(ctx, T.name, x + w / 2, y, T.col, { align: 'center' });
  drawText(ctx, T.paths[0], cols[0], y + 10, C_DIM, { align: 'center' }); drawText(ctx, T.paths[1], cols[2], y + 10, C_DIM, { align: 'center' });
  const pos = n => [cols[n.col] + 0.5, rowY(n.row) + 0.5];
  for (const n of T.nodes) for (const rq of n.req || []) { // links
    const a = pos(TNODE[rq]), z = pos(n), lit = tHas(c, rq) && tHas(c, n.id), dead = tState(c, n) === 'closed' || tState(c, TNODE[rq]) === 'closed';
    ctx.strokeStyle = lit ? T.col : dead ? '#231e28' : '#4a4252'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(z[0], z[1]); ctx.stroke();
  }
  for (const n of T.nodes) {
    const [nx, ny] = pos(n), st = tState(c, n), r = n.row === 4 ? 6 : n.row === 0 ? 5 : 4;
    ctx.fillStyle = OUTLINE; ctx.beginPath(); ctx.arc(nx, ny, r + 1, 0, 7); ctx.fill();
    ctx.fillStyle = st === 'have' ? T.col : st === 'open' ? '#5a5060' : st === 'closed' ? '#16121a' : '#2a2430'; ctx.beginPath(); ctx.arc(nx, ny, r, 0, 7); ctx.fill();
    if (st === 'open' && c.treePts >= n.cost) { ctx.strokeStyle = rgba(T.col, 0.5 + Math.sin(G.frame / 9) * 0.3); ctx.beginPath(); ctx.arc(nx, ny, r + 2, 0, 7); ctx.stroke(); }
    if (st === 'closed') { ctx.strokeStyle = '#3a3040'; ctx.beginPath(); ctx.moveTo(nx - 2, ny - 2); ctx.lineTo(nx + 2, ny + 2); ctx.moveTo(nx + 2, ny - 2); ctx.lineTo(nx - 2, ny + 2); ctx.stroke(); }
    if (sel && sel.id === n.id && G.frame % 40 < 30) { ctx.strokeStyle = '#ffffff'; ctx.beginPath(); ctx.arc(nx, ny, r + 4, 0, 7); ctx.stroke(); }
  }
  return rowY(4) + 12;
}
PANELS.tree = function (o = {}) {
  const p = (UI.actor && !UI.actor.remote && UI.actor) || G.players.find(q => !q.remote), c = p.char; ensureGear(c);
  const back = o.back || (o.own ? () => UI.close() : () => UI.open(PANELS.pause()));
  const keys = Object.keys(TREE2); let bi = 0, confirmReset = false;
  if (c.treeRefund) { const n0 = c.treeRefund; setTimeout(() => UI.toast('The skill tree has grown branches! Your ' + n0 + ' points were given back.'), 300); c.treeRefund = 0; }
  const cyc = s => { bi = (bi + s + keys.length) % keys.length; confirmReset = false; };
  const learn = n => {
    const st = tState(c, n);
    if (st === 'have') return;
    if (st === 'closed') { UI.toast('You chose another skill here. Unlearn the tree to pick this one.'); Audio2.fx('wrong', 0.5); return; }
    if (st === 'locked') { UI.toast('Learn a skill that leads to this one first.'); Audio2.fx('wrong', 0.5); return; }
    if (c.treePts < n.cost) { UI.toast('Not enough points. Beat dungeon bosses to earn more.'); Audio2.fx('wrong', 0.5); return; }
    c.treePts -= n.cost; c.tree.n[n.id] = 1; Audio2.fx('levelup'); FX.ring(p.cx, p.cy, TREE2[n.b].col, 30);
    UI.toast(n.name + ' learned!' + (n.grp ? '  The other choice here is now closed.' : '')); p.hp = Math.min(p.hp, p.maxHp()); p.glow = Math.min(p.glow, p.maxGlow());
    if (!Net.isGuest) saveGame();
  };
  const ROWNAME = ['Root', 'Pick a path', 'Path skill', 'Pick one of three', 'Capstone: pick one'];
  return { menu: true, title: 'Skill Tree', w: 450, h: 226, listFrac: 0.5, rowH: 11,
    subtitle: () => 'Points: ' + c.treePts + '  \u00B7  spent: ' + tSpent(c) + '  \u00B7  dungeon bosses give points',
    side: (ctx, x, y, w, h, it) => {
      const n = it && it.node, desc = it && it.desc;
      if (h >= 150) { const ey = drawBranch(ctx, x, y, w, c, keys[bi], n); if (desc) wrapText(desc, w).slice(0, 4).forEach((l, i) => drawText(ctx, l, x, ey + i * 10, C_TXT)); }
      else if (desc) wrapText(desc, w).forEach((l, i) => drawText(ctx, l, x, y + i * 10, C_TXT));
    },
    items: () => {
      const b = keys[bi], T = TREE2[b];
      return [
        { label: 'Branch', value: () => '\u2190 ' + T.name + ' \u2192', vcol: T.col, left: () => cyc(-1), right: () => cyc(1), act: () => cyc(1), desc: T.name + ': ' + T.desc + '  It splits into the ' + T.paths[0] + ' and ' + T.paths[1] + ' paths. Press \u2190 \u2192 to see the other branches.' },
        ...T.nodes.map(n => { const st = () => tState(c, n);
          return { node: n, label: (n.row ? '  ' : '') + (n.grp ? '\u00B7 ' : '') + n.name,
            lcol: st() === 'have' ? T.col : st() === 'open' ? C_TXT : C_DIM,
            value: () => ({ have: 'learned', open: n.cost + ' pt' + (n.cost > 1 ? 's' : ''), locked: 'locked', closed: 'closed' })[st()],
            vcol: st() === 'have' ? C_GOOD : st() === 'open' && c.treePts >= n.cost ? C_HI : C_DIM,
            desc: ROWNAME[n.row] + (n.path ? ' (' + n.path + ')' : '') + ':  ' + n.text + (n.grp ? '  Choosing it closes the other ' + (n.row === 3 ? 'two.' : 'one.') : ''),
            act: () => learn(n) }; }),
        { label: confirmReset ? 'Press again!' : 'Unlearn tree', value: () => tSpent(c) ? tSpent(c) * RESPEC_GL + ' glimmer' : '-', vcol: confirmReset ? C_BAD : C_DIM,
          desc: 'Get every point back to try another build. Costs ' + RESPEC_GL + ' glimmer per point spent.',
          act: () => {
            const s = tSpent(c); if (!s) { UI.toast('Nothing learned yet.'); return; }
            if ((c.glimmer || 0) < s * RESPEC_GL) { UI.toast('You need ' + s * RESPEC_GL + ' glimmer to unlearn the tree.'); Audio2.fx('wrong', 0.5); return; }
            if (!confirmReset) { confirmReset = true; return; }
            c.glimmer -= s * RESPEC_GL; c.tree.n = {}; c.treePts += s; confirmReset = false; p.hp = Math.min(p.hp, p.maxHp()); p.glow = Math.min(p.glow, p.maxGlow());
            Audio2.fx('shrine'); UI.toast('Tree unlearned. ' + s + ' points are yours to spend again.'); if (!Net.isGuest) saveGame();
          } },
        { label: 'Back', act: back }];
    }, onBack: back, hint: '\u2190\u2192: branch   A/Enter: learn   B/Esc: back' };
};
