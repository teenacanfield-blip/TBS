// ===== Game data: regions, villages, 20 dungeons, bosses, classes, skills, looks, familiars, gear =====
'use strict';
const REGIONS = [
  { name: 'Mosslight Vale', village: 'Lanternrest', song: 'wilds0', particle: 'firefly',
    sky: ['#0b1418', '#16302e'], far: '#132824', mid: '#0f201d', near: '#0a1513', fog: '#2f5a50',
    rock: ['#0d1615', '#1d2f2b', '#2f4a42', '#4b6e60'], top: '#6fa865', top2: '#a6d48a', accent: '#9fe8a8', ambient: [70, 92, 88], glow: '#c9ffb0' },
  { name: 'Tidewell Depths', village: 'Tidewell', song: 'wilds1', particle: 'bubble',
    sky: ['#070e1c', '#10294a'], far: '#0f2240', mid: '#0b1932', near: '#071124', fog: '#2c5a86',
    rock: ['#0a1020', '#18263f', '#2a4366', '#4a6f96'], top: '#4fa0a8', top2: '#8fe0e0', accent: '#7fe6ff', ambient: [60, 80, 112], glow: '#a8f0ff' },
  { name: 'Amberwood', village: 'Amberhold', song: 'wilds2', particle: 'leaf',
    sky: ['#0e1216', '#2a3440'], far: '#262e38', mid: '#1a2028', near: '#0f1318', fog: '#6a7684',
    rock: ['#101317', '#20262d', '#343d47', '#56606c'], top: '#8a7a5a', top2: '#e0a64a', accent: '#ffb347', ambient: [84, 88, 98], glow: '#ffc870' },
  { name: 'Cinder Reach', village: 'Cinderstep', song: 'wilds3', particle: 'ember',
    sky: ['#140806', '#3a1610'], far: '#2e120c', mid: '#220d09', near: '#140705', fog: '#7a3020',
    rock: ['#150a08', '#2e1611', '#4c241a', '#7a3d28'], top: '#a65a30', top2: '#ffa050', accent: '#ff8040', ambient: [110, 70, 58], glow: '#ffb070' },
  { name: 'The Gloaming Deep', village: 'Last Light', song: 'wilds4', particle: 'mote',
    sky: ['#07060f', '#1c1636'], far: '#191430', mid: '#120e24', near: '#0a0816', fog: '#4a3c80',
    rock: ['#0b0916', '#1a1630', '#2e2752', '#4d4380'], top: '#7a6ac0', top2: '#c8b8ff', accent: '#b89cff', ambient: [70, 64, 104], glow: '#d8c8ff' },
  { name: 'Frostmere', village: 'Lanternrest', song: 'wilds1', particle: 'snow',
    sky: ['#0a1220', '#22364e'], far: '#1c2c40', mid: '#142236', near: '#0c1626', fog: '#8ab0d0',
    rock: ['#0e1622', '#1e2e40', '#3a5470', '#6a8cb0'], top: '#d8e8f4', top2: '#ffffff', accent: '#9ad8ff', ambient: [84, 100, 124], glow: '#c8ecff' },
  { name: 'Rimeglass Peaks', village: 'Lanternrest', song: 'wilds4', particle: 'snow',
    sky: ['#0c0c1c', '#2a2a4e'], far: '#22224a', mid: '#181838', near: '#0e0e24', fog: '#9a9ad8',
    rock: ['#10102a', '#222248', '#3c3c78', '#6a6ab0'], top: '#cfd8f8', top2: '#f4f8ff', accent: '#b0c0ff', ambient: [86, 88, 126], glow: '#d8e0ff' },
  { name: 'Ashen Furnace', village: 'Lanternrest', song: 'wilds3', particle: 'ember',
    sky: ['#100404', '#3a0c06'], far: '#2a0a06', mid: '#1c0604', near: '#100302', fog: '#8a2a10',
    rock: ['#140605', '#2c0e0a', '#4a1810', '#78301c'], top: '#4a3c38', top2: '#ff7a30', accent: '#ff6020', ambient: [124, 62, 46], glow: '#ffa060' }
];
// biomes: every 3 dungeons the world changes. look = which colours it is drawn with; temp: cold water is freezing, hot pools are lava
// the journey east: through the wood, over the mountain, through the caves beneath it, out into the deserted lands,
// down a well into the deep, up into the enemy's fortress, beneath it into the catacombs, and to the heart of it all
const BIOMES = [
  { name: 'Mosslight Wood', look: 0, temp: 'mild', line: 'Old trees and older roots. The road east begins here.' },
  { name: 'Frostmere Pass', look: 5, temp: 'cold', line: 'The mountain road. Wind, snow, and a long way down.' },
  { name: 'Cinder Caverns', look: 3, temp: 'hot', line: 'The caves beneath the mountain. Rivers of fire run below.' },
  { name: 'The Hushed Hamlets', look: 2, temp: 'mild', line: 'Empty farms and silent houses. Everyone left in a hurry.' },
  { name: 'The Glass Deep', look: 6, temp: 'cold', line: 'Down the well: crystal caverns and a river with no light.' },
  { name: 'Ashen Fortress', look: 7, temp: 'hot', line: 'The enemy\'s stronghold. The forges never go cold.' },
  { name: 'The Catacombs', look: 4, temp: 'mild', line: 'Beneath the fortress lie the dead of a thousand years.' },
  { name: 'Heart of the Gloam', look: 4, temp: 'mild', line: 'The deepest dark. Something old is dreaming.' }
];
const biomeOf = i => { i = i || 0; return i >= 19 ? 7 : i >= 18 ? 6 : Math.min(5, Math.floor(i / 3)); };
const BIOME_ROSTER = [
  ['mossling', 'sporefly', 'shellback', 'thornling'],
  ['husk', 'bat', 'shellback', 'wisp', 'thornling'],
  ['imp', 'shellback', 'bat', 'husk', 'thornling'],
  ['mossling', 'sporefly', 'wisp', 'husk', 'shellback'],
  ['husk', 'wisp', 'bat', 'shade', 'shellback'],
  ['imp', 'shade', 'bat', 'husk', 'thornling'],
  ['shade', 'imp', 'wisp', 'husk', 'bat', 'thornling'],
  ['shade', 'imp', 'wisp', 'husk', 'bat', 'thornling']
];

