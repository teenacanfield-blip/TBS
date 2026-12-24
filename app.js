/* Thirsty Bear Hub — the launcher.
 *
 * Three views (home, library, one game), a play overlay that runs the game in
 * place, and a little bit of memory so the shelf knows what you have been
 * playing. Everything is plain JS on purpose: no build step, same as the games.
 */

/* ------------------------------------------------------------------ state */

/* Playtime, favourites and launch counts live in this browser only — there is
   no account and no server, which is why the profile chip says so. */
const STORE_KEY = 'arcade.state.v1';

const blank = () => ({ favorite: false, launches: 0, seconds: 0, last: 0 });

let state = load();

function load() {
  try {
    const raw = localStorage.getItem(STORE_KEY);
    const parsed = raw ? JSON.parse(raw) : {};
    return { games: parsed.games || {}, reviews: parsed.reviews || {} };
  } catch (e) {
    // Private browsing modes can refuse storage entirely. The site still works,
    // it just forgets everything on reload.
    return { games: {}, reviews: {} };
  }
}

function save() {
  try {
    localStorage.setItem(STORE_KEY, JSON.stringify(state));
  } catch (e) { /* nothing we can do, and nothing worth breaking over */ }
}

const stats = (id) => (state.games[id] ||= blank());

/* ----------------------------------------------------------- formatting */

function playtime(sec) {
  if (!sec) return 'Never played';
  if (sec < 90) return 'Under a minute played';
  if (sec < 3600) return `${Math.round(sec / 60)} min played`;
  return `${(sec / 3600).toFixed(1)} hrs played`;
}

function playtimeShort(sec) {
  if (!sec) return '—';
  if (sec < 60) return '<1m';
  if (sec < 3600) return `${Math.round(sec / 60)}m`;
  return `${(sec / 3600).toFixed(1)}h`;
}

function lastPlayed(ts) {
  if (!ts) return 'Never';
  const days = Math.floor((Date.now() - ts) / 86400000);
  if (days === 0) return 'Today';
  if (days === 1) return 'Yesterday';
  if (days < 7) return `${days} days ago`;
  return new Date(ts).toLocaleDateString(undefined, { day: 'numeric', month: 'short' });
}

function clock(sec) {
  const m = Math.floor(sec / 60), s = sec % 60;
  return `${m}:${String(s).padStart(2, '0')}`;
}

