/* The shelf.
 *
 * This is the only file you edit to add, remove or rewrite a game. Everything
 * on the site — the home page, the library grid, the sidebar, the detail page
 * — is built from this list. See README.md in this folder for the walkthrough.
 */

/* -------------------------------------------------------------- ratings */
/* Age ratings, youngest first. Every game carries a `rating` id from
 * this list, and an optional `ratingNotes` saying *why* — a letter on its own
 * tells a parent nothing.
 *
 * `min` is the age the rating is aimed at; it is what the Ratings page sorts
 * by, so adding a rating in the middle later does not need any other change.
 *
 * Nothing here is an official ESRB or PEGI rating — those cost money and are
 * for boxed games. These are our own honest labels, in the shape people already
 * recognise.
 */
const RATINGS = [
  {
    id: 'everyone',
    short: 'E',
    label: 'Everyone',
    age: 'All ages',
    min: 0,
    blurb: 'Fine for anybody. No fighting worth the name, nothing frightening.',
  },
  {
    id: 'e10',
    short: '10+',
    label: 'Everyone 10+',
    age: '10 and up',
    min: 10,
    blurb:
      'Cartoon scrapping, mild peril, the odd spooky corner. About what a ' +
      'Saturday morning cartoon does.',
  },
  {
    id: 'teen',
    short: 'T',
    label: 'Teen',
    age: '13 and up',
    min: 13,
    blurb:
      'Rougher violence, darker subjects, or language a younger player should ' +
      'not meet yet.',
  },
  {
    id: 'adult',
    short: 'A',
    label: 'Adult',
    age: '18 and up',
    min: 18,
    blurb: 'Grown-ups only. Strong content of a kind children should not see.',
  },
];

/* ---------------------------------------------------------------- games */