// boss kinds: every boss has its own body and its own fight (see bosses2.js to bosses6.js and BOSS_DESIGN.md)crow
const DUNGEONS = [
  ['The Mossy Undercroft', 'bell', 'The Tolling Dead', 'it still rings for those who never left'],
  ['Rootbound Cellars', 'toad', 'Mawmother', 'she swallowed the diggers, one by one'],
  ['The Weeping Well', 'moth', 'The Lightdrinker', 'her children have your eyes'],
  ['The Frostbitten Halls', 'stag', 'The Antlered Hollow', 'it wears the skulls of everything it hunted'],
  ['The Frozen Choir', 'hag', 'The Choirmother', 'she sings with the voices she took'],
  ['Rimewater Grotto', 'rime', 'The Frozen Penitent', 'it knelt in the ice to repent. the ice never let go.'],
  ['The Burning Archive', 'kiln', 'The Kiln Colossus', 'built to guard the forge. it guards the dead now.'],
  ['Magma Cistern', 'widow', 'The Cinder Widow', 'her web is spun from burning hair'],
  ['Cinder Sepulchre', 'bride', 'Ashwing, the Burnt Bride', 'wings of slag, a veil of cinders'],
  ['Lantern Grove Crypt', 'harvest', 'The Hollow Harvest', 'it was planted here. it grew.'],
  ['The Hushed Orchard', 'stump', 'Rotgullet', 'empty inside. hungry inside.'],
  ['Witherbark Vault', 'knight', 'The Thornbound Knight', 'it guards a tree of hanging lanterns'],
  ['The Hoarfrost Spire', 'carrion', 'The Frostbitten Carrion', 'it feeds on the frozen, and waits for more'],
  ['The Frozen Foundry', 'glacier', 'The Glacier Colossus', 'a furnace gone cold with its keepers inside'],
  ['Rimeglass Halls', 'matriarch', 'The Shiver Matriarch', 'a thousand children, frozen mid-crawl'],
  ['Cinderglass Sanctum', 'king', 'The Cinder King', 'the throne is still warm'],
  ['The Molten Stair', 'knell', 'The Furnace Knell', 'it remembers every scream of the forge'],
  ['The Smoldering Choir', 'cantor', 'The Veiled Cantor', 'she sings the names of the burned'],
  ['Umbral Reliquary', 'fallen', 'The First Fallen', 'a king who fell before you. he grew antlers waiting.'],
  ['Heart of the Gloam', 'gloam', 'The Gloam', 'every fallen soul, dreaming as one']
].map((d, i) => ({ i, name: d[0], boss: d[1], bossName: d[2], bossSub: d[3], region: Math.floor(i / 4),
  floors: [2, 2, 3, 3, 4, 4, 4, 4, 5, 5, 5, 5, 6, 6, 6, 6, 6, 6, 6, 6][i], chambers: [3, 3, 3, 4, 4, 5, 5, 5, 5, 6, 6, 6, 6, 6, 6, 7, 7, 7, 7, 7][i] }));