const esc = (s) => String(s).replace(/[&<>"]/g, (c) =>
  ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

const byId = (id) => GAMES.find((g) => g.id === id);

/* --------------------------------------------------------- age ratings */

/* Every game carries a `rating` id from the RATINGS list in games.js.
   Anything that somehow does not comes back as Unrated rather than being
   quietly waved through as Everyone — the safe way round for a label whose
   whole job is telling a parent what is in a game. */

const UNRATED = {
  id: 'unrated', short: '?', label: 'Unrated', age: 'Not rated yet', min: -1,
  blurb: 'Nobody has given this one a rating yet.',
};

const ratingOf = (entry) =>
  RATINGS.find((r) => r.id === (entry && entry.rating)) || UNRATED;

// Youngest first, which is the order the tabs run in.
const ratingsInOrder = () => RATINGS.slice().sort((a, b) => a.min - b.min);

// Everything on the shelf, as one list to filter.
const everything = () => GAMES.map((g) => ({ kind: 'game', entry: g }));

const atRating = (id) =>
  id === 'all' ? everything() : everything().filter(({ entry }) => ratingOf(entry).id === id);

// The little boxed letter, the shape everyone already reads as an age rating.
const ratingPill = (entry, big) => {
  const r = ratingOf(entry);
  return `<span class="rating-pill${big ? ' big' : ''}" data-rating="${r.id}"
    title="${esc(r.label)} — ${esc(r.age)}">${esc(r.short)}</span>`;
};

/* The rating with its reasons. Games and demos both get this — a demo is the
   half of the shelf most likely to be handed to somebody without being looked
   at first, so it is the half that needs the reasons most. */
function ratingPanel(entry) {
  const r = ratingOf(entry);
  const notes = entry.ratingNotes || [];
  return `
    <div class="panel">
      <h3>Age rating</h3>
      <div class="rating-note">
        ${ratingPill(entry, true)}
        <div>
          <b>${esc(r.label)}</b> · <span>${esc(r.age)}</span>
          <p>${esc(r.blurb)}</p>
        </div>
      </div>
      ${notes.length ? `
        <div class="chips" style="margin-top:14px">
          ${notes.map((n) => `<span class="chip">${esc(n)}</span>`).join('')}
        </div>` : `
        <p style="margin-top:14px;font-size:13px;color:var(--text-mute)">
          Nothing in it worth flagging.
        </p>`}
      <p style="margin-top:12px;font-size:12px;color:var(--text-mute)">
        Our own label, not an official ESRB or PEGI rating.
        <a href="#/rated/${esc(r.id)}" style="color:var(--accent-deep);font-weight:600">See everything rated this</a>
      </p>
    </div>`;
}

/* --------------------------------------------------------------- reviews */

/* Two modes, decided by whether supabase-config.js has been filled in.
 *
 *   configured   — reviews live in the database and everyone sees them. Posting
 *                  needs an account, so `live` below is a cache of what came
 *                  back from the server, per game.
 *   not set up   — the original behaviour: reviews sit in this browser only.
 *
 * The rest of the file does not care which is running; it asks reviewsFor(). */
const LIVE = typeof Accounts !== 'undefined' && Accounts.configured;

// { [key]: { state: 'idle'|'loading'|'ready'|'error', list: [], error: '' } }
const live = {};

function liveSlot(key) {
  return (live[key] ||= { state: 'idle', list: [], error: '' });
}

// Fetches a game's reviews once, then re-renders so they appear. Called from
// the render pass, so it has to be careful not to loop: only an 'idle' slot
// starts a request.
function ensureReviews(key) {
  const slot = liveSlot(key);
  if (!LIVE || slot.state !== 'idle') return;
  slot.state = 'loading';
  Accounts.listReviews(key)
    .then((list) => { slot.state = 'ready'; slot.list = list; })
    .catch((err) => { slot.state = 'error'; slot.error = err.message; })
    .then(() => render());
}

// Throws away what we know about a game's reviews so the next render refetches.
function invalidateReviews(key) {
  delete live[key];
}

const reviewsFor = (key) => (LIVE ? liveSlot(key).list : state.reviews[key] || []);

function averageStars(key) {
  const list = reviewsFor(key);
  if (!list.length) return 0;
  return list.reduce((n, r) => n + r.stars, 0) / list.length;
}

// Five stars, filled up to `n`. `interactive` makes them clickable buttons.
function starRow(n, interactive) {
  let out = '';
  for (let i = 1; i <= 5; i++) {
    const on = i <= Math.round(n) ? ' on' : '';
    out += interactive
      ? `<button type="button" class="star${on}" data-star="${i}" aria-label="${i} out of 5">${ICON.star}</button>`
      : `<span class="star${on}">${ICON.star}</span>`;
  }
  return `<span class="stars${interactive ? ' pick' : ''}">${out}</span>`;
}

// What each star count means, said next to the stars as you pick them.
const STAR_WORDS = ['', 'Bad', 'Poor', 'Fine', 'Good', 'Great'];

function reviewSummary(key) {
  const list = reviewsFor(key);
  if (!list.length) return `<span class="rv-none">No reviews yet</span>`;
  const avg = averageStars(key);
  return `<span class="rv-avg"><b>${avg.toFixed(1)}</b>${starRow(avg)}
    <span>${list.length} review${list.length === 1 ? '' : 's'}</span></span>`;
}

/* Which of the two account forms is showing, and anything we need to tell the
   person. Module-level so a re-render does not bounce them back to the wrong
   tab or swallow an error they have not read yet. */
let authMode = 'in';   // 'in' | 'up'
let authNote = '';     // shown in green — "check your email", etc
let authError = '';    // shown in red

// The sign-in / create-account panel that stands in for the post box when
// nobody is signed in.
function authBox() {
  const signingUp = authMode === 'up';
  return `
  <form class="rv-auth" data-auth="${signingUp ? 'signup' : 'signin'}">
    <p class="rv-auth-lead">${signingUp
      ? 'Make an account to post reviews and put your own games up. Your username is what everyone sees — your email is not shown to anyone.'
      : 'Sign in to post a review or put a game up.'}</p>

    <!-- One tap with a Google account. Nothing to remember, and the email is
         already confirmed, so there is no link to go and click. -->
    <button type="button" class="btn google" data-google>
      <span class="g-mark" aria-hidden="true">G</span> Continue with Google
    </button>
    <p class="rv-or"><span>or use an email and password</span></p>


    <input name="email" class="rv-input" type="email" required
      maxlength="120" placeholder="Email" autocomplete="email" />

    ${signingUp ? `<input name="username" class="rv-input" required
      maxlength="20" placeholder="Username (3–20 letters, numbers or _)"
      autocomplete="username" />` : ''}

    <input name="password" class="rv-input" type="password" required
      minlength="6" maxlength="72" placeholder="Password (at least 6 characters)"
      autocomplete="${signingUp ? 'new-password' : 'current-password'}" />

    <div class="row">
      <button type="submit" class="btn play small">${signingUp ? 'Create account' : 'Sign in'}</button>
      <button type="button" class="btn ghost small" data-authmode="${signingUp ? 'in' : 'up'}">
        ${signingUp ? 'I already have one' : 'Create an account'}
      </button>
    </div>

    ${authError ? `<p class="rv-error-msg">${esc(authError)}</p>` : ''}
    ${authNote ? `<p class="rv-note-msg">${esc(authNote)}</p>` : ''}
  </form>`;
}

// The star-and-words form, for someone who is allowed to post.
function postForm(key, what) {
  return `
  <form class="rv-form" data-review="${esc(key)}" data-what="${esc(what)}">
    <div class="rv-stars" role="group" aria-label="Your rating">
      ${starRow(0, true)}
      <input type="hidden" name="rating" value="0" />
      <span class="rv-hint">Tap a star</span>
    </div>
    ${LIVE
      ? `<p class="rv-as">Posting as <b>${esc(Accounts.username || 'you')}</b>
           <button type="button" class="rv-signout" data-signout>Sign out</button></p>`
      : `<input name="who" class="rv-input" maxlength="24" placeholder="Your name (optional)" autocomplete="off" />`}
    <textarea name="text" class="rv-input" rows="3" maxlength="600"
      placeholder="What did you think of ${esc(what)}?"></textarea>
    <div class="row">
      <button type="submit" class="btn play small">Post review</button>
      <span class="rv-error" hidden>Pick a star rating first.</span>
    </div>
  </form>`;
}

// The whole review box: the score so far, the form, and everything posted.
// `key` is a game id, so both kinds of page can use the same block.
function reviewBlock(key, what) {
  if (LIVE) ensureReviews(key);
  const slot = LIVE ? liveSlot(key) : null;
  const signedIn = LIVE && Accounts.session;
  const list = reviewsFor(key).slice().sort((a, b) => b.ts - a.ts);

  const body = !LIVE || signedIn ? postForm(key, what) : authBox();

  return `
  <div class="panel reviews">
    <div class="rv-head">
      <h3 style="margin:0">Reviews</h3>
      ${reviewSummary(key)}
    </div>

    ${body}

    ${LIVE && slot.state === 'loading' ? `<p class="rv-loading">Loading reviews…</p>` : ''}
    ${LIVE && slot.state === 'error'
      ? `<p class="rv-error-msg">Could not load reviews: ${esc(slot.error)}</p>` : ''}

    ${list.length ? `<ul class="rv-list">
      ${list.map((r) => `
        <li class="rv-item">
          <div class="rv-meta">
            ${starRow(r.stars)}
            <b>${esc(r.who || 'Player')}</b>
            <span>${new Date(r.ts).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' })}</span>
            ${!LIVE || r.mine
              ? `<button class="rv-del" data-unreview="${esc(key)}:${LIVE ? esc(String(r.id)) : r.ts}" title="Delete this review">Delete</button>`
              : ''}
          </div>
          ${r.text ? `<p>${esc(r.text)}</p>` : ''}
        </li>`).join('')}
    </ul>` : ''}

    <p class="rv-foot">${LIVE
      ? 'Reviews are public — everyone who visits sees them. You can delete your own at any time.'
      : 'Reviews are saved in this browser only — they are yours to read, not published anywhere.'}</p>
  </div>`;
}

/* ------------------------------------------------------------- community */

/* Games made by other people. Same two modes as the reviews above: without a
 * Supabase project there is nothing to talk to, so the tab explains itself
 * rather than pretending to work.
 *
 * Three lists, fetched separately because they answer different questions and
 * have different audiences: what everyone can play, what you have put up, and
 * what is waiting for the owner to look at. */
const COM = typeof Community !== 'undefined' && Community.configured;

// Whose approval it is. Set `ownerName` in supabase-config.js to change it.
const OWNER_NAME =
  (typeof SUPABASE !== 'undefined' && SUPABASE.ownerName) || 'Thirsty Bear Studios';

const com = {
  approved: { state: 'idle', list: [], error: '' },
  mine:     { state: 'idle', list: [], error: '' },
  queue:    { state: 'idle', list: [], error: '' },
};

const COM_FETCH = {
  approved: () => Community.listApproved(),
  mine:     () => Community.listMine(),
  queue:    () => Community.listPending(),
};

// Same shape as ensureReviews: only an idle slot starts a request, so calling
// this from the render pass cannot loop.
function ensureCommunity(which) {
  const slot = com[which];
  if (!COM || slot.state !== 'idle') return;
  slot.state = 'loading';
  COM_FETCH[which]()
    .then((list) => { slot.state = 'ready'; slot.list = list; })
    .catch((err) => { slot.state = 'error'; slot.error = err.message; })
    .then(() => render());
}

function invalidateCommunity() {
  Object.keys(com).forEach((k) => { com[k] = { state: 'idle', list: [], error: '' }; });
}

// A submitted game, drawn like the game cards so the tab does not look bolted
// on. There is no cover art to draw, so the accent colour is the cover.
function communityCard(g) {
  return `
  <div class="card" style="--game:${g.accent}">
    <button class="card-art com-art" data-complay="${g.id}" aria-label="Play ${esc(g.title)}" style="background:
      radial-gradient(circle at 50% 42%, ${g.accent}66, transparent 70%), #12161f">
      <span class="com-initial" style="color:${g.accent}">${esc(g.title.slice(0, 1).toUpperCase())}</span>
    </button>
    <span class="card-badge">${g.featured ? 'Featured' : 'Community'}</span>
    <div class="card-body">
      <b class="card-title">${esc(g.title)}</b>
      <span class="card-meta"><span>by ${esc(g.who)}</span></span>
      <span class="card-tag">${esc(g.tagline || '')}</span>
    </div>
    <button type="button" class="btn play card-btn" data-complay="${g.id}">${ICON.play} Play</button>
  </div>`;
}

// The form for putting a game up. Deliberately short: a name, where it lives,
// and enough words to tell someone whether they want to play it.
function communityForm() {
  return `
  <form class="panel com-form" data-comsubmit>
    <h3 style="margin:0 0 4px">Put a game up</h3>
    <p class="com-lead">
      Your game stays where it already lives — itch.io, Scratch, your own site.
      Paste the link and it goes to ${esc(OWNER_NAME)} to look at before anyone else sees it.
    </p>

    <input name="title" class="rv-input" required maxlength="60" placeholder="Game name" />
    <input name="tagline" class="rv-input" maxlength="90" placeholder="One line — what is it? (optional)" />
    <input name="url" class="rv-input" required type="url" inputmode="url"
      placeholder="https://… the link to your game" />
    <textarea name="blurb" class="rv-input" rows="3" maxlength="600"
      placeholder="Tell people about it (optional)"></textarea>

    <div class="com-colour">
      <label for="com-accent">Cover colour</label>
      <input id="com-accent" name="accent" type="color" value="#5ce08a" />
    </div>

    <div class="row">
      <button type="submit" class="btn play small">Send it in</button>
      <span class="rv-error" hidden></span>
    </div>
  </form>`;
}

// One row in either "your games" or the moderation queue.
function comRow(g, moderating) {
  const badge =
    g.status === 'approved' ? `<span class="com-pill ok">${g.featured ? 'On the front page' : 'Approved'}</span>` :
    g.status === 'rejected' ? `<span class="com-pill no">Not this time</span>` :
    `<span class="com-pill wait">Waiting to be looked at</span>`;

  return `
  <li class="com-item" style="--game:${g.accent}">
    <div class="com-item-head">
      <b>${esc(g.title)}</b>
      ${badge}
      <span class="com-by">by ${esc(g.who)}</span>
    </div>
    ${g.tagline ? `<p class="com-tag">${esc(g.tagline)}</p>` : ''}
    ${g.blurb ? `<p class="com-blurb">${esc(g.blurb)}</p>` : ''}
    <p class="com-link"><a href="${esc(g.url)}" target="_blank" rel="noopener noreferrer nofollow">${esc(g.url)}</a></p>
    ${g.note ? `<p class="com-note"><b>Note:</b> ${esc(g.note)}</p>` : ''}

    <div class="row com-actions">
      ${moderating ? `
        <input class="rv-input com-note-in" data-note="${g.id}" maxlength="200"
          placeholder="A line back to the author (optional)" />
        <button class="btn play small" data-comdecide="${g.id}:approved">Approve</button>
        <button class="btn ghost small" data-comdecide="${g.id}:rejected">Reject</button>` : ''}
      ${!moderating && g.status === 'approved' && Accounts.isAdmin ? `
        <button class="btn ghost small" data-comfeature="${g.id}:${g.featured ? '0' : '1'}">
          ${g.featured ? 'Take off the front page' : 'Put on the front page'}
        </button>` : ''}
      ${g.mine || Accounts.isAdmin
        ? `<button class="btn ghost small" data-comdelete="${g.id}">Delete</button>` : ''}
    </div>
  </li>`;
}

function viewCommunity(q) {
  const head = pageHead('Community.', 'Games made by everyone else.');

  // Nothing to talk to yet. Say so plainly rather than showing a form that
  // cannot possibly work.
  if (!COM) {
    return `
    <div class="wrap">
      ${head}
      <div class="panel">
        <p style="margin:0 0 10px">The Community area is built, but it is not switched on yet.</p>
        <p style="margin:0;color:var(--text-dim)">
          It needs a Supabase project before people can sign in and put games up —
          <b>COMMUNITY-SETUP.md</b> in the project folder walks through it. Until then the
          rest of the site works exactly as it always has.
        </p>
      </div>
    </div>`;
  }

  ensureCommunity('approved');
  const signedIn = Boolean(Accounts.session);
  if (signedIn) ensureCommunity('mine');
  if (Accounts.isAdmin) ensureCommunity('queue');

  const all = com.approved.list;
  const list = q
    ? all.filter((g) => (g.title + ' ' + g.tagline + ' ' + g.blurb + ' ' + g.who)
        .toLowerCase().includes(q.toLowerCase()))
    : all;

  return `
  <div class="wrap">
    ${head}
    <p style="margin:0 0 22px;color:var(--text-dim);max-width:62ch">
      Games other people made. Anyone with an account can put one up; they appear
      here once ${esc(OWNER_NAME)} has played them.
    </p>

    ${Accounts.isAdmin && com.queue.list.length ? `
    <section class="sec">
      ${shelfHead({ icon: 'spark', label: 'Waiting for you', count: com.queue.list.length, sub: 'to look at' })}
      <ul class="com-list">${com.queue.list.map((g) => comRow(g, true)).join('')}</ul>
    </section>` : ''}

    ${signedIn ? communityForm() : `
    <div class="panel">
      <p style="margin:0 0 10px"><b>Made a game? Put it up here.</b></p>
      <p style="margin:0 0 14px;color:var(--text-dim)">
        You need an account so people can see who made what, and so you can take
        your own game down again.
      </p>
      ${authBox()}
    </div>`}

    ${signedIn && com.mine.list.length ? `
    <section class="sec">
      ${shelfHead({ icon: 'star', label: 'Your games', count: com.mine.list.length })}
      <ul class="com-list">${com.mine.list.map((g) => comRow(g, false)).join('')}</ul>
    </section>` : ''}

    <section class="sec">
      ${shelfHead({ icon: 'people', label: 'Community games', count: all.length, sub: 'up so far' })}
      ${com.approved.state === 'loading' ? `<p class="rv-loading">Loading games…</p>` : ''}
      ${com.approved.state === 'error'
        ? `<p class="rv-error-msg">Could not load the community games: ${esc(com.approved.error)}</p>` : ''}
      ${list.length
        ? `<div class="grid">${list.map(communityCard).join('')}</div>`
        : com.approved.state === 'ready'
          ? `<p style="color:var(--text-dim)">${q ? 'Nothing here matches that.' : 'Nobody has put a game up yet. Be first.'}</p>`
          : ''}
    </section>
  </div>`;
}

/* ------------------------------------------------------------- fragments */

/* Icons are drawn on the same grid as the letters — a row of dots per line,
   '#' where a pixel is lit. Anything else on the page would look imported. */
function pixIcon(rows) {
  let body = '';
  rows.forEach((row, y) => [...row].forEach((c, x) => {
    if (c === '#') body += `<rect x="${x}" y="${y}" width="1" height="1"/>`;
  }));
  return `<svg class="pxi" viewBox="0 0 ${rows[0].length} ${rows.length}"
    xmlns="http://www.w3.org/2000/svg" shape-rendering="crispEdges" aria-hidden="true">${body}</svg>`;
}

const ICON = {
  play: pixIcon([
    '#......',
    '##.....',
    '###....',
    '####...',
    '###....',
    '##.....',
    '#......']),
  star: pixIcon([
    '...#...',
    '...#...',
    '#######',
    '.#####.',
    '..###..',
    '..#.#..',
    '.#...#.']),
  back: pixIcon([
    '...#...',
    '..##...',
    '.###...',
    '####...',
    '.###...',
    '..##...',
    '...#...']),
  pop: pixIcon([
    '...####',
    '.....##',
    '....#.#',
    '...#..#',
    '..#....',
    '.#.....',
    '#......']),
};

// Pixel letters, for the names printed on the box art. `u` is how big one
// pixel is, `wrap` where the name breaks.
const pixTitle = (str, u, wrap) => Art.text(str, { u, wrap });

// Headings are plain type now (Inter Tight), the way Retro-Cave does it.
// Kept as a function so every heading is escaped in one place.
const title = (str) => esc(str);

const fullTitle = (g) => g.title + (g.suffix || '');

// A game's own colour. It tints small things (the eyebrow square, a card's
// edge) and never replaces the site's orange, so text stays readable on white.
const accentVars = (g) => `--game:${g.accent};--game-ink:${g.accentDark}`;

/* A page's headline, Retro-Cave style: "Library. 13 games." with the second
   half in grey, an optional line under it and a row of small numbers. */
function pageHead(w1, w2, lead, stats, extra) {
  return `
  <header class="page-head">
    <h1>${title(w1)}${w2 ? ` <span class="w2">${title(w2)}</span>` : ''}</h1>
    ${lead ? `<p>${esc(lead)}</p>` : ''}
    ${stats && stats.length ? `<div class="page-stats">${stats.map((s) => `<span>${s}</span>`).join('')}</div>` : ''}
    ${extra || ''}
  </header>`;
}

/* Outline icons for the shelf header bars. */
const SVG = (d) => `<svg viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
const SHELF_ICON = {
  play:  SVG('<path d="M8 5.5v13l10-6.5z"/>'),
  news:  SVG('<path d="M5 4h11a1 1 0 0 1 1 1v14a1.5 1.5 0 0 0 3 0V9h-3"/><path d="M5 4v15.5A1.5 1.5 0 0 0 6.5 21H18.5"/><path d="M8 8h6M8 11.5h6M8 15h4"/>'),
  soon:  SVG('<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>'),
  games: SVG('<path d="M4 7h16M4 12h16M4 17h16"/>'),
  spark: SVG('<path d="M12 3v4M12 17v4M3 12h4M17 12h4M6 6l2.5 2.5M15.5 15.5 18 18M18 6l-2.5 2.5M8.5 15.5 6 18"/>'),
  star:  SVG('<path d="m12 4 2.5 5.2 5.5.7-4 3.9 1 5.6-5-2.7-5 2.7 1-5.6-4-3.9 5.5-.7z"/>'),
  people: SVG('<circle cx="9" cy="8.5" r="3"/><path d="M3.5 19a5.5 5.5 0 0 1 11 0"/><circle cx="16.5" cy="9.5" r="2.5"/><path d="M15.5 14.2A4.5 4.5 0 0 1 21 18.5"/>'),
  grid:  SVG('<rect x="4" y="4" width="6.5" height="6.5" rx="1.5"/><rect x="13.5" y="4" width="6.5" height="6.5" rx="1.5"/><rect x="4" y="13.5" width="6.5" height="6.5" rx="1.5"/><rect x="13.5" y="13.5" width="6.5" height="6.5" rx="1.5"/>'),
};

/* Which shelves have been switched to a grid. Remembered in this browser. */
const openShelves = (() => {
  try { return new Set(JSON.parse(localStorage.getItem('tbs.shelves.v1') || '[]')); }
  catch (e) { return new Set(); }
})();
function toggleShelf(id) {
  openShelves.has(id) ? openShelves.delete(id) : openShelves.add(id);
  try { localStorage.setItem('tbs.shelves.v1', JSON.stringify([...openShelves])); } catch (e) {}
}

// The white header bar on top of a shelf or a section.
function shelfHead(o) {
  return `
    <div class="shelf-head">
      <span class="shelf-ico">${SHELF_ICON[o.icon] || SHELF_ICON.games}</span>
      <h2>${title(o.label)}</h2>
      ${o.count != null ? `<span class="shelf-count">${o.count}</span>` : ''}
      ${o.sub ? `<span class="shelf-sub">${esc(o.sub)}</span>` : ''}
      <span class="shelf-tools">
        ${o.link ? `<a class="shelf-link" href="${o.link[0]}">${esc(o.link[1])}</a>` : ''}
        ${o.id && !(o.count <= 3) ? `<button type="button" class="shelf-toggle" data-shelf-toggle="${o.id}"
            aria-pressed="${openShelves.has(o.id)}"
            title="${openShelves.has(o.id) ? 'Show as one row' : 'Show everything as a grid'}"
            aria-label="${openShelves.has(o.id) ? 'Show as one row' : 'Show everything as a grid'}">${SHELF_ICON.grid}</button>` : ''}
      </span>
    </div>`;
}

/* A shelf: the header bar, then tiles in one sideways-scrolling row. With an
   `id` it gets the grid button; `grid: true` starts it as a grid outright. */
function shelf(o, items) {
  const open = o.grid || (o.id && openShelves.has(o.id));
  return `
  <section class="shelf ${open ? 'open' : ''}" ${o.id ? `data-shelf="${o.id}"` : ''}>
    ${shelfHead(o)}
    ${o.before || ''}
    <div class="shelf-row ${o.wide ? 'wide' : ''}">${items}</div>
  </section>`;
}

// How long a pixel name may be on a box before it shrinks: short names like
// "Eyes" would otherwise stretch across the whole cover.
function logoWidth(str) {
  const longest = str.length <= 12 ? str.length : Math.max(...str.split(' ').map((w) => w.length));
  return Math.min(168, longest * 15);
}

/* A box-art tile. The cover (name in pixel letters on it, like a real box)
   opens the game's page; the black pill plays it. `opts.continue` swaps the
   genre for when it was last played. */
function card(g, opts = {}) {
  const st = stats(g.id);
  const name = fullTitle(g);
  return `
  <div class="card" style="${accentVars(g)}">
    <button class="card-art" data-go="${g.id}" aria-label="${esc(g.title)}: details">
      ${Art.capsule(g.id)}
      <span class="card-logo" style="--logo-w:${logoWidth(name)}px">${pixTitle(name, 3, 12)}</span>
      <span class="card-chips">${ratingPill(g)}<span class="card-chip">${esc(g.genres[0])}</span></span>
    </button>
    ${st.launches ? '' : '<span class="card-badge">New</span>'}
    <button type="button" class="card-fav ${st.favorite ? 'on' : ''}" data-fav="${g.id}"
          aria-pressed="${st.favorite}"
          aria-label="${st.favorite ? 'Unpin' : 'Pin'} ${esc(g.title)}">${ICON.star}</button>
    <div class="card-body">
      <b class="card-title" title="${esc(name)}">${esc(name)}</b>
      <span class="card-meta">${opts.continue
        ? `<span>${esc(lastPlayed(st.last))}</span><span class="dot"></span><span>${playtimeShort(st.seconds)}</span>`
        : `<span class="card-genre">${esc(g.developer || '')}</span>${g.developer ? '<span class="dot"></span>' : ''}<span>${st.seconds ? playtime(st.seconds) : esc(g.released || 'Free')}</span>`}</span>
    </div>
    <button type="button" class="btn play card-btn" data-play="${g.id}">${ICON.play} ${opts.continue ? 'Continue' : 'Play'}</button>
  </div>`;
}

/* ----------------------------------------------------------- dinorun tab */
/* The dinorun.games titles: the finished ones are GAMES entries marked
   `collection: 'dinorun'`, and the ones still being made are DINORUN_SOON
   in games.js, drawn as cards that cannot be opened yet. */

function soonCard(d) {
  return `
  <div class="card soon" style="--game:${d.accent};--game-ink:${d.accentDark}"
       role="img" aria-label="${esc(d.title)}, coming soon">
    <div class="card-art">
      ${Art.demoCapsule(d)}
      <span class="card-logo" style="--logo-w:${logoWidth(d.title)}px">${pixTitle(d.title, 3, 12)}</span>
    </div>
    <span class="card-badge">Soon</span>
    <div class="card-body">
      <b class="card-title">${esc(d.title)}</b>
      <span class="card-tag">${esc(d.tagline)}</span>
    </div>
    <span class="btn card-btn soon-pill">Coming soon</span>
  </div>`;
}

function viewDinorun(q) {
  const ready = GAMES.filter((g) => g.collection === 'dinorun');
  const soon = typeof DINORUN_SOON === 'undefined' ? [] : DINORUN_SOON;
  const hit = (s) => !q || s.toLowerCase().includes(q.toLowerCase());
  const a = ready.filter((g) => hit(g.title + ' ' + g.tagline + ' ' + g.short));
  const b = soon.filter((d) => hit(d.title + ' ' + d.tagline));

  if (q && !a.length && !b.length) return empty(q);

  return `
  <div class="wrap">
    ${pageHead('Dinorun.', 'The dinorungames.co games.',
      soon.length ? 'The ones marked Soon are still being made, and they turn into games you can play here as soon as they are finished.' : '',
      [`<b>${ready.length}</b> ready`].concat(soon.length ? [`<b>${soon.length}</b> coming soon`] : []))}
    ${shelf({ icon: 'games', label: q ? 'Matches' : 'All dino games', count: a.length + b.length, grid: true },
      a.map((g) => card(g)).join('') + b.map(soonCard).join(''))}
  </div>`;
}

/* ------------------------------------------------------ studio and news */
/* Everything in this section reads studio.js, which the editor (editor.html)
   writes. If that file is missing the site still works: the studio sections
   simply do not appear. */

/* "Preview site" in the editor opens index.html?preview=1, which shows the
   editor's unsaved work (kept in this browser) instead of studio.js. Only the
   person using the editor has that draft, so nobody else ever sees it. */
const EDITOR_DRAFT = (() => {
  if (!/[?&]preview=1\b/.test(location.search)) return null;
  try {
    const d = JSON.parse(localStorage.getItem('tbs.editor.draft.v1') || 'null');
    return d && d.data && d.data.studio ? d.data : null;
  } catch (e) { return null; }
})();

const STUDIO_INFO = EDITOR_DRAFT ? EDITOR_DRAFT.studio
  : typeof STUDIO !== 'undefined' ? STUDIO : { name: 'Thirsty Bear Studios', tagline: '', about: [] };
const COMING = EDITOR_DRAFT ? EDITOR_DRAFT.upcoming : typeof UPCOMING !== 'undefined' ? UPCOMING : [];
const POSTS = (EDITOR_DRAFT ? EDITOR_DRAFT.news : typeof NEWS !== 'undefined' ? NEWS : [])
  .filter((p) => p && p.id && p.title && !p.draft)
  .slice()
  .sort((a, b) => String(b.date).localeCompare(String(a.date)));

const postById = (id) => POSTS.find((p) => p.id === id);
const upcomingById = (id) => COMING.find((d) => d.id === id);

function postDate(p) {
  const d = new Date(String(p.date) + 'T12:00:00');
  if (isNaN(d)) return esc(p.date || '');
  return d.toLocaleDateString(undefined, { year: 'numeric', month: 'long', day: 'numeric' });
}

// A post's picture: its own cover if it has one, otherwise the art of the game
// it is about, otherwise a lit lantern.
function postArt(p, tall) {
  const src = p.cover && NewsMark.safeUrl(p.cover, true);
  if (src) return `<img class="news-img" src="${esc(src)}" alt="" loading="lazy">`;
  if (p.game && byId(p.game)) return tall ? Art.capsule(p.game) : Art.hero(p.game);
  const u = upcomingById(p.game);
  if (u) return upcomingArt(u, !tall);
  const d = { id: p.id, title: p.title, accent: '#ffb347', motif: 'lantern' };
  return tall ? Art.demoCapsule(d) : Art.demoHero(d);
}

function postAccent(p) {
  const g = byId(p.game) || upcomingById(p.game);
  return g ? `--game:${g.accent};--game-ink:${g.accentDark || '#05070b'}` : '';
}

function newsCard(p) {
  return `
  <a class="news-card" href="#/news/${encodeURIComponent(p.id)}" style="${postAccent(p)}">
    <span class="news-card-art">${postArt(p)}</span>
    <span class="news-card-body">
      <span class="news-meta">
        ${p.tag ? `<span class="news-tag">${esc(p.tag)}</span>` : ''}
        <span>${postDate(p)}</span>
      </span>
      <b class="news-title">${esc(p.title)}</b>
      <span class="news-sum">${esc(p.summary || NewsMark.plain(p.body).slice(0, 160))}</span>
    </span>
  </a>`;
}

function upcomingArt(d, wide) {
  const src = d.image && NewsMark.safeUrl(d.image, true);
  if (src) return `<img class="news-img" src="${esc(src)}" alt="" loading="lazy">`;
  // A game that has its own painted scene (one that used to be playable here) keeps it.
  if (Art.hasScene && Art.hasScene(d.id)) return wide ? Art.hero(d.id) : Art.capsule(d.id);
  return wide ? Art.demoHero(d) : Art.demoCapsule(d);
}

// A coming-soon game's trailer, if it has one: a video file in this folder.
const trailerOf = (d) => (d && d.trailer && NewsMark.safeUrl(d.trailer)) || '';

// Set when a trailer button sends you to the home page, so it plays once you land.
let wantTrailer = null;

// Play a trailer: in the big spot on the home page when it is the featured
// game, otherwise in a box over the page.
function playTrailer(id) {
  const v = [...view.querySelectorAll('video[data-keep]')].find((x) => x.dataset.keep === id);
  if (v) { v.scrollIntoView({ block: 'center', behavior: 'smooth' }); v.play().catch(() => {}); return; }
  const d = upcomingById(id);
  if (!d || !trailerOf(d)) return;
  if (STUDIO_INFO.featured === id && route().name !== 'home') { wantTrailer = id; location.hash = '#/home'; return; }
  const poster = d.poster && NewsMark.safeUrl(d.poster, true);
  const box = document.createElement('div');
  box.className = 'trailer-box';
  box.setAttribute('role', 'dialog');
  box.setAttribute('aria-label', d.title + ' trailer');
  box.innerHTML = `
    <div class="trailer-box-inner">
      <video src="${esc(trailerOf(d))}" ${poster ? `poster="${esc(poster)}"` : ''} controls autoplay playsinline></video>
      <button class="btn trailer-close" type="button">Close</button>
    </div>`;
  const close = () => { box.remove(); removeEventListener('keydown', onKey); };
  const onKey = (e) => { if (e.key === 'Escape') close(); };
  box.addEventListener('click', (e) => { if (e.target === box || e.target.closest('.trailer-close')) close(); });
  addEventListener('keydown', onKey);
  document.body.appendChild(box);
  box.querySelector('.trailer-close').focus();
}

// The featured spot when the featured game is still coming: the trailer,
// the date, and where it is going.
function trailerHero(d) {
  const src = trailerOf(d);
  const poster = d.poster && NewsMark.safeUrl(d.poster, true);
  const post = POSTS.find((p) => p.game === d.id);
  const chips = Array.isArray(d.chips) && d.chips.length ? d.chips : [d.status || 'Coming soon'];
  return `
    <section class="hero trailer-hero" style="--game:${esc(d.accent || '#ffb347')};--game-ink:${esc(d.accentDark || '#05070b')}">
      <div class="hero-art">
        ${src ? `<video class="trailer" data-keep="${esc(d.id)}" src="${esc(src)}" ${poster ? `poster="${esc(poster)}"` : ''}
          controls playsinline preload="metadata" aria-label="${esc(d.title)} trailer"></video>` : upcomingArt(d, true)}
      </div>
      <div class="hero-inner">
        <span class="eyebrow">Coming soon from ${esc(STUDIO_INFO.name)}</span>
        <h2>${esc(d.title)}</h2>
        ${d.tagline ? `<p class="hero-when">${esc(d.tagline)}</p>` : ''}
        ${d.blurb ? `<p class="hero-tag">${esc(d.blurb)}</p>` : ''}
        <div class="chips">${chips.map((c, i) => `<span class="chip ${i === chips.length - 1 ? 'accent' : ''}">${esc(c)}</span>`).join('')}</div>
        <div class="row" style="margin-top:6px">
          ${src ? `<button class="btn play big" data-trailer="${esc(d.id)}">${ICON.play} Watch the trailer</button>` : ''}
          ${post ? `<a class="btn big" href="#/news/${encodeURIComponent(post.id)}">Read the news</a>` : ''}
        </div>
      </div>
    </section>`;
}

function upcomingCard(d) {
  return `
  <div class="card soon up-card" style="--game:${esc(d.accent || '#7ce6ff')};--game-ink:${esc(d.accentDark || '#05070b')}">
    <div class="card-art">
      ${upcomingArt(d)}
      ${d.image ? '' : `<span class="card-logo" style="--logo-w:${logoWidth(d.title)}px">${pixTitle(d.title, 3, 12)}</span>`}
    </div>
    <span class="card-badge">${esc(d.status || 'Coming soon')}</span>
    <div class="card-body">
      <b class="card-title">${esc(d.title)}</b>
      <span class="card-tag">${esc(d.tagline || '')}</span>
      ${d.blurb ? `<p class="up-blurb">${esc(d.blurb)}</p>` : ''}
    </div>
    ${trailerOf(d) ? `<button class="btn play card-btn" data-trailer="${esc(d.id)}">${ICON.play} Trailer</button>`
      : `<span class="btn card-btn soon-pill">${esc(d.status || 'Coming soon')}</span>`}
  </div>`;
}

const NEWS_TAGS = () => [...new Set(POSTS.map((p) => p.tag).filter(Boolean))];

function viewNews(q, tag) {
  let list = POSTS;
  if (tag) list = list.filter((p) => p.tag === tag);
  if (q) {
    const t = q.toLowerCase();
    list = list.filter((p) => (p.title + ' ' + (p.summary || '') + ' ' + NewsMark.plain(p.body) + ' ' + (p.tag || ''))
      .toLowerCase().includes(t));
  }
  const tags = NEWS_TAGS();

  return `
  <div class="wrap">
    ${pageHead('News.', 'From the studio.',
      'Releases, updates, and first looks at what we are making next.',
      [`<b>${POSTS.length}</b> post${POSTS.length === 1 ? '' : 's'}`, `from <b>${esc(STUDIO_INFO.name)}</b>`])}

    ${tags.length > 1 ? `
    <div class="seg news-filter">
      <a class="${tag ? '' : 'on'}" href="#/news">All</a>
      ${tags.map((t) => `<a class="${t === tag ? 'on' : ''}" href="#/news/tag/${encodeURIComponent(t)}">${esc(t)}</a>`).join('')}
    </div>` : ''}

    ${list.length ? `<div class="news-list">${list.map(newsCard).join('')}</div>` : `
    <div class="empty">
      <b>${q ? `No news matches “${esc(q)}”` : 'No news yet'}</b>
      ${q ? 'Try a different search.' : 'This is where announcements and updates will go. Check back soon.'}
    </div>`}
  </div>`;
}

function viewPost(id) {
  const p = postById(id);
  if (!p) {
    return `<div class="wrap"><button class="back" data-back>${ICON.back} Back</button>
      <div class="empty"><b>That post is not here</b>It may have been taken down. <a href="#/news">See all news</a>.</div></div>`;
  }
  const g = byId(p.game);
  const u = upcomingById(p.game);
  const i = POSTS.indexOf(p);
  const newer = POSTS[i - 1], older = POSTS[i + 1];

  return `
  <div class="wrap" style="${postAccent(p)}">
    <button class="back" data-back>${ICON.back} Back</button>
    <article class="post">
      <div class="post-art">${postArt(p)}</div>
      <header class="post-head">
        <span class="news-meta">
          ${p.tag ? `<span class="news-tag">${esc(p.tag)}</span>` : ''}
          <span>${postDate(p)}</span>
          <span>· ${esc(STUDIO_INFO.name)}</span>
        </span>
        <h1 class="post-title">${esc(p.title)}</h1>
        ${p.summary ? `<p class="post-sum">${esc(p.summary)}</p>` : ''}
      </header>
      <div class="post-body nm">${NewsMark.render(p.body)}</div>

      ${g ? `
      <div class="panel post-game" style="${accentVars(g)}">
        <span class="post-game-icon">${Art.icon(g.id)}</span>
        <div><b>${esc(g.title)}</b><span>${esc(g.tagline)}</span></div>
        <div class="row" style="margin-left:auto">
          <button class="btn play small" data-play="${g.id}">${ICON.play} Play</button>
          <button class="btn ghost small" data-go="${g.id}">Details</button>
        </div>
      </div>` : u ? `
      <div class="panel post-game" style="--game:${esc(u.accent)}">
        <div><b>${esc(u.title)}</b><span>${esc(u.tagline || u.status || 'Coming soon')}</span></div>
        ${trailerOf(u) ? `<div class="row" style="margin-left:auto">
          <button class="btn play small" data-trailer="${esc(u.id)}">${ICON.play} Watch the trailer</button>
        </div>` : ''}
      </div>` : ''}
    </article>

    <nav class="post-nav">
      ${newer ? `<a href="#/news/${encodeURIComponent(newer.id)}"><span>Newer</span><b>${esc(newer.title)}</b></a>` : '<span></span>'}
      ${older ? `<a class="older" href="#/news/${encodeURIComponent(older.id)}"><span>Older</span><b>${esc(older.title)}</b></a>` : '<span></span>'}
    </nav>
  </div>`;
}

/* ------------------------------------------------------------- sidebar */

/* The side bar is fixed links in index.html; what changes is the numbers on
   it, the "played" pill in the top bar and the featured-game button. */
function renderSidebar() {
  document.getElementById('lib-count').textContent = GAMES.length;

  // News gets a badge while there is something from the last two weeks.
  const fresh = POSTS.filter((p) => {
    const d = new Date(String(p.date) + 'T12:00:00');
    return !isNaN(d) && Date.now() - d < 14 * 86400000;
  }).length;
  const nc = document.getElementById('news-count');
  nc.textContent = fresh;
  nc.hidden = !fresh;

  const played = GAMES.filter((g) => stats(g.id).launches).length;
  document.getElementById('who-text').innerHTML =
    played ? `<b style="color:var(--ink)">${played}</b> of ${GAMES.length} played` : `<b style="color:var(--ink)">Free</b> · plays in your browser`;
}

/* ----------------------------------------------------------- home view */

let featured = 0;
let genre = '';   // the All games filter on the home page; '' is everything

// The genres worth a filter button: ones at least two games share.
function homeGenres() {
  const n = {};
  GAMES.forEach((g) => g.genres.forEach((x) => { n[x] = (n[x] || 0) + 1; }));
  return Object.keys(n).filter((x) => n[x] > 1).sort((x, y) => n[y] - n[x]).slice(0, 7);
}

// The headline is the studio's tagline, split like "Pick a game. Press Get."
function splitTagline(t) {
  const m = String(t || '').match(/^(.+?[.!?])\s+(.+)$/);
  return m ? [m[1], m[2]] : [t || STUDIO_INFO.name, ''];
}

function viewHome(q) {
  const list = filter(q);

  if (q && !list.length) return empty(q);

  // The studio's featured game leads, unless someone has picked another dot.
  const lead = list.findIndex((x) => x.id === STUDIO_INFO.featured);
  const order = lead > 0 ? [list[lead], ...list.filter((_, i) => i !== lead)] : list;
  const pick = Math.min(featured, order.length - 1);
  const g = order[pick] || GAMES[0];
  const st = stats(g.id);
  // A featured game that is still coming gets its trailer in the big spot instead.
  const soon = !q && upcomingById(STUDIO_INFO.featured);

  const recent = GAMES
    .filter((x) => stats(x.id).last)
    .sort((a, b) => stats(b.id).last - stats(a.id).last);

  const genres = homeGenres();
  const shown = genre && !q ? list.filter((x) => x.genres.includes(genre)) : list;
  const [w1, w2] = splitTagline(STUDIO_INFO.tagline);
  const played = GAMES.filter((x) => stats(x.id).launches).length;

  return `
  <div class="wrap">
    ${q ? '' : pageHead(w1, w2, (STUDIO_INFO.about || [])[0] || '', [
      `<b>${GAMES.length}</b> games`,
      `<b>${POSTS.length}</b> news post${POSTS.length === 1 ? '' : 's'}`,
      ...(COMING.length ? [`<b>${COMING.length}</b> coming next`] : []),
      played ? `<b>${played}</b> played by you` : 'Free, in your browser',
    ])}

    ${soon ? trailerHero(soon) : !order.length ? '' : `
    <section class="hero" style="${accentVars(g)}">
      <div class="hero-art">${Art.hero(g.id)}</div>
      <div class="hero-inner">
        <span class="eyebrow">${g.id === STUDIO_INFO.featured ? `New from ${esc(STUDIO_INFO.name)}`
          : st.launches ? 'In your library' : 'Featured'}</span>
        <h2>${title(fullTitle(g))}</h2>
        <p class="hero-tag">${esc(g.short)}</p>
        <div class="chips">
          ${ratingPill(g)}
          ${g.genres.map((x) => `<span class="chip">${esc(x)}</span>`).join('')}
          <span class="chip accent">Free</span>
        </div>
        <div class="row" style="margin-top:6px">
          <button class="btn play big" data-play="${g.id}">${ICON.play} ${st.launches ? 'Continue' : 'Play now'}</button>
          <button class="btn big" data-go="${g.id}">Details</button>
        </div>
        ${order.length > 1 ? `
        <div class="hero-dots">
          ${order.map((x, i) => `
            <button class="dot-btn ${i === pick ? 'on' : ''}" data-feature="${i}" aria-label="Show ${esc(x.title)}"
              ${i === pick ? 'aria-current="true"' : ''}></button>`).join('')}
        </div>` : ''}
      </div>
    </section>`}

    ${recent.length && list.length && !q ? shelf({ id: 'continue', icon: 'play', label: 'Continue playing', count: recent.length },
      recent.map((x) => card(x, { continue: true })).join('')) : ''}

    ${q ? '' : shelf({ id: 'news', icon: 'news', label: 'Latest news', count: POSTS.length || null, wide: true,
        link: POSTS.length ? ['#/news', 'All news →'] : null },
      POSTS.length ? POSTS.slice(0, 8).map(newsCard).join('')
        : '<div class="empty small" style="grid-column:1/-1"><b>News is on the way</b>Announcements and updates will show up here.</div>')}

    ${!q && COMING.length ? shelf({ id: 'coming', icon: 'soon', label: 'Coming next', count: COMING.length, sub: 'what we are making now' },
      COMING.map(upcomingCard).join('')) : ''}

    ${list.length ? shelf({
        icon: 'games', label: q ? 'Games' : 'All games', count: shown.length, grid: true,
        sub: q ? '' : 'free · nothing to install',
        before: !q && genres.length ? `
          <div class="seg shelf-filter" role="group" aria-label="Show games by kind">
            <button type="button" class="${genre ? '' : 'on'}" data-genre="">All games</button>
            ${genres.map((x) => `<button type="button" class="${x === genre ? 'on' : ''}" data-genre="${esc(x)}">${esc(x)}</button>`).join('')}
          </div>` : '',
      }, shown.map((x) => card(x)).join('')) : ''}

    ${q ? '' : `
    <section class="sec studio">
      <div class="studio-intro">
        <span class="eyebrow">The studio</span>
        <h2>${title(STUDIO_INFO.name)}</h2>
        ${STUDIO_INFO.tagline ? `<p class="studio-tag">${esc(STUDIO_INFO.tagline)}</p>` : ''}
      </div>
      <div class="studio-about">
        ${(STUDIO_INFO.about || []).map((p) => `<p>${esc(p)}</p>`).join('')}
        <div class="row">
          <a class="btn play" href="#/news">Read the news</a>
          <a class="btn" href="#/library">Every game</a>
        </div>
      </div>
    </section>`}
  </div>`;
}

/* -------------------------------------------------------- library view */

let sortBy = 'recent';

function viewLibrary(q) {
  const list = filter(q).slice().sort((a, b) => {
    const A = stats(a.id), B = stats(b.id);
    if (sortBy === 'name') return a.title.localeCompare(b.title);
    if (sortBy === 'played') return B.seconds - A.seconds;
    return (B.last || 0) - (A.last || 0) || a.title.localeCompare(b.title);
  });

  if (q && !list.length) return empty(q);

  const total = GAMES.reduce((n, g) => n + stats(g.id).seconds, 0);
  const launches = GAMES.reduce((n, g) => n + stats(g.id).launches, 0);

  return `
  <div class="wrap">
    ${pageHead('Library.', `${GAMES.length} games.`, null, [
      `<b>${total ? playtimeShort(total) : '0m'}</b> played`,
      `<b>${launches}</b> launch${launches === 1 ? '' : 'es'}`,
      `<b>${GAMES.filter((g) => stats(g.id).favorite).length}</b> pinned`,
    ])}
    ${shelfHead({ icon: 'games', label: q ? 'Matches' : 'Every game', count: list.length })}
    <div class="seg shelf-filter" role="group" aria-label="Sort by">
      ${[['recent', 'Recent'], ['name', 'Name'], ['played', 'Playtime']].map(([k, label]) =>
        `<button type="button" class="${sortBy === k ? 'on' : ''}" data-sort="${k}">${label}</button>`).join('')}
    </div>
    <div class="grid">
      ${list.map((g) => card(g)).join('')}
      <a class="card add" href="README.md" target="_blank" rel="noopener">
        <div>
          <b>+ Add a game</b>
          <p>Drop the game in its own folder, then add one entry to <code>games.js</code>. That is the whole job.</p>
          <p style="color:var(--accent-deep);font-weight:600">Read the how-to →</p>
        </div>
      </a>
    </div>
  </div>`;
}

/* --------------------------------------------------------- detail view */

function viewGame(id) {
  const g = byId(id);
  // A game that left the shelf for a store keeps its old link: it shows the trailer.
  const soon = !g && upcomingById(id);
  if (soon) return `<div class="wrap"><button class="back" data-back>${ICON.back} Back</button>${trailerHero(soon)}</div>`;
  if (!g) return empty('');
  const st = stats(g.id);

  return `
  <div class="wrap" style="${accentVars(g)}">
    <button class="back" data-back>${ICON.back} Back</button>

    <section class="hero detail-hero">
      <div class="hero-art">${Art.hero(g.id)}</div>
      <div class="hero-inner">
        <span class="eyebrow">${esc(g.developer)}</span>
        <h1>${title(fullTitle(g))}</h1>
        <p class="hero-tag"><b style="color:var(--ink);font-weight:600">${esc(g.tagline)}.</b> ${esc(g.short)}</p>
        <div class="chips">
          ${ratingPill(g)}
          ${g.genres.map((x) => `<span class="chip">${esc(x)}</span>`).join('')}
          <span class="chip accent">Free</span>
        </div>
        <div class="row" style="margin-top:6px">
          <button class="btn play big" data-play="${g.id}">${ICON.play} ${st.launches ? 'Continue' : 'Play now'}</button>
          <button class="btn ghost big ${st.favorite ? 'on' : ''}" data-fav="${g.id}" aria-pressed="${st.favorite}">
            ${ICON.star} ${st.favorite ? 'Pinned' : 'Pin'}
          </button>
          <a class="btn ghost big" href="${g.url}" target="_blank" rel="noopener" title="Open in its own tab" aria-label="Open in its own tab">${ICON.pop}</a>
          ${/* Anything else a game wants a button for — an art book, a manual.
                Optional: a game with no `extras` in games.js gets nothing. */ ''}
          ${(g.extras || []).map((x) => `
            <a class="btn ghost" href="${x.url}"${x.blank ? ' target="_blank" rel="noopener"' : ''}>${esc(x.label)}</a>`).join('')}
        </div>
      </div>
    </section>

    <div class="stat-row" style="margin-top:18px">
      <div class="stat-cell"><b>${playtimeShort(st.seconds)}</b><span>Time played</span></div>
      <div class="stat-cell"><b>${st.launches}</b><span>Sessions</span></div>
      <div class="stat-cell"><b>${lastPlayed(st.last)}</b><span>Last played</span></div>
    </div>

    <div class="cols">
      <div>
        <div class="panel">
          <h3>About this game</h3>
          ${g.about.map((p) => `<p>${esc(p)}</p>`).join('')}
        </div>

        ${g.stages ? `
        <div class="panel">
          <h3>${esc(g.stagesTitle || 'Stages')}</h3>
          <table class="stages">
            ${g.stages.map(([n, name, desc]) => `
              <tr><td class="num">${esc(n)}</td><td class="nm">${esc(name)}</td><td class="ds">${esc(desc)}</td></tr>`).join('')}
          </table>
        </div>` : ''}

        <div class="panel">
          <h3>Controls</h3>
          <table class="keys">
            ${g.controls.map(([k, what]) => `
              <tr><td>${k.split(' / ').map((one) => `<kbd>${esc(one)}</kbd>`).join(' ')}</td><td>${esc(what)}</td></tr>`).join('')}
          </table>
          <p style="margin-top:14px;font-size:13px;color:var(--text-mute)">
            On a phone or tablet, touch controls appear on screen automatically.
          </p>
        </div>

        ${reviewBlock(g.id, g.title)}
      </div>

      <div>
        ${(() => {
          const about = POSTS.filter((p) => p.game === g.id);
          return about.length ? `
        <div class="panel">
          <h3>News</h3>
          <ul class="game-news">
            ${about.slice(0, 5).map((p) => `
              <li><a href="#/news/${encodeURIComponent(p.id)}"><b>${esc(p.title)}</b><span>${postDate(p)}</span></a></li>`).join('')}
          </ul>
        </div>` : '';
        })()}

        <div class="panel">
          <h3>Details</h3>
          <dl class="kv">
            <dt>Developer</dt><dd>${esc(g.developer)}</dd>
            <dt>Released</dt><dd>${esc(g.released)}</dd>
            <dt>Price</dt><dd style="color:var(--accent-deep)">Free</dd>
            <dt>Runs in</dt><dd>Any browser</dd>
            <dt>Age rating</dt><dd>${ratingPill(g)} ${esc(ratingOf(g).label)}</dd>
          </dl>
        </div>
        ${ratingPanel(g)}

        <div class="panel">
          <h3>Features</h3>
          <div class="chips">
            ${g.features.map((f) => `<span class="chip">${esc(f)}</span>`).join('')}
          </div>
        </div>

        <div class="panel">
          <h3>Good to know</h3>
          <ul class="notes">
            ${g.notes.map((n) => `<li>${esc(n)}</li>`).join('')}
            <li>Your progress is saved in this browser, on this device.</li>
          </ul>
        </div>
      </div>
    </div>
  </div>`;
}

/* -------------------------------------------------------- ratings view */

/* One tab per age rating, plus All. */

function ratingTabs(current) {
  const tabs = [{ id: 'all', label: 'All', short: '' }, ...ratingsInOrder()];
  return `<div class="rating-tabs" role="tablist">
    ${tabs.map((r) => {
      const n = atRating(r.id).length;
      return `<a class="rating-tab ${r.id === current ? "on" : ""} ${r.short ? "" : "no-pill"}" data-rating="${r.id}"
        role="tab" aria-selected="${r.id === current}" href="#/rated/${r.id}">
        ${r.short ? `<span class="rating-pill" data-rating="${r.id}">${esc(r.short)}</span>` : ''}
        <span class="rating-tab-label">${esc(r.label)}</span>
        <span class="rating-tab-count">${n}</span>
      </a>`;
    }).join('')}
  </div>`;
}

function viewRatings(q, which) {
  const all = ratingsInOrder();
  const current = which === 'all' || all.some((r) => r.id === which) ? which : 'all';
  const meta = all.find((r) => r.id === current);

  let list = atRating(current);
  if (q) {
    const t = q.toLowerCase();
    list = list.filter(({ entry }) =>
      (entry.title + ' ' + entry.tagline + ' ' + (entry.short || entry.blurb || ''))
        .toLowerCase().includes(t));
  }

  const games = list.filter((x) => x.kind === 'game');

  return `
  <div class="wrap">
    ${pageHead('Ratings.', 'What is in each game.',
      'So you can tell at a glance whether a game suits whoever is about to play it. These are our own labels, not official ESRB or PEGI ones.',
      [`<b>${everything().length}</b> games, labelled`])}

    ${ratingTabs(current)}

    ${meta ? `
    <div class="rating-note">
      ${ratingPill({ rating: meta.id }, true)}
      <div>
        <b>${esc(meta.label)}</b> · <span>${esc(meta.age)}</span>
        <p>${esc(meta.blurb)}</p>
      </div>
    </div>` : ''}

    ${!list.length ? `
      <div class="empty">
        <b>${q ? `Nothing rated ${esc(meta ? meta.label : current)} matches “${esc(q)}”`
                : `Nothing is rated ${esc(meta ? meta.label : current)}`}</b>
        ${q ? 'Try a different search, or another tab.'
            : `Every game on the shelf so far is ${esc(all.filter((r) => atRating(r.id).length)
                  .map((r) => r.label).join(' or '))}.`}
      </div>` : `

      ${games.length ? `
      <section class="sec">
        ${shelfHead({ icon: 'games', label: 'Games', count: games.length, sub: 'free · nothing to install' })}
        <div class="grid">${games.map((x) => card(x.entry)).join('')}</div>
      </section>` : ''}

    `}
  </div>`;
}

function empty(q) {
  return `<div class="wrap"><div class="empty">
    <b>Nothing matches “${esc(q)}”</b>
    There are only ${GAMES.length} games on the shelf so far.
  </div></div>`;
}

function filter(q) {
  if (!q) return GAMES;
  const t = q.toLowerCase();
  return GAMES.filter((g) =>
    (g.title + ' ' + g.tagline + ' ' + g.short + ' ' + g.genres.join(' ') + ' ' + g.features.join(' '))
      .toLowerCase().includes(t));
}

/* -------------------------------------------------------- play overlay */

const player = {
  el: document.getElementById('player'),
  frame: document.getElementById('player-frame'),
  bar: document.getElementById('player-bar'),
  clock: document.getElementById('player-clock'),
  title: document.getElementById('player-title'),
  pop: document.getElementById('player-pop'),
  id: null,
  started: 0,
  timer: null,
  sleep: null,
};

// `entry` is a game by default, but a playable demo works the same way.
function play(id, entry) {
  const g = entry || byId(id);
  if (!g || !g.url) return;

  const st = stats(id);
  st.launches++;
  st.last = Date.now();
  save();

  player.id = id;
  player.started = Date.now();
  player.title.textContent = g.title;
  player.pop.href = g.url;
  player.el.style.setProperty('--accent', g.accent);
  player.el.hidden = false;
  /* Somebody else's game gets locked in a box. Without `allow-same-origin` the
   * frame runs on a throwaway origin, so even if the link redirected onto this
   * site the code inside could not read the signed-in visitor's token out of
   * localStorage. Leaving out `allow-top-navigation` and `allow-popups` stops it
   * dragging the whole page somewhere else or throwing up windows.
   *
   * The cost is that a community game cannot save your progress in the frame —
   * the Open-in-its-own-tab link in the player bar is there for that, where the
   * game runs normally on its author's own site. */
  if (g.community) {
    player.frame.setAttribute('sandbox', 'allow-scripts allow-pointer-lock');
  } else {
    player.frame.removeAttribute('sandbox');
  }
  player.frame.src = g.url;
  document.body.style.overflow = 'hidden';

  player.timer = setInterval(() => {
    player.clock.textContent = clock(Math.floor((Date.now() - player.started) / 1000));
  }, 1000);
  player.clock.textContent = '0:00';

  wakeBar();
  player.frame.addEventListener('load', onFrameReady, { once: true });
}

// The game runs in an iframe, so its key presses and mouse moves never reach
// this page. Same origin means we are allowed to listen inside it instead —
// that is what keeps the exit pill responsive while you are playing.
function onFrameReady() {
  try {
    const doc = player.frame.contentDocument;
    if (!doc) return;
    doc.addEventListener('mousemove', wakeBar, { passive: true });
    doc.addEventListener('touchstart', wakeBar, { passive: true });
    doc.addEventListener('keydown', (e) => {
      // Esc belongs to the games (they use it for their own menus), so exiting
      // is a deliberate two-key combo instead.
      if (e.key === 'Escape' && e.shiftKey) stop();
    });
    player.frame.contentWindow.focus();
  } catch (e) { /* a game served from elsewhere would land here; harmless */ }
}

function wakeBar() {
  player.bar.classList.add('awake');
  clearTimeout(player.sleep);
  player.sleep = setTimeout(() => player.bar.classList.remove('awake'), 2600);
}

function bank() {
  if (!player.id || !player.started) return;
  const secs = Math.floor((Date.now() - player.started) / 1000);
  if (secs > 2) stats(player.id).seconds += secs;
  player.started = Date.now();
  save();
}

function stop() {
  if (!player.id) return;
  bank();
  clearInterval(player.timer);
  clearTimeout(player.sleep);
  player.frame.src = 'about:blank';
  player.el.hidden = true;
  player.id = null;
  player.started = 0;
  render();
  document.getElementById('view').focus();
}

// Closing the tab mid-game should still count the session.
addEventListener('pagehide', bank);
document.addEventListener('visibilitychange', () => { if (document.hidden) bank(); });

document.getElementById('player-exit').addEventListener('click', stop);
player.el.addEventListener('mousemove', wakeBar, { passive: true });
addEventListener('keydown', (e) => { if (e.key === 'Escape' && e.shiftKey && player.id) stop(); });

/* --------------------------------------------------------------- router */

const view = document.getElementById('view');
const search = document.getElementById('search');

function route() {
  const h = location.hash.replace(/^#\/?/, '');
  if (h.startsWith('game/')) return { name: 'game', id: h.slice(5) };
  if (h.startsWith('news/tag/')) return { name: 'news', tag: decodeURIComponent(h.slice(9)) };
  if (h.startsWith('news/')) return { name: 'post', id: decodeURIComponent(h.slice(5)) };
  if (h === 'news') return { name: 'news' };
  if (h === 'library') return { name: 'library' };
  if (h === 'dinorun') return { name: 'dinorun' };
  if (h.startsWith('rated/')) return { name: 'ratings', id: h.slice(6) };
  if (h === 'rated' || h === 'ratings') return { name: 'ratings', id: 'all' };
  if (h === 'community') return { name: 'community' };
  return { name: 'home' };
}

// Which top tab lights up for each view.
const TAB_FOR = { game: 'library', library: 'library', news: 'news', post: 'news',
                  dinorun: 'dinorun', community: 'community', ratings: 'ratings', home: 'home' };

function render() {
  const r = route();
  const q = search.value.trim();

  const keep = view.querySelector('video[data-keep]');
  view.innerHTML =
    r.name === 'game' ? viewGame(r.id) :
    r.name === 'news' ? viewNews(q, r.tag) :
    r.name === 'post' ? viewPost(r.id) :
    r.name === 'library' ? viewLibrary(q) :
    r.name === 'dinorun' ? viewDinorun(q) :
    r.name === 'community' ? viewCommunity(q) :
    r.name === 'ratings' ? viewRatings(q, r.id) :
    viewHome(q);

  // A dinorun.games title's own page keeps the Dinorun tab lit.
  const tab = r.name === 'game' && (byId(r.id) || {}).collection === 'dinorun'
    ? 'dinorun' : TAB_FOR[r.name];
  document.querySelectorAll('.tabs a').forEach((a) =>
    a.classList.toggle('on', a.dataset.tab === tab));

  /* On a phone the tab strip scrolls sideways, so the section you are on can
   * be off the edge. Nudge it into view — but only along its own axis, or the
   * whole page jumps to the top bar on every navigation. */
  const onTab = document.querySelector('.tabs a.on');
  if (onTab) onTab.scrollIntoView({ block: 'nearest', inline: 'nearest' });

  // Clicking around the page re-draws it; a trailer that is playing keeps playing.
  const fresh = view.querySelector('video[data-keep]');
  if (keep && fresh && keep.dataset.keep === fresh.dataset.keep) fresh.replaceWith(keep);
  if (wantTrailer) { const id = wantTrailer; wantTrailer = null; playTrailer(id); }

  renderSidebar();

  /* The tab title, which is also what a bookmark and a history entry get
   * called. Every section used to be "Thirsty Bear Hub", so three bookmarks
   * came out identical and the back button gave no clue where it was going. */
  const named = r.name === 'game' ? byId(r.id) : r.name === 'post' ? postById(r.id) : null;
  const SECTION = {
    library: 'Library', dinorun: 'dinorungames.co', ratings: 'Ratings', community: 'Community', news: 'News',
  };
  const where = named ? named.title : SECTION[r.name];
  document.title = where ? `${where} · ${STUDIO_INFO.name}`
                         : `${STUDIO_INFO.name} — games, news and what is next`;
}

addEventListener('hashchange', () => { view.scrollTop = 0; render(); });

/* --------------------------------------------------------------- events */

// One listener for the whole page: every button carries what it does in a
// data- attribute, so re-rendering never leaves stale handlers behind.
document.addEventListener('click', (e) => {
  // Stars are set straight on the DOM rather than through a re-render, so the
  // half-written review in the textarea below them survives being rated.
  const star = e.target.closest('[data-star]');
  if (star) {
    const n = +star.dataset.star;
    const group = star.closest('.stars');
    group.querySelectorAll('[data-star]').forEach((b) =>
      b.classList.toggle('on', +b.dataset.star <= n));
    const form = star.closest('form');
    form.elements.rating.value = n;
    form.querySelector('.rv-hint').textContent = STAR_WORDS[n];
    form.querySelector('.rv-error').hidden = true;
    return;
  }

  const del = e.target.closest('[data-unreview]');
  if (del) {
    const [key, id] = del.dataset.unreview.split(':');
    if (LIVE) {
      del.disabled = true;
      Accounts.deleteReview(id)
        .then(() => { invalidateReviews(key); render(); })
        .catch((err) => { del.disabled = false; alert(err.message); });
    } else {
      state.reviews[key] = reviewsFor(key).filter((r) => String(r.ts) !== id);
      save();
      render();
    }
    return;
  }

  // Swap between "sign in" and "create an account" without losing the page.
  const mode = e.target.closest('[data-authmode]');
  if (mode) {
    authMode = mode.dataset.authmode;
    authError = '';
    authNote = '';
    render();
    return;
  }

  if (e.target.closest('[data-google]')) {
    // Leaves the page entirely; Supabase brings them back to #/community.
    Accounts.signInWithGoogle();
    return;
  }

  if (e.target.closest('[data-signout]')) {
    Accounts.signOut();
    Object.keys(live).forEach(invalidateReviews); // drop the "mine" flags
    invalidateCommunity();
    render();
    return;
  }

  /* ------------------------------------------------------ community games */

  const comPlay = e.target.closest('[data-complay]');
  if (comPlay) {
    const g = com.approved.list.find((x) => String(x.id) === comPlay.dataset.complay);
    // `community: true` is what tells play() to put the frame in a sandbox.
    if (g) play(`community:${g.id}`, { ...g, community: true });
    return;
  }

  const decide = e.target.closest('[data-comdecide]');
  if (decide) {
    const [id, status] = decide.dataset.comdecide.split(':');
    const noteBox = document.querySelector(`[data-note="${id}"]`);
    decide.disabled = true;
    Community.decide(id, status, noteBox ? noteBox.value : '')
      .then(() => { invalidateCommunity(); render(); })
      .catch((err) => { decide.disabled = false; alert(err.message); });
    return;
  }

  const comFeat = e.target.closest('[data-comfeature]');
  if (comFeat) {
    const [id, on] = comFeat.dataset.comfeature.split(':');
    comFeat.disabled = true;
    Community.feature(id, on === '1')
      .then(() => { invalidateCommunity(); render(); })
      .catch((err) => { comFeat.disabled = false; alert(err.message); });
    return;
  }

  const comDel = e.target.closest('[data-comdelete]');
  if (comDel) {
    if (!confirm('Take this game down? It cannot be undone.')) return;
    comDel.disabled = true;
    Community.remove(comDel.dataset.comdelete)
      .then(() => { invalidateCommunity(); render(); })
      .catch((err) => { comDel.disabled = false; alert(err.message); });
    return;
  }


  const fav = e.target.closest('[data-fav]');
  if (fav) {
    e.preventDefault();
    e.stopPropagation();
    const st = stats(fav.dataset.fav);
    st.favorite = !st.favorite;
    save();
    render();
    return;
  }

  const trailerBtn = e.target.closest('[data-trailer]');
  if (trailerBtn) { playTrailer(trailerBtn.dataset.trailer); return; }

  const playBtn = e.target.closest('[data-play]');
  if (playBtn) { play(playBtn.dataset.play); return; }

  const go = e.target.closest('[data-go]');
  if (go) { location.hash = `#/game/${go.dataset.go}`; return; }

  const shelfBtn = e.target.closest('[data-shelf-toggle]');
  if (shelfBtn) { toggleShelf(shelfBtn.dataset.shelfToggle); render(); return; }

  const gen = e.target.closest('[data-genre]');
  if (gen) { genre = gen.dataset.genre; render(); return; }

  const sort = e.target.closest('[data-sort]');
  if (sort) { sortBy = sort.dataset.sort; render(); return; }

  const feat = e.target.closest('[data-feature]');
  if (feat) { featured = +feat.dataset.feature; render(); return; }

  if (e.target.closest('[data-back]')) {
    history.length > 1 ? history.back() : (location.hash = '#/library');
    return;
  }
});

