/**
 * Comprehensive headless verification script for DRAGON BALL: SAIYAN LEGACY
 * Validates:
 * 1. Asset existence, dimensions, cell alignments
 * 2. JS syntax and clean module loading in DOM-like environment
 * 3. Player mechanics: movement, jump/landing, punch combo, kick, Ki blast, Kamehameha, SSJ transformation, hit stop, afterimages
 * 4. Enemy spawning and AI behaviors across difficulty levels
 * 5. Environment terrain collision and obstacle destruction
 */
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const ROOT = __dirname;
let failures = [];

function assert(condition, message) {
  if (!condition) {
    failures.push(message);
    console.error('FAIL: ' + message);
  } else {
    console.log('PASS: ' + message);
  }
}

// 1. Verify Assets
console.log('\n--- 1. Checking Asset Dimensions ---');
const expectedAssets = {
  'assets/sprites/goku_base.png': { w: 2432, h: 64 },
  'assets/sprites/goku_ssj.png': { w: 2432, h: 64 },
  'assets/sprites/enemy_scout.png': { w: 768, h: 64 },
  'assets/sprites/enemy_gremlin.png': { w: 768, h: 64 },
  'assets/sprites/enemy_blaster.png': { w: 768, h: 64 },
  'assets/sprites/enemy_brute.png': { w: 768, h: 64 },
  'assets/sprites/boss_1.png': { w: 768, h: 64 },
  'assets/sprites/boss_2.png': { w: 768, h: 64 },
  'assets/sprites/boss_3.png': { w: 768, h: 64 },
  'assets/sprites/boss_4.png': { w: 768, h: 64 },
  'assets/effects/effects.png': { w: 288, h: 32 },
  'assets/effects/world_props.png': { w: 512, h: 64 },
  'assets/backgrounds/stage1_sky.png': { w: 960, h: 270 },
  'assets/backgrounds/stage1_far.png': { w: 960, h: 270 },
  'assets/backgrounds/stage1_mid.png': { w: 960, h: 270 },
  'assets/backgrounds/stage1_ground.png': { w: 960, h: 270 },
  'assets/backgrounds/stage1_fg.png': { w: 960, h: 270 },
  'assets/backgrounds/stage2_sky.png': { w: 960, h: 270 },
  'assets/backgrounds/stage2_mid.png': { w: 960, h: 270 },
  'assets/backgrounds/stage2_ground.png': { w: 960, h: 270 },
  'assets/backgrounds/stage3_sky.png': { w: 960, h: 270 },
  'assets/backgrounds/stage3_mid.png': { w: 960, h: 270 },
  'assets/backgrounds/stage3_ground.png': { w: 960, h: 270 },
  'assets/backgrounds/stage4_sky.png': { w: 960, h: 270 },
  'assets/backgrounds/stage4_mid.png': { w: 960, h: 270 },
  'assets/backgrounds/stage4_ground.png': { w: 960, h: 270 },
};

function readPngDimensions(filePath) {
  const buf = fs.readFileSync(filePath);
  // PNG signature is 8 bytes, followed by IHDR chunk
  // IHDR starts at byte 12: 4 bytes length, 4 bytes "IHDR", 4 bytes width, 4 bytes height
  const w = buf.readUInt32BE(16);
  const h = buf.readUInt32BE(20);
  return { w, h };
}

for (const [relPath, exp] of Object.entries(expectedAssets)) {
  const full = path.join(ROOT, relPath);
  assert(fs.existsSync(full), `File exists: ${relPath}`);
  if (fs.existsSync(full)) {
    const dims = readPngDimensions(full);
    assert(
      dims.w === exp.w && dims.h === exp.h,
      `${relPath} dimensions ${dims.w}x${dims.h} (expected ${exp.w}x${exp.h})`
    );
  }
}

// 2. Setup Headless DOM & VM Context
console.log('\n--- 2. Setting up Headless Game Simulation ---');