const ABILITY_REWARD = {}; // all movement abilities are available from the start
const ABILITY_INFO = {
  walljump: { name: 'Mossgrip Gloves', desc: 'Cling to walls and leap from them. Press Jump while sliding on a wall.' },
  dash: { name: 'Gale Cloak', desc: 'Dash through the air in a burst of wind. Press Dash.' },
  dbljump: { name: 'Moth Wings', desc: 'Leap again while airborne. Press Jump in mid-air.' }
};
function abilityAvailableIn(ability, dIndex) { return true; }
const FAMILIAR_FOUND = { 1: 'raven', 2: 'owl', 3: 'hollow', 4: 'cat', 5: 'sprout', 6: 'weaver', 7: 'skull', 8: 'lamprey', 9: 'wisp', 10: 'jelly', 11: 'hand', 12: 'vesper', 13: 'drake', 15: 'cairn', 17: 'phoenix' }; // caged in these dungeons

const ENEMY_ROSTER = [
  ['mossling', 'sporefly', 'shellback', 'thornling'],
  ['mossling', 'sporefly', 'wisp', 'husk', 'shellback'],
  ['bat', 'husk', 'wisp', 'thornling', 'shellback'],
  ['imp', 'shellback', 'wisp', 'husk', 'bat'],
  ['shade', 'imp', 'wisp', 'husk', 'bat', 'thornling']
];

const CLASSES = {
  warden: { name: 'Warden', desc: 'A stalwart shield of the deep. Hardy and steady. +2 Vigor, +1 Might, +1 Defense.', bonus: { vig: 2, mig: 1 }, def: 1 },
  seeker: { name: 'Seeker', desc: 'Swift and keen-eyed. Strikes first and often. +2 Grace, +1 Fortune, faster attacks.', bonus: { gra: 2, for: 1 } },
  lumen: { name: 'Lumen-Mage', desc: 'Channels the lantern\'s light. Glow slowly refills. +2 Spirit, +1 Might.', bonus: { spi: 2, mig: 1 } },
  wayfarer: { name: 'Wayfarer', desc: 'A traveller of every road. +1 to every attribute.', bonus: { vig: 1, mig: 1, gra: 1, spi: 1, for: 1 } }
};
const STATS = { vig: 'Vigor', mig: 'Might', gra: 'Grace', spi: 'Spirit', for: 'Fortune' };
const STAT_DESC = { vig: 'More health gained per level; reduces damage taken.', mig: 'Increases staff damage.', gra: 'Move and attack faster.', spi: 'Larger glow reserve; stronger skills.', for: 'More glimmer, more critical strikes.' };

const SKILLS = {
  ember_bolt: { name: 'Ember Bolt', active: true, cost: 20, desc: 'Hurl a bolt of lantern-fire.' },
  lantern_burst: { name: 'Lantern Burst', active: true, cost: 30, desc: 'Release a ring of light that sears all around you.' },
  stone_ward: { name: 'Stoneward', active: true, cost: 35, desc: 'A shell of stone absorbs the next two hits.' },
  thorn_lash: { name: 'Thorn Lash', active: true, cost: 18, desc: 'A long whip of thorns strikes far ahead.' },
  gale_slash: { name: 'Gale Slash', active: true, cost: 25, desc: 'Surge forward, cutting through foes untouchable.' },
  mend: { name: 'Mending Light', active: true, cost: 45, desc: 'Restore a third of your health over a few moments.' },
  swift: { name: 'Swift Soles', active: false, desc: 'Passive: move 12% faster.' },
  ironbark: { name: 'Ironbark Skin', active: false, desc: 'Passive: +2 defense.' },
  lifethread: { name: 'Lifethread', active: false, desc: 'Passive: hits have a chance to restore 1 health.' },
  greed: { name: 'Glimmer Sense', active: false, desc: 'Passive: +35% glimmer from all sources.' },
  second_wind: { name: 'Second Wind', active: false, desc: 'Passive: once per floor, survive a fatal blow.' },
  beastbond: { name: 'Beastbond', active: false, desc: 'Passive: familiar buffs +50%, familiar is sturdier.' },
  keen_eye: { name: 'Keen Eye', active: false, desc: 'Passive: +12% critical strike chance.' },
  deep_well: { name: 'Deep Well', active: false, desc: 'Passive: +30 glow capacity, faster glow gain.' }
};