document.addEventListener('submit', (e) => {
  const auth = e.target.closest('[data-auth]');
  if (auth) {
    e.preventDefault();
    handleAuth(auth);
    return;
  }

  const comForm = e.target.closest('[data-comsubmit]');
  if (comForm) {
    e.preventDefault();
    const btn = comForm.querySelector('button[type="submit"]');
    const slot = comForm.querySelector('.rv-error');
    const fields = {
      title: comForm.elements.title.value,
      tagline: comForm.elements.tagline.value,
      url: comForm.elements.url.value,
      blurb: comForm.elements.blurb.value,
      accent: comForm.elements.accent.value,
    };

    // Check before disabling anything, so a typo does not leave a dead button.
    const bad = Community.check(fields);
    if (bad) {
      slot.textContent = bad;
      slot.hidden = false;
      return;
    }

    slot.hidden = true;
    btn.disabled = true;
    btn.textContent = 'Sending…';
    Community.submit(fields)
      .then(() => {
        comForm.reset();
        invalidateCommunity();
        render();
      })
      .catch((err) => {
        btn.disabled = false;
        btn.textContent = 'Send it in';
        slot.textContent = err.message;
        slot.hidden = false;
      });
    return;
  }

  const form = e.target.closest('[data-review]');
  if (!form) return;
  e.preventDefault();

  const key = form.dataset.review;
  const stars = +form.elements.rating.value;
  const text = form.elements.text.value.trim();

  // A star is the one thing a review cannot do without — the words are optional.
  if (!stars) {
    const slot = form.querySelector('.rv-error');
    slot.textContent = 'Pick a star rating first.'; // may still hold a server error
    slot.hidden = false;
    return;
  }

  // Nothing goes up until they have seen it and said yes.
  askToPost({
    key,
    stars,
    text,
    who: LIVE ? Accounts.username : form.elements.who.value.trim(),
    what: form.dataset.what || 'this game',
  });
});