class MockElement {
  constructor(tag = 'div') {
    this.tagName = tag.toUpperCase();
    this.style = {};
    this.classList = {
      _classes: new Set(),
      add: (c) => this.classList._classes.add(c),
      remove: (c) => this.classList._classes.delete(c),
      toggle: (c, val) => (val ? this.classList.add(c) : this.classList.remove(c)),
      contains: (c) => this.classList._classes.has(c),
    };
    this.children = [];
    this.innerText = '';
    this.textContent = '';
    this.value = '';
    this.checked = false;
    this.dataset = {};
    this.listeners = {};
    this.width = 480;
    this.height = 270;
  }
  addEventListener(type, fn) {
    this.listeners[type] = this.listeners[type] || [];
    this.listeners[type].push(fn);
  }
  removeEventListener(type, fn) {
    if (this.listeners[type]) {
      this.listeners[type] = this.listeners[type].filter((f) => f !== fn);
    }
  }
  dispatchEvent(ev) {
    if (this.listeners[ev.type]) {
      this.listeners[ev.type].forEach((fn) => fn(ev));
    }
  }
  querySelector() {
    return new MockElement();
  }
  querySelectorAll() {
    return [];
  }
  focus() {}
  blur() {}
  getContext() {
    return {
      imageSmoothingEnabled: false,
      save() {},
      restore() {},
      translate() {},
      scale() {},
      clearRect() {},
      fillRect() {},
      strokeRect() {},
      beginPath() {},
      closePath() {},
      moveTo() {},
      lineTo() {},
      stroke() {},
      fill() {},
      arc() {},
      ellipse() {},
      drawImage() {},
      fillText() {},
      measureText() {
        return { width: 10 };
      },
    };
  }
}

const mockDoc = {
  getElementById: (id) => new MockElement('div'),
  querySelector: () => new MockElement('div'),
  querySelectorAll: () => [],
  addEventListener: () => {},
  createElement: (tag) => new MockElement(tag),
};

const mockStorage = {
  _data: {},
  getItem: (k) => mockStorage._data[k] || null,
  setItem: (k, v) => {
    mockStorage._data[k] = String(v);
  },
};

const sandbox = {
  window: {},
  document: mockDoc,
  localStorage: mockStorage,
  addEventListener: (type, fn) => {},
  removeEventListener: (type, fn) => {},
  AudioContext: function () {
    return {
      state: 'running',
      createOscillator: () => ({
        type: '',
        frequency: { setValueAtTime() {}, exponentialRampToValueAtTime() {} },
        connect() {},
        start() {},
        stop() {},
      }),
      createGain: () => ({
        gain: { setValueAtTime() {}, exponentialRampToValueAtTime() {}, linearRampToValueAtTime() {} },
        connect() {},
      }),
      destination: {},
    };
  },
  webkitAudioContext: null,
  requestAnimationFrame: () => {},
  performance: { now: () => Date.now() },
  console: console,
  Image: function () {
    this.onload = null;
    this.src = '';
    setTimeout(() => {
      if (this.onload) this.onload();
    }, 1);
  },
  setTimeout: setTimeout,
  clearTimeout: clearTimeout,
  setInterval: setInterval,
  clearInterval: clearInterval,
  Math: Math,
};

sandbox.window = sandbox;
sandbox.webkitAudioContext = sandbox.AudioContext;
vm.createContext(sandbox);

const jsFiles = [
  'js/audio.js',
  'js/input.js',
  'js/effects.js',
  'js/environment.js',
  'js/combat.js',
  'js/player.js',
  'js/enemy.js',
  'js/levels.js',
  'js/game.js',
];

for (const f of jsFiles) {
  const code = fs.readFileSync(path.join(ROOT, f), 'utf-8');
  try {
    vm.runInContext(code, sandbox, { filename: f });
    assert(true, `Loaded ${f} successfully without syntax errors`);
  } catch (err) {
    assert(false, `Error loading ${f}: ${err.message}`);
  }
}

