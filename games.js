/* The shelf.
 *
 * This is the only file you edit to add, remove or rewrite a game. Everything
 * on the site — the home page, the library grid, the sidebar, the detail page
 * — is built from this list. See README.md in this folder for the walkthrough.
 */

/* ---------------------------------------------------------------- games */

// Empty for now: there is nothing to play on the site, only the Last of the
// Fallen trailer, which is set up in studio.js.
// While it is empty the Library and Dinorun tabs hide themselves. For the shape
// of an entry, see "Adding a game" in README.md.
const GAMES = [];

/* -------------------------------------------------------------- dinorun */
/* The Dinorun tab shows the dinorun.games titles, which live in
 * ./dinorun.games/.
 *
 * A finished one goes in GAMES above like any other game, with
 * `collection: 'dinorun'` added, and the tab picks it up — it stays in the
 * Library too. The ones still being made wait in this list as "Soon" cards.
 * When one is done: add `collection: 'dinorun'` to its GAMES entry, then
 * delete it from here.
 *
 * `motif` is the shape on the card, from the demo motifs in art.js.
 */
const DINORUN_SOON = [];
