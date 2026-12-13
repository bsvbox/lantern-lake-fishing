// Lantern Lake — game logic. A day lasts about three minutes of daylight;
// every cast costs one bait. Charge, cast, wait for the dip, strike, then
// play the tension: reel while it is safe, give line when the fish runs.
import { SPECIES, rollFish } from './fish.js';
import { draw, W, H, WATER_Y, ANGLER } from './render.js';
import { ensureAudio, sfx } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(location.search);
const SHOT = params.get('shot');
let seed = Number(params.get('seed') || 0) || (Math.random() * 1e9) | 0;
function rand() {
  seed |= 0; seed = (seed + 0x6D2B79F5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
const DAY_SECONDS = 180;

const G = {
  state: 'title', stateAge: 0, time: 0,
  day: 1, dayProgress: 0.12, coins: 40, bait: 12, rod: 0, lure: 0, spot: 0,
  power: 0, charging: false, holding: false,
  bobber: { active: false, x: 0, y: 0, vx: 0, vy: 0 },
  biteTimer: 0, biteWindow: 0, nibbleAt: 0,
  hooked: null, tension: 0, stamina: 1, distance: 0, fishPos: { x: 800, y: 540, dir: -1 },
  runTimer: 0, running: false,
  log: [], dayCatch: [], lastCatch: null, bestWeight: 0, escapeMsg: '',
  shopOpen: false, shopRects: [{}, {}, {}],
  particles: [], floaters: [],
  clouds: [], trees: [], birds: [], rocks: [], weeds: [], pads: [], reeds: [], bubbles: [], ambient: [],
};

function scatter() {
  G.clouds = Array.from({ length: 7 }, () => ({ x: rand() * W, y: 36 + rand() * 130, s: 0.7 + rand() * 0.9, speed: 4 + rand() * 7 }));
  G.trees = Array.from({ length: 46 }, () => ({ x: rand() * W, y: 378 + rand() * 26, s: 0.8 + rand() * 1.15 }));
  G.birds = Array.from({ length: 5 }, () => ({ x: rand() * W, y: 70 + rand() * 110, speed: 16 + rand() * 14 }));
  G.rocks = Array.from({ length: 9 }, () => ({ x: 360 + rand() * 880, y: H - 30 - rand() * 12, s: 18 + rand() * 42 }));
  G.weeds = Array.from({ length: 16 }, () => ({ x: 370 + rand() * 870, h: 44 + rand() * 78 }));
  G.pads = Array.from({ length: 7 }, () => ({ x: 1010 + rand() * 240, s: 20 + rand() * 22, flower: rand() < 0.4 }));
  G.reeds = Array.from({ length: 12 }, () => ({ x: 1150 + rand() * 120, h: 74 + rand() * 66 }));
  G.bubbles = Array.from({ length: 22 }, () => ({ x: 380 + rand() * 860, r: 1.6 + rand() * 3.4, speed: 16 + rand() * 26, off: rand() * 220 }));
  G.ambient = SPECIES.map((sp, i) => ({
    sp,
    x: 520 + rand() * 620,
    y: WATER_Y + 52 + sp.spot * 62 + rand() * 44,
    len: 52 + rand() * 58,
    range: 90 + rand() * 170,
    speed: 0.05 + rand() * 0.07,
    phase: i * 1.7 + rand() * 3,
  }));
}
scatter();

function setState(s) { G.state = s; G.stateAge = 0; }
function splash(x, y, n, color = '#dff4ff', spread = 130) {
  for (let i = 0; i < n; i++) {
    const a = -Math.PI / 2 + (rand() - 0.5) * 1.7;
    const v = 60 + rand() * spread;
    G.particles.push({
      x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v,
      r: 1.6 + rand() * 3.2, age: 0, life: 0.55 + rand() * 0.5, color,
    });
  }
}
function floater(str, x, y, color = '#ffd98a', size = 24) {
  G.floaters.push({ str, x, y, color, size, age: 0, life: 1.5 });
}

function startDay() {
  G.dayProgress = 0.04;
  G.dayCatch = [];
  G.bobber.active = false;
  G.hooked = null;
  if (G.bait <= 0) G.bait = 8; // the dock keeper spots you a fresh bucket
  setState('idle');
}

function beginCharge() {
  if (G.bait <= 0) { floater('Out of bait — open the shop (B)', W / 2, 300, '#ffb59d', 24); sfx.denied(); return; }
  G.power = 0;
  G.charging = true;
  setState('charge');
}
function releaseCast() {
  G.charging = false;
  G.bait -= 1;
  const dist = 300 + G.power * 560 + G.rod * 26;
  const spotBias = [0, 60, 130][G.spot];
  G.bobber = {
    active: true,
    x: ANGLER.x + 150, y: ANGLER.y - 190,
    tx: Math.min(1210, ANGLER.x + dist + spotBias),
    t: 0, dur: 0.72 + G.power * 0.35,
    sx: ANGLER.x + 150, sy: ANGLER.y - 190,
  };
  sfx.cast();
  setState('cast');
}
function landBobber() {
  G.bobber.x = G.bobber.tx;
  G.bobber.y = WATER_Y;
  splash(G.bobber.x, WATER_Y, 26);
  sfx.splash();
  G.biteTimer = (2.2 + rand() * 4.6) * (1 - G.lure * 0.13);
  G.nibbleAt = G.biteTimer * (0.35 + rand() * 0.3);
  setState('wait');
}
function strike() {
  G.hooked = rollFish(G.spot, G.lure, rand);
  G.stamina = 1;
  G.tension = 0.34;
  G.distance = 9 + G.power * 9 + G.spot * 2.5;
  G.running = false;
  G.runTimer = 1.1 + rand() * 1.4;
  G.fishPos = { x: G.bobber.x, y: WATER_Y + 96 + G.spot * 46, dir: -1 };
  splash(G.bobber.x, WATER_Y, 40, '#ffffff', 190);
  sfx.splash(true);
  floater('Hooked!', G.bobber.x, WATER_Y - 84, '#ffd94d', 30);
  setState('fight');
}
function escape(msg) {
  G.escapeMsg = msg;
  G.hooked = null;
  G.bobber.active = false;
  setState('escaped');
}
function landCatch() {
  const c = G.hooked;
  c.record = c.weight > G.bestWeight;
  if (c.record) G.bestWeight = c.weight;
  G.coins += c.value;
  G.log.push(c);
  G.dayCatch.push(c);
  G.lastCatch = c;
  G.hooked = null;
  G.bobber.active = false;
  splash(ANGLER.x + 120, WATER_Y, 46, '#ffe9b0', 210);
  sfx.splash(true);
  sfx.catchJingle(c.species.rarity === 'rare' || c.species.rarity === 'legendary');
  setTimeout(() => sfx.coin(), 260);
  setState('caught');
}

function buy(i) {
  const prices = [30, 160 * (1 + G.rod), 140 * (1 + G.lure)];
  if (i === 1 && G.rod >= 3) return;
  if (i === 2 && G.lure >= 3) return;
  if (G.coins < prices[i]) { sfx.denied(); floater('Not enough coins', W / 2, 150, '#ffb59d', 22); return; }
  G.coins -= prices[i];
  if (i === 0) G.bait += 5;
  if (i === 1) G.rod += 1;
  if (i === 2) G.lure += 1;
  sfx.buy();
}

function press() {
  ensureAudio();
  if (G.shopOpen) return;
  if (G.state === 'title') { startDay(); return; }
  if (G.state === 'dayend') { G.day += 1; startDay(); return; }
  if (G.state === 'idle') beginCharge();
  else if (G.state === 'bite') strike();
  else if (G.state === 'caught' || G.state === 'escaped') setState(G.dayProgress >= 1 ? 'dayend' : 'idle');
}
function release() {
  if (G.state === 'charge' && G.charging) releaseCast();
}

addEventListener('keydown', (e) => {
  if (e.repeat) return;
  const k = e.key.toLowerCase();
  if (k === ' ' || k === 'enter') {
    e.preventDefault();
    G.holding = true;
    press();
  } else if (k === 'b' || k === 'l') {
    ensureAudio();
    if (G.state !== 'title' && G.state !== 'fight') G.shopOpen = !G.shopOpen;
  } else if (k === 'escape') G.shopOpen = false;
  else if (['1', '2', '3'].includes(k)) {
    const i = Number(k) - 1;
    if (G.shopOpen) buy(i);
    else if (G.state === 'idle' || G.state === 'title') { G.spot = i; sfx.plip(); }
  } else if (k === 'r' && G.state === 'wait') {
    G.bobber.active = false;
    floater('Reeled in — bait kept', W / 2, 300, '#cfe3ee', 21);
    G.bait += 1;
    setState('idle');
  }
});
addEventListener('keyup', (e) => {
  if (e.key === ' ' || e.key === 'Enter') { G.holding = false; release(); }
});
function canvasPos(e) {
  const r = canvas.getBoundingClientRect();
  return { x: (e.clientX - r.left) * (W / r.width), y: (e.clientY - r.top) * (H / r.height) };
}
canvas.addEventListener('pointerdown', (e) => {
  ensureAudio();
  const p = canvasPos(e);
  if (G.shopOpen) {
    G.shopRects.forEach((r, i) => {
      if (p.x >= r.x && p.x <= r.x + r.w && p.y >= r.y && p.y <= r.y + r.h) buy(i);
    });
    return;
  }
  // Spot tabs are clickable when idle
  if (G.state === 'idle' && p.y > H - 56) {
    const tabW = 196;
    for (let i = 0; i < 3; i++) {
      const x = W / 2 - tabW * 1.5 - 12 + i * (tabW + 12);
      if (p.x >= x && p.x <= x + tabW) { G.spot = i; sfx.plip(); return; }
    }
  }
  G.holding = true;
  press();
});
addEventListener('pointerup', () => { G.holding = false; release(); });

function update(dt) {
  G.time += dt;
  G.stateAge += dt;
  for (const p of G.particles) {
    p.age += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 520 * dt;
  }
  G.particles = G.particles.filter((p) => p.age < p.life);
  for (const f of G.floaters) f.age += dt;
  G.floaters = G.floaters.filter((f) => f.age < f.life);
  if (rand() < dt * 0.05) sfx.bird();

  const fishing = !['title', 'dayend'].includes(G.state) && !G.shopOpen;
  if (fishing && !SHOT) {
    G.dayProgress += dt / DAY_SECONDS;
    if (G.dayProgress >= 1 && ['idle', 'caught', 'escaped'].includes(G.state)) {
      G.dayProgress = 1;
      setState('dayend');
    }
  }

  if (G.state === 'charge') {
    G.power = Math.min(1, G.power + dt * 0.85);
    if (G.power >= 1 && G.stateAge > 1.6) releaseCast(); // held too long: it flies anyway
  } else if (G.state === 'cast') {
    const b = G.bobber;
    b.t += dt / b.dur;
    const t = Math.min(1, b.t);
    b.x = b.sx + (b.tx - b.sx) * t;
    b.y = b.sy + (WATER_Y - b.sy) * t - Math.sin(t * Math.PI) * (120 + G.power * 90);
    if (t >= 1) landBobber();
  } else if (G.state === 'wait') {
    G.biteTimer -= dt;
    if (G.nibbleAt > 0 && G.biteTimer <= G.nibbleAt) {
      G.nibbleAt = -1;
      splash(G.bobber.x, WATER_Y, 7, '#dff4ff', 60);
      sfx.plip();
      floater('…nibble', G.bobber.x, WATER_Y - 56, '#cfe3ee', 18);
    }
    if (G.biteTimer <= 0) {
      G.biteWindow = 0.85 - G.spot * 0.08;
      sfx.bite();
      splash(G.bobber.x, WATER_Y, 16, '#ffffff', 110);
      setState('bite');
    }
  } else if (G.state === 'bite') {
    G.biteWindow -= dt;
    if (G.biteWindow <= 0) {
      floater('It slipped away…', G.bobber.x, WATER_Y - 70, '#ffb59d', 23);
      G.bobber.active = false;
      setState('idle');
    }
  } else if (G.state === 'fight' && G.hooked) {
    const fish = G.hooked;
    G.runTimer -= dt;
    if (G.runTimer <= 0) {
      G.running = !G.running;
      G.runTimer = G.running ? 0.7 + rand() * 0.9 : 0.9 + rand() * 1.3;
      if (G.running) splash(G.fishPos.x, WATER_Y, 12, '#dff4ff', 90);
    }
    const rodCalm = 1 - G.rod * 0.16;
    if (G.holding) {
      G.tension += dt * (G.running ? 0.62 : 0.30) * fish.species.pull * rodCalm;
      G.distance -= dt * (2.5 + G.rod * 0.55) * (G.running ? 0.25 : 1);
      G.stamina -= dt * 0.085 / fish.species.fight * (G.tension > 0.45 ? 1.7 : 1);
      if (rand() < dt * 22) sfx.reel();
      if (G.tension > 0.8 && rand() < dt * 6) sfx.strain();
    } else {
      G.tension -= dt * 0.55;
      G.distance += dt * (G.running ? 2.6 * fish.species.pull : 0.55);
      G.stamina -= dt * 0.012;
    }
    G.tension = Math.max(0.04, G.tension);
    // The fish surges around its depth, closer as distance shrinks.
    const targetX = ANGLER.x + 130 + G.distance * 44;
    G.fishPos.x += (targetX - G.fishPos.x) * Math.min(1, dt * 2.4) + Math.sin(G.time * 3.1) * dt * (G.running ? 130 : 42);
    G.fishPos.y += ((WATER_Y + 92 + G.spot * 48 + Math.sin(G.time * 1.7) * 26) - G.fishPos.y) * Math.min(1, dt * 2);
    G.fishPos.dir = G.running ? 1 : -1;
    if (rand() < dt * (G.running ? 9 : 3)) {
      G.particles.push({
        x: G.fishPos.x + (rand() - 0.5) * 70, y: G.fishPos.y - 16,
        vx: (rand() - 0.5) * 26, vy: -46 - rand() * 40,
        r: 1.8 + rand() * 2.6, age: 0, life: 0.8, color: 'rgba(220,245,255,.9)',
      });
    }
    if (G.tension >= 1) {
      sfx.snap();
      escape('The line snapped!');
    } else if (G.distance > 26) {
      escape('It ran to deep water and shook free…');
    } else if (G.distance <= 0.4 || G.stamina <= 0) {
      landCatch();
    }
  }
}

// Deterministic scenes for the entry screenshots: real game states, posed.
function poseShot() {
  G.coins = 486; G.bait = 9; G.rod = 1; G.lure = 1; G.day = 3; G.bestWeight = 6.4;
  const mk = (name, weight) => {
    const species = SPECIES.find((s) => s.name === name);
    return { species, weight, value: Math.round(weight * species.perKg) };
  };
  G.log = [mk('Sunperch', 0.8), mk('Mirror Carp', 3.9), mk('Violet Bream', 2.2), mk('Ember Trout', 1.7), mk('Mooncatfish', 6.4), mk('Copper Dace', 1.1)];
  G.dayCatch = G.log.slice(2);
  if (SHOT === 'cast') {
    G.dayProgress = 0.3; G.spot = 1;
    setState('cast');
    G.power = 0.78;
    G.bobber = { active: true, x: 760, y: 238, tx: 980, t: 0.55, dur: 1, sx: 378, sy: 238 };
  } else if (SHOT === 'fight') {
    G.dayProgress = 0.62; G.spot = 2;
    G.hooked = mk('Old Lanternfish', 7.8);
    G.tension = 0.71; G.stamina = 0.46; G.distance = 6.2;
    G.fishPos = { x: 838, y: 566, dir: 1 };
    G.bobber.active = false;
    setState('fight');
  } else if (SHOT === 'catch') {
    G.dayProgress = 0.8; G.spot = 2;
    G.lastCatch = { ...mk('Glass Koi', 3.6), record: false };
    G.log.push(G.lastCatch); G.dayCatch.push(G.lastCatch);
    setState('caught');
    G.stateAge = 1;
  } else if (SHOT === 'shop') {
    G.dayProgress = 0.45; G.spot = 1;
    setState('idle');
    G.shopOpen = true;
  } else if (SHOT === 'title') {
    G.dayProgress = 0.55;
    setState('title');
  }
}
if (SHOT) poseShot();

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (!SHOT) update(dt);
  else {
    G.time += dt;
    G.stateAge += dt;
    if (SHOT === 'fight') G.fishPos.x = 838 + Math.sin(G.time * 2.2) * 16;
  }
  draw(ctx, G, G.time);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