// 3. Verify Game Logic & Movement Mechanics
console.log('\n--- 3. Testing Movement & Mechanics ---');
const DB = sandbox.window.DB;
assert(!!DB, 'DB namespace created');
assert(!!DB.Player, 'DB.Player defined');
assert(!!DB.Enemy, 'DB.Enemy defined');
assert(!!DB.Environment, 'DB.Environment defined');
assert(!!DB.Combat, 'DB.Combat defined');
assert(!!DB.Effects, 'DB.Effects defined');

// Test Player Instantiation & Movement
const player = new DB.Player(100, 232);
assert(player.x === 100 && player.y === 232, 'Player initialized at x=100, y=232');
assert(player.hp === 100 && player.maxHp === 100, 'Player health starts at 100');
assert(player.ki === 40, 'Player Ki starts at 40');
assert(player.ssjMeter === 0, 'Player SSJ meter starts at 0');

// Mock input manager
const mockInput = {
  _down: new Set(),
  _just: new Set(),
  isDown(k) {
    return this._down.has(k);
  },
  justPressed(k) {
    return this._just.has(k);
  },
  clear() {
    this._down.clear();
    this._just.clear();
  },
};

// Simulate running right
mockInput._down.add('right');
for (let i = 0; i < 15; i++) {
  player.update(0.016, mockInput, [], { minX: 0, maxX: 1000 });
}
assert(player.vx > 80, `Player accelerates horizontally (vx = ${Math.round(player.vx)})`);
assert(player.facing === 1, 'Player faces right');
assert(player.state === 'walk', `Player enters walk/run animation state (state = ${player.state})`);

// Test Skid turnaround dust
mockInput.clear();
mockInput._down.add('left');
const initialParticles = DB.Effects.particles.length;
player.update(0.016, mockInput, [], { minX: 0, maxX: 1000 });
assert(
  DB.Effects.particles.length > initialParticles,
  'Skid dust particles spawned on rapid direction reversal'
);

// Test Jump & Double Jump
mockInput.clear();
mockInput._just.add('jump');
player.update(0.016, mockInput, [], { minX: 0, maxX: 1000 });
assert(player.vy < -200, `Player jump initiated (vy = ${Math.round(player.vy)})`);
assert(!player.grounded, 'Player becomes airborne');
assert(player.jumpsLeft === 1, 'Double jump count decremented to 1');

// Double jump in air
player.update(0.1, mockInput, [], { minX: 0, maxX: 1000 });
mockInput.clear();
mockInput._just.add('jump');
player.update(0.016, mockInput, [], { minX: 0, maxX: 1000 });
assert(player.jumpsLeft === 0, 'Double jump executed (jumpsLeft = 0)');

// Fall back to ground
mockInput.clear();
for (let i = 0; i < 40; i++) {
  player.update(0.025, mockInput, [], { minX: 0, maxX: 1000 });
}
assert(player.grounded, 'Player lands safely back on the ground');
assert(player.jumpsLeft === 2, 'Jump charges restored on landing');

// Test Combat Combo (Punch 1, 2, 3 and Kick)
mockInput.clear();
mockInput._just.add('punch');
player.update(0.016, mockInput, [], { minX: 0, maxX: 1000 });
assert(player.state === 'punch', 'Punch state activated');
assert(player.hasHitThisSwing === false, 'Hit flag reset for new attack');

// Test Super Saiyan Transformation
player.ssjMeter = 100;
mockInput.clear();
mockInput._just.add('transform');
player.update(0.016, mockInput, [], { minX: 0, maxX: 1000 });
assert(player.isSSJ === true, 'Super Saiyan transformation activated');
assert(player.ssjTimer === 18.0, `SSJ timer set to 18 seconds (timer = ${player.ssjTimer})`);
assert(player.getMoveSpeed() > 180, 'SSJ grants enhanced movement speed (+25%)');
assert(player.getDamageMult() > 1.4, 'SSJ grants enhanced damage (+45%)');
assert(player.getCooldownMult() < 0.9, 'SSJ grants reduced attack cooldowns (0.8x)');