const PACKS = {
  wanderer: { name: 'Wanderer', desc: 'Pointed hood and a long, travel-worn cloak.' },
  knight: { name: 'Knightling', desc: 'A dented helm, plume, and a stitched tabard.' },
  mystic: { name: 'Mystic', desc: 'Wide-brimmed hat, flowing robe, a long scarf.' },
  ranger: { name: 'Ranger', desc: 'Feathered hood, short cape, quiver of reeds.' },
  pilgrim: { name: 'Pilgrim', desc: 'Broad straw hat and a woven poncho.' },
  tinker: { name: 'Tinker', desc: 'Goggled cap, patched coat, tool satchel.' },
  moth: { name: 'Mothkin', desc: 'Feathered antennae and a soft, fluffy mantle.' },
  royal: { name: 'Lost Royal', desc: 'A small crown and a fur-trimmed cape.' }
};
const CLOAK_COLORS = ['#3b5a6e', '#5e3b56', '#4d5f3a', '#6e4a32', '#2f3d66', '#6b2f36', '#3a3a44', '#78705a', '#2e5c55', '#55406e', '#8a5a2a', '#c8c0b0'];
const TRIM_COLORS = ['#d8b36a', '#c0c8d0', '#9fd8b0', '#e08a6a', '#b8a0e8', '#f0e6d0', '#6a8ab8', '#2a2a30'];
const EYE_COLORS = ['#fff2c0', '#a8f0ff', '#c8ffb0', '#ffb0c8', '#e0c8ff', '#ff9060'];
const LANTERN_STYLES = ['round', 'square', 'pierced', 'candle'];
const LIGHT_COLORS = ['#ffc870', '#8ff0e0', '#ff9fb8', '#fff4e0', '#c8a8ff'];

const FAMILIARS = { // bound ghosts: dark souls and the old masters of the dungeons
  moth: { name: 'Wraith Moth', color: '#b8c4d4', buff: '+25% light, +20% glow gain. Spits motes of grave-light.', lore: 'The soul of a lamplighter who flew too close to the Gloam.', starter: true },
  kit: { name: 'Gravefox', color: '#d8786a', buff: '+15% damage. Lunges at foes.', lore: 'A dungeon master\'s hound. It is still hunting for him.', starter: true },
  shell: { name: 'Tombshell', color: '#8fae96', buff: '+2 defense. Blocks stray projectiles.', lore: 'It carries its own gravestone. Nothing gets past it.', starter: true },
  frog: { name: 'Bog Revenant', color: '#6fb4a2', buff: 'Restores health over time.', lore: 'Drowned in the old mire. It croaks with someone else\'s voice.', starter: true },
  owl: { name: 'Deathwatch Owl', color: '#c8b894', buff: '+20% experience, +8% critical. Dives at foes.', lore: 'Once the master of the Weeping Well. It saw everything. It still does.' },
  sprout: { name: 'Mandrake Shade', color: '#a2c47a', buff: '+5 max health. Heals you after each room.', lore: 'The gardener of the Sunken Choir, rooted and screaming.' },
  wisp: { name: 'Drowned Wisp', color: '#86ccf2', buff: '+12% speed. Chills foes it touches.', lore: 'The archivist of Lantern Grove. Hair over its face. Do not ask.' },
  drake: { name: 'Ashen Wyrmling', color: '#ff7a50', buff: '+20% damage. Breathes fire.', lore: 'The forge-master\'s pet, all bone and ember now.' },
  raven: { name: 'Carrion Raven', color: '#8a8aa8', buff: '+12% critical chance. Dives at foes.', lore: 'It followed a funeral into the Hollow and never found the way out.' },
  hollow: { name: 'Hollow Lantern', color: '#ffb860', buff: '+30% light, +15 max glow. Spits embers.', lore: 'A lamplighter\'s lantern with nobody left inside. Something still keeps it lit.' },
  weaver: { name: 'Crypt Weaver', color: '#b0a0c8', buff: '+3 defense. Its bite webs and slows foes.', lore: 'It wrapped the old keepers in silk so they would never be cold again.' },
  cat: { name: 'Bell-less Cat', color: '#9aa4b0', buff: '+15% speed. Pounces on foes.', lore: 'Its collar bell rotted away. Now nobody hears it coming.' },
  lamprey: { name: 'Lamprey Shade', color: '#6aa8b8', buff: '+25% glow gain. Spits cold light.', lore: 'Drawn up from the drowned vaults, it drinks light the way others drink blood.' },
  hand: { name: 'Grasping Hand', color: '#c8b0a0', buff: '+12% damage, +5% critical. Claws at foes.', lore: 'All that was left of a dungeon master who would not let go.' },
  skull: { name: 'Whispering Skull', color: '#e0d4b8', buff: '+25% experience. Spits bone shards.', lore: 'It tells you secrets. Most of them are about you.' },
  jelly: { name: 'Mire Jelly', color: '#8ad08a', buff: '+8 max health. Spits bog-light.', lore: 'A bog spirit that swallowed a heart and kept it beating.' },
  vesper: { name: 'Belfry Wing', color: '#a07888', buff: '+10% speed, +6% damage. Swoops at foes.', lore: 'It roosted in the bell tower the night the Tolling Dead woke.' },
  cairn: { name: 'Cairn Warden', color: '#9a9488', buff: '+4 defense. Blocks stray projectiles.', lore: 'A pile of grave-stones that stood up to guard the last mourner.' },
  phoenix: { name: 'Pyre Phoenix', color: '#ffc060', buff: 'Rekindles you once if you fall. All buffs +10%.', lore: 'The last master of the Starless Stair, who burned rather than kneel.' }
};