/* ------------------------------------------- "are you sure?" before posting */

/* Once accounts are on, a review goes out to everyone and cannot be edited —
 * only deleted. So nothing is posted until the person has seen exactly what
 * will appear and pressed Post. Cancel just closes the box: the form under it
 * is never touched, so the half-written review is still sitting there.
 *
 * A native <dialog> opened with showModal() does the fiddly parts: the page
 * behind goes inert (no clicking or tabbing into it), focus moves in and comes
 * back out, and it sits above everything else on the page. */
const confirmBox = document.getElementById('confirm-post');
let pendingPost = null;

function askToPost(draft) {
  pendingPost = draft;
  document.getElementById('cp-what').textContent = draft.what;
  document.getElementById('cp-preview').innerHTML = `
    <div class="rv-meta">
      ${starRow(draft.stars)}
      <b>${esc(draft.who || 'Player')}</b>
      <span>${STAR_WORDS[draft.stars]}</span>
    </div>
    ${draft.text
      ? `<p>${esc(draft.text)}</p>`
      : `<p class="cp-empty">No words, just the stars.</p>`}`;
  document.getElementById('cp-where').textContent = LIVE
    ? 'Everyone who visits will see this, under your username. You can delete it later, but not edit it.'
    : 'For now this is saved in this browser only. Other visitors will not see it yet.';
  confirmBox.showModal();
  document.getElementById('cp-post').focus();
}

