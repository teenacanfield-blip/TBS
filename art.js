/* Cover art for the arcade.
 *
 * Every picture on this site is drawn here, in code — there are no image files
 * to lose, resize or wait for. Each function returns SVG markup that gets
 * dropped straight into the page, so CSS can animate it (the fire flickers, the
 * saucer bobs, the stars twinkle).
 *
 * The art is deliberately blocky: `shape-rendering="crispEdges"` on the root
 * <svg> keeps every edge hard, which matches the pixel art inside both games.
 */

const Art = (() => {

  /* ---- tiny helpers ------------------------------------------------ */

  const R = (x, y, w, h, fill, attr = '') =>
    `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${fill}"${attr}/>`;

  // Several covers share one page, and a gradient is looked up by id across the
  // whole document — so every drawing gets its own namespace for its <defs>.
  let seq = 0;
  const namespace = () => `a${++seq}`;

  // A repeatable random number generator. Same seed always draws the same
  // scene, so the art never shuffles around between page loads.
  const rng = (seed) => {
    let s = seed >>> 0;
    return () => {
      s = (s * 1664525 + 1013904223) >>> 0;
      return s / 4294967296;
    };
  };

  // A triangle built out of stacked bars, widest at the bottom.
  const triUp = (cx, baseY, rows, u, fill) => {
    let s = '';
    for (let i = 0; i < rows; i++) {
      const w = (rows - i) * 2 * u;
      s += R(cx - w / 2, baseY - (i + 1) * u, w, u, fill);
    }
    return s;
  };

  // The same triangle upside down, for stalactites.
  const triDown = (cx, topY, rows, u, fill) => {
    let s = '';
    for (let i = 0; i < rows; i++) {
      const w = (rows - i) * 2 * u;
      s += R(cx - w / 2, topY + i * u, w, u, fill);
    }
    return s;
  };

  // A pine: trunk plus two overlapping canopies.
  const pine = (cx, baseY, u, leaf, trunk) =>
    R(cx - u, baseY - u * 3, u * 2, u * 3, trunk) +
    triUp(cx, baseY - u * 2, 4, u, leaf) +
    triUp(cx, baseY - u * 5, 3, u, leaf);

  // A little person: head, torso, two legs. Reads as a character at any size.
  const person = (x, y, u, skin, shirt, legs) =>
    R(x + u, y, u * 3, u * 3, skin) +          // head
    R(x, y + u * 3, u * 5, u * 4, shirt) +     // body + arms
    R(x + u, y + u * 7, u, u * 3, legs) +      // left leg
    R(x + u * 3, y + u * 7, u, u * 3, legs);   // right leg

  /* ---- a 5x7 bitmap font ------------------------------------------- */
  /* Same trick the games use for their own text: each letter is a little grid,
     and every lit cell becomes one square. Drawn as SVG so it scales to any
     size and still lands on hard pixel edges. */

  const GLYPHS = {
    A: '01110 10001 10001 11111 10001 10001 10001',
    B: '11110 10001 10001 11110 10001 10001 11110',
    C: '01110 10001 10000 10000 10000 10001 01110',
    D: '11100 10010 10001 10001 10001 10010 11100',
    E: '11111 10000 10000 11110 10000 10000 11111',
    F: '11111 10000 10000 11110 10000 10000 10000',
    G: '01110 10001 10000 10111 10001 10001 01111',
    H: '10001 10001 10001 11111 10001 10001 10001',
    I: '11111 00100 00100 00100 00100 00100 11111',
    J: '00111 00010 00010 00010 00010 10010 01100',
    K: '10001 10010 10100 11000 10100 10010 10001',
    L: '10000 10000 10000 10000 10000 10000 11111',
    M: '10001 11011 10101 10101 10001 10001 10001',
    N: '10001 11001 10101 10011 10001 10001 10001',
    O: '01110 10001 10001 10001 10001 10001 01110',
    P: '11110 10001 10001 11110 10000 10000 10000',
    Q: '01110 10001 10001 10001 10101 10010 01101',
    R: '11110 10001 10001 11110 10100 10010 10001',
    S: '01111 10000 10000 01110 00001 00001 11110',
    T: '11111 00100 00100 00100 00100 00100 00100',
    U: '10001 10001 10001 10001 10001 10001 01110',
    V: '10001 10001 10001 10001 10001 01010 00100',
    W: '10001 10001 10001 10101 10101 11011 10001',
    X: '10001 10001 01010 00100 01010 10001 10001',
    Y: '10001 10001 01010 00100 00100 00100 00100',
    Z: '11111 00001 00010 00100 01000 10000 11111',
    0: '01110 10001 10011 10101 11001 10001 01110',
    1: '00100 01100 00100 00100 00100 00100 01110',
    2: '01110 10001 00001 00010 00100 01000 11111',
    3: '11111 00010 00100 00010 00001 10001 01110',
    4: '00010 00110 01010 10010 11111 00010 00010',
    5: '11111 10000 11110 00001 00001 10001 01110',
    6: '00110 01000 10000 11110 10001 10001 01110',
    7: '11111 00001 00010 00100 01000 01000 01000',
    8: '01110 10001 10001 01110 10001 10001 01110',
    9: '01110 10001 10001 01111 00001 00010 01100',
    '&': '01100 10010 10100 01000 10101 10010 01101',
    '.': '00000 00000 00000 00000 00000 01100 01100',
    ',': '00000 00000 00000 00000 01100 01100 01000',
    '!': '00100 00100 00100 00100 00100 00000 00100',
    '?': '01110 10001 00001 00010 00100 00000 00100',
    "'": '00100 00100 01000 00000 00000 00000 00000',
    '’': '00100 00100 01000 00000 00000 00000 00000',
    '-': '00000 00000 00000 11111 00000 00000 00000',
    ':': '00000 01100 01100 00000 01100 01100 00000',
    '/': '00001 00010 00010 00100 01000 01000 10000',
    '+': '00000 00100 00100 11111 00100 00100 00000',
    /* An acute over a slightly squashed E, so a fan game can be spelled the
       way it is spelled. */
    'É': '00010 11111 10000 11110 10000 10000 11111',
    '(': '00010 00100 01000 01000 01000 00100 00010',
    ')': '01000 00100 00010 00010 00010 00100 01000',
  };

  const GLYPH_W = 5, GLYPH_H = 7, TRACK = 1, LEAD = 2;

  // Break a string into lines of at most `max` characters, on spaces.
  const wrapText = (str, max) => {
    if (!max) return [str];
    const out = [];
    let line = '';
    for (const word of str.split(' ')) {
      if (!line) line = word;
      else if ((line + ' ' + word).length <= max) line += ' ' + word;
      else { out.push(line); line = word; }
    }
    if (line) out.push(line);
    return out;
  };

  /* Renders `str` as pixel letters. `u` is the size of one pixel, `wrap` the
     longest line allowed. Colour comes from CSS (`currentColor`), so a heading
     tints itself the same way ordinary text would. */
  const text = (str, { u = 4, wrap = 0, fill = 'currentColor', cls = '' } = {}) => {
    const lines = wrapText(String(str).toUpperCase().trim(), wrap);
    const cols = Math.max(...lines.map((l) => l.length));
    const w = cols * (GLYPH_W + TRACK) - TRACK;
    const h = lines.length * (GLYPH_H + LEAD) - LEAD;

    let body = '';
    lines.forEach((line, li) => {
      const oy = li * (GLYPH_H + LEAD);
      [...line].forEach((ch, ci) => {
        const rows = GLYPHS[ch];
        if (!rows) return;                       // spaces and anything unknown
        const ox = ci * (GLYPH_W + TRACK);
        rows.split(' ').forEach((row, y) => {
          for (let x = 0; x < GLYPH_W; x++) {
            if (row[x] === '1') body += R(ox + x, oy + y, 1, 1, fill);
          }
        });
      });
    });

    return `<svg class="pixtext ${cls}" viewBox="0 0 ${w} ${h}" width="${w * u}" height="${h * u}"
      xmlns="http://www.w3.org/2000/svg" shape-rendering="crispEdges"
      role="img" aria-label="${String(str).replace(/[&<>"]/g, '')}">${body}</svg>`;
  };

  /* ---- scene 1: The 13 Dynasties ----------------------------------- */
  /* Dusk on the surface — treeline, campfire, the cave mouth that leads
     down into the Undergrove. */

  /* `focal` is where the subject of the scene sits across the frame, as a
     fraction of the width. Wide banners put it right of centre so the title
     text on the left never lands on top of it; tall capsules centre it. */
  const dynastiesScene = (w, h, focal, ns) => {
    const rand = rng(1313);
    const horizon = h * 0.63;
    let s = '';

    s += R(0, 0, w, horizon, `url(#${ns}-dyn-sky)`);

    // Stars, thinning out as they approach the warm part of the sky.
    for (let i = 0; i < 70; i++) {
      const x = Math.floor(rand() * w);
      const y = Math.floor(rand() * horizon * 0.72);
      const size = rand() > 0.85 ? 3 : 2;
      const delay = (rand() * 4).toFixed(2);
      s += R(x, y, size, size, '#dfe8ff',
        ` opacity="${(0.25 + rand() * 0.6).toFixed(2)}" class="tw" style="animation-delay:${delay}s"`);
    }

    // Moon.
    const mx = w * 0.81, my = horizon * 0.26;
    s += `<circle cx="${mx}" cy="${my}" r="${h * 0.19}" fill="url(#${ns}-dyn-moonglow)"/>`;
    s += `<circle cx="${mx}" cy="${my}" r="${h * 0.062}" fill="#f4efdc"/>`;
    s += `<circle cx="${mx + h * 0.022}" cy="${my - h * 0.014}" r="${h * 0.014}" fill="#e2dcc4" opacity="0.7"/>`;
    s += `<circle cx="${mx - h * 0.021}" cy="${my + h * 0.02}" r="${h * 0.01}" fill="#e2dcc4" opacity="0.55"/>`;

    // Two ridgelines of hills, the far one paler.
    const ridge = (baseY, amp, fill, step) => {
      let d = `M0 ${h} L0 ${baseY}`;
      for (let x = 0; x <= w; x += step) {
        const y = baseY - Math.sin(x / (w / 5.5)) * amp - Math.sin(x / (w / 17)) * (amp * 0.4);
        d += ` L${x} ${Math.round(y)}`;
      }
      return `<path d="${d} L${w} ${h} Z" fill="${fill}"/>`;
    };
    s += ridge(horizon - h * 0.05, h * 0.055, '#1b2947', Math.max(6, w / 90));
    s += ridge(horizon - h * 0.01, h * 0.03, '#14243c', Math.max(5, w / 120));

    // Distant treeline sitting on the horizon.
    for (let x = -10; x < w + 20; x += Math.max(9, w / 70)) {
      const u = 2 + Math.floor(rand() * 2);
      s += pine(x + rand() * 6, horizon + 3, u, '#132a1a', '#0f2015');
    }

    // Ground.
    s += R(0, horizon, w, h - horizon, `url(#${ns}-dyn-ground)`);
    for (let i = 0; i < 220; i++) {
      const y = horizon + rand() * (h - horizon);
      const depth = (y - horizon) / (h - horizon);
      s += R(Math.floor(rand() * w), Math.floor(y), 2 + Math.floor(depth * 3), 2,
        rand() > 0.5 ? '#3a6b35' : '#274d26', ` opacity="${(0.35 + depth * 0.4).toFixed(2)}"`);
    }

    // Cave mouth: the way down to the Undergrove.
    const cx = w * Math.min(0.93, focal + 0.29), cy = horizon + (h - horizon) * 0.18;
    s += `<path d="M${cx - w * 0.11} ${cy + h * 0.16} Q${cx} ${cy - h * 0.13} ${cx + w * 0.13} ${cy + h * 0.16} Z" fill="#2b2b33"/>`;
    s += `<path d="M${cx - w * 0.068} ${cy + h * 0.16} Q${cx + w * 0.004} ${cy - h * 0.05} ${cx + w * 0.078} ${cy + h * 0.16} Z" fill="#07080c"/>`;
    s += `<path d="M${cx - w * 0.03} ${cy + h * 0.16} Q${cx + w * 0.004} ${cy + h * 0.03} ${cx + w * 0.038} ${cy + h * 0.16} Z" fill="#2a1440" opacity="0.85" class="pulse-slow"/>`;

    // Campfire and the pool of light around it.
    const fx = w * focal, fy = horizon + (h - horizon) * 0.62;
    s += `<ellipse cx="${fx}" cy="${fy}" rx="${w * 0.2}" ry="${h * 0.17}" fill="url(#${ns}-dyn-fireglow)" class="flick"/>`;
    for (let i = -3; i <= 3; i++) {
      s += R(fx + i * 9 - 4, fy + 4, 9, 6, i % 2 ? '#6c6a63' : '#585650');
    }
    s += R(fx - 22, fy - 2, 44, 6, '#4a3527');
    s += R(fx - 16, fy - 7, 32, 6, '#5c412e');
    s += `<g class="flick">`;
    s += triUp(fx, fy - 6, 5, 4, '#e8641f');
    s += triUp(fx, fy - 8, 4, 3.5, '#ffa32e');
    s += triUp(fx, fy - 9, 3, 3, '#ffe066');
    s += `</g>`;

    // The two of you, sat either side of it.
    s += person(fx - w * 0.075, fy - h * 0.115, Math.max(3, h * 0.011), '#e0a978', '#4b7f43', '#2f4a6b');
    s += person(fx + w * 0.045, fy - h * 0.105, Math.max(3, h * 0.0102), '#c98d63', '#8a4b3a', '#3b3b52');

    // Big pines in the near ground, framing the shot.
    s += pine(w * 0.1, h * 1.0, Math.max(6, h * 0.026), '#12331a', '#241a12');
    s += pine(w * 0.21, h * 0.97, Math.max(5, h * 0.019), '#173d1f', '#241a12');
    s += pine(w * Math.max(0.33, focal - 0.27), h * 1.02, Math.max(5, h * 0.021), '#12331a', '#241a12');

    return s;
  };

  /* ---- scene 2: Ugg & the Undersaucer ------------------------------ */
  /* Inside the cave that lies to you — floating bricks, crystals, and one
     caveman with a flying saucer bolted to his underside. */

  const uggScene = (w, h, focal, ns) => {
    const rand = rng(5050);
    const beam = Math.min(0.92, focal + 0.24);   // the mothership sits above and behind him
    let s = '';

    s += R(0, 0, w, h, `url(#${ns}-ugg-cave)`);

    // Rock strata across the back wall.
    for (let i = 0; i < 9; i++) {
      const y = (i / 9) * h + rand() * 14;
      s += `<path d="M0 ${y} Q${w * 0.3} ${y - 18} ${w * 0.6} ${y + 10} T${w} ${y - 6} L${w} ${y + 9} Q${w * 0.6} ${y + 25} ${w * 0.3} ${y + 3} T0 ${y + 15} Z"
        fill="#1d0f33" opacity="${(0.2 + rand() * 0.3).toFixed(2)}"/>`;
    }

    // Light from the mothership, far above.
    s += `<path d="M${w * (beam - 0.09)} 0 L${w * (beam + 0.09)} 0 L${w * (beam + 0.21)} ${h} L${w * (beam - 0.29)} ${h} Z" fill="url(#${ns}-ugg-beam)" opacity="0.5"/>`;
    s += `<ellipse cx="${w * beam}" cy="${h * 0.055}" rx="${w * 0.075}" ry="${h * 0.022}" fill="#3b2a63"/>`;
    s += `<ellipse cx="${w * beam}" cy="${h * 0.045}" rx="${w * 0.04}" ry="${h * 0.026}" fill="#4b3780"/>`;
    for (let i = -2; i <= 2; i++) {
      s += R(w * beam + i * (w * 0.026) - 3, h * 0.062, 6, 5, '#8de8ff',
        ` class="pulse" style="animation-delay:${(i * 0.3).toFixed(1)}s"`);
    }

    // Stalactites down from the ceiling, stalagmites up from the floor.
    for (let i = 0; i < 16; i++) {
      const x = rand() * w;
      const rows = 3 + Math.floor(rand() * 6);
      const u = 4 + rand() * 4;
      s += triDown(x, -2, rows, u, rand() > 0.5 ? '#241338' : '#190c2a');
    }
    for (let i = 0; i < 12; i++) {
      const x = rand() * w;
      const rows = 2 + Math.floor(rand() * 5);
      const u = 4 + rand() * 4;
      s += triUp(x, h + 2, rows, u, '#1c0e2e');
    }

    // Floating brick platforms — the ones you land on, and the ones that lie.
    const platform = (px, py, cols, top, body) => {
      let g = '';
      for (let c = 0; c < cols; c++) {
        g += R(px + c * 22, py, 21, 9, top);
        g += R(px + c * 22, py + 9, 21, 15, body);
        g += R(px + c * 22, py + 9, 21, 2, '#00000033');
      }
      return g;
    };
    s += platform(w * Math.max(0.04, focal - 0.36), h * 0.66, 5, '#a06fd4', '#4c2f78');
    s += platform(w * (focal + 0.22), h * 0.76, 6, '#a06fd4', '#4c2f78');
    s += platform(w * Math.max(0.06, focal - 0.06), h * 0.86, 7, '#8f5fc4', '#412869');
    // A phantom platform: the cave's favourite trick.
    s += `<g opacity="0.42" class="pulse-slow">${platform(w * (focal + 0.04), h * 0.5, 3, '#7ce6ff', '#2c5f7a')}</g>`;

    // Crystals.
    const crystal = (x, y, size, col, delay) =>
      `<g class="pulse" style="animation-delay:${delay}s">` +
      `<circle cx="${x}" cy="${y}" r="${size * 2.6}" fill="${col}" opacity="0.16"/>` +
      `<path d="M${x} ${y - size * 1.7} L${x + size} ${y} L${x} ${y + size * 1.7} L${x - size} ${y} Z" fill="${col}"/>` +
      `<path d="M${x} ${y - size * 1.7} L${x + size} ${y} L${x} ${y} Z" fill="#ffffff" opacity="0.35"/></g>`;
    s += crystal(w * Math.max(0.08, focal - 0.28), h * 0.62, h * 0.03, '#6ff0ff', 0);
    s += crystal(w * Math.max(0.15, focal - 0.22), h * 0.63, h * 0.019, '#6ff0ff', 0.8);
    s += crystal(w * (focal + 0.3), h * 0.72, h * 0.026, '#ff77d4', 1.4);
    s += crystal(w * Math.min(0.94, focal + 0.48), h * 0.44, h * 0.022, '#6ff0ff', 2.1);

    // Ugg himself, hovering on the saucer.
    const ux = w * focal, uy = h * 0.42, u = Math.max(4, h * 0.017);
    s += `<g class="bob">`;
    s += `<ellipse cx="${ux}" cy="${uy + u * 9}" rx="${u * 9}" ry="${u * 5}" fill="#7ce6ff" opacity="0.14"/>`;
    // thrust
    s += `<g class="flick">` +
      triUp(ux, uy + u * 13, 4, u * 0.9, '#7ce6ff') +
      triUp(ux, uy + u * 11.5, 3, u * 0.8, '#ffffff') +
      `</g>`;
    // saucer
    s += `<ellipse cx="${ux}" cy="${uy + u * 6}" rx="${u * 7.5}" ry="${u * 2.1}" fill="#b9c4d6"/>`;
    s += `<ellipse cx="${ux}" cy="${uy + u * 5.2}" rx="${u * 7.5}" ry="${u * 1.8}" fill="#e6edf7"/>`;
    for (let i = -2; i <= 2; i++) {
      s += R(ux + i * u * 2.6 - u * 0.5, uy + u * 5.6, u, u, '#ff9d3d');
    }
    // caveman: hair, face, club, fur
    s += R(ux - u * 2.5, uy - u * 2, u * 5, u * 2, '#3a2a1c');            // hair
    s += R(ux - u * 2, uy, u * 4, u * 3, '#d79a6a');                       // face
    s += R(ux - u * 1.2, uy + u, u * 0.8, u * 0.8, '#241608');             // eyes
    s += R(ux + u * 0.4, uy + u, u * 0.8, u * 0.8, '#241608');
    s += R(ux - u * 2.6, uy + u * 3, u * 5.2, u * 2.4, '#8d6b3f');         // fur
    s += R(ux + u * 2.6, uy + u * 2.6, u * 1.1, u * 3, '#6b4a2a');         // club
    s += R(ux + u * 2.2, uy + u * 1.4, u * 2, u * 1.6, '#7d5730');
    s += `</g>`;

    // Dust in the beam.
    for (let i = 0; i < 40; i++) {
      s += R(Math.floor(rand() * w), Math.floor(rand() * h), 2, 2, '#c9a6ff',
        ` opacity="${(0.1 + rand() * 0.4).toFixed(2)}" class="tw" style="animation-delay:${(rand() * 5).toFixed(2)}s"`);
    }

    return s;
  };

  /* ---- scene 3: Roaminals ------------------------------------------ */
  /* The Rothsay Grand at night, shut forty years, with one ghost hanging in
     the foreground — and the brass hotel key it moved into hanging with it,
     because in this game that is what a ghost is. */

  // A pixel ghost: domed head, a body that catches the light down one side,
  // and a hem that never quite touches the floor.
  const ghostShape = (cx, footY, u) => {
    const lit = '#f4f7ff', mid = '#ccd6f8', dim = '#94a2d8', ink = '#141a34';
    const W = 14 * u;
    const left = cx - 7 * u;
    const top = footY - 17 * u;
    let s = '';

    s += R(cx - 4 * u, top, 8 * u, u, lit);
    s += R(cx - 6 * u, top + u, 12 * u, u, lit);
    s += R(left, top + 2 * u, W, 2 * u, lit);
    s += R(left, top + 4 * u, W, 11 * u, mid);
    s += R(left, top + 4 * u, 3 * u, 11 * u, lit);
    s += R(cx + 4 * u, top + 4 * u, 3 * u, 11 * u, dim);

    // The hem, in blocks, so it reads as cloth rather than a bag.
    for (let i = 0; i < 5; i++) {
      s += R(left + i * 3 * u, top + 15 * u, 2 * u, 2 * u, i % 2 ? mid : lit);
    }

    s += R(cx - 4.5 * u, top + 5 * u, 2 * u, 3 * u, ink);
    s += R(cx + 2.5 * u, top + 5 * u, 2 * u, 3 * u, ink);
    s += R(cx - 4.5 * u, top + 5 * u, 2 * u, u, '#6f7fc8');
    s += R(cx + 2.5 * u, top + 5 * u, 2 * u, u, '#6f7fc8');
    s += R(cx - u, top + 10 * u, 2 * u, 2 * u, ink);
    return s;
  };

  // The brass room key it possessed, hanging at its middle.
  const roomKey = (cx, cy, u) => {
    const gold = '#e4ac44', hi = '#ffecb6', dark = '#8f5f16';
    let s = '';
    s += R(cx - 3 * u, cy - 3 * u, 6 * u, 6 * u, dark);
    s += R(cx - 2 * u, cy - 2 * u, 4 * u, 4 * u, gold);
    s += R(cx - u, cy - u, 2 * u, 2 * u, dark);
    s += R(cx - 2 * u, cy - 2 * u, 4 * u, u, hi);
    s += R(cx - u, cy + 3 * u, 2 * u, 7 * u, gold);
    s += R(cx - u, cy + 3 * u, u, 7 * u, hi);
    s += R(cx + u, cy + 7 * u, 3 * u, 2 * u, gold);
    s += R(cx + u, cy + 10 * u, 2 * u, 2 * u, gold);
    return s;
  };

  const roaminalsScene = (w, h, focal, ns) => {
    const rand = rng(1313);
    let s = '';

    s += R(0, 0, w, h, `url(#${ns}-roam-sky)`);

    // Stars over the roof, and dust hanging in the air closer in.
    for (let i = 0; i < 70; i++) {
      const x = rand() * w, y = rand() * h * 0.55;
      s += R(x, y, 3, 3, '#6b7bb8',
        ` opacity="${(0.2 + rand() * 0.6).toFixed(2)}" class="tw" style="animation-delay:${(rand() * 4).toFixed(2)}s"`);
    }

    // The hotel: a slab of a building, a clock tower on top, and a hundred
    // windows with almost nobody behind them.
    const bx0 = w * 0.10, bx1 = w * 0.90, by = h * 0.22, bh = h * 0.66;
    s += R(bx0 - 10, by - 10, (bx1 - bx0) + 20, 12, '#39456e');
    s += R(bx0, by, bx1 - bx0, bh, '#26304f');
    s += R(bx0, by, bx1 - bx0, 4, '#4a5686');

    // Clock tower — the thing on the roof you have to face last.
    const tw = w * 0.13, tx = w * 0.5 - tw / 2, th2 = h * 0.16;
    s += R(tx - 6, by - th2 - 12, tw + 12, 10, '#39456e');
    s += R(tx, by - th2, tw, th2 + 6, '#2c3760');
    s += R(tx, by - th2, tw, 3, '#4a5686');
    const cx2 = w * 0.5, cy2 = by - th2 * 0.52, cr = Math.min(tw, th2) * 0.34;
    s += `<circle cx="${cx2}" cy="${cy2}" r="${cr + 4}" fill="#141a34"/>`;
    s += `<circle cx="${cx2}" cy="${cy2}" r="${cr}" fill="#f2ead0"/>`;
    s += R(cx2 - 2, cy2 - cr * 0.8, 4, cr * 0.8, '#141a34');
    s += R(cx2, cy2 - 2, cr * 0.62, 4, '#141a34');

    // Windows. A handful are lit, one flickers, and the rest gave up.
    const cols = Math.max(6, Math.round((bx1 - bx0) / (w * 0.062)));
    const rows = Math.max(4, Math.round(bh / (h * 0.105)));
    const gapX = (bx1 - bx0) / cols, gapY = bh / rows;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const x = bx0 + c * gapX + gapX * 0.22;
        const y = by + r * gapY + gapY * 0.24;
        const ww = gapX * 0.56, wh = gapY * 0.5;
        const roll = rand();
        const lit = roll > 0.82;
        s += R(x, y, ww, wh, lit ? '#f8d05c' : '#1a2140');
        if (lit) {
          s += R(x, y, ww, wh * 0.3, '#fff0b0',
            roll > 0.96 ? ' class="pulse-slow"' : '');
        } else if (roll < 0.06) {
          s += R(x, y, ww, wh, '#8f7fd0', ' opacity="0.5" class="pulse"');
        }
      }
    }

    // The doors, lit from inside, at the foot of the building.
    const dw = w * 0.09, dx = w * 0.5 - dw / 2, dy = by + bh - h * 0.13;
    s += R(dx - 5, dy - 5, dw + 10, h * 0.135, '#141a34');
    s += R(dx, dy, dw, h * 0.13, '#f0c86a');
    s += R(dx + dw * 0.47, dy, dw * 0.06, h * 0.13, '#141a34');

    // Ground: the red carpet that goes all the way out to the street.
    const gy = by + bh;
    s += R(0, gy, w, h - gy, '#1b2142');
    s += R(w * 0.34, gy, w * 0.32, h - gy, '#8f3a36');
    s += R(w * 0.34, gy, w * 0.32, 4, '#b8544c');

    // The ghost, out in front of all of it, with its key. A tall cover fades
    // to black across its bottom half, so on those it stands higher up the
    // building instead of down on the carpet where it would be swallowed.
    const gx = w * focal;
    const tall = h > w;
    const u = Math.max(4, Math.round((tall ? w : h) / 44));
    // A wide cover carries a vignette that eats anything near an edge, so on
    // those the ghost stands at the foot of the building rather than out on
    // the carpet, where the corners would swallow it.
    const footY = tall ? by + bh * 0.60 : gy + (h - gy) * 0.14;
    s += `<g class="bob">`;
    s += `<ellipse cx="${gx}" cy="${footY - u * 8}" rx="${u * 15}" ry="${u * 13}"
      fill="url(#${ns}-roam-glow)"/>`;
    s += ghostShape(gx, footY, u);
    s += roomKey(gx + u * 9, footY - u * 11, u * 0.8);
    s += `</g>`;

    // Two more of them, small, further back — the building is full of these.
    s += `<g opacity="0.45" class="bob" style="animation-delay:0.8s">`;
    s += ghostShape(w * 0.17, gy + (h - gy) * 0.42, u * 0.45);
    s += `</g>`;
    s += `<g opacity="0.32" class="bob" style="animation-delay:1.6s">`;
    s += ghostShape(w * 0.86, gy + (h - gy) * 0.5, u * 0.38);
    s += `</g>`;

    return s;
  };

  /* A jelly-bean ballplayer, stood on `footY`, facing right, bat raised. */
  const beanPlayer = (cx, footY, u, jersey, trim, cap, skin, bat) => {
    const top = footY - 20 * u;
    let s = '';
    // Legs and shoes.
    s += R(cx - 3 * u, footY - 4 * u, 2 * u, 4 * u, '#f4f4f6') + R(cx + u, footY - 4 * u, 2 * u, 4 * u, '#f4f4f6');
    s += R(cx - 3.6 * u, footY - u, 3 * u, u, '#1c1c24') + R(cx + 0.6 * u, footY - u, 3 * u, u, '#1c1c24');
    // The bean: stacked bars, round at both ends.
    s += R(cx - 4 * u, top + u, 8 * u, u, jersey);
    s += R(cx - 5 * u, top + 2 * u, 10 * u, u, jersey);
    s += R(cx - 6 * u, top + 3 * u, 12 * u, 11 * u, jersey);
    s += R(cx - 5 * u, top + 14 * u, 10 * u, u, jersey);
    s += R(cx - 4 * u, top + 15 * u, 8 * u, u, jersey);
    s += R(cx - 6 * u, top + 3 * u, 2 * u, 11 * u, '#ffffff', ' opacity="0.18"');
    s += R(cx - 6 * u, top + 11 * u, 12 * u, u, trim);
    // Face, big eyes, a grin.
    s += R(cx - 3 * u, top + 4 * u, 8 * u, 6 * u, skin);
    s += R(cx - 2 * u, top + 5 * u, 2 * u, 3 * u, '#ffffff') + R(cx + 2 * u, top + 5 * u, 2 * u, 3 * u, '#ffffff');
    s += R(cx - u, top + 6 * u, u, 2 * u, '#1c1c24') + R(cx + 3 * u, top + 6 * u, u, 2 * u, '#1c1c24');
    s += R(cx, top + 8.6 * u, 3 * u, 0.6 * u, '#1c1c24');
    // Cap, brim to the front.
    s += R(cx - 4 * u, top - u, 8 * u, u, cap) + R(cx - 5 * u, top, 10 * u, 3 * u, cap);
    s += R(cx + 3 * u, top + 2 * u, 5 * u, u, cap);
    // Arm up, and the bat over the shoulder.
    s += R(cx + 5 * u, top + 9 * u, 3 * u, 2 * u, jersey) + R(cx + 7 * u, top + 7 * u, 2 * u, 2 * u, '#ffffff');
    for (let i = 0; i < 10; i++) {
      const t = 0.9 + i * 0.09;
      s += R(cx + 8 * u - i * 0.9 * u, top + 6 * u - i * 1.1 * u, t * u, 1.3 * u, bat);
    }
    return s;
  };

  const bigSwingScene = (w, h, focal, ns) => {
    const rand = rng(2323);
    const tall = h > w;
    let s = `<defs>
      <linearGradient id="${ns}-bsb-sky" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="#2f7bff"/><stop offset="100%" stop-color="#a9e2ff"/>
      </linearGradient>
      <radialGradient id="${ns}-bsb-glow">
        <stop offset="0%" stop-color="#ffe98a" stop-opacity="0.8"/>
        <stop offset="100%" stop-color="#ffd23f" stop-opacity="0"/>
      </radialGradient></defs>`;
    s += R(0, 0, w, h, `url(#${ns}-bsb-sky)`);
    // Blocky clouds.
    for (let i = 0; i < 6; i++) {
      const cx = rand() * w, cy = h * (0.06 + rand() * 0.2), cw = w * (0.08 + rand() * 0.1);
      s += R(cx, cy, cw, cw * 0.28, '#ffffff', ' opacity="0.9"');
      s += R(cx + cw * 0.2, cy - cw * 0.14, cw * 0.55, cw * 0.2, '#ffffff', ' opacity="0.9"');
    }
    // Light towers, then the stands full of crowd.
    const sy = h * (tall ? 0.3 : 0.34), sh = h * 0.16;
    for (const fx of [0.08, 0.92]) {
      s += R(w * fx - 4, sy - h * 0.2, 8, h * 0.2, '#8a93a6');
      s += R(w * fx - w * 0.04, sy - h * 0.23, w * 0.08, h * 0.04, '#fff6c8', ' class="pulse-slow"');
    }
    s += R(0, sy, w, sh, '#2a3a78');
    const cols = ['#ff4d6d', '#ffd166', '#4dabf7', '#ffffff', '#51cf66', '#f783ac', '#ff922b'];
    const cu = Math.max(4, Math.round(w / 110));
    for (let y = sy + cu; y < sy + sh - cu; y += cu * 2) {
      for (let x = rand() * cu; x < w; x += cu * 1.6) {
        if (rand() < 0.15) continue;
        s += R(x, y, cu, cu, cols[Math.floor(rand() * cols.length)]);
      }
    }
    s += R(0, sy + sh - 6, w, 6, '#1f5c3a');
    s += R(0, sy + sh - 8, w, 3, '#ffd23f');
    // The field: mowing stripes and a dirt diamond.
    const fy = sy + sh;
    for (let i = 0; fy + i * h * 0.05 < h; i++) s += R(0, fy + i * h * 0.05, w, h * 0.05, i % 2 ? '#4fb84a' : '#62c95a');
    const dx = w * focal, dy = tall ? fy + (h - fy) * 0.34 : fy + (h - fy) * 0.62;
    s += `<polygon points="${dx},${dy - h * 0.12} ${dx + w * 0.28},${dy + h * 0.04} ${dx},${dy + h * 0.2} ${dx - w * 0.28},${dy + h * 0.04}" fill="#d99a5e"/>`;
    // A homer on its way out, and the golden-bat hero.
    const u = Math.max(4, Math.round((tall ? w : h) / 46));
    const bx = Math.min(w * 0.86, dx + w * 0.3), by = h * 0.14;
    for (let i = 1; i < 9; i++) s += R(bx - i * u * 2.2, by + i * i * u * 0.28, u, u, '#ffffff', ` opacity="${(1 - i / 9).toFixed(2)}"`);
    s += `<circle cx="${bx}" cy="${by}" r="${u * 1.6}" fill="#fbfaf5"/>`;
    s += R(bx - u * 0.9, by - u * 0.9, u * 0.35, u * 1.8, '#d0202a') + R(bx + u * 0.55, by - u * 0.9, u * 0.35, u * 1.8, '#d0202a');
    s += `<ellipse cx="${dx}" cy="${dy - u * 10}" rx="${u * 16}" ry="${u * 14}" fill="url(#${ns}-bsb-glow)" class="pulse-slow"/>`;
    s += `<g class="bob">${beanPlayer(dx, dy, u, '#1f6fff', '#ffffff', '#0d2b66', '#c68a5b', '#ffcc33')}</g>`;
    // Two rivals further back.
    s += `<g opacity="0.85">${beanPlayer(dx - w * 0.22, dy - u * 3, u * 0.55, '#e63946', '#ffd166', '#7a1219', '#7a4a2c', '#c8955a')}</g>`;
    s += `<g opacity="0.85">${beanPlayer(dx + w * 0.2, dy - u * 4, u * 0.5, '#2ec27e', '#0b3d2a', '#0b3d2a', '#f0c9a0', '#c8955a')}</g>`;
    return s;
  };

  /* A school pencil, drawn lying along +x and then tipped by `angle`. */
  const bigPencil = (cx, cy, u, angle) => {
    const L = 26 * u, T = 3 * u;
    let s = `<g transform="rotate(${angle} ${cx} ${cy})">`;
    s += R(cx - L / 2, cy - T / 2, 3 * u, T, '#f48fb1');
    s += R(cx - L / 2 + 3 * u, cy - T / 2, 2 * u, T, '#b8c0cc');
    s += R(cx - L / 2 + 3 * u, cy - T / 2 + u * 0.8, 2 * u, u * 0.4, '#8a93a6');
    s += R(cx - L / 2 + 5 * u, cy - T / 2, L - 11 * u, T, '#f5c518');
    s += R(cx - L / 2 + 5 * u, cy - T / 2, L - 11 * u, u * 0.8, '#ffe066');
    s += R(cx - L / 2 + 5 * u, cy + T / 2 - u * 0.8, L - 11 * u, u * 0.8, '#d9a800');
    for (let i = 0; i < 4; i++) s += R(cx + L / 2 - 6 * u + i * u, cy - T / 2 + i * u * 0.35, u, T - i * u * 0.7, '#e8c290');
    s += R(cx + L / 2 - 2 * u, cy - u * 0.5, 2 * u, u, '#3a3a44');
    return s + '</g>';
  };

  /* Floodlight: a night match under the towers. Two lattice floodlights pour
     light onto the pitch, the stands are full of orange and blue, paint is
     everywhere, and the ball is in the air. */
  const floodlightScene = (w, h, focal, ns) => {
    const rand = rng(1709);
    const tall = h > w;
    let s = `<defs>
      <linearGradient id="${ns}-fl-sky" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="#04071a"/>
        <stop offset="58%" stop-color="#101a3e"/>
        <stop offset="100%" stop-color="#2a2f5c"/>
      </linearGradient>
      <linearGradient id="${ns}-fl-beam" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="#fff4cf" stop-opacity="0.5"/>
        <stop offset="100%" stop-color="#fff4cf" stop-opacity="0"/>
      </linearGradient>
      <radialGradient id="${ns}-fl-lamp">
        <stop offset="0%" stop-color="#fffbe8" stop-opacity="0.95"/>
        <stop offset="45%" stop-color="#ffe9a8" stop-opacity="0.35"/>
        <stop offset="100%" stop-color="#ffe9a8" stop-opacity="0"/>
      </radialGradient>
      <linearGradient id="${ns}-fl-pitch" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="#3a9c45"/>
        <stop offset="100%" stop-color="#1b5426"/>
      </linearGradient>
    </defs>`;
    s += R(0, 0, w, h, `url(#${ns}-fl-sky)`);
    for (let i = 0; i < 70; i++) s += R(rand() * w, rand() * h * 0.42, 2, 2, '#ffffff', ` opacity="${(0.25 + rand() * 0.6).toFixed(2)}"`);
    // The stands, packed with both sides' colours.
    const sy = h * (tall ? 0.46 : 0.44), sh = h * 0.15;
    s += R(0, sy - 10, w, 10, '#2b3150');
    s += R(0, sy, w, sh, '#161b33');
    const fans = ['#ff7a1a', '#3d63ff', '#ffb26e', '#93a8ff', '#e9ecf6'];
    const dot = Math.max(3, Math.round(w / 160));
    for (let row = 0; row < 4; row++) {
      for (let x = (row % 2) * dot * 1.5; x < w; x += dot * 3) {
        s += R(x, sy + 6 + row * dot * 2.6, dot, dot, fans[Math.floor(rand() * fans.length)], ` opacity="${(0.55 + rand() * 0.45).toFixed(2)}"`);
      }
    }
    // The pitch: mown stripes, the halfway line, the centre circle.
    const py = sy + sh;
    s += R(0, py, w, h - py, `url(#${ns}-fl-pitch)`);
    const band = Math.max(18, w / 12);
    for (let x = 0; x < w; x += band * 2) s += R(x, py, band, h - py, '#000', ' opacity="0.08"');
    s += R(w * 0.5 - 2, py, 4, h - py, '#f2f2ea', ' opacity="0.85"');
    s += `<ellipse cx="${w * 0.5}" cy="${py + (h - py) * 0.55}" rx="${w * 0.14}" ry="${(h - py) * 0.22}" fill="none" stroke="#f2f2ea" stroke-width="4" opacity="0.85"/>`;
    // Two floodlight towers, each with its beam and a glowing bank of lamps.
    for (const tx of [w * 0.1, w * 0.9]) {
      const top = h * 0.1, mw = Math.max(10, w / 70);
      s += `<polygon points="${tx},${top + 10} ${tx - w * 0.04},${py + (h - py) * 0.9} ${w * 0.5 + (tx - w * 0.5) * 0.15},${py + (h - py) * 0.9}" fill="url(#${ns}-fl-beam)"/>`;
      s += R(tx - mw / 2, top, 3, sy - top, '#8c94ad');
      s += R(tx + mw / 2 - 3, top, 3, sy - top, '#8c94ad');
      for (let y = top + 8; y < sy; y += mw * 1.6) s += R(tx - mw / 2, y, mw, 2, '#6f7792');
      s += R(tx - mw * 1.6, top - mw * 1.4, mw * 3.2, mw * 1.6, '#4a5068');
      for (let k = 0; k < 3; k++) s += R(tx - mw * 1.4 + k * mw * 1.05, top - mw * 1.2, mw * 0.8, mw * 1.1, '#fffbe8');
      s += `<ellipse cx="${tx}" cy="${top - mw * 0.6}" rx="${mw * 6}" ry="${mw * 4}" fill="url(#${ns}-fl-lamp)" class="pulse-slow"/>`;
    }
    // Paint everywhere: splats in both colours, a few with drips.
    for (let i = 0; i < 26; i++) {
      const c = i % 2 ? '#3d63ff' : '#ff7a1a';
      const x = rand() * w, y = py + 8 + rand() * (h - py - 12), r = 4 + rand() * Math.max(8, w / 50);
      s += `<ellipse cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" rx="${r.toFixed(1)}" ry="${(r * 0.45).toFixed(1)}" fill="${c}" opacity="0.85"/>`;
      if (rand() < 0.4) s += `<ellipse cx="${(x + r * 0.9).toFixed(1)}" cy="${(y - 2).toFixed(1)}" rx="${(r * 0.3).toFixed(1)}" ry="${(r * 0.18).toFixed(1)}" fill="${c}" opacity="0.85"/>`;
    }
    // The ball, mid-chip, with a trail.
    const u = Math.max(5, Math.round((tall ? w : h) / 26));
    const bx = w * focal, by = tall ? h * 0.62 : h * 0.64;
    s += `<ellipse cx="${bx}" cy="${py + (h - py) * 0.78}" rx="${u * 2}" ry="${u * 0.5}" fill="#000" opacity="0.3"/>`;
    s += `<g class="bob">`;
    for (let k = 1; k <= 4; k++) s += `<circle cx="${bx - k * u * 1.5}" cy="${by + k * u * 0.7}" r="${u * (1.6 - k * 0.3)}" fill="#ffffff" opacity="${(0.22 - k * 0.04).toFixed(2)}"/>`;
    s += `<circle cx="${bx}" cy="${by}" r="${u * 1.9}" fill="#f6f6f2" stroke="#14122b" stroke-width="${Math.max(2, u * 0.25)}"/>`;
    for (const [dx, dy] of [[0, 0], [-0.95, -0.7], [0.95, -0.7], [-0.6, 1.0], [0.6, 1.0]]) s += R(bx + dx * u - u * 0.35, by + dy * u - u * 0.35, u * 0.7, u * 0.7, '#14122b');
    s += `</g>`;
    return s;
  };

  const twoBScene = (w, h, focal, ns) => {
    const rand = rng(4242);
    const tall = h > w;
    let s = R(0, 0, w, h, '#efe3c4');
    // Chalkboard, with a lesson nobody finished.
    const cbx = w * 0.06, cby = h * 0.06, cbw = w * 0.5, cbh = h * 0.24;
    s += R(cbx - 8, cby - 8, cbw + 16, cbh + 16, '#8a5a2b');
    s += R(cbx, cby, cbw, cbh, '#2f5a45');
    for (let i = 0; i < 5; i++) {
      s += R(cbx + cbw * 0.08, cby + cbh * (0.18 + i * 0.15), cbw * (0.3 + rand() * 0.5), 4, '#dfe8e0', ' opacity="0.55"');
    }
    // Window, with daylight.
    s += R(w * 0.66, h * 0.05, w * 0.28, h * 0.28, '#dfeaf2');
    s += R(w * 0.67, h * 0.065, w * 0.26, h * 0.25, '#8fd3ff');
    s += R(w * 0.795, h * 0.065, 6, h * 0.25, '#dfeaf2');
    // Floor: lino tiles.
    const fy = h * 0.8;
    const t = Math.max(20, w / 14);
    for (let y = fy; y < h; y += t / 2) {
      for (let x = ((y - fy) / (t / 2)) % 2 ? -t / 2 : 0; x < w; x += t) s += R(x, y, t / 2, t / 2, '#c9b98f');
    }
    s += R(0, fy, w, h - fy, '#dccba0', ' opacity="0.55"');
    // The desk: a slab of a top, a drawer, and legs down to the lino.
    const dx0 = w * 0.42, dy = h * 0.4;
    s += R(dx0, dy, w * 0.62, h * 0.05, '#b8733f');
    s += R(dx0, dy, w * 0.62, 6, '#d99a5e');
    s += R(dx0 + w * 0.06, dy + h * 0.05, w * 0.4, h * 0.07, '#9c5e30');
    s += R(dx0 + w * 0.24, dy + h * 0.075, w * 0.05, 8, '#e8c290');
    s += R(dx0 + w * 0.02, dy + h * 0.05, 14, fy - dy - h * 0.05, '#7a4a24');
    // A sharpener up on the desk, glowing like a checkpoint should.
    s += `<ellipse cx="${dx0 + w * 0.42}" cy="${dy - 10}" rx="${w * 0.05}" ry="${h * 0.04}" fill="#fff3a3" opacity="0.5" class="pulse-slow"/>`;
    s += R(dx0 + w * 0.39, dy - h * 0.035, w * 0.06, h * 0.035, '#b8c0cc');
    s += R(dx0 + w * 0.405, dy - h * 0.025, w * 0.02, h * 0.015, '#3a3a44');
    // The chair: seat, legs, backrest.
    const cx0 = w * 0.08, cy = h * 0.58;
    s += R(cx0, cy, w * 0.26, h * 0.035, '#2e6fd1');
    s += R(cx0 + 6, cy + h * 0.035, 10, fy - cy - h * 0.035, '#8a93a6');
    s += R(cx0 + w * 0.26 - 16, cy + h * 0.035, 10, fy - cy - h * 0.035, '#8a93a6');
    s += R(cx0 + 4, cy - h * 0.2, 10, h * 0.2, '#8a93a6');
    s += R(cx0, cy - h * 0.22, w * 0.12, h * 0.08, '#2e6fd1');
    // A pink blob of gum on the chair leg, soft enough to stab.
    s += R(cx0 + w * 0.26 - 20, cy + h * 0.1, 18, 14, '#ff8fc8');
    // The pencil, mid-climb, tip up.
    const u = Math.max(4, Math.round((tall ? w : h) / 50));
    const px = w * focal, py = tall ? h * 0.52 : h * 0.6;
    s += `<g class="bob">${bigPencil(px, py, u, -38)}</g>`;
    return s;
  };

  /* ---- shared defs ------------------------------------------------- */

  const roamDefs = (ns) => `
    <defs>
      <linearGradient id="${ns}-roam-sky" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="#080c1c"/>
        <stop offset="45%" stop-color="#141a34"/>
        <stop offset="100%" stop-color="#2a2350"/>
      </linearGradient>
      <radialGradient id="${ns}-roam-glow">
        <stop offset="0%" stop-color="#cdd6f8" stop-opacity="0.55"/>
        <stop offset="60%" stop-color="#8f7fd0" stop-opacity="0.18"/>
        <stop offset="100%" stop-color="#8f7fd0" stop-opacity="0"/>
      </radialGradient>
    </defs>`;

  const defs = (id, ns) => id === 'roaminals' ? roamDefs(ns) : id === 'the-13-dynasties' ? `
    <defs>
      <linearGradient id="${ns}-dyn-sky" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="#08101f"/>
        <stop offset="42%" stop-color="#16294c"/>
        <stop offset="72%" stop-color="#42375f"/>
        <stop offset="90%" stop-color="#a85f38"/>
        <stop offset="100%" stop-color="#d98c42"/>
      </linearGradient>
      <radialGradient id="${ns}-dyn-moonglow">
        <stop offset="0%" stop-color="#fff6d8" stop-opacity="0.5"/>
        <stop offset="100%" stop-color="#fff6d8" stop-opacity="0"/>
      </radialGradient>
      <radialGradient id="${ns}-dyn-fireglow">
        <stop offset="0%" stop-color="#ffb347" stop-opacity="0.6"/>
        <stop offset="55%" stop-color="#ff8a2b" stop-opacity="0.18"/>
        <stop offset="100%" stop-color="#ff8a2b" stop-opacity="0"/>
      </radialGradient>
      <linearGradient id="${ns}-dyn-ground" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="#2c5a2b"/>
        <stop offset="100%" stop-color="#15301a"/>
      </linearGradient>
    </defs>` : `
    <defs>
      <radialGradient id="${ns}-ugg-cave" cx="42%" cy="42%" r="78%">
        <stop offset="0%" stop-color="#3a1c6b"/>
        <stop offset="55%" stop-color="#1a0d33"/>
        <stop offset="100%" stop-color="#07050e"/>
      </radialGradient>
      <linearGradient id="${ns}-ugg-beam" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="#9be8ff" stop-opacity="0.55"/>
        <stop offset="100%" stop-color="#9be8ff" stop-opacity="0"/>
      </linearGradient>
    </defs>`;

  const vignette = (ns, w, h, strength = 0.72) => `
    <rect x="0" y="0" width="${w}" height="${h}" fill="url(#${ns}-vig)"/>
    <defs>
      <radialGradient id="${ns}-vig" cx="50%" cy="46%" r="72%">
        <stop offset="55%" stop-color="#000" stop-opacity="0"/>
        <stop offset="100%" stop-color="#000" stop-opacity="${strength}"/>
      </radialGradient>
    </defs>`;

  /* ---- scene: Kaidō Festival ---------------------------------------- */
  /* A coast road at dusk: a snow-capped peak, the sea catching the last of the
     sun, and one car heading for the festival with its tail lights on. */

  const kaidoScene = (w, h, focal, ns) => {
    const rand = rng(8840);
    const hz = h * 0.56;              // horizon
    const cx = w * focal;             // the car sits on the focal line
    let s = `<defs>
      <linearGradient id="${ns}-kd-sky" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="#151436"/>
        <stop offset="45%" stop-color="#5c2a66"/>
        <stop offset="80%" stop-color="#f06463"/>
        <stop offset="100%" stop-color="#ffb06a"/>
      </linearGradient>
      <linearGradient id="${ns}-kd-sea" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="#f08a6a"/>
        <stop offset="30%" stop-color="#3b3d78"/>
        <stop offset="100%" stop-color="#121733"/>
      </linearGradient>
      <radialGradient id="${ns}-kd-sun">
        <stop offset="0%" stop-color="#fff1c4" stop-opacity="0.85"/>
        <stop offset="100%" stop-color="#ff8a5c" stop-opacity="0"/>
      </radialGradient>
      <radialGradient id="${ns}-kd-tail">
        <stop offset="0%" stop-color="#ff4d4d" stop-opacity="0.7"/>
        <stop offset="100%" stop-color="#ff4d4d" stop-opacity="0"/>
      </radialGradient>
    </defs>`;

    s += R(0, 0, w, hz, `url(#${ns}-kd-sky)`);

    // First stars, high up where the sky has already gone dark.
    for (let i = 0; i < 26; i++) {
      s += R(rand() * w, rand() * hz * 0.38, 2, 2, '#ffffff',
        ` class="tw" style="animation-delay:${(rand() * 3.6).toFixed(1)}s" opacity="${(0.35 + rand() * 0.55).toFixed(2)}"`);
    }

    // The sun going down over the sea.
    const sx = Math.min(w * 0.86, cx + w * 0.24), sy = hz - h * 0.045;
    s += `<circle cx="${sx}" cy="${sy}" r="${h * 0.24}" fill="url(#${ns}-kd-sun)"/>`;
    s += `<circle cx="${sx}" cy="${sy}" r="${h * 0.055}" fill="#ffe6a6"/>`;

    // A big peak with snow on top, and lower hills either side.
    const u = h * 0.024, px = w * 0.27;
    s += triUp(px, hz + 2, 13, u, '#2b2552');
    s += triUp(px, hz - 9 * u + 2, 4, u, '#e9e6f6');
    for (let i = 0; i < 6; i++) {
      s += triUp(rand() * w, hz + 2, 3 + Math.floor(rand() * 3), h * 0.02, '#211b42');
    }

    // Sea, with the sun laying a path of glitter across it.
    s += R(0, hz, w, h - hz, `url(#${ns}-kd-sea)`);
    for (let i = 0; i < 14; i++) {
      const y = hz + 3 + i * (h - hz) * 0.05, ww = (6 + rand() * 16) * (1 + i * 0.12);
      s += R(sx - ww / 2 + (rand() - 0.5) * 18, y, ww, 2, '#ffd59a', ` opacity="${(0.8 - i * 0.045).toFixed(2)}"`);
    }

    // The coast: dark land on the left, the road running out across it.
    s += `<path d="M0 ${hz + h * 0.035} L${cx + w * 0.06} ${hz + h * 0.015} L${w * 0.8} ${h} L0 ${h} Z" fill="#14201f"/>`;
    const top = hz + h * 0.02, roadAt = (t) => top + (h - top) * t * t;
    s += `<path d="M${cx - w * 0.015} ${top} L${cx + w * 0.015} ${top} L${cx + w * 0.4} ${h} L${cx - w * 0.4} ${h} Z" fill="#262436"/>`;
    s += `<path d="M${cx - w * 0.015} ${top} L${cx - w * 0.38} ${h} L${cx - w * 0.36} ${h} Z" fill="#e9e6f0" opacity="0.8"/>`;
    s += `<path d="M${cx + w * 0.015} ${top} L${cx + w * 0.38} ${h} L${cx + w * 0.36} ${h} Z" fill="#e9e6f0" opacity="0.8"/>`;
    for (let k = 0; k < 8; k++) {
      const t0 = k / 8 + 0.02, t1 = t0 + 0.055, y0 = roadAt(t0), y1 = roadAt(t1), w0 = 1 + t0 * 7, w1 = 1 + t1 * 7;
      s += `<path d="M${cx - w0} ${y0} L${cx + w0} ${y0} L${cx + w1} ${y1} L${cx - w1} ${y1} Z" fill="#f2efe6" opacity="0.85"/>`;
    }

    // The car, seen from behind: blocky body, glass, two glowing tail lights.
    const cu = h * 0.02, cy = h * 0.78;
    s += `<ellipse cx="${cx}" cy="${cy + cu * 4.6}" rx="${cu * 7.5}" ry="${cu * 1.1}" fill="#000" opacity="0.45"/>`;
    s += R(cx - 6 * cu, cy + 3 * cu, 2.4 * cu, 1.6 * cu, '#0c0b16');
    s += R(cx + 3.6 * cu, cy + 3 * cu, 2.4 * cu, 1.6 * cu, '#0c0b16');
    s += R(cx - 6.3 * cu, cy, 12.6 * cu, 3.4 * cu, '#ff2e88');
    s += R(cx - 4.4 * cu, cy - 2.4 * cu, 8.8 * cu, 2.6 * cu, '#c21e6c');
    s += R(cx - 3.8 * cu, cy - 2 * cu, 7.6 * cu, 1.8 * cu, '#1b1731');
    s += R(cx - 1 * cu, cy - 0.2 * cu, 2 * cu, 3.6 * cu, '#1b1731', ' opacity="0.55"');
    s += R(cx - 6.3 * cu, cy + 2.4 * cu, 12.6 * cu, 0.7 * cu, '#3a0a24');
    [-1, 1].forEach((side) => {
      const lx = cx + side * 4.6 * cu;
      s += `<circle cx="${lx}" cy="${cy + 0.9 * cu}" r="${cu * 3.2}" fill="url(#${ns}-kd-tail)" class="pulse-slow"/>`;
      s += R(lx - 1.3 * cu, cy + 0.5 * cu, 2.6 * cu, 0.9 * cu, '#ff4545');
    });

    s += vignette(ns, w, h, 0.6);
    return s;
  };

  /* One scene per game, looked up by id. A game with no scene of its own would
     otherwise wear somebody else's — which is exactly what happened to
     Roaminals before it had this entry. Add a game here when you add it to
     games.js. */
  /* Laser's Tag: a blacklit arena, neon-edged cover, two beams crossing. */
  const laserTagScene = (w, h, focal, ns) => {
    const rand = rng(3131);
    const fy = h * 0.6;
    let s = R(0, 0, w, h, '#070816') + R(0, fy, w, h - fy, '#0c0f25');
    for (let i = 0; i < 40; i++) s += R(rand() * w, rand() * h * 0.4, 2, 2, '#dfe8ff', ` opacity="${(0.2 + rand() * 0.5).toFixed(2)}"`);
    for (let i = 0; i <= 12; i++) s += R(0, fy + Math.pow(i / 12, 1.8) * (h - fy), w, 1, '#2a4bd8', ' opacity="0.35"');
    for (let i = -10; i <= 10; i++) s += `<path d="M${w * 0.5 + i * w * 0.04} ${fy} L${w * 0.5 + i * w * 0.2} ${h}" stroke="#2a4bd8" stroke-width="1" opacity="0.3" fill="none"/>`;
    for (const [x, bh, c] of [[0.06, 0.2, '#39d5ff'], [0.42, 0.28, '#c4a8ff'], [0.78, 0.2, '#ff3f8e']]) {
      s += R(w * x, fy - h * bh, w * 0.16, h * bh, '#1d2147') + R(w * x, fy - h * bh, w * 0.16, 4, c) + R(w * x, fy - 6, w * 0.16, 3, c);
    }
    const tx = w * focal, ty = h * 0.46;
    s += `<line x1="${w * 0.1}" y1="${h * 0.82}" x2="${tx}" y2="${ty}" stroke="#5cb6ff" stroke-width="5" class="pulse-slow"/>`;
    s += `<line x1="${w * 0.94}" y1="${h * 0.8}" x2="${tx}" y2="${ty}" stroke="#ff6448" stroke-width="5" class="pulse-slow"/>`;
    s += `<circle cx="${tx}" cy="${ty}" r="${h * 0.05}" fill="#ffffff" opacity="0.85" class="pulse-slow"/>`;
    return s;
  };

  /* Patrol Rush: a city street at night, lit windows, one cruiser with its lights going. */
  const patrolScene = (w, h, focal, ns) => {
    const rand = rng(4242);
    const fy = h * 0.62;
    let s = R(0, 0, w, h, '#0b1230') + R(0, h * 0.35, w, fy - h * 0.35, '#1b2350');
    for (let x = 0; x < w; ) {
      const bw = w * (0.06 + rand() * 0.07), bh = h * (0.22 + rand() * 0.34);
      s += R(x, fy - bh, bw - 3, bh, rand() < 0.5 ? '#232a4a' : '#1c2240');
      for (let wy = fy - bh + 8; wy < fy - 8; wy += 12)
        for (let wx = x + 5; wx < x + bw - 10; wx += 10)
          if (rand() < 0.45) s += R(wx, wy, 5, 6, rand() < 0.2 ? '#9fd8ff' : '#ffd98a', ` opacity="${(0.5 + rand() * 0.5).toFixed(2)}"`);
      x += bw;
    }
    s += R(0, fy, w, h - fy, '#2b2f38');
    s += `<path d="M${w * 0.47} ${fy} L${w * 0.53} ${fy} L${w * 0.62} ${h} L${w * 0.38} ${h} Z" fill="#33374a"/>`;
    for (let i = 0; i < 6; i++) { const t = i / 6, y = fy + (h - fy) * t * t; s += R(w * 0.5 - 1 - t * 3, y, 2 + t * 6, 4 + t * 16, '#d9b92e'); }
    const cx = w * focal, cy = h * 0.82, u = h * 0.022;
    s += `<ellipse cx="${cx - u * 9}" cy="${cy - u * 7}" rx="${u * 18}" ry="${u * 7}" fill="#ff2a2a" opacity="0.28" class="pulse-slow"/>`;
    s += `<ellipse cx="${cx + u * 9}" cy="${cy - u * 7}" rx="${u * 18}" ry="${u * 7}" fill="#2a6aff" opacity="0.32" class="pulse-slow"/>`;
    s += R(cx - u * 9, cy - u * 3, u * 18, u * 5, '#111318') + R(cx - u * 6, cy - u * 6, u * 12, u * 3.4, '#f3f4f6') + R(cx - u * 4.6, cy - u * 5.4, u * 9.2, u * 2.2, '#1a2336');
    s += R(cx - u * 4, cy - u * 7.4, u * 4, u * 1.4, '#ff3a3a') + R(cx, cy - u * 7.4, u * 4, u * 1.4, '#3a7aff');
    s += R(cx - u * 8.4, cy - u * 1.6, u * 3, u * 1.4, '#ff4545') + R(cx + u * 5.4, cy - u * 1.6, u * 3, u * 1.4, '#ff4545');
    s += R(cx - u * 8.6, cy + u * 2, u * 3.4, u * 2, '#08090c') + R(cx + u * 5.2, cy + u * 2, u * 3.4, u * 2, '#08090c');
    return s;
  };

  /* Flight Deck: a mown grass airfield, the runway running off to the mountains,
     tall grass up front, and a high-wing plane climbing out into the sun. */
  const flightDeckScene = (w, h, focal, ns) => {
    const rand = rng(5151);
    const hy = h * 0.6;
    let s = '';
    const sky = ['#2c5fa3', '#3769ad', '#4374b6', '#5182bf', '#6492c8', '#7aa3d1', '#93b6da', '#b2cbe3'];
    sky.forEach((c, i) => { s += R(0, hy * i / sky.length, w, hy / sky.length + 1, c); });
    const sx = w * 0.16, sy = h * 0.2;
    s += `<circle cx="${sx}" cy="${sy}" r="${h * 0.12}" fill="#fff3d6" opacity="0.22"/><circle cx="${sx}" cy="${sy}" r="${h * 0.045}" fill="#fff8e6"/>`;
    for (let i = 0; i < 6; i++) {
      const cx = rand() * w, cy = h * (0.1 + rand() * 0.28), cw = w * (0.07 + rand() * 0.09);
      s += R(cx, cy, cw, h * 0.028, '#ffffff', ' opacity="0.85"') + R(cx + cw * 0.18, cy - h * 0.022, cw * 0.55, h * 0.026, '#ffffff', ' opacity="0.85"');
    }
    for (const [x, mw, mh, c] of [[0.04, 0.3, 0.17, '#73808c'], [0.3, 0.38, 0.27, '#606c79'], [0.6, 0.3, 0.19, '#73808c'], [0.86, 0.34, 0.24, '#606c79']]) {
      const px = w * x, ph = h * mh;
      s += `<path d="M${px - w * mw / 2} ${hy} L${px} ${hy - ph} L${px + w * mw / 2} ${hy} Z" fill="${c}"/>`;
      s += `<path d="M${px} ${hy - ph} L${px + w * mw / 2} ${hy} L${px} ${hy} Z" fill="#000000" opacity="0.14"/>`;
      s += `<path d="M${px - w * mw * 0.1} ${hy - ph * 0.78} L${px} ${hy - ph} L${px + w * mw * 0.1} ${hy - ph * 0.78} Z" fill="#eef3f8"/>`;
    }
    for (let i = 0; i < 16; i++) {
      const y0 = hy + (h - hy) * (i / 16) ** 2, y1 = hy + (h - hy) * ((i + 1) / 16) ** 2;
      s += R(0, y0, w, y1 - y0 + 1, i % 2 ? '#4a7833' : '#588a3c');
    }
    const rx = w * 0.5;
    s += `<path d="M${rx - w * 0.01} ${hy} L${rx + w * 0.01} ${hy} L${rx + w * 0.19} ${h} L${rx - w * 0.19} ${h} Z" fill="#3b3e44"/>`;
    for (let i = 0; i < 7; i++) { const t = i / 7, y = hy + (h - hy) * t * t; s += R(rx - 1 - t * 3, y, 2 + t * 6, 3 + t * 14, '#e9e9e2'); }
    for (let i = 0; i < 260; i++) {
      const y = h * 0.74 + rand() * h * 0.26, x = rand() * w, k = (y - h * 0.74) / (h * 0.26);
      if (Math.abs(x - rx) < w * 0.19 * ((y - hy) / (h - hy)) + 6) continue;
      const bh = 6 + k * 26 * (0.6 + rand() * 0.6);
      s += R(x, y - bh, 2 + k * 2, bh, rand() < 0.5 ? '#6fa548' : '#3f6a2b') + R(x, y - bh, 2 + k * 2, 3, '#a9d27a', ' opacity="0.7"');
    }
    const px = w * focal, py = h * 0.32, u = h * 0.013;
    s += `<g transform="rotate(-12 ${px} ${py})">` +
      R(px - u * 9, py - u * 1.2, u * 18, u * 2.6, '#f3f4f6') + R(px - u * 9, py + u * 0.2, u * 18, u * 0.7, '#c0262d') +
      R(px - u * 4, py - u * 2.2, u * 8, u * 1, '#dfe3e8') + R(px + u * 2.6, py - u * 1, u * 3, u * 1.1, '#1a2336') +
      `<path d="M${px - u * 9} ${py - u * 1.2} L${px - u * 11} ${py - u * 5} L${px - u * 8} ${py - u * 5} L${px - u * 5} ${py - u * 1.2} Z" fill="#f3f4f6"/>` +
      R(px + u * 9, py - u * 2.4, u * 0.6, u * 5.2, '#22252b', ' opacity="0.7"') + '</g>';
    return s;
  };

  /* Eyes: the house at night from above, drawn with the game's own sprites. One
     eye's dithered beam sweeps the floorboards, the necklace waits in its glass
     case, and the burglar keeps just out of the light. */
  const pix = (rows, pal, x, y, p) => {
    let s = '';
    rows.forEach((r, j) => {
      for (let i = 0; i < r.length; i++) if (r[i] !== '.') s += R(x + i * p, y + j * p, p, p, pal[r[i]]);
    });
    return s;
  };
  const EYE_ROWS = ['...lllllll...', '.llgggggggll.', 'lpwwwwwiiiwpl', 'lwwwwwwikiwwl', 'lpwwwwwiiiwpl', '.llwwwwwwwll.', '...lllllll...'];
  const EYE_PAL = { l: '#9c7fb0', g: '#cfc6da', w: '#f4f0e6', p: '#e8a3ac', i: '#c2364d', k: '#05060d' };
  const GEM_ROWS = ['.LLLLL.', 'LLHLLLL', 'DDDDDDD', '.DDDDD.', '..DDD..', '...D...'];
  const GEM_PALS = [['#9ff3f8', '#2a9fc0'], ['#ffb8de', '#c94a8a'], ['#b0f7bd', '#38a865'], ['#ffe7a0', '#cf952a']];
  const eyesScene = (w, h, focal, ns) => {
    const rand = rng(5151), u = Math.max(4, Math.round(h * 0.018)), t = Math.max(2, Math.round(u / 4));
    let s = '';

    // Floorboards: alternating planks, dark seams, staggered joints and a nail by each one.
    for (let y = 0, row = 0; y < h; y += u * 4, row++) {
      s += R(0, y, w, u * 4, row % 2 ? '#161b38' : '#181e3e') + R(0, y, w, t, '#1d2348') + R(0, y + u * 4 - t, w, t, '#0e1229');
      for (let x = Math.round(rand() * u * 16); x < w; x += u * 16) s += R(x, y, t, u * 4, '#0e1229') + R(x + t * 2, y + u * 2, t, t, '#2b3465');
    }

    /* Where things go. A tall card stacks them. A wide banner is cropped at the
       sides on narrow screens (it keeps about 0.18–0.82 of its width) and a
       short title like "Eyes" is drawn huge across the left of it, so there the
       case, eye and burglar sit between 0.64 and 0.8, and the eye looks back
       left so its beam runs underneath the text. */
    const wide = w > h * 1.4;
    const cx = Math.round(wide ? w * 0.72 : w * focal), top = Math.round(h * 0.08);
    const lay = wide
      ? { ex: Math.round(w * 0.76), ey: Math.round(h * 0.62), a0: Math.PI - 0.25, L: 55 * u, bx: Math.round(w * 0.67), byUp: 8,
          gems: [[w * 0.6, h * 0.86], [w * 0.8, h * 0.86], [w * 0.66, h * 0.72], [w * 0.88, h * 0.3]] }
      : { ex: Math.max(cx - 18 * u, Math.round(7.5 * u)), ey: Math.round(h * 0.4), a0: 0.32, L: 34 * u, bx: cx + 13 * u, byUp: 7,
          gems: [[cx - 17 * u, h * 0.2], [cx + w * 0.2, h * 0.66], [cx - w * 0.08, h * 0.74], [cx - 24 * u, h * 0.58]] };

    // The rug, the glass case and the necklace on its cushion.
    s += R(cx - 13 * u, top - u, 26 * u, 15 * u, '#3b1430') + R(cx - 12 * u, top, 24 * u, 13 * u, '#8c3358') + R(cx - 11 * u, top + u, 22 * u, 11 * u, '#4a1a3a');
    s += R(cx - 7 * u, top + u, 14 * u, 8 * u, '#8fb3ff') + R(cx - 6 * u, top + 2 * u, 12 * u, 6 * u, '#1f2a55') + R(cx - 6 * u, top + 2 * u, 12 * u, t, '#2e3f7a');
    s += R(cx - 3 * u, top + 6 * u, 6 * u, 2 * u, '#7a2c4c') + R(cx - 3 * u, top + 6 * u, 6 * u, t, '#a8456a');
    s += pix(['g.......g', '.g.....g.', '..ggggg..'], { g: '#ffd56a' }, cx - 4.5 * u, top + 2 * u, u);
    s += pix(['.g.', 'rRr', '.r.'], { g: '#ffd56a', r: '#c2364d', R: '#ff8a8f' }, cx - 1.5 * u, top + 4 * u, u);
    s += R(cx - 8 * u, top + 9 * u, 16 * u, 2 * u, '#3a4a80') + R(cx - 8 * u, top + 9 * u, 16 * u, t, '#6f8ad0');
    const sp = Math.max(2, Math.round(u / 2));
    s += `<g class="pulse-slow">${pix(['..w..', '..w..', 'wwWww', '..w..', '..w..'], { w: '#ffd56a', W: '#ffffff' }, cx + 2 * u, top + 2 * u, sp)}</g>`;

    // Gems scattered across the floor.
    lay.gems.forEach(([gx, gy], i) => {
      const [L, D] = GEM_PALS[i % 4], p = Math.max(2, Math.round(u * 0.7));
      s += pix(GEM_ROWS, { L, D, H: '#ffffff' }, Math.round(gx - 3.5 * p), Math.round(gy - 3 * p), p);
    });

    // The eye and its beam: a faint wedge of light, dithered brighter near the eye.
    const { ex, ey, a0, L } = lay, half = 0.42, c = Math.max(2, Math.round(u / 3));
    const wedge = (len) => {
      const pts = [[ex, ey]];
      for (let k = 0; k <= 10; k++) { const a = a0 - half + (2 * half * k) / 10; pts.push([ex + Math.cos(a) * len, ey + Math.sin(a) * len]); }
      return pts.map((q) => q.map((v) => v.toFixed(1)).join(',')).join(' ');
    };
    s += `<defs>
      <pattern id="${ns}-ey-d2" width="${2 * c}" height="${2 * c}" patternUnits="userSpaceOnUse"><rect width="${c}" height="${c}" fill="#fff0c8"/><rect x="${c}" y="${c}" width="${c}" height="${c}" fill="#fff0c8"/></pattern>
      <pattern id="${ns}-ey-d4" width="${2 * c}" height="${2 * c}" patternUnits="userSpaceOnUse"><rect width="${c}" height="${c}" fill="#fff0c8"/></pattern>
    </defs>`;
    s += `<polygon points="${wedge(L)}" fill="#fff0c8" opacity="0.08"/>`;
    s += `<polygon points="${wedge(L * 0.8)}" fill="url(#${ns}-ey-d4)" opacity="0.28"/>`;
    s += `<polygon points="${wedge(L * 0.45)}" fill="url(#${ns}-ey-d2)" opacity="0.3"/>`;
    s += `<ellipse cx="${ex}" cy="${ey}" rx="${u * 9}" ry="${u * 6}" fill="#b48cff" opacity="0.14" class="pulse-slow"/>`;
    const lookLeft = Math.cos(a0) < 0;
    s += pix(lookLeft ? EYE_ROWS.map((r) => [...r].reverse().join('')) : EYE_ROWS, EYE_PAL, ex - 6.5 * u, ey - 3.5 * u, u);

    // The burglar, just above the edge of the light.
    const bx = lay.bx, by = ey - lay.byUp * u;
    s += R(bx - 3 * u, by + 5 * u, 7 * u, u, '#090b18');
    s += pix(['....h....', '..hhkkk..', '.hkkkkkk.', 'kwwwwwwwk', 'kwkwwwkwk', 'kkkkkkkkk', '.kkkkkkk.', '..kkkkk..', '..k...k..'],
      { k: '#05060d', h: '#2e3768', w: '#f4f0e6' }, bx - 4.5 * u, by - 4.5 * u, u);
    return s;
  };

  /* ---- scene: Octant Vanguard -------------------------------------- */
  /* Deep space over a green world: the octagonal Vanguard climbs out of orbit
     with its guns hot, a swarm of alien bugs coming the other way, and the
     purple rift they poured out of still open in the corner. */

  const octPts = (cx, cy, r) => Array.from({ length: 8 }, (_, i) => {
    const a = Math.PI / 8 + i * Math.PI / 4;
    return `${(cx + Math.cos(a) * r).toFixed(1)},${(cy + Math.sin(a) * r).toFixed(1)}`;
  }).join(' ');

  const octantScene = (w, h, focal, ns) => {
    const rand = rng(8808);
    const tall = h > w;
    const u = Math.min(w, h) / 40;          // one chunky pixel
    let s = `<defs>
      <linearGradient id="${ns}-ov-sky" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="#04050c"/>
        <stop offset="60%" stop-color="#0d0a24"/>
        <stop offset="100%" stop-color="#1c0e34"/>
      </linearGradient>
      <radialGradient id="${ns}-ov-rift">
        <stop offset="0%" stop-color="#c77dff" stop-opacity="0.7"/>
        <stop offset="45%" stop-color="#8a2dff" stop-opacity="0.3"/>
        <stop offset="100%" stop-color="#8a2dff" stop-opacity="0"/>
      </radialGradient>
      <radialGradient id="${ns}-ov-world" cx="35%" cy="25%" r="80%">
        <stop offset="0%" stop-color="#b8f08a"/>
        <stop offset="35%" stop-color="#3fa860"/>
        <stop offset="70%" stop-color="#1f5e8a"/>
        <stop offset="100%" stop-color="#081428"/>
      </radialGradient>
      <radialGradient id="${ns}-ov-glow">
        <stop offset="0%" stop-color="#ffe2a0" stop-opacity="0.65"/>
        <stop offset="100%" stop-color="#ffe2a0" stop-opacity="0"/>
      </radialGradient>
    </defs>`;
    s += R(0, 0, w, h, `url(#${ns}-ov-sky)`);
    for (let i = 0; i < 110; i++) {
      const z = rand() < 0.15 ? 2 : 1;
      s += R(Math.round(rand() * w), Math.round(rand() * h), z * u * 0.35, z * u * 0.35, rand() < 0.2 ? '#ffd9a8' : '#ffffff',
        ` opacity="${(0.3 + rand() * 0.7).toFixed(2)}"${rand() < 0.25 ? ' class="tw"' : ''}`);
    }
    // The rift, top left.
    const rx = w * (tall ? 0.22 : 0.16), ry = h * 0.22, rr = Math.min(w, h) * 0.2;
    s += `<ellipse cx="${rx}" cy="${ry}" rx="${rr * 1.6}" ry="${rr * 1.1}" fill="url(#${ns}-ov-rift)" class="pulse-slow"/>`;
    for (let i = 0; i < 3; i++) s += `<ellipse cx="${rx}" cy="${ry}" rx="${rr * (0.5 + i * 0.25)}" ry="${rr * (0.2 + i * 0.1)}" fill="none" stroke="#d9a8ff" stroke-width="${u * 0.4}" opacity="${0.55 - i * 0.12}" transform="rotate(${-18 + i * 9} ${rx} ${ry})"/>`;
    s += `<ellipse cx="${rx}" cy="${ry}" rx="${rr * 0.28}" ry="${rr * 0.1}" fill="#000" transform="rotate(-18 ${rx} ${ry})"/>`;
    // The world being defended, rising from the bottom.
    const pr = tall ? w * 0.75 : h * 0.62, px = tall ? w * 0.5 : w * (focal > 0.6 ? 0.36 : 0.5), py = h + pr * 0.45;
    s += `<circle cx="${px}" cy="${py}" r="${pr * 1.08}" fill="#8fffc0" opacity="0.12"/>`;
    s += `<circle cx="${px}" cy="${py}" r="${pr}" fill="url(#${ns}-ov-world)"/>`;
    for (let i = 0; i < 18; i++) {
      const a = Math.PI * (1.15 + rand() * 0.7), d = pr * (0.55 + rand() * 0.4);
      s += R(px + Math.cos(a) * d, py + Math.sin(a) * d, u * (1 + rand() * 3), u * (0.6 + rand()), '#ffffff', ' opacity="0.35"');
    }
    // A dashed fuel orbit around it.
    s += `<circle cx="${px}" cy="${py}" r="${pr + u * 4}" fill="none" stroke="#ff9a3c" stroke-width="${u * 0.35}" stroke-dasharray="${u} ${u * 1.4}" opacity="0.5"/>`;
    // Alien bugs coming in from the top right.
    const bugs = tall ? [[0.72, 0.16], [0.86, 0.26], [0.6, 0.08], [0.9, 0.08]] : [[0.84, 0.18], [0.93, 0.32], [0.76, 0.08], [0.95, 0.1], [0.66, 0.2]];
    bugs.forEach(([bx, by], i) => {
      const x = w * bx, y = h * by, c = i % 3 === 1 ? '#c07bff' : '#6dff9a', d = i % 3 === 1 ? '#3a1466' : '#145a2c';
      s += `<circle cx="${x}" cy="${y}" r="${u * 2.6}" fill="${c}" opacity="0.18"/>`;
      s += R(x - u * 1.8, y - u * 0.4, u * 0.6, u * 0.6, d) + R(x + u * 1.2, y - u * 0.4, u * 0.6, u * 0.6, d);
      s += R(x - u * 1.6, y + u * 0.6, u * 0.6, u * 0.6, d) + R(x + u * 1.0, y + u * 0.6, u * 0.6, u * 0.6, d);
      s += R(x - u, y - u, u * 2, u * 2, c) + R(x - u * 0.6, y - u * 1.4, u * 1.2, u * 0.6, c);
      s += R(x - u * 0.7, y + u * 0.2, u * 0.5, u * 0.5, '#eaff7a') + R(x + u * 0.2, y + u * 0.2, u * 0.5, u * 0.5, '#eaff7a');
    });
    // The Vanguard, climbing, guns hot.
    const sx = w * (tall ? 0.5 : focal), sy = h * (tall ? 0.5 : 0.52), sr = u * 3.2;
    s += `<circle cx="${sx}" cy="${sy}" r="${sr * 3}" fill="url(#${ns}-ov-glow)"/>`;
    for (const o of [-1, 1]) s += `<polygon class="flick" points="${sx + o * sr * 0.4 - u * 0.5},${sy + sr * 0.9} ${sx + o * sr * 0.4 + u * 0.5},${sy + sr * 0.9} ${sx + o * sr * 0.4},${sy + sr * 2.6}" fill="#6fd2ff"/>`;
    for (const o of [-1, 1]) s += `<polygon points="${sx + o * sr * 0.7},${sy + sr * 0.2} ${sx + o * sr * 1.5},${sy + sr * 0.9} ${sx + o * sr * 1.4},${sy + sr * 1.3} ${sx + o * sr * 0.7},${sy + sr * 0.8}" fill="#a8621a" stroke="#fff3d0" stroke-width="${u * 0.2}"/>`;
    for (const o of [-1, 1]) s += R(sx + o * sr * 0.42 - u * 0.3, sy - sr * 1.6, u * 0.6, sr * 0.9, '#3c3a40');
    s += `<polygon points="${octPts(sx, sy, sr)}" fill="#ffd98a" stroke="#fff3d0" stroke-width="${u * 0.3}"/>`;
    s += `<polygon points="${octPts(sx, sy, sr * 0.58)}" fill="#2b1f14"/>`;
    s += `<polygon points="${octPts(sx, sy, sr * 0.28)}" fill="#7ff3ff" class="pulse"/>`;
    // Its bolts, heading for the swarm.
    for (let i = 0; i < 4; i++) {
      const t = (i + 1) / 5, bx = sx + (w * (tall ? 0.78 : 0.86) - sx) * t, by = sy - sr * 1.6 + (h * 0.2 - sy + sr * 1.6) * t;
      s += R(bx - u * 0.35, by - u * 0.9, u * 0.7, u * 1.8, '#fff3cc', ` transform="rotate(${tall ? 35 : 55} ${bx} ${by})"`);
    }
    return s;
  };

  /* ---- scene: Tunnel Volley ---------------------------------------- */
  /* Straight down the neon tunnel: rings shrinking to the far end, the ball
     curving away with the depth ring riding the walls beside it, the CPU's
     paddle waiting at the back and your own hand up front, first person. */

  const tunnelScene = (w, h, focal, ns) => {
    const tall = h > w;
    const vx = w * (tall ? 0.5 : focal), vy = h * 0.47;
    const mw = w * 1.08, mh = h * 1.08;
    // Where a ring at depth t (0 = your paddle, 1 = the far end) sits.
    const at = (t) => {
      const k = 1 / (1 + t * 5.5);
      return { k, cx: vx + (w / 2 - vx) * k, cy: vy + (h / 2 - vy) * k, w: mw * k, h: mh * k };
    };
    const pt = (t, x, y) => { const r = at(t); return [r.cx + x * r.w / 2, r.cy - y * r.h / 2]; };
    const rect = (t, stroke, sw, attr = '') => {
      const r = at(t);
      return `<rect x="${(r.cx - r.w / 2).toFixed(1)}" y="${(r.cy - r.h / 2).toFixed(1)}" width="${r.w.toFixed(1)}" height="${r.h.toFixed(1)}" fill="none" stroke="${stroke}" stroke-width="${sw}"${attr}/>`;
    };
    const line = ([x1, y1], [x2, y2], attr) =>
      `<line x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}"${attr}/>`;
    const u = Math.min(w, h) / 100;
    let s = `<defs>
      <radialGradient id="${ns}-tv-glow">
        <stop offset="0%" stop-color="#35e0ff" stop-opacity="0.55"/>
        <stop offset="100%" stop-color="#35e0ff" stop-opacity="0"/>
      </radialGradient>
      <radialGradient id="${ns}-tv-ball">
        <stop offset="0%" stop-color="#ffffff" stop-opacity="0.9"/>
        <stop offset="35%" stop-color="#9ff4ff" stop-opacity="0.45"/>
        <stop offset="100%" stop-color="#35e0ff" stop-opacity="0"/>
      </radialGradient>
    </defs>`;
    s += R(0, 0, w, h, '#03040a');
    s += `<ellipse cx="${vx}" cy="${vy}" rx="${w * 0.4}" ry="${h * 0.4}" fill="url(#${ns}-tv-glow)" opacity="0.5"/>`;
    // Rails along the four walls.
    const rail = ' stroke="#35e0ff" stroke-width="1" opacity="0.3"';
    for (let i = 0; i <= 8; i++) { const x = -1 + i / 4; s += line(pt(0, x, -1), pt(1, x, -1), rail) + line(pt(0, x, 1), pt(1, x, 1), rail); }
    for (let j = 1; j < 6; j++) { const y = -1 + j / 3; s += line(pt(0, -1, y), pt(1, -1, y), rail) + line(pt(0, 1, y), pt(1, 1, y), rail); }
    // A ring every metre, fading with depth.
    for (let i = 1; i < 14; i++) s += rect(i / 14, '#35e0ff', 1.2, ` opacity="${(0.6 - i * 0.035).toFixed(2)}"`);
    s += rect(1, '#35e0ff', u * 0.6);
    // The CPU's paddle at the far end.
    const f = at(1), fh = f.h * 0.267, fw = fh * 1.375, [fx, fy] = pt(1, -0.3, 0.25);
    s += `<rect x="${fx - fw / 2}" y="${fy - fh / 2}" width="${fw}" height="${fh}" fill="#ff6a5a" fill-opacity="0.35" stroke="#ff6a5a" stroke-width="${u * 0.4}"/>`;
    // The ball, mid-flight, curving away, with the depth ring beside it.
    const bt = 0.42, b = at(bt);
    s += rect(bt, '#ffffff', u * 0.45, ' opacity="0.85"');
    const [bx, by] = pt(bt, 0.32, -0.12), br = h * 0.075 * b.k;
    for (let j = 6; j >= 1; j--) {
      const t = bt - j * 0.04, [tx, ty] = pt(t, 0.32 + j * 0.05 + j * j * 0.012, -0.12 - j * 0.03);
      s += `<circle cx="${tx}" cy="${ty}" r="${h * 0.075 * at(t).k * (1 - j * 0.08)}" fill="#ff3df0" opacity="${(0.32 - j * 0.045).toFixed(2)}"/>`;
    }
    s += `<ellipse cx="${bx}" cy="${b.cy + b.h / 2}" rx="${br * 1.3}" ry="${br * 0.35}" fill="#35e0ff" opacity="0.7"/>`;
    s += `<ellipse cx="${b.cx + b.w / 2}" cy="${by}" rx="${br * 0.35}" ry="${br * 1.3}" fill="#35e0ff" opacity="0.7"/>`;
    s += `<circle cx="${bx}" cy="${by}" r="${br * 4}" fill="url(#${ns}-tv-ball)" class="pulse-slow"/>`;
    s += `<circle cx="${bx}" cy="${by}" r="${br}" fill="#ffffff"/>`;
    // Your own hand, close up in the corner, the arm running off the bottom.
    const n = at(0), S = n.h * 0.42, [nx, ny] = pt(0, tall ? 0.15 : 0.5, -0.18);
    const rr = (x, y, w2, h2, rot, fill, extra = '') =>
      `<rect x="${(x - w2 / 2).toFixed(1)}" y="${(y - h2 / 2).toFixed(1)}" width="${w2.toFixed(1)}" height="${h2.toFixed(1)}" rx="${(w2 / 2).toFixed(1)}" fill="${fill}" transform="rotate(${rot} ${x.toFixed(1)} ${y.toFixed(1)})"${extra}/>`;
    const skin = '#e0a37c', shade = '#c0825a';
    s += `<polygon points="${nx + S * 0.05},${ny + S * 0.3} ${nx + S * 0.32},${ny + S * 0.3} ${nx + S * 1.1},${h + S} ${nx + S * 0.55},${h + S}" fill="${shade}"/>`;
    s += `<polygon points="${nx + S * 0.28},${ny + S * 0.62} ${nx + S * 0.62},${ny + S * 0.55} ${nx + S * 1.3},${h + S} ${nx + S * 0.75},${h + S}" fill="#1fa6c4"/>`;
    s += `<polygon points="${nx + S * 0.26},${ny + S * 0.6} ${nx + S * 0.62},${ny + S * 0.53} ${nx + S * 0.66},${ny + S * 0.6} ${nx + S * 0.3},${ny + S * 0.68}" fill="#9ff4ff"/>`;
    [[-0.19, -0.4, 0.42, 9], [-0.065, -0.45, 0.46, 3], [0.06, -0.42, 0.43, -4], [0.18, -0.33, 0.34, -12]].forEach(([fx2, fy2, fl, rot]) => {
      s += rr(nx + fx2 * S, ny + fy2 * S, S * 0.092, S * fl, rot, skin);
      s += rr(nx + fx2 * S + Math.sin(-rot * Math.PI / 180) * S * fl * 0.36, ny + fy2 * S - S * fl * 0.36, S * 0.065, S * 0.07, rot, '#f6d9cf', ' opacity="0.8"');
    });
    s += rr(nx - S * 0.27, ny - S * 0.02, S * 0.12, S * 0.34, 38, skin);
    s += `<rect x="${nx - S * 0.25}" y="${ny - S * 0.24}" width="${S * 0.5}" height="${S * 0.52}" rx="${S * 0.15}" fill="${skin}"/>`;
    s += `<rect x="${nx - S * 0.25}" y="${ny - S * 0.24}" width="${S * 0.5}" height="${S * 0.52}" rx="${S * 0.15}" fill="none" stroke="#ffd9c0" stroke-width="${u * 0.3}" opacity="0.5"/>`;
    return s;
  };

  /* ---- scene: Last of the Fallen ------------------------------------ */
  /* The last lamplighter on the road out of a dark village: rooftops with one
     window still lit, a dead lamp post, the lantern held out in front, and a
     ghost familiar keeping close. Everything else is the night. */

  const fallenScene = (w, h, focal, ns) => {
    const rand = rng(7331);
    const u = Math.max(4, Math.round(h * 0.016));
    const ground = Math.round(h * 0.8);
    const wide = w > h * 1.4;
    const cx = Math.round(w * (wide ? 0.7 : focal));
    let s = `<defs>
      <linearGradient id="${ns}-lf-sky" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="#020206"/>
        <stop offset="60%" stop-color="#0b0d1d"/>
        <stop offset="100%" stop-color="#1a1426"/>
      </linearGradient>
      <radialGradient id="${ns}-lf-glow">
        <stop offset="0%" stop-color="#ffcf6a" stop-opacity="0.62"/>
        <stop offset="45%" stop-color="#ff9a3c" stop-opacity="0.2"/>
        <stop offset="100%" stop-color="#ff9a3c" stop-opacity="0"/>
      </radialGradient>
      <radialGradient id="${ns}-lf-ghost">
        <stop offset="0%" stop-color="#9fe8ff" stop-opacity="0.5"/>
        <stop offset="100%" stop-color="#9fe8ff" stop-opacity="0"/>
      </radialGradient>
    </defs>`;

    s += R(0, 0, w, h, `url(#${ns}-lf-sky)`);

    // A few cold stars, and a thin moon low on the far side from the lamplighter.
    for (let i = 0; i < 70; i++) {
      s += R(Math.floor(rand() * w), Math.floor(rand() * h * 0.55), 2, 2, '#c9d4ff',
        ` opacity="${(0.12 + rand() * 0.4).toFixed(2)}" class="tw" style="animation-delay:${(rand() * 5).toFixed(2)}s"`);
    }
    const mx = Math.round(wide ? w * 0.24 : w * 0.22), my = Math.round(h * 0.17), mr = u * 3.4;
    s += `<circle cx="${mx}" cy="${my}" r="${mr * 2.4}" fill="#e9e3cf" opacity="0.05"/>`;
    s += `<circle cx="${mx}" cy="${my}" r="${mr}" fill="#e9e3cf"/>`;
    s += `<circle cx="${mx + mr * 0.55}" cy="${my - mr * 0.25}" r="${mr * 0.92}" fill="#04050b"/>`;

    // Far hills, then the village: pitched roofs, chimneys, every window dark but one.
    for (let x = 0; x < w; x += u * 2) {
      const hh = Math.round(h * 0.1 + Math.sin(x * 0.006) * h * 0.03 + Math.sin(x * 0.017) * h * 0.012);
      s += R(x, ground - hh - h * 0.12, u * 2, hh + h * 0.12, '#0d0f1e');
    }
    let litDone = false;
    for (let x = -u * 4; x < w; ) {
      const bw = u * (7 + Math.floor(rand() * 6)), bh = u * (7 + Math.floor(rand() * 7));
      const top = ground - bh;
      if (Math.abs(x + bw / 2 - cx) > u * 10) {
        s += R(x, top, bw, bh, '#07080f');
        for (let r = 0; r < Math.ceil(bw / 2 / u); r++) s += R(x + r * u, top - r * u, bw - r * 2 * u, u, '#07080f');
        if (rand() > 0.5) s += R(x + bw - u * 3, top - u * 4, u * 2, u * 4, '#07080f');
        const wx = x + Math.round(bw / 2) - u, wy = top + u * 3;
        const lit = !litDone && x > w * 0.02 && Math.abs(x - cx) > w * 0.25;
        s += R(wx, wy, u * 2, u * 2, lit ? '#ffb347' : '#14172a');
        if (lit) { s += `<rect x="${wx - u * 2}" y="${wy - u * 2}" width="${u * 6}" height="${u * 6}" fill="#ffb347" opacity="0.12" class="flick"/>`; litDone = true; }
      }
      x += bw + u * (1 + Math.floor(rand() * 3));
    }

    // The road.
    s += R(0, ground, w, h - ground, '#0b0a12');
    for (let i = 0; i < 40; i++) s += R(Math.floor(rand() * w), ground + Math.floor(rand() * (h - ground)), u, Math.max(2, u / 2), '#151320');

    // A dead lamp post behind the lamplighter: this is the job.
    const px = cx - u * 9;
    s += R(px, ground - u * 22, u, u * 22, '#1b1b26') + R(px - u, ground - u, u * 3, u, '#1b1b26');
    s += R(px - u * 3, ground - u * 22, u * 4, u, '#1b1b26') + R(px - u * 4, ground - u * 21, u * 3, u * 3, '#12121a') + R(px - u * 3.5, ground - u * 20.5, u * 2, u * 2, '#26263a');

    // Lantern glow on the ground and the air.
    const lx = cx + u * 4, ly = ground - u * 8;
    s += `<ellipse cx="${lx}" cy="${ly}" rx="${u * 26}" ry="${u * 20}" fill="url(#${ns}-lf-glow)" class="flick"/>`;
    s += `<ellipse cx="${cx}" cy="${ground + u}" rx="${u * 14}" ry="${u * 2}" fill="#ffb347" opacity="0.1"/>`;

    // The lamplighter: hooded cloak, a face you cannot see, the lantern held out.
    const cloak = '#2a2438', dark = '#16121f', trim = '#4a3d5e';
    s += R(cx - u * 3, ground - u * 15, u * 6, u * 2, cloak);           // hood top
    s += R(cx - u * 4, ground - u * 13, u * 8, u * 4, cloak);           // hood
    s += R(cx - u * 2, ground - u * 12, u * 4, u * 3, '#050407');       // the dark inside the hood
    s += R(cx - u * 1.2, ground - u * 11, u * 0.8, u * 0.8, '#ffcf6a', ' opacity="0.8"'); // eyes catching the light
    s += R(cx + u * 0.4, ground - u * 11, u * 0.8, u * 0.8, '#ffcf6a', ' opacity="0.8"');
    s += R(cx - u * 4, ground - u * 9, u * 8, u * 8, cloak);            // body
    s += R(cx - u * 5, ground - u * 5, u * 10, u * 4, dark);            // cloak hem
    s += R(cx - u * 4, ground - u * 9, u, u * 8, trim);
    s += R(cx - u * 3, ground - u, u * 2, u, '#0c0a12') + R(cx + u, ground - u, u * 2, u, '#0c0a12'); // boots
    s += R(cx + u * 3, ground - u * 8, u * 2, u * 2, cloak);            // arm out
    s += R(cx + u * 4.5, ground - u * 10, u * 0.5, u * 2, '#6a5a3a');   // lantern handle
    s += R(cx + u * 3.5, ground - u * 8, u * 2.5, u * 0.6, '#3a3020');
    s += `<g class="flick">` + R(cx + u * 3.7, ground - u * 7.4, u * 2.1, u * 2.4, '#ffd27a') + R(cx + u * 4.3, ground - u * 6.9, u * 0.9, u * 1.4, '#fff6d8') + `</g>`;
    s += R(cx + u * 3.5, ground - u * 5, u * 2.5, u * 0.6, '#3a3020');

    // The familiar: a small ghost raven, pale and a little see-through.
    const gx = cx - u * 6, gy = ground - u * 19;
    s += `<g class="bob">`;
    s += `<ellipse cx="${gx + u * 2}" cy="${gy + u * 2}" rx="${u * 6}" ry="${u * 5}" fill="url(#${ns}-lf-ghost)"/>`;
    s += R(gx, gy + u, u * 4, u * 3, '#bfefff', ' opacity="0.75"') + R(gx + u * 3, gy, u * 2, u * 2, '#bfefff', ' opacity="0.75"');
    s += R(gx + u * 5, gy + u * 0.6, u, u * 0.6, '#8fd8f0', ' opacity="0.8"');
    s += R(gx - u * 2, gy + u * 1.4, u * 2, u, '#bfefff', ' opacity="0.5"') + R(gx + u, gy - u, u * 2, u, '#bfefff', ' opacity="0.5"');
    s += R(gx + u * 3.6, gy + u * 0.5, u * 0.6, u * 0.6, '#04121a');
    s += `</g>`;

    return s;
  };

  const SCENES = {
    'last-of-the-fallen': fallenScene,
    'tunnel-volley': tunnelScene,
    'octant-vanguard': octantScene,
    'eyes': eyesScene,
    'patrol-rush': patrolScene,
    'laser-tag': laserTagScene,
    'flight-deck': flightDeckScene,
    'the-13-dynasties': dynastiesScene,
    'ugg-and-the-undersaucer': uggScene,
    'roaminals': roaminalsScene,
    'big-swing-bonanza': bigSwingScene,
    '2b-or-not-2b': twoBScene,
    'kaido-festival': kaidoScene,
    'floodlight': floodlightScene,
  };

  const scene = (id, w, h, focal, ns) =>
    (SCENES[id] || uggScene)(w, h, focal, ns);

  /* ---- demo covers -------------------------------------------------- */
  /* Demos do not get a hand-painted scene. They get a lit stage — accent
     glow, a grid floor, a starfield — with one big pixel motif standing on
     it. Swap the `motif` name in games.js to change the shape. */

  const motifs = {
    // A lantern, lit. Fits anything dark and hand-held.
    lantern: (cx, cy, u, c) =>
      R(cx - u * 0.5, cy - u * 9, u, u * 2, '#8a7a5a') +
      R(cx - u * 3.5, cy - u * 7, u * 7, u, '#5a4d34') +
      R(cx - u * 3.5, cy - u * 6, u, u * 8, '#5a4d34') +
      R(cx + u * 2.5, cy - u * 6, u, u * 8, '#5a4d34') +
      `<g class="flick">` + R(cx - u * 2.5, cy - u * 6, u * 5, u * 8, c) +
      R(cx - u, cy - u * 4, u * 2, u * 4, '#fff6d8') + `</g>` +
      R(cx - u * 4, cy + u * 2, u * 8, u, '#5a4d34'),

    // A question mark: for a game nobody has seen yet.
    mystery: (cx, cy, u, c) =>
      R(cx - u * 3, cy - u * 9, u * 6, u * 2, c) +
      R(cx + u * 3, cy - u * 7, u * 2, u * 3, c) +
      R(cx - u * 5, cy - u * 7, u * 2, u * 2, c) +
      R(cx + u, cy - u * 4, u * 2, u * 2, c) +
      R(cx - u, cy - u * 2, u * 2, u * 3, c) +
      R(cx - u, cy + u * 2.5, u * 2, u * 2, c),

    // RC Craze: a radio-controlled car, antenna and all.
    car: (cx, cy, u, c) =>
      R(cx - u * 5, cy - u * 2, u * 10, u * 3, c) +
      R(cx - u * 3, cy - u * 4, u * 6, u * 2, c) +
      R(cx - u * 2, cy - u * 3.6, u * 4, u * 1.4, '#0b0e14') +
      R(cx - u * 4.4, cy + u, u * 2.6, u * 2.6, '#e8edf6') +
      R(cx + u * 1.8, cy + u, u * 2.6, u * 2.6, '#e8edf6') +
      R(cx - u * 3.9, cy + u * 1.5, u * 1.6, u * 1.6, '#0b0e14') +
      R(cx + u * 2.3, cy + u * 1.5, u * 1.6, u * 1.6, '#0b0e14') +
      R(cx + u * 4.6, cy - u * 8, u * 0.7, u * 6, '#e8edf6') +
      R(cx + u * 4.1, cy - u * 9, u * 1.7, u * 1.4, c),

    // Liz: something small, green and quick.
    lizard: (cx, cy, u, c) =>
      R(cx - u * 3, cy - u * 1.5, u * 6, u * 3, c) +
      R(cx + u * 3, cy - u * 1, u * 2.5, u * 2, c) +
      R(cx + u * 5, cy - u * 2.5, u * 2, u * 2, c) +
      R(cx + u * 6.2, cy - u * 2, u * 1, u * 1, '#0b0e14') +
      R(cx - u * 5.5, cy - u * 0.5, u * 2.5, u * 1.4, c) +
      R(cx - u * 7.5, cy - u * 2, u * 2, u * 1.4, c) +
      R(cx - u * 3, cy + u * 1.5, u * 1.4, u * 2.4, c) +
      R(cx + u * 1.6, cy + u * 1.5, u * 1.4, u * 2.4, c) +
      R(cx - u * 2, cy - u * 2.4, u * 1.2, u * 1, '#ffffff') +
      R(cx + u * 0.6, cy - u * 2.4, u * 1.2, u * 1, '#ffffff'),

    // Ninja Wing Wing: a shuriken mid-spin.
    star: (cx, cy, u, c) =>
      `<g class="spin" style="transform-origin:${cx}px ${cy}px">` +
      triUp(cx, cy - u * 1.4, 4, u, c) +
      triDown(cx, cy + u * 1.4, 4, u, c) +
      R(cx - u * 8, cy - u, u * 4, u * 2, c) +
      R(cx + u * 4, cy - u, u * 4, u * 2, c) +
      R(cx - u * 2, cy - u * 2, u * 4, u * 4, c) +
      R(cx - u, cy - u, u * 2, u * 2, '#0b0e14') +
      `</g>`,

    // Legend Cart: sword and shield.
    sword: (cx, cy, u, c) =>
      R(cx + u, cy - u * 8, u * 2, u * 9, '#dfe7f5') +
      R(cx + u * 1.6, cy - u * 8, u * 0.8, u * 9, '#ffffff') +
      R(cx, cy - u * 9.6, u * 4, u * 1.6, '#dfe7f5') +
      R(cx - u, cy + u, u * 6, u * 1.4, c) +
      R(cx + u * 1.2, cy + u * 2.4, u * 1.6, u * 3, '#7d5730') +
      R(cx + u * 0.8, cy + u * 5.4, u * 2.4, u * 1.2, c) +
      R(cx - u * 8, cy - u * 5, u * 6, u * 8, c) +
      R(cx - u * 7, cy - u * 4, u * 4, u * 6, '#0b0e14') +
      R(cx - u * 6, cy - u * 3, u * 2, u * 4, c),

    // Animabal1: the baseball one.
    ball: (cx, cy, u, c) =>
      `<circle cx="${cx - u * 2}" cy="${cy}" r="${u * 4.2}" fill="#f2f4f8"/>` +
      R(cx - u * 4.6, cy - u * 2, u * 0.9, u * 0.9, c) +
      R(cx - u * 4, cy - u * 0.5, u * 0.9, u * 0.9, c) +
      R(cx - u * 4.6, cy + u, u * 0.9, u * 0.9, c) +
      R(cx + u * 0.2, cy - u * 2, u * 0.9, u * 0.9, c) +
      R(cx - u * 0.4, cy - u * 0.5, u * 0.9, u * 0.9, c) +
      R(cx + u * 0.2, cy + u, u * 0.9, u * 0.9, c) +
      `<g transform="rotate(-32 ${cx + u * 5} ${cy})">` +
      R(cx + u * 4, cy - u * 7, u * 2.2, u * 9, '#a8703f') +
      R(cx + u * 4.3, cy + u * 2, u * 1.6, u * 3.4, '#7d5730') +
      `</g>`,

    // The Show: a batter over the plate, bat cocked, ball on the way in.
    batter: (cx, cy, u, c) =>
      `<g transform="rotate(-38 ${cx + u * 2} ${cy - u * 3})">` +
      R(cx + u * 1.4, cy - u * 11, u * 2, u * 8.4, '#a8703f') +
      R(cx + u * 1.4, cy - u * 2.8, u * 1.6, u * 2.6, '#7d5730') +
      `</g>` +
      R(cx - u * 1.9, cy - u * 8.4, u * 4, u * 1.5, c) +
      R(cx - u * 1.4, cy - u * 6.9, u * 3, u * 3, '#f0bb88') +
      R(cx - u * 0.2, cy - u * 6.1, u * 0.9, u * 0.9, '#241a26') +
      R(cx - u * 2.6, cy - u * 3.9, u * 5.4, u * 5, '#f2f4f8') +
      R(cx - u * 0.9, cy - u * 2.6, u * 1.7, u * 1.7, c) +
      R(cx - u * 2.3, cy + u * 1.1, u * 1.9, u * 4.2, '#dfe3ea') +
      R(cx + u * 0.5, cy + u * 1.1, u * 1.9, u * 4.2, '#dfe3ea') +
      R(cx - u * 2.7, cy + u * 5.3, u * 2.5, u * 1.3, '#0b0e14') +
      R(cx + u * 0.3, cy + u * 5.3, u * 2.5, u * 1.3, '#0b0e14') +
      R(cx - u * 2.2, cy + u * 7, u * 4.6, u * 1.1, '#ffffff') +
      `<circle cx="${cx - u * 8}" cy="${cy - u * 3}" r="${u * 2.4}" fill="#f2f4f8"/>` +
      R(cx - u * 9.4, cy - u * 3.8, u * 0.7, u * 0.7, c) +
      R(cx - u * 9, cy - u * 2.8, u * 0.7, u * 0.7, c) +
      R(cx - u * 7.2, cy - u * 3.8, u * 0.7, u * 0.7, c) +
      R(cx - u * 7.6, cy - u * 2.8, u * 0.7, u * 0.7, c),

    // 2B or Not 2B: a pencil, tip down, on its way to the floor.
    pencil: (cx, cy, u, c) =>
      R(cx - u * 1.8, cy - u * 9, u * 3.6, u * 1.8, '#ef7f9a') +
      R(cx - u * 1.8, cy - u * 7.2, u * 3.6, u * 1.1, '#b9bcc4') +
      R(cx - u * 1.8, cy - u * 6.1, u * 3.6, u * 9.6, c) +
      R(cx - u * 0.5, cy - u * 6.1, u * 1, u * 9.6, '#ffe9a8') +
      R(cx - u * 1.8, cy + u * 3.5, u * 3.6, u * 1.6, '#e6c99a') +
      triDown(cx, cy + u * 5.1, 3, u * 0.6, '#33363f') +
      R(cx - u * 7, cy + u * 8, u * 4, u * 1.2, '#c0392b') +
      R(cx + u * 3.4, cy + u * 8, u * 5, u * 1.2, '#2f6fb5'),

    // Pokémon Rip and Go: a card, with the torn wrapper coming off it.
    card: (cx, cy, u, c) =>
      R(cx - u * 8, cy - u * 11, u * 14, u * 22, c) +
      R(cx - u * 7, cy - u * 10, u * 12, u * 20, '#0f1526') +
      R(cx - u * 6, cy - u * 8.4, u * 10, u * 11, '#1b2740') +
      R(cx - u * 4, cy - u * 5.4, u * 6, u * 6, '#5ce08a') +
      R(cx - u * 5, cy - u * 4, u * 8, u * 4.4, '#5ce08a') +
      R(cx - u * 5, cy - u * 3, u * 8, u * 3.4, '#3faa68') +
      R(cx - u * 3.2, cy - u * 4.2, u * 1.4, u * 1.4, '#ffffff') +
      R(cx + u * 0.2, cy - u * 4.2, u * 1.4, u * 1.4, '#ffffff') +
      R(cx - u * 2.8, cy - u * 3.8, u * 0.7, u * 0.8, '#0b0e14') +
      R(cx + u * 0.6, cy - u * 3.8, u * 0.7, u * 0.8, '#0b0e14') +
      R(cx - u * 6, cy + u * 3.4, u * 10, u * 2, c) +
      R(cx - u * 6, cy + u * 6.4, u * 6, u * 1.2, '#38446b') +
      R(cx + u * 7, cy - u * 7, u * 3, u * 4.4, c, ' opacity="0.85"') +
      R(cx + u * 9.4, cy - u * 1, u * 2.4, u * 3.4, c, ' opacity="0.6"') +
      R(cx + u * 11.4, cy + u * 4, u * 2, u * 2.6, c, ' opacity="0.4"'),

    // The Dragon's Last Breath: head, horn, and the breath itself.
    dragon: (cx, cy, u, c) =>
      R(cx - u * 5, cy - u * 3, u * 7, u * 5, c) +
      R(cx + u * 2, cy - u * 1.5, u * 4, u * 3, c) +
      R(cx + u * 5, cy - u * 0.5, u * 2, u * 1.6, c) +
      R(cx - u * 3, cy - u * 5.5, u * 1.4, u * 2.6, c) +
      R(cx - u * 4.6, cy - u * 7, u * 1.4, u * 3, c) +
      R(cx + u * 0.4, cy - u * 2, u * 1.6, u * 1.6, '#ffdd55') +
      R(cx + u * 0.9, cy - u * 1.5, u * 0.7, u * 0.9, '#0b0e14') +
      R(cx - u * 7.5, cy + u * 2, u * 5, u * 2, c) +
      `<g class="flick">` +
      R(cx + u * 6.6, cy - u * 0.6, u * 3, u * 2, '#ff9d3d') +
      R(cx + u * 9, cy - u * 1.6, u * 3.4, u * 4, '#ffb84d') +
      R(cx + u * 11.6, cy - u * 3, u * 3.6, u * 6.4, '#ffd166') +
      R(cx + u * 14.6, cy - u * 4.4, u * 3, u * 9, '#ffe9a8') +
      `</g>`,

    // Eyes: one big pixel eye, looking straight back at you.
    eye: (cx, cy, u, c) =>
      R(cx - u * 3, cy - u * 3, u * 6, u * 6, '#f2f4f8') +
      R(cx - u * 5, cy - u * 2, u * 10, u * 4, '#f2f4f8') +
      R(cx - u * 6.5, cy - u * 1, u * 13, u * 2, '#f2f4f8') +
      R(cx - u * 2.2, cy - u * 2.2, u * 4.4, u * 4.4, c) +
      R(cx - u * 1.1, cy - u * 1.1, u * 2.2, u * 2.2, '#0b0e14') +
      R(cx - u * 1.8, cy - u * 1.9, u * 0.9, u * 0.9, '#ffffff') +
      R(cx - u * 3, cy - u * 4.4, u * 6, u * 0.9, c) +
      R(cx - u * 5.5, cy - u * 3.4, u * 2, u * 0.9, c) +
      R(cx + u * 3.5, cy - u * 3.4, u * 2, u * 0.9, c),

    // Police Chaser: a squad car with its light bar going.
    police: (cx, cy, u, c) =>
      R(cx - u * 6.5, cy - u * 1.5, u * 13, u * 3, '#f2f4f8') +
      R(cx - u * 3.5, cy - u * 4, u * 7, u * 2.5, '#f2f4f8') +
      R(cx - u * 2.7, cy - u * 3.4, u * 5.4, u * 1.6, '#0b0e14') +
      R(cx - u * 6.5, cy - u * 0.4, u * 13, u * 1, '#1d2a4d') +
      `<g class="flick">` +
      R(cx - u * 2.2, cy - u * 5.3, u * 2.2, u * 1.3, '#ff3b3b') +
      R(cx, cy - u * 5.3, u * 2.2, u * 1.3, '#3b7bff') +
      `</g>` +
      R(cx + u * 5.6, cy - u * 1.2, u * 0.9, u * 0.9, '#ffe9a8') +
      R(cx - u * 5, cy + u * 1.5, u * 2.6, u * 2.6, '#0b0e14') +
      R(cx + u * 2.4, cy + u * 1.5, u * 2.6, u * 2.6, '#0b0e14'),

    // Woo: a masquerade mask, one plume catching the light.
    mask: (cx, cy, u, c) =>
      R(cx - u * 7, cy - u * 5, u * 14, u * 10, c) +
      R(cx - u * 8.4, cy - u * 2, u * 1.8, u * 4, c) +
      R(cx + u * 6.6, cy - u * 2, u * 1.8, u * 4, c) +
      R(cx - u * 5, cy - u * 2, u * 3.4, u * 2.6, '#0b0e14') +
      R(cx + u * 1.6, cy - u * 2, u * 3.4, u * 2.6, '#0b0e14') +
      R(cx - u * 0.6, cy - u * 0.4, u * 1.2, u * 3, c) +
      R(cx - u * 6, cy - u * 6.6, u * 4, u * 1.4, c) +
      R(cx + u * 2, cy - u * 6.6, u * 4, u * 1.4, c) +
      `<g class="flick" style="transform-origin:${cx + u * 5}px ${cy - u * 6}px">` +
      R(cx + u * 4, cy - u * 12.4, u * 1.6, u * 6.4, '#ffffff') +
      R(cx + u * 5.2, cy - u * 14.4, u * 1.6, u * 5.6, c, ' opacity="0.85"') +
      `</g>`,
  };

  const demoScene = (d, w, h, focal, ns) => {
    const rand = rng(d.id.length * 977 + d.title.charCodeAt(0) * 13);
    let s = `<defs>
      <radialGradient id="${ns}-bg" cx="${focal * 100}%" cy="46%" r="82%">
        <stop offset="0%" stop-color="${d.accent}" stop-opacity="0.4"/>
        <stop offset="46%" stop-color="#141a25" stop-opacity="0.9"/>
        <stop offset="100%" stop-color="#07090e"/>
      </radialGradient>
    </defs>`;

    s += R(0, 0, w, h, '#07090e') + R(0, 0, w, h, `url(#${ns}-bg)`);

    for (let i = 0; i < 55; i++) {
      s += R(Math.floor(rand() * w), Math.floor(rand() * h * 0.8), 2, 2, '#dfe8ff',
        ` opacity="${(0.15 + rand() * 0.5).toFixed(2)}" class="tw" style="animation-delay:${(rand() * 4).toFixed(2)}s"`);
    }

    // A grid floor, receding — the "this is a prototype" look, on purpose.
    const fy = h * 0.74;
    s += R(0, fy, w, h - fy, '#0a0d14');
    for (let i = 0; i <= 14; i++) {
      const y = fy + Math.pow(i / 14, 1.9) * (h - fy);
      s += R(0, y, w, 1, d.accent, ' opacity="0.22"');
    }
    for (let i = -8; i <= 8; i++) {
      s += `<path d="M${w * focal + i * (w * 0.03)} ${fy} L${w * focal + i * (w * 0.16)} ${h}" stroke="${d.accent}" stroke-width="1" opacity="0.16" fill="none"/>`;
    }

    // Motif, standing on the floor with a glow behind it.
    const u = Math.max(4, h * 0.026);
    const cx = w * focal, cy = fy - h * 0.1;
    s += `<ellipse cx="${cx}" cy="${cy}" rx="${u * 16}" ry="${u * 12}" fill="${d.accent}" opacity="0.14"/>`;
    s += `<ellipse cx="${cx}" cy="${fy + h * 0.02}" rx="${u * 9}" ry="${u * 1.6}" fill="#000" opacity="0.5"/>`;
    s += (motifs[d.motif] || motifs.star)(cx, cy, u, d.accent);

    return s;
  };

  const demoHero = (d) => {
    const w = 1200, h = 520, ns = namespace();
    return `<svg class="art" viewBox="0 0 ${w} ${h}" preserveAspectRatio="xMidYMid slice"
      xmlns="http://www.w3.org/2000/svg" shape-rendering="crispEdges" aria-hidden="true">
      ${demoScene(d, w, h, 0.68, ns)}${vignette(ns, w, h, 0.55)}</svg>`;
  };

  const demoCapsule = (d) => {
    const w = 600, h = 800, ns = namespace();
    return `<svg class="art" viewBox="0 0 ${w} ${h}" preserveAspectRatio="xMidYMid slice"
      xmlns="http://www.w3.org/2000/svg" shape-rendering="crispEdges" aria-hidden="true">
      ${demoScene(d, w, h, 0.5, ns)}
      <rect x="0" y="${h * 0.44}" width="${w}" height="${h * 0.56}" fill="url(#${ns}-cap)"/>
      <defs><linearGradient id="${ns}-cap" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="#07090e" stop-opacity="0"/>
        <stop offset="55%" stop-color="#07090e" stop-opacity="0.74"/>
        <stop offset="100%" stop-color="#07090e" stop-opacity="0.99"/>
      </linearGradient></defs></svg>`;
  };

  const demoIcon = (d) => `
    <svg viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg" shape-rendering="crispEdges" aria-hidden="true">
      <rect width="64" height="64" rx="10" fill="#12161f"/>
      <rect width="64" height="64" rx="10" fill="${d.accent}" opacity="0.16"/>
      ${(motifs[d.motif] || motifs.star)(30, 34, 2.6, d.accent)}
    </svg>`;

  /* ---- public: the three sizes the site uses ----------------------- */

  // Wide banner, for the hero on the home page and the top of a game page.
  const hero = (id) => {
    const w = 1200, h = 520, ns = namespace();
    return `<svg class="art" viewBox="0 0 ${w} ${h}" preserveAspectRatio="xMidYMid slice"
      xmlns="http://www.w3.org/2000/svg" shape-rendering="crispEdges" aria-hidden="true">
      ${defs(id, ns)}${scene(id, w, h, 0.66, ns)}${vignette(ns, w, h, 0.6)}</svg>`;
  };

  // Tall capsule, for the cards in the library grid.
  const capsule = (id) => {
    const w = 600, h = 800, ns = namespace();
    return `<svg class="art" viewBox="0 0 ${w} ${h}" preserveAspectRatio="xMidYMid slice"
      xmlns="http://www.w3.org/2000/svg" shape-rendering="crispEdges" aria-hidden="true">
      ${defs(id, ns)}${scene(id, w, h, 0.5, ns)}
      <rect x="0" y="${h * 0.44}" width="${w}" height="${h * 0.56}" fill="url(#${ns}-cap)"/>
      <defs><linearGradient id="${ns}-cap" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="#0b0e14" stop-opacity="0"/>
        <stop offset="55%" stop-color="#0b0e14" stop-opacity="0.72"/>
        <stop offset="100%" stop-color="#0b0e14" stop-opacity="0.99"/>
      </linearGradient></defs></svg>`;
  };

  // Square emblem, for the sidebar list and the play overlay.
  const icon = (id) => {
    const s = 64;
    if (id === 'roaminals') {
      /* A ghost in a jar: the whole game in sixty-four pixels. */
      return `<svg viewBox="0 0 ${s} ${s}" xmlns="http://www.w3.org/2000/svg" shape-rendering="crispEdges" aria-hidden="true">
        <rect width="${s}" height="${s}" rx="10" fill="#141a34"/>
        <rect x="14" y="10" width="36" height="4" fill="#5aa8c8"/>
        <rect x="16" y="14" width="32" height="40" fill="#1d2444"/>
        <rect x="16" y="14" width="4" height="40" fill="#7fd0e8" opacity="0.5"/>
        <rect x="44" y="14" width="4" height="40" fill="#3a6a88" opacity="0.6"/>
        <rect x="26" y="20" width="12" height="4" fill="#f4f7ff"/>
        <rect x="23" y="24" width="18" height="4" fill="#f4f7ff"/>
        <rect x="22" y="28" width="20" height="14" fill="#ccd6f8"/>
        <rect x="22" y="28" width="6" height="14" fill="#f4f7ff"/>
        <rect x="26" y="31" width="4" height="5" fill="#141a34"/>
        <rect x="35" y="31" width="4" height="5" fill="#141a34"/>
        <rect x="22" y="42" width="5" height="5" fill="#f4f7ff"/>
        <rect x="32" y="42" width="5" height="5" fill="#f4f7ff"/>
        <rect x="16" y="52" width="32" height="4" fill="#5aa8c8"/>
      </svg>`;
    }
    if (id === 'big-swing-bonanza') {
      return `<svg viewBox="0 0 ${s} ${s}" xmlns="http://www.w3.org/2000/svg" shape-rendering="crispEdges" aria-hidden="true">
        <rect width="${s}" height="${s}" rx="10" fill="#2f7bff"/>
        <rect y="46" width="${s}" height="18" fill="#4fb84a"/>
        ${beanPlayer(28, 58, 2, '#ffd23f', '#1c1c24', '#e63946', '#c68a5b', '#ffcc33')}
      </svg>`;
    }
    if (id === '2b-or-not-2b') {
      return `<svg viewBox="0 0 ${s} ${s}" xmlns="http://www.w3.org/2000/svg" shape-rendering="crispEdges" aria-hidden="true">
        <rect width="${s}" height="${s}" rx="10" fill="#2f5a45"/>
        <rect x="8" y="12" width="30" height="3" fill="#dfe8e0" opacity="0.5"/>
        <rect x="8" y="20" width="20" height="3" fill="#dfe8e0" opacity="0.5"/>
        ${bigPencil(32, 36, 2, -40)}
      </svg>`;
    }
    if (id === 'floodlight') {
      /* A floodlight's lamps, its beam, and the ball in the light. */
      return `<svg viewBox="0 0 ${s} ${s}" xmlns="http://www.w3.org/2000/svg" shape-rendering="crispEdges" aria-hidden="true">
        <rect width="${s}" height="${s}" rx="10" fill="#0d1430"/>
        <polygon points="14,14 6,58 40,58" fill="#fff4cf" opacity="0.22"/>
        <rect x="6" y="6" width="18" height="10" fill="#4a5068"/>
        <rect x="8" y="8" width="4" height="6" fill="#fffbe8"/>
        <rect x="13" y="8" width="4" height="6" fill="#fffbe8"/>
        <rect x="18" y="8" width="4" height="6" fill="#fffbe8"/>
        <rect y="50" width="${s}" height="14" fill="#2f8a3a"/>
        <rect x="44" y="52" width="10" height="4" fill="#3d63ff" opacity="0.85"/>
        <rect x="8" y="56" width="8" height="3" fill="#ff7a1a" opacity="0.85"/>
        <circle cx="36" cy="38" r="11" fill="#f6f6f2" stroke="#14122b" stroke-width="3"/>
        <rect x="33" y="35" width="6" height="6" fill="#14122b"/>
        <rect x="27" y="31" width="4" height="4" fill="#14122b"/>
        <rect x="41" y="31" width="4" height="4" fill="#14122b"/>
      </svg>`;
    }
    if (id === 'kaido-festival') {
      /* The coast road at dusk, one car on it. */
      return `<svg viewBox="0 0 ${s} ${s}" xmlns="http://www.w3.org/2000/svg" shape-rendering="crispEdges" aria-hidden="true">
        <rect width="${s}" height="${s}" rx="10" fill="#3b1f55"/>
        <rect x="6" y="22" width="52" height="12" fill="#e0606a"/>
        <rect x="6" y="30" width="52" height="4" fill="#ffad6a"/>
        <rect x="40" y="24" width="10" height="8" fill="#ffe6a6"/>
        <rect x="6" y="34" width="52" height="24" fill="#18202a"/>
        <path d="M30 34 L34 34 L52 58 L12 58 Z" fill="#2c2a40"/>
        <path d="M30 34 L13 58 L15 58 Z" fill="#e9e6f0"/>
        <path d="M34 34 L51 58 L49 58 Z" fill="#e9e6f0"/>
        <rect x="18" y="43" width="28" height="9" fill="#ff2e88"/>
        <rect x="22" y="37" width="20" height="7" fill="#c21e6c"/>
        <rect x="24" y="39" width="16" height="4" fill="#1b1731"/>
        <rect x="19" y="45" width="6" height="3" fill="#ff4545"/>
        <rect x="39" y="45" width="6" height="3" fill="#ff4545"/>
        <rect x="18" y="52" width="6" height="4" fill="#0c0b16"/>
        <rect x="40" y="52" width="6" height="4" fill="#0c0b16"/>
      </svg>`;
    }
    if (id === 'patrol-rush') {
      /* A cruiser from behind, one light bar red and one blue. */
      return `<svg viewBox="0 0 ${s} ${s}" xmlns="http://www.w3.org/2000/svg" shape-rendering="crispEdges" aria-hidden="true">
        <rect width="${s}" height="${s}" rx="10" fill="#0e1534"/>
        <rect x="6" y="40" width="52" height="18" fill="#2b2f38"/>
        <rect x="30" y="42" width="4" height="5" fill="#d9b92e"/>
        <rect x="30" y="50" width="4" height="6" fill="#d9b92e"/>
        <rect x="10" y="14" width="18" height="18" fill="#ff2a2a" opacity="0.25"/>
        <rect x="36" y="14" width="18" height="18" fill="#2a6aff" opacity="0.3"/>
        <rect x="23" y="22" width="9" height="4" fill="#ff3a3a"/>
        <rect x="32" y="22" width="9" height="4" fill="#3a7aff"/>
        <rect x="18" y="26" width="28" height="8" fill="#f3f4f6"/>
        <rect x="21" y="28" width="22" height="5" fill="#1a2336"/>
        <rect x="14" y="34" width="36" height="12" fill="#111318"/>
        <rect x="16" y="37" width="7" height="3" fill="#ff4545"/>
        <rect x="41" y="37" width="7" height="3" fill="#ff4545"/>
        <rect x="27" y="40" width="10" height="4" fill="#e8e4d0"/>
        <rect x="15" y="46" width="7" height="5" fill="#08090c"/>
        <rect x="42" y="46" width="7" height="5" fill="#08090c"/>
      </svg>`;
    }
    if (id === 'tunnel-volley') {
      /* Three rings down the tunnel, the far paddle, and the ball coming back to your hand. */
      return `<svg viewBox="0 0 ${s} ${s}" xmlns="http://www.w3.org/2000/svg" shape-rendering="crispEdges" aria-hidden="true">
        <rect width="${s}" height="${s}" rx="10" fill="#03040a"/>
        <line x1="7" y1="11" x2="25" y2="26" stroke="#35e0ff" stroke-width="1" opacity="0.5"/>
        <line x1="57" y1="11" x2="39" y2="26" stroke="#35e0ff" stroke-width="1" opacity="0.5"/>
        <line x1="7" y1="53" x2="25" y2="38" stroke="#35e0ff" stroke-width="1" opacity="0.5"/>
        <line x1="57" y1="53" x2="39" y2="38" stroke="#35e0ff" stroke-width="1" opacity="0.5"/>
        <rect x="7" y="11" width="50" height="42" fill="none" stroke="#35e0ff" stroke-width="3"/>
        <rect x="17" y="19" width="30" height="26" fill="none" stroke="#35e0ff" stroke-width="2" opacity="0.6"/>
        <rect x="25" y="26" width="14" height="12" fill="none" stroke="#35e0ff" stroke-width="1" opacity="0.45"/>
        <rect x="27" y="28" width="6" height="5" fill="#ff6a5a"/>
        <rect x="35" y="33" width="9" height="9" fill="#ff3df0" opacity="0.3"/>
        <rect x="38" y="35" width="7" height="7" fill="#ffffff"/>
      </svg>`;
    }
    if (id === 'octant-vanguard') {
      /* The octagonal ship, engines lit, with a bug coming for it. */
      return `<svg viewBox="0 0 ${s} ${s}" xmlns="http://www.w3.org/2000/svg" shape-rendering="crispEdges" aria-hidden="true">
        <rect width="${s}" height="${s}" rx="10" fill="#0d0a24"/>
        <rect x="8" y="10" width="2" height="2" fill="#ffffff" opacity="0.7"/>
        <rect x="50" y="44" width="2" height="2" fill="#ffffff" opacity="0.6"/>
        <rect x="14" y="48" width="2" height="2" fill="#ffd9a8" opacity="0.7"/>
        <rect x="44" y="8" width="8" height="8" fill="#6dff9a"/>
        <rect x="46" y="12" width="2" height="2" fill="#eaff7a"/>
        <rect x="49" y="12" width="2" height="2" fill="#eaff7a"/>
        <rect x="38" y="20" width="2" height="5" fill="#fff3cc"/>
        <polygon points="25,44 29,44 27,56" fill="#6fd2ff"/>
        <polygon points="35,44 39,44 37,56" fill="#6fd2ff"/>
        <polygon points="${octPts(32, 34, 13)}" fill="#ffd98a" stroke="#fff3d0" stroke-width="2"/>
        <polygon points="${octPts(32, 34, 7)}" fill="#2b1f14"/>
        <polygon points="${octPts(32, 34, 3.5)}" fill="#7ff3ff"/>
      </svg>`;
    }
    if (id === 'eyes') {
      /* The game's own eye, its beam spilling down and to the right. */
      return `<svg viewBox="0 0 ${s} ${s}" xmlns="http://www.w3.org/2000/svg" shape-rendering="crispEdges" aria-hidden="true">
        <rect width="${s}" height="${s}" rx="10" fill="#141833"/>
        <rect y="40" width="${s}" height="2" fill="#0e1229"/>
        <rect y="52" width="${s}" height="2" fill="#0e1229"/>
        <polygon points="26,28 64,30 64,64 46,64" fill="#fff0c8" opacity="0.16"/>
        ${pix(EYE_ROWS, EYE_PAL, 6, 17, 3)}
        ${pix(GEM_ROWS, { L: '#9ff3f8', D: '#2a9fc0', H: '#ffffff' }, 45, 46, 2)}
      </svg>`;
    }
    if (id === 'laser-tag') {
      /* Two beams, blue and red, meeting in a flash. */
      return `<svg viewBox="0 0 ${s} ${s}" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
        <rect width="${s}" height="${s}" rx="10" fill="#0b0d22"/>
        <line x1="6" y1="54" x2="32" y2="28" stroke="#5cb6ff" stroke-width="4"/>
        <line x1="58" y1="52" x2="32" y2="28" stroke="#ff6448" stroke-width="4"/>
        <circle cx="32" cy="28" r="7" fill="#ffffff"/>
      </svg>`;
    }
    if (id === 'flight-deck') {
      /* A high-wing plane climbing over a mown field, the sun behind it. */
      return `<svg viewBox="0 0 ${s} ${s}" xmlns="http://www.w3.org/2000/svg" shape-rendering="crispEdges" aria-hidden="true">
        <rect width="${s}" height="${s}" rx="10" fill="#3769ad"/>
        <circle cx="50" cy="13" r="5" fill="#fff8e6"/>
        <rect y="44" width="${s}" height="20" fill="#588a3c"/>
        <rect y="48" width="${s}" height="4" fill="#4a7833"/>
        <rect y="56" width="${s}" height="4" fill="#4a7833"/>
        <g transform="rotate(-10 30 29)">
          <rect x="12" y="26" width="34" height="7" fill="#f3f4f6"/>
          <rect x="12" y="30" width="34" height="2" fill="#c0262d"/>
          <rect x="20" y="22" width="20" height="3" fill="#dfe3e8"/>
          <rect x="10" y="18" width="5" height="9" fill="#f3f4f6"/>
          <rect x="37" y="27" width="5" height="3" fill="#1a2336"/>
          <rect x="46" y="23" width="2" height="13" fill="#22252b"/>
        </g>
      </svg>`;
    }
    if (id === 'last-of-the-fallen') {
      /* The lantern, lit, against the dark. */
      return `<svg viewBox="0 0 ${s} ${s}" xmlns="http://www.w3.org/2000/svg" shape-rendering="crispEdges" aria-hidden="true">
        <rect width="${s}" height="${s}" rx="10" fill="#08070e"/>
        <circle cx="32" cy="36" r="20" fill="#ffb347" opacity="0.16"/>
        <rect x="30" y="8" width="4" height="8" fill="#6a5a3a"/>
        <rect x="22" y="16" width="20" height="4" fill="#4a3f2a"/>
        <rect x="22" y="20" width="4" height="22" fill="#4a3f2a"/>
        <rect x="38" y="20" width="4" height="22" fill="#4a3f2a"/>
        <rect x="26" y="20" width="12" height="22" fill="#ffd27a"/>
        <rect x="29" y="25" width="6" height="12" fill="#fff6d8"/>
        <rect x="20" y="42" width="24" height="4" fill="#4a3f2a"/>
        <rect x="24" y="46" width="16" height="3" fill="#2e271a"/>
        <rect x="46" y="12" width="6" height="4" fill="#bfefff" opacity="0.6"/>
        <rect x="50" y="9" width="4" height="4" fill="#bfefff" opacity="0.6"/>
      </svg>`;
    }
    if (id === 'the-13-dynasties') {
      return `<svg viewBox="0 0 ${s} ${s}" xmlns="http://www.w3.org/2000/svg" shape-rendering="crispEdges" aria-hidden="true">
        <rect width="${s}" height="${s}" rx="10" fill="#16321f"/>
        <rect y="42" width="${s}" height="22" fill="#2c5a2b"/>
        ${pine(20, 46, 4, '#4f9a4a', '#3b2a1f')}
        ${pine(43, 50, 5, '#3f7d3d', '#3b2a1f')}
        <circle cx="49" cy="15" r="6" fill="#f4efdc"/>
      </svg>`;
    }
    return `<svg viewBox="0 0 ${s} ${s}" xmlns="http://www.w3.org/2000/svg" shape-rendering="crispEdges" aria-hidden="true">
      <rect width="${s}" height="${s}" rx="10" fill="#1e1038"/>
      <circle cx="32" cy="26" r="16" fill="#6ff0ff" opacity="0.16"/>
      <rect x="24" y="14" width="16" height="6" fill="#3a2a1c"/>
      <rect x="26" y="20" width="12" height="9" fill="#d79a6a"/>
      <ellipse cx="32" cy="36" rx="20" ry="5" fill="#e6edf7"/>
      <ellipse cx="32" cy="39" rx="20" ry="4" fill="#b9c4d6"/>
      <rect x="20" y="35" width="4" height="4" fill="#ff9d3d"/>
      <rect x="30" y="35" width="4" height="4" fill="#ff9d3d"/>
      <rect x="40" y="35" width="4" height="4" fill="#ff9d3d"/>
      <rect x="28" y="46" width="8" height="6" fill="#7ce6ff"/>
      <rect x="30" y="52" width="4" height="6" fill="#ffffff"/>
    </svg>`;
  };

  // The motif names, for the editor's "picture" dropdown on a coming-soon game.
  const motifNames = Object.keys(motifs);

  // Whether an id has its own painted scene (a coming-soon game can use it).
  const hasScene = (id) => Object.prototype.hasOwnProperty.call(SCENES, id);

  return { hero, capsule, icon, demoHero, demoCapsule, demoIcon, text, motifNames, hasScene };
})();