const ARMOR = {
  coat: { name: "Traveller's Coat", def: 0, hp: 0, cost: 0, tier: 0 },
  padded: { name: 'Padded Jerkin', def: 1, hp: 0, cost: 40, tier: 0 },
  mossweave: { name: 'Mossweave Vest', def: 2, hp: 2, cost: 110, tier: 0 },
  tidescale: { name: 'Tidescale Hauberk', def: 3, hp: 3, cost: 260, tier: 1 },
  coral: { name: 'Coral Guard', def: 4, hp: 5, cost: 420, tier: 1 },
  amberbark: { name: 'Amberbark Mail', def: 5, hp: 7, cost: 650, tier: 2 },
  lanternward: { name: 'Lanternward Plate', def: 6, hp: 9, cost: 900, tier: 2 },
  cinderplate: { name: 'Cinderplate', def: 8, hp: 11, cost: 1400, tier: 3 },
  aegis: { name: 'Ashen Aegis', def: 9, hp: 15, cost: 1900, tier: 3 },
  gloamsteel: { name: 'Gloamsteel Raiment', def: 11, hp: 18, cost: 2600, tier: 4 },
  starwoven: { name: 'Starwoven Mantle', def: 13, hp: 24, cost: 3500, tier: 4 }
};
const TOOLS = {
  draught: { name: 'Healing Draught', cost: 25, max: 5, desc: 'Restores half your health.', consumable: true },
  flask: { name: 'Ember Flask', cost: 40, max: 5, desc: 'Throw a flask that bursts into flame.', consumable: true },
  pearl: { name: 'Smoke Pearl', cost: 35, max: 3, desc: 'Vanish in smoke: briefly untouchable.', consumable: true },
  treat: { name: 'Familiar Treat', cost: 30, max: 5, desc: 'Fully heals your familiar (cannot revive).', consumable: true },
  compass: { name: "Wayfinder's Compass", cost: 120, desc: 'Reveals dungeon floors and chests on the map.', tier: 0 },
  satchel: { name: 'Deep Satchel', cost: 260, desc: 'Carry 3 more of every consumable.', tier: 1 },
  whetstone: { name: 'Lantern Whetstone', cost: 180, desc: 'Staff tempering: +2 damage (one more each time the merchants restock).', repeat: true }
};
const XP_NEXT = lv => 16 + Math.floor(lv * lv * 7);