function answerPost(yes) {
  const draft = pendingPost;
  pendingPost = null;
  if (confirmBox.open) confirmBox.close();
  if (!draft) return; // a second press on the way out

  if (yes) { sendReview(draft); return; }

  // Cancel. The form is normally exactly as they left it — but if something
  // re-rendered the page while the box was up (reviews arriving, the demo
  // list filling in), put the draft back so it is not lost.
  const form = reviewForm(draft.key);
  if (form) {
    fillForm(form, draft);
    form.elements.text.focus();
  }
}

document.getElementById('cp-post').addEventListener('click', () => answerPost(true));
document.getElementById('cp-cancel').addEventListener('click', () => answerPost(false));

// Esc. The browser would close the box on its own; handling it here means the
// draft-keeping in answerPost runs too.
confirmBox.addEventListener('cancel', (e) => { e.preventDefault(); answerPost(false); });

// Enter posts from anywhere in the box, except when Cancel is the button you
// are on — there, Enter pressing that button is what anyone would expect.
// A held-down Enter (the one that submitted the form) must not post by itself.
confirmBox.addEventListener('keydown', (e) => {
  if (e.key !== 'Enter' || e.repeat || e.target.id === 'cp-cancel') return;
  e.preventDefault();
  answerPost(true);
});

// A click on the dimmed page around the box counts as Cancel. Both ends of the
// click have to land there, so dragging to select text in the preview and
// letting go outside does not throw the box away.
let downOnBackdrop = false;
confirmBox.addEventListener('pointerdown', (e) => { downOnBackdrop = e.target === confirmBox; });
confirmBox.addEventListener('click', (e) => {
  if (downOnBackdrop && e.target === confirmBox) answerPost(false);
});