const GAMES = [
  {
    id: 'roaminals',
    rating: 'e10',
    ratingNotes: ['Mild spooky themes', 'Cartoon battling'],
    title: 'Roaminals',
    suffix: '',
    tagline: 'Catch the hotel',
    url: './roaminals/index.html',
    developer: 'Thirsty Bear Studios',
    released: '2026',
    accent: '#86c06c',
    accentDark: '#1d3320',
    // Extra buttons on the game's page, beside Play and Pin.
    extras: [{ label: 'Art book', url: './roaminals/art-book.html' }],
    genres: ['Monster catching', 'Turn-based', 'Pixel art', 'Top-down'],
    short:
      'A monster-catching game in the shape of the handheld ones, set entirely ' +
      'inside one very large building: a hotel shut for forty years.',
    about: [
      'The ghosts in the Rothsay Grand could not stay ghosts, so each one moved into ' +
      'an object — a mop, a boiler, a ledger, a chandelier, a bell — and the object ' +
      'moved into an animal that had wandered in out of the cold. That fusion is a ' +
      'Roaminal, and what the ghost possessed is the creature’s type. It is why the ' +
      'type chart is a wheel of household things instead of fire and water.',
      'You are Max, fifteen, and the only applicant for night porter: ten floors, a ' +
      'satchel of jars, and a lift that only stops where you have a key. Beat the ' +
      'staff ghost holding a floor and the next one opens up.',
      'One generation, forty-four species, all catchable. Commons fill the floors in ' +
      'lines that evolve by level. Five ultra rares turn up about one encounter in ' +
      'forty and arrived already finished. Three legendaries exist once each, waiting ' +
      'on a fitting rather than in the dust — the desk bell, the furnace door, and the ' +
      'clock on the roof. Every wild creature rolls for a shiny coat.',
      'Every sprite is a four-tone grid pointed at a palette, the way the handhelds did ' +
      'it, so a creature is drawn twice over: the animal in a real fur or feather ' +
      'colour, and the object possessing it glowing in that object’s own material. A ' +
      'line’s stages are the same coat lifted or darkened, a shiny is that coat walked ' +
      'round the colour wheel, and each of the ten floors carries its own palette.',
      'The floors are laid out by a seeded generator, so the hotel is big, is the same ' +
      'hotel for everybody, and no room, box or member of staff can ever be sealed off.',
    ],
    features: [
      'Single player',
      '44 species, all catchable',
      'Shiny, ultra rare and legendary',
      'Evolution by level',
      'Team of 10, plus 5 storage boxes',
      'Ten floors',
      '10 staff-ghost bosses',
      'Ten-type wheel',
      'Skin Lab — repaint Max and your Roaminals',
      'Save to your browser',
      'Touch controls',
    ],
    controls: [
      ['Arrows / WASD', 'Walk, and move any cursor'],
      ['Z / Space', 'A — talk, open, confirm'],
      ['X / Esc', 'B — back'],
      ['Enter', 'Start — Max’s menu'],
    ],
    stagesTitle: 'The building',
    stages: [
      ['1F', 'The Lobby', 'Where you start. Bellhop Oskar holds the first key'],
      ['B1', 'Laundry', 'Lint, suds, and Laundress Maud'],
      ['B2', 'Boiler Room', 'The Bright Penny, and a furnace with something in it'],
      ['2F', 'Kitchens', 'Cutlery, a walk-in freezer, Chef Anouk'],
      ['3F', 'Guest Rooms', 'Velvet, room thirteen, Housekeeper Vane'],
      ['4F', 'Ballroom', 'Eight bars of music since the lights went out'],
      ['5F', 'Offices', 'Every guest since 1912, filed'],
      ['6F', 'Nursery', 'The toys are asleep. Were asleep'],
      ['7F', 'Conservatory', 'Glass held; everything under it grew back meaner'],
      ['R', 'The Roof', 'The Night Manager, and the clock'],
    ],
    notes: [
      'Each type beats the two that follow it on the Ledger Wheel and struggles against the two before it. It is printed on the lobby wall.',
      'Dust drifts are this game’s tall grass — walk through one and something in it wakes up.',
      'Jars are generous. A common goes in about two times in five at full health, and better than nine in ten once it is worn down — health is the big lever, and the jar multiplies it.',
      'Faint your whole party and you come to at the housekeeping cart, minus half your tokens. Nothing else is lost.',
      'A legendary you beat or run from goes back into its fitting, so it can never be missed for good.',
    ],
  },

  {
    id: 'eyes',
    collection: 'dinorun',
    rating: 'everyone',
    ratingNotes: ['Cartoon jewel thief', 'Mildly spooky eyes — getting spotted just ends the round'],
    title: 'Eyes',
    suffix: '',
    tagline: 'Sneak past the eyes, steal the necklace, get back out.',
    url: './dinorun.games/eyes/index.html',
    developer: 'Thirsty Bear Studios',
    released: '2026',
    accent: '#b48cff',
    accentDark: '#1a0f33',
    genres: ['Stealth', 'Pixel art', 'Arcade'],
    short:
      'A burglar who loves shiny things slips into a house full of watching eyes. Stay ' +
      'out of their gaze, take the necklace from its glass case and get back out the window.',
    about: [
      'Seven eyes keep watch over the house. Each one sweeps the room and blinks shut for ' +
      'a moment, and a beam of light shows exactly where it can see. Stand in a beam too ' +
      'long and the red meter fills: spotted, and no necklace tonight.',
      'The eyes are dozing when you climb in through the window, so you get a moment to ' +
      'find your feet before they wake. An eye squints gold just before it shuts, and ' +
      'eight gems lie along the way for anyone greedy enough to go after them.',
      'Pixel art and chiptune sound: snoring while the eyes sleep, alarm beeps that speed ' +
      'up as you are seen, a blink you can hear when an eye opens nearby, and a fanfare ' +
      'when you get away. Sound starts off, so press M or the Sound button to hear it. ' +
      'It goes full screen when you start.',
    ],
    features: [
      'Single player',
      'Pixel art',
      'Chiptune sound effects',
      'Full screen',
      'Touch controls',
      'Xbox controller support',
    ],
    controls: [
      ['Arrow keys / W A S D', 'Sneak'],
      ['Drag a finger', 'Sneak on a phone or tablet'],
      ['F', 'Full screen on or off'],
      ['M', 'Sound on or off'],
      ['Enter', 'Start from the menu'],
    ],
    notes: [
      'Everything is drawn and played by the page itself, so it loads instantly and needs nothing from the internet.',
      'Sound starts off. Press M or the Sound button to turn it on; the choice is remembered in this browser.',
    ],
  },
];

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