// difficulty: dmg = damage you take, ehp = enemy and boss health, haz = speed of chasing dark, saws and lever timers
const DIFFICULTIES = {
  baby: { name: 'Baby', dmg: 0.25, ehp: 0.5, haz: 0.75, desc: 'Hits barely scratch you, enemies fall fast and every trap moves slowly.' },
  noob: { name: 'Noob', dmg: 0.6, ehp: 0.75, haz: 0.88, desc: 'You take less damage, enemies are softer and traps give you more time.' },
  pro: { name: 'Pro', dmg: 1, ehp: 1, haz: 1, desc: 'The game as it was meant to be played.' },
  god: { name: 'God', dmg: 1.5, ehp: 1.35, haz: 1.06, desc: 'Hits hurt half again as much, enemies are tougher and saws and lever timers are quicker.' },
  impossible: { name: 'Impossible', dmg: 2.5, ehp: 1.8, haz: 1.12, desc: 'Every hit is brutal, enemies and bosses soak up blows, and saws and lever timers barely wait. Good luck.' }
};
const HEALS_PER_DUNGEON = 3; // focus heals allowed per trip into a dungeon
const inDungeon = () => !!(G.room && (G.room.kind === 'dungeon' || G.room.kind === 'boss'));
function healsLeft() { return inDungeon() ? Math.max(0, HEALS_PER_DUNGEON - ((G.save && G.save.healsUsed) || 0)) : Infinity; }
function shopTier() { return Math.min(4, Math.floor(((G.save && G.save.cleared) || []).filter(Boolean).length / 4)); } // better stock every 4 dungeons cleared
// ---------- dungeon rating: up to 3 stars from kills against falls ----------
const _enemyCount = {};
function dungeonEnemyCount(i) { if (_enemyCount[i]) return _enemyCount[i]; let n = 0; for (let f = 0; f < DUNGEONS[i].floors; f++) n += getRoom('d' + i + 'f' + f).ents.filter(e => e.type === 'enemy').length; return (_enemyCount[i] = Math.max(4, n)); }
function runScore(run) { return run.kills - 5 * run.falls; } // every fall costs five kills
function starGoals(i) { const t = dungeonEnemyCount(i); return [Math.ceil(t * 0.4), Math.ceil(t * 0.75)]; }
function runStars(i, run) { const [two, three] = starGoals(i), s = runScore(run); return 1 + (s >= two ? 1 : 0) + (s >= three ? 1 : 0); } // beating the boss is the first star
function starText(n) { return '\u2605'.repeat(n) + '\u2606'.repeat(3 - n); }
function partySize() { return Math.max(1, (G.players || []).length); }
function DIFF() { const D = DIFFICULTIES[(G.save && G.save.difficulty) || 'pro'] || DIFFICULTIES.pro, n = partySize(); if (n <= 1) return D;
  return Object.assign({}, D, { ehp: D.ehp * (1 + 0.45 * (n - 1)), dmg: D.dmg * (1 + 0.1 * (n - 1)), party: n }); } // more players: tougher enemies and bosses
const PCOL = ['#ffe8a0', '#a8e0ff', '#b8f0a0', '#ffb8dc']; // each player's colour
// money is shared out: every local player gets an even part, leftovers go round in turn
function giveGlimmer(v) { const cs = G.players.filter(p => !p.remote).map(p => p.char); if (!cs.length) { G.save.glimmer += v; return; }
  const each = Math.floor(v / cs.length); let rest = v - each * cs.length; G.save.splitTurn = G.save.splitTurn || 0;
  cs.forEach(c => c.glimmer = (c.glimmer || 0) + each); while (rest-- > 0) { const c = cs[G.save.splitTurn++ % cs.length]; c.glimmer = (c.glimmer || 0) + 1; } }
function newSave(slot) {
  return {
    v: 2, slot, created: false, difficulty: 'pro', healsUsed: 0, name: 'Wanderer', cls: 'wayfarer', look: { pack: 'wanderer', cloak: 0, trim: 0, eye: 0, lantern: 0, light: 0 },
    level: 1, xp: 0, statPts: 0, stats: { vig: 3, mig: 3, gra: 3, spi: 3, for: 3 }, skills: [], equipped: [null, null],
    hp: 15, glow: 0, glimmer: 0, temper: 0, abilities: { walljump: true, dash: true, dbljump: true }, inv: { draught: 2 }, toolSel: 'draught', perm: {},
    armor: 'coat', ownedArmor: ['coat'], familiars: [], activeFam: null, famDead: {}, famHp: {},
    cleared: [], stars: [], flags: {}, visited: {}, villagesFound: [0], whetVillage: {},
    checkpoint: { room: 'creation', at: 'start' }, room: 'creation', playtime: 0, deaths: 0
  };
}