// The review form for a game, looked up fresh: a render replaces it.
function reviewForm(key) {
  return [...document.querySelectorAll('form[data-review]')]
    .find((f) => f.dataset.review === key) || null;
}

// Puts a draft back into a review form, leaving alone anything that already
// matches so the person's own line breaks and spacing survive.
function fillForm(form, d) {
  form.elements.rating.value = d.stars;
  form.querySelectorAll('[data-star]').forEach((b) =>
    b.classList.toggle('on', +b.dataset.star <= d.stars));
  form.querySelector('.rv-hint').textContent = STAR_WORDS[d.stars];
  if (form.elements.text.value.trim() !== d.text) form.elements.text.value = d.text;
  if (form.elements.who && form.elements.who.value.trim() !== d.who) form.elements.who.value = d.who;
}

// Actually posts it, once the box has been answered with Post.
function sendReview(draft) {
  const { key, stars, text, who } = draft;

  if (!LIVE) {
    (state.reviews[key] ||= []).push({ stars, text, who, ts: Date.now() });
    save();
    render();
    return;
  }

  const form = reviewForm(key);
  const btn = form && form.querySelector('button[type="submit"]');
  if (btn) { btn.disabled = true; btn.textContent = 'Posting…'; }

  Accounts.postReview(key, stars, text)
    .then(() => { invalidateReviews(key); render(); })
    .catch((err) => {
      // Looked up again: the page may have re-rendered while this was in
      // flight, and a failed post must not cost them what they wrote.
      const f = reviewForm(key);
      if (!f) { alert(err.message); return; }
      fillForm(f, draft);
      const b = f.querySelector('button[type="submit"]');
      b.disabled = false;
      b.textContent = 'Post review';
      const slot = f.querySelector('.rv-error');
      slot.textContent = err.message;
      slot.hidden = false;
    });
}

