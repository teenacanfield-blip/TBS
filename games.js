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
    id: 'the-13-dynasties',
    rating: 'e10',
    ratingNotes: ['Fantasy violence', 'Mild peril'],
    title: 'The 13 Dynasties',
    suffix: '.net',
    tagline: 'A survival story',
    // Where the playable game lives, relative to this folder.
    url: './the-13-dynasties/index.html',
    developer: 'Thirsty Bear Studios',
    released: '2026',
    accent: '#5ce08a',
    accentDark: '#1d5136',
    genres: ['Survival', 'Top-down', 'Crafting', 'Co-op'],
    short:
      'Chop, mine, build and eat your way down through three worlds, each one ' +
      'meaner than the last. Then take a friend down with you.',
    about: [
      'A top-down pixel-art survival game. You start with nothing but your hands, a ' +
      'house that needs repairing and a family to bring home. Fell trees, break rock, ' +
      'cook food, and put up walls before the light goes — wolves come out after dark.',
      'Three worlds stacked on top of each other, and you have to earn your way down ' +
      'each one. Three Wardens in the Undergrove hold a Dynasty Seal apiece, and all ' +
      'three open the Sealed Stair. Below that, the Deep Hollow: crystal grows nowhere ' +
      'else, and the Goblin King’s throne doors are barred from the inside until you ' +
      'have an iron blade to lever them apart.',
      'The King fights in three phases. He reddens as he loses blood, flattens the ' +
      'ground around him on a wind-up you can see and run out of, calls his guard in ' +
      'when he is hurt, and stops holding back for the last quarter of his health.',
      'Dying is not a wipe. Get Back Up revives you at the house with your tools, ' +
      'buildings, level and world progress intact — it just costs half the raw ' +
      'materials you were carrying.',
    ],
    features: [
      'Single player',
      'Two-player online co-op',
      'Same-computer co-op',
      'Three worlds',
      'Three Warden mini-bosses',
      'Three-phase final boss',
      'Tools to Tier 3',
      'Autosave',
      'Touch controls',
      'Unlockable-free skins',
    ],
    controls: [
      ['WASD', 'Move'],
      ['Shift', 'Sprint'],
      ['Space', 'Gather / attack'],
      ['F', 'Eat'],
      ['B', 'Use bandage, then med kit'],
      ['E', 'Interact — repair, sleep, travel, free Ned, upgrade the bench, open doors'],
      ['C', 'Crafting menu'],
      ['I', 'Inventory'],
      ['1–6', 'Place wall / stone wall / campfire / torch / bedroll / workbench'],
      ['J', 'Play Together'],
      ['K', 'Skins'],
      ['P / L', 'Save / load'],
      ['X', 'Skip cutscene'],
    ],
    stagesTitle: 'The three worlds',
    stages: [
      ['1', 'The Surface', 'Slow hunger, fast healing. Cave guards by day, wolf packs after dark'],
      ['2', 'The Undergrove', 'Hunger twice as fast, barely any healing. Thugs, spitters, brutes, three Wardens'],
      ['3', 'The Deep Hollow', 'Hunger three times as fast and no healing at all. Crystal, elites, and the Goblin King'],
    ],
    notes: [
      'Beds are a night’s rest, not a fast-forward — you can only sleep after dark, and it costs food.',
      'The ore chain runs stone pickaxe → iron → iron pickaxe → crystal → iron sword. There is no skipping a link.',
      'Saves live in your own browser, on your own device. Clearing browser data erases them.',
      'Online co-op is peer-to-peer. Some school and guest wifi blocks it — Same Computer mode always works.',
    ],
  },

  {
    id: 'ugg-and-the-undersaucer',
    rating: 'e10',
    ratingNotes: ['Cartoon peril'],
    title: 'Ugg & the Undersaucer',
    suffix: '',
    tagline: 'The cave lies to you',
    url: './ufo-caveman/game%20load%20up!.html',
    developer: 'Thirsty Bear Studios',
    released: '2026',
    accent: '#7ce6ff',
    accentDark: '#2b3f7a',
    genres: ['Platformer', 'Sidescroller', 'Precision'],
    short:
      'A caveman with a flying saucer bolted to his underside, 50 levels deep in ' +
      'a cave that cheats. Fifty levels, five stages, one very confused Ugg.',
    about: [
      'A sidescrolling platformer about walking, jumping and flying through a cave that ' +
      'is actively lying to you. Platforms that are not there. Controls that swap ' +
      'themselves. Gravity that gives up. Fifty levels across five stages, joined by a ' +
      'world map you walk along.',
      'The saucer is your second verb: hold it down to hover, and watch the stamina — ' +
      'it only refills on the ground. Ugg’s beard knots up as it drains, so you can ' +
      'read your fuel without looking at the HUD.',
      'Shiny rocks buy chips on the Mother Board, a printed circuit you power up one ' +
      'trace at a time. The last two chips switch off the lies: the Scanner reveals fake ' +
      'tiles, the Stabilizer stops the control-scrambling. The cave is allowed to cheat, ' +
      'and the board is how you cheat back.',
    ],
    features: [
      'Single player',
      '50 levels across 5 stages',
      'World map',
      '14 upgrade chips',
      'Character Lab skin editor',
      'Touch controls',
    ],
    controls: [
      ['← → or A D', 'Walk, and move along the world map'],
      ['Space / W / ↑', 'Jump, and select on menus and the map'],
      ['Shift / S / ↓', 'Fire the saucer — hold to hover'],
      ['R', 'Back to the last checkpoint'],
      ['B', 'Mother Board (upgrades), from the map'],
      ['C', 'Character Lab (skin editor)'],
      ['M', 'Mute'],
      ['Esc', 'Level → map → title'],
    ],
    stagesTitle: 'The five stages',
    stages: [
      ['1', 'The Crust', 'Fake platforms, phantom platforms, critters, reversed controls'],
      ['2', 'The Mirror Shelf', 'Mirrored screens, conveyors, sawblades, input delay'],
      ['3', 'Lightless Deep', 'Darkness, strobing geometry, swapped buttons'],
      ['4', 'The Upside', 'Flipped gravity, wind, heavy and low gravity'],
      ['5', 'The Mothership', 'Crushers, boulders, doppelgängers, everything at once'],
    ],
    notes: [
      'Every level banks only its best haul of rocks, once — exploring pays, grinding does not.',
      'Skins export as a short code you can paste to a friend.',
    ],
  },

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
    id: 'kaido-festival',
    rating: 'everyone',
    ratingNotes: ['Car crashes and smash-ups, nobody gets hurt'],
    title: 'Kaido Festival',
    suffix: '',
    tagline: 'Open roads across a festival Japan',
    url: './kaido-festival/index.html',
    developer: 'Thirsty Bear Studios',
    released: '2026',
    accent: '#ff2e88',
    accentDark: '#3a0a24',
    genres: ['Racing', 'Open world', 'Driving'],
    short:
      'Drive a hand-built slice of Japan, from the coast highway to a neon city ' +
      'and a mountain pass. Race the locals and smash everything in between.',
    about: [
      'An open-world driving festival. Free-roam the Shiokaze Coast, the rice ' +
      'paddies of the Inaho Plains, the Momiji Hills, Kaidō City and the Oni Pass, ' +
      'with weather that rolls in on its own and a day that turns into night.',
      'Road races, off-road trails, drift zones, speed traps, danger-sign jumps and ' +
      'XP boards to smash. Three drag strips — an eighth mile through a container ' +
      'yard, the quarter mile at Inaho Dragway and a half mile down an airfield ' +
      'runway — with 1v1s for credits or pink slips.',
      'Twelve cars to earn or buy, from a kei van to a GT1 racer, each with ' +
      'upgrades, paints and liveries. Hit things and they break: fences, crates, ' +
      'signs, vending machines, and your own car until you repair it.',
    ],
    features: [
      'Single player',
      'Open world',
      '12 cars with upgrades',
      'Road, off-road and drag racing',
      'Rival duels for pink slips',
      'Five AI difficulty levels',
      'Day, night and weather',
      'Cockpit camera',
      'Controllers and racing wheels',
      'Autosave',
    ],
    controls: [
      ['W / ↑', 'Throttle'],
      ['S / ↓', 'Brake, then reverse'],
      ['A D / ← →', 'Steer'],
      ['Space', 'Handbrake'],
      ['Hold R', 'Rewind'],
      ['E / Enter', 'Start an event at a marker'],
      ['C', 'Change camera, including the cockpit'],
      ['M', 'Map and fast travel'],
      ['G', 'Garage'],
      ['Backspace', 'Back onto the road, and repair'],
      ['X', 'Weather'],
      ['V', 'Heavy effects on or off'],
      ['Esc', 'Pause'],
    ],
    stagesTitle: 'The map',
    stages: [
      ['1', 'Shiokaze Coast', 'The coast highway and the festival site'],
      ['2', 'Inaho Plains', 'Rice paddies, the Inaho Dragway and the Sora Airfield runway'],
      ['3', 'Momiji Hills', 'Dirt trails and rally stages'],
      ['4', 'Kaidō City', 'A neon city block and the Tetsu Yard just outside it'],
      ['5', 'Oni Pass', 'The mountain road and its drift zones'],
    ],
    notes: [
      'Saves live in your own browser, on your own device. Clearing browser data erases them.',
      'Xbox, PlayStation and Nintendo controllers work, and so do Xbox and PlayStation racing wheels — without force feedback, which browsers cannot send.',
      'Online convoys and the auction house only work in the Claude-hosted version, so here the game is single-player.',
      'If it runs slowly, press V to switch off the heavier effects.',
    ],
  },
  {
    id: 'octant-vanguard',
    rating: 'e10',
    ratingNotes: ['Space battles against cartoon alien bugs — ships and aliens burst into pixels, no blood', 'A character gives their life to save everyone at the end of the story'],
    title: 'Octant Vanguard',
    suffix: '',
    tagline: 'Fly the octagon. Save the worlds.',
    url: './octant-vanguard/index.html',
    developer: 'Thirsty Bear Studios',
    released: '2026',
    accent: '#ffc65c',
    accentDark: '#2a1a06',
    genres: ['Shooter', 'RPG', 'Space', 'Pixel art'],
    short:
      'Fly an octagon-shaped ship across eight worlds, blast alien swarms, ' +
      'watch your rocket fuel, and build a team to save the Octant.',
    about: [
      'A top-down pixel-art space shooter with a story. The Vorr have poured out of a ' +
      'rift and are tearing at the eight worlds of the Octant. You fly the Vanguard — ' +
      'an octagonal ship built around an ancient core — from world to world, holding ' +
      'back the swarm while the planet behind you keeps taking hits.',
      'Every boost burns rocket fuel. Run dry and your thrusters sputter to a crawl, so ' +
      'you orbit close to the planet to refuel or scoop up the fuel cans aliens drop. ' +
      'Credits buy upgrades for the hull, shields, guns, fuel tank, engines and the Nova Charge.',
      'Save a world and someone joins your team: an ace pilot, a fuel engineer, a ' +
      'xenobiologist, a turret drone with opinions, and an alien who still hears. ' +
      'Three of them fly on your wing, and you train them all in the Hangar. Every ' +
      'scene is voiced, and the crew talks over the radio mid-fight.',
      'Off the main road sits Papyra, a tiny world of folded paper where the friendly, ' +
      'rabbit-eared Hopplings are holding off the Inkwraith, a spirit made of living ink. ' +
      'Help them and Pip, the bravest Hoppling, joins the crew.',
    ],
    features: [
      'Eight-chapter voiced story',
      'Papyra side story',
      'Rocket fuel to manage',
      'Ship upgrades and a team of six',
      'Four bosses',
      '2-player co-op on one keyboard',
      'Controller support',
      'Touch controls',
      'Autosave',
    ],
    controls: [
      ['W A S D', 'Fly'],
      ['Mouse', 'Aim; hold the button to fire'],
      ['Shift', 'Boost — burns rocket fuel'],
      ['Space / Right click', 'Nova Charge'],
      ['Esc', 'Pause'],
      ['Arrow keys', 'Player 2 flies; aims and fires on their own'],
      ['Right Shift / Enter', 'Player 2 boost / Nova Charge'],
      ['Phone / tablet', 'Left side steers, right side aims and fires; BOOST and NOVA buttons'],
    ],
    stagesTitle: 'The eight worlds',
    stages: [
      ['I', 'Verdance', 'First Light — the farm world, and Kira Sol'],
      ['II', 'Cindral', 'Fuel of the Fire — the refinery that makes rocket fuel'],
      ['III', 'Thalassa', 'Deep Water — Leeches draining an ocean world'],
      ['IV', 'Ferros', 'Iron Choir — the Hive Mother'],
      ['V', 'Glacia', 'The Speaker — an alien who comes in peace'],
      ['VI', 'Umbra', 'Lantern — a world with the lights out, and the Maw'],
      ['VII', 'Aurora', 'Return the Light — hold on for two minutes'],
      ['VIII', 'Octavia Prime', 'The Eighth Seal — Nullheart'],
    ],
    notes: [
      'Online co-op and the Claude character voices only work in the Claude-hosted version. Here, characters speak with your browser’s own voices, and co-op is two players on one keyboard, or a keyboard and a controller.',
      'Characters talk out loud. Turn voices off in Settings if you would rather read.',
      'Progress, credits and upgrades are saved in your own browser on this device.',
    ],
  },
  {
    id: 'flight-deck',
    collection: 'dinorun',
    rating: 'e10',
    ratingNotes: ['The fighter fires missiles at empty ground targets', 'A crash ends in a fireball; nobody is ever shown'],
    title: 'Flight Deck',
    suffix: '',
    tagline: 'Six aircraft, ten airfields, and gravity that never lets go.',
    url: './dinorun.games/flight-deck/index.html',
    developer: 'Thirsty Bear Studios',
    released: '2026',
    accent: '#ffbf47',
    accentDark: '#2a1c05',
    genres: ['Flight', 'Simulation', '3D'],
    short:
      'Start cold and dark on a grass airfield and fly a Cessna, a Piper Cub, an electric ' +
      'ALIA, a business jet, a 737 or a fighter over farmland, lakes and snowy mountains.',
    about: [
      'Start the engine, push the throttle up and rotate. Ten airfields are spread across ' +
      'a valley of farm fields, forests and lakes ringed by mountains, with fuel at some and ' +
      'chargers for the electric plane at others.',
      'Gravity does not let go. Cut the power and the plane glides down; pull too hard and it ' +
      'stalls, drops a wing and falls until it picks up speed; land too firmly and it bounces. ' +
      'The fighter can pull 9 G, and hold it too long and the screen greys out.',
      'Auto-takeoff and autoland fly the hard parts for you, crosswind and all. The fighter ' +
      'carries six missiles and five ground targets to find. Fly low and the grass sways ' +
      'under you and flattens in the prop wash.',
    ],
    features: [
      'Single player',
      '6 aircraft, from a Piper Cub to a 737',
      '10 airfields',
      'Auto-takeoff and autoland',
      'Cockpit and chase cameras',
      'G-force and stalls',
      'Xbox controller support',
      'Touch controls',
    ],
    controls: [
      ['Phone / tablet', 'Stick on the left flies, the THR bar is the throttle, ENGINE and BRAKE on the right, the rest along the top'],
      ['E', 'Engine start / stop'],
      ['[ / ]', 'Throttle up / down'],
      ['W / S', 'Pitch down / up'],
      ['A / D', 'Roll, or steer on the ground'],
      ['T', 'Auto-takeoff'],
      ['↑ / ↓', 'Autoland on / off'],
      ['0 · F · B', 'Gear · flaps · brakes'],
      ['C', 'Camera'],
      ['M', 'Missile (fighter)'],
      ['R', 'Choose an aircraft'],
      ['N', 'Sound on / off'],
    ],
    notes: [
      'Sound starts off. Press N or the speaker button to hear the engine; the choice is remembered in this browser.',
      'The grass and ground are drawn with WebGL 2; a computer without it gets plain green ground instead.',
      'On a phone or tablet, turn it sideways: the cockpit and the touch controls are laid out for landscape.',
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