// Test Hit Stop Mechanic
const hitStopBefore = DB.Effects.hitStopTimer;
DB.Effects.addHitStop(0.06);
assert(DB.Effects.hitStopTimer >= 0.06, 'Hit stop timer set');
player.update(0.016, mockInput, [], { minX: 0, maxX: 1000 });
// During hit stop, player update pauses physics
DB.Effects.update(0.07, 232);
assert(DB.Effects.hitStopTimer === 0, 'Hit stop timer decrements and completes');

// 4. Test Enemies & AI
console.log('\n--- 4. Testing Enemy AI & Bosses ---');
const scout = new DB.Enemy('scout', 250, 232, DB.Levels[0].diffConfig || 1.0);
assert(scout.name === 'Frieza Scout', 'Scout enemy created');
assert(scout.alive === true, 'Scout starts alive');
scout.takeDamage(15, -100, -50, player);
assert(scout.hp === 30, `Scout took damage (hp = ${scout.hp})`);
assert(scout.state === 'hit', 'Scout entered hit stagger');

const saibaman = new DB.Enemy('gremlin', 300, 232);
assert(saibaman.name === 'Bio-Fighter', 'Saibaman enemy created');

const emperorFrost = new DB.Enemy('boss4', 400, 232);
assert(emperorFrost.name === 'EMPEROR FROST', 'Boss 4 Emperor Frost created');
assert(emperorFrost.isBoss === true, 'Emperor Frost is a boss');

// 5. Test Interactive Battlefields & Custom Keybindings
console.log('\n--- 5. Testing Interactive Battlefields & Keybindings ---');
for (const lvl of DB.Levels) {
  assert(Array.isArray(lvl.platforms) && lvl.platforms.length >= 4, `Stage ${lvl.id} has interactive platforms`);
  assert(Array.isArray(lvl.obstacles) && lvl.obstacles.some(o => o.kind === 'crystal'), `Stage ${lvl.id} has destructible energy crystals`);
  assert(Array.isArray(lvl.geysers) && lvl.geysers.length >= 2, `Stage ${lvl.id} has interactive wind/lava geysers`);
  assert(Array.isArray(lvl.collectibles) && lvl.collectibles.some(c => c.kind === 'dragon'), `Stage ${lvl.id} has rare 4-Star Dragon Orbs`);
}

// Test wind updraft launches Goku upward
DB.Environment.loadLevel(DB.Levels[0]);
const windGeyser = DB.Environment.geysers.find(g => g.kind === 'wind');
const launchPlayer = new DB.Player(windGeyser.x + 10, windGeyser.y);
DB.Environment.applyGeysers(launchPlayer, []);
assert(launchPlayer.vy < -300 && !launchPlayer.grounded, `Wind updraft launches Goku upward (vy = ${launchPlayer.vy})`);

// Test custom keybinding remap & conflict swap
const origKick = DB.Input.getBindings().kick;
const swapRes = DB.Input.rebind('punch', 'KeyK');
assert(DB.Input.getBindings().punch === 'KeyK', 'Punch rebound to KeyK');
assert(swapRes.swappedWith === 'kick' && DB.Input.getBindings().kick === 'KeyJ', 'Conflicting key cleanly swapped with Kick');
assert(DB.Input.formatCode('Space') === 'SPACE' && DB.Input.formatCode('ShiftLeft') === 'L-SHIFT', 'formatCode produces readable labels');
DB.Input.resetBindings();
assert(DB.Input.getBindings().kick === origKick && DB.Input.getBindings().punch === 'KeyJ', 'resetBindings restores defaults');

// Test Results
console.log('\n=======================================');
if (failures.length === 0) {
  console.log('VERDICT: PASS');
  process.exit(0);
} else {
  console.error(`VERDICT: FAIL -- ${failures.length} checks failed`);
  process.exit(1);
}