function handleAuth(form) {
  const signingUp = form.dataset.auth === 'signup';
  const email = form.elements.email.value.trim();
  const password = form.elements.password.value;
  const username = signingUp ? form.elements.username.value.trim() : '';
  const btn = form.querySelector('button[type="submit"]');

  authError = '';
  authNote = '';

  if (signingUp) {
    const bad = Accounts.checkUsername(username);
    if (bad) { authError = bad; render(); return; }
  }

  btn.disabled = true;
  btn.textContent = signingUp ? 'Creating…' : 'Signing in…';

  const done = (fn) => fn
    .then((res) => {
      if (signingUp && res && res.needsConfirmation) {
        authMode = 'in';
        authNote = `Account made. Check ${email} for a confirmation link, then sign in.`;
      }
      Object.keys(live).forEach(invalidateReviews); // pick up "mine" flags
      render();
    })
    .catch((err) => { authError = err.message; render(); });

  done(signingUp
    ? Accounts.signUp(email, password, username)
    : Accounts.signIn(email, password));
}

// Enter/Space on the pin star, which is a span inside a button.
document.addEventListener('keydown', (e) => {
  if ((e.key === 'Enter' || e.key === ' ') && e.target.matches('[data-fav]')) {
    e.preventDefault();
    e.target.click();
  }
});

// Typing while you are on a single game page bounces you back out to
// the list you were searching, otherwise the results have nowhere to appear.
search.addEventListener('input', () => {
  const r = route().name;
  if (r === 'game') location.hash = '#/library';
  else if (r === 'post') location.hash = '#/news';
  else render();
});

// "/" focuses search, the way it does everywhere else.
addEventListener('keydown', (e) => {
  if (player.id) return;
  if (e.key === '/' && document.activeElement !== search) {
    e.preventDefault();
    search.focus();
    search.select();
  }
  if (e.key === 'Escape' && document.activeElement === search) {
    search.value = '';
    search.blur();
    render();
  }
});

/* The skip link moves focus without touching the hash. Letting it navigate to
 * "#view" would hand the router a route it does not know and bounce the
 * keyboard user to the home page — the opposite of skipping to the content
 * they were already on. */
document.querySelector('.skip-link').addEventListener('click', (e) => {
  e.preventDefault();
  view.focus();
  view.scrollIntoView();
});

/* ------------------------------------------------------------------ go */

// The bits of chrome that are pixel type rather than markup.
document.getElementById('brand-text').innerHTML =
  Art.text('Thirsty Bear', { u: 2 }) + Art.text('Studios', { u: 2 });

// The black button in the top bar plays the studio's featured game.
(() => {
  const g = byId(STUDIO_INFO.featured);
  const btn = document.getElementById('top-play');
  const soon = !g && upcomingById(STUDIO_INFO.featured);
  if (soon && trailerOf(soon)) {
    // Still coming: the button shows its trailer instead.
    btn.dataset.trailer = soon.id;
    btn.innerHTML = `${ICON.play} <span class="tp-word">Trailer</span><span class="tp-name">&nbsp;${esc(soon.title)}</span>`;
    btn.setAttribute('aria-label', 'Watch the ' + soon.title + ' trailer');
    btn.hidden = false;
    return;
  }
  if (!g) return;
  btn.dataset.play = g.id;
  btn.innerHTML = `${ICON.play} <span class="tp-word">Play</span><span class="tp-name">&nbsp;${esc(g.title)}</span>`;
  btn.setAttribute('aria-label', 'Play ' + g.title);
  btn.hidden = false;
})();

// Make it obvious when the page is showing the editor's unsaved work.
if (EDITOR_DRAFT) {
  const pill = document.createElement('div');
  pill.className = 'preview-pill';
  pill.innerHTML = '<b>Preview</b> of your editor changes. Only you can see this. <a href="editor.html">Back to the editor</a>';
  document.body.appendChild(pill);
}
document.getElementById('player-exit-icon').innerHTML = ICON.back;
document.getElementById('player-pop').innerHTML = ICON.pop;

render();
