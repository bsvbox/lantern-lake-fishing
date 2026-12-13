// All drawing for Lantern Lake: a side-view lake at the edge of a pine shore.
// Sky, water and light follow the day clock; the hooked fish is drawn in full
// colour under the surface so the fight is always visible.
import { SPOTS, RARITY_COLOR } from './fish.js';

export const W = 1280;
export const H = 720;
export const WATER_Y = 428;
export const ANGLER = { x: 228, y: WATER_Y - 6 };

function lerp(a, b, t) { return a + (b - a) * t; }
function mix(c1, c2, t) {
  const p = (c) => c.startsWith('#')
    ? [parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16)]
    : c.match(/\d+/g).slice(0, 3).map(Number);
  const a = p(c1), b = p(c2);
  return `rgb(${a.map((v, i) => Math.round(lerp(v, b[i], t))).join(',')})`;
}
// Day palette stops: dawn, noon, golden hour, dusk.
const SKY = [
  { p: 0.0, top: '#7fb2d9', mid: '#cfe3ee', low: '#f7d9a8', water: '#2e7d8c', deep: '#14425e' },
  { p: 0.35, top: '#4f9fd8', mid: '#a8d4ef', low: '#eaf6fb', water: '#2a8aa5', deep: '#154a6b' },
  { p: 0.75, top: '#5d7fc0', mid: '#e8a56b', low: '#ffd9a0', water: '#2b6f8e', deep: '#123a5c' },
  { p: 1.0, top: '#26355e', mid: '#7a5a8c', low: '#e88a5a', water: '#1d4f73', deep: '#0d2a47' },
];
function palette(p) {
  for (let i = 1; i < SKY.length; i++) {
    if (p <= SKY[i].p) {
      const t = (p - SKY[i - 1].p) / (SKY[i].p - SKY[i - 1].p);
      const o = {};
      for (const k of ['top', 'mid', 'low', 'water', 'deep']) o[k] = mix(SKY[i - 1][k], SKY[i][k], t);
      return o;
    }
  }
  return SKY[SKY.length - 1];
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
function panel(ctx, x, y, w, h, alpha = 0.88) {
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,.35)';
  ctx.shadowBlur = 18;
  ctx.shadowOffsetY = 6;
  roundRect(ctx, x, y, w, h, 16);
  ctx.fillStyle = `rgba(16,38,52,${alpha})`;
  ctx.fill();
  ctx.shadowColor = 'transparent';
  ctx.strokeStyle = 'rgba(255,214,150,.45)';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.restore();
}
function text(ctx, str, x, y, size, color = '#f4ead2', align = 'left', weight = 600) {
  ctx.font = `${weight} ${size}px "Segoe UI", system-ui, sans-serif`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillStyle = color;
  ctx.fillText(str, x, y);
}

// One fish, drawn from the side. len in px, dir +1 faces right.
export function drawFish(ctx, x, y, len, sp, dir, wiggle, alpha = 1) {
  const hgt = len * (sp.eel ? 0.16 : 0.34);
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(dir, 1);
  ctx.globalAlpha = alpha;
  if (sp.glow) {
    const g = ctx.createRadialGradient(0, 0, 2, 0, 0, len * 0.9);
    g.addColorStop(0, 'rgba(255,214,110,.55)');
    g.addColorStop(1, 'rgba(255,214,110,0)');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(0, 0, len * 0.9, 0, Math.PI * 2); ctx.fill();
  }
  const sway = Math.sin(wiggle) * len * 0.06;
  // Tail fin
  ctx.fillStyle = sp.fin;
  ctx.beginPath();
  ctx.moveTo(-len * 0.38, 0);
  ctx.quadraticCurveTo(-len * 0.62, -hgt * 0.95 + sway, -len * 0.66, -hgt * 0.8 + sway);
  ctx.quadraticCurveTo(-len * 0.54, sway * 0.4, -len * 0.66, hgt * 0.8 + sway);
  ctx.quadraticCurveTo(-len * 0.62, hgt * 0.95 + sway, -len * 0.38, 0);
  ctx.fill();
  // Body
  const grad = ctx.createLinearGradient(0, -hgt, 0, hgt);
  grad.addColorStop(0, sp.body);
  grad.addColorStop(0.62, sp.body);
  grad.addColorStop(1, sp.belly);
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(len * 0.5, 0);
  ctx.quadraticCurveTo(len * 0.22, -hgt, -len * 0.18, -hgt * 0.82);
  ctx.quadraticCurveTo(-len * 0.46, -hgt * 0.3, -len * 0.44, 0);
  ctx.quadraticCurveTo(-len * 0.46, hgt * 0.3, -len * 0.18, hgt * 0.82);
  ctx.quadraticCurveTo(len * 0.22, hgt, len * 0.5, 0);
  ctx.fill();
  // Dorsal + pectoral fins
  ctx.fillStyle = sp.fin;
  ctx.beginPath();
  ctx.moveTo(-len * 0.05, -hgt * 0.8);
  ctx.quadraticCurveTo(len * 0.08, -hgt * 1.35, len * 0.2, -hgt * 0.78);
  ctx.closePath(); ctx.fill();
  ctx.save();
  ctx.translate(len * 0.12, hgt * 0.35);
  ctx.rotate(0.7 + Math.sin(wiggle * 1.7) * 0.35);
  ctx.beginPath();
  ctx.ellipse(0, len * 0.09, len * 0.05, len * 0.11, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  // Scale arcs
  ctx.strokeStyle = 'rgba(255,255,255,.28)';
  ctx.lineWidth = Math.max(1, len * 0.012);
  for (let i = 0; i < 4; i++) {
    ctx.beginPath();
    ctx.arc(len * (0.02 - i * 0.11), 0, hgt * 0.62, -1.1, 1.1);
    ctx.stroke();
  }
  // Gill + eye + mouth
  ctx.strokeStyle = 'rgba(0,0,0,.25)';
  ctx.beginPath(); ctx.arc(len * 0.24, 0, hgt * 0.72, -1.2, 1.2); ctx.stroke();
  ctx.fillStyle = '#fff';
  ctx.beginPath(); ctx.arc(len * 0.34, -hgt * 0.28, len * 0.045, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#14202b';
  ctx.beginPath(); ctx.arc(len * 0.355, -hgt * 0.28, len * 0.026, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(0,0,0,.4)';
  ctx.lineWidth = Math.max(1.2, len * 0.014);
  ctx.beginPath(); ctx.arc(len * 0.47, hgt * 0.12, len * 0.05, 0.4, 2.2); ctx.stroke();
  if (sp.whiskers) {
    ctx.strokeStyle = sp.belly;
    ctx.lineWidth = 2;
    for (const s of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(len * 0.46, hgt * 0.18 * s);
      ctx.quadraticCurveTo(len * 0.66, hgt * 0.5 * s, len * 0.78, hgt * 0.25 * s + sway * 0.3);
      ctx.stroke();
    }
  }
  ctx.restore();
}

function drawBackdrop(ctx, G, t, pal) {
  const sky = ctx.createLinearGradient(0, 0, 0, WATER_Y);
  sky.addColorStop(0, pal.top);
  sky.addColorStop(0.55, pal.mid);
  sky.addColorStop(1, pal.low);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, W, WATER_Y);
  // Sun travelling west, warming as it sinks.
  const sunX = lerp(240, 1060, G.dayProgress);
  const sunY = 330 - Math.sin(G.dayProgress * Math.PI) * 235;
  const glow = ctx.createRadialGradient(sunX, sunY, 4, sunX, sunY, 150);
  glow.addColorStop(0, 'rgba(255,236,180,.9)');
  glow.addColorStop(0.25, 'rgba(255,214,140,.35)');
  glow.addColorStop(1, 'rgba(255,214,140,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(sunX - 160, sunY - 160, 320, 320);
  ctx.fillStyle = mix('#fff6d8', '#ffb35c', G.dayProgress);
  ctx.beginPath(); ctx.arc(sunX, sunY, 34, 0, Math.PI * 2); ctx.fill();
  // Clouds
  ctx.fillStyle = 'rgba(255,255,255,.75)';
  for (const c of G.clouds) {
    const cx = ((c.x + t * c.speed) % (W + 320)) - 160;
    ctx.beginPath();
    ctx.ellipse(cx, c.y, 62 * c.s, 17 * c.s, 0, 0, Math.PI * 2);
    ctx.ellipse(cx + 42 * c.s, c.y + 5, 44 * c.s, 14 * c.s, 0, 0, Math.PI * 2);
    ctx.ellipse(cx - 46 * c.s, c.y + 6, 40 * c.s, 12 * c.s, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  // Far mountains, then the pine shore.
  ctx.fillStyle = mix('#6d8fb0', '#3c4a72', G.dayProgress);
  ctx.beginPath();
  ctx.moveTo(0, WATER_Y);
  const peaks = [[0, 300], [170, 205], [330, 285], [520, 175], [700, 270], [880, 195], [1040, 280], [1280, 215], [1280, WATER_Y]];
  for (const [x, y] of peaks) ctx.lineTo(x, y);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,.85)';
  for (const [x, y] of [[520, 175], [880, 195], [170, 205]]) {
    ctx.beginPath();
    ctx.moveTo(x - 26, y + 30); ctx.lineTo(x, y); ctx.lineTo(x + 26, y + 30);
    ctx.lineTo(x + 9, y + 22); ctx.lineTo(x, y + 30); ctx.lineTo(x - 10, y + 21);
    ctx.closePath(); ctx.fill();
  }
  ctx.fillStyle = mix('#2c5a46', '#1c3049', G.dayProgress);
  ctx.beginPath();
  ctx.moveTo(0, WATER_Y);
  ctx.lineTo(0, 372);
  for (let x = 0; x <= W; x += 64) ctx.lineTo(x, 362 + Math.sin(x * 0.011 + 2) * 14);
  ctx.lineTo(W, WATER_Y);
  ctx.closePath(); ctx.fill();
  // Pines along the shore
  for (const tree of G.trees) {
    const sway = Math.sin(t * 0.7 + tree.x) * 1.6;
    ctx.fillStyle = mix('#1e4634', '#14263c', G.dayProgress);
    ctx.fillRect(tree.x - 2, tree.y - 8, 4, 12);
    for (let i = 0; i < 3; i++) {
      const wdt = tree.s * (26 - i * 6);
      const yy = tree.y - 6 - i * tree.s * 15;
      ctx.beginPath();
      ctx.moveTo(tree.x - wdt / 2, yy);
      ctx.lineTo(tree.x + sway * (i + 1) * 0.4, yy - tree.s * 24);
      ctx.lineTo(tree.x + wdt / 2, yy);
      ctx.closePath(); ctx.fill();
    }
  }
  // Birds
  ctx.strokeStyle = 'rgba(30,45,60,.75)';
  ctx.lineWidth = 2;
  for (const b of G.birds) {
    const bx = ((b.x + t * b.speed) % (W + 200)) - 100;
    const by = b.y + Math.sin(t * 1.3 + b.x) * 6;
    const flap = Math.sin(t * 9 + b.x) * 5;
    ctx.beginPath();
    ctx.moveTo(bx - 11, by - flap);
    ctx.quadraticCurveTo(bx, by + 3, bx, by);
    ctx.quadraticCurveTo(bx, by + 3, bx + 11, by - flap);
    ctx.stroke();
  }
}

function drawWater(ctx, G, t, pal) {
  const grad = ctx.createLinearGradient(0, WATER_Y, 0, H);
  grad.addColorStop(0, pal.water);
  grad.addColorStop(0.25, mix(pal.water, pal.deep, 0.55));
  grad.addColorStop(1, pal.deep);
  ctx.fillStyle = grad;
  ctx.fillRect(0, WATER_Y, W, H - WATER_Y);
  // Sun path glitter
  const sunX = lerp(240, 1060, G.dayProgress);
  ctx.save();
  ctx.globalAlpha = 0.16 + G.dayProgress * 0.2;
  ctx.fillStyle = '#ffe9b0';
  for (let i = 0; i < 46; i++) {
    const yy = WATER_Y + 8 + i * 6.2;
    const spread = 26 + i * 3.4;
    const xx = sunX + Math.sin(i * 12.9898) * spread + Math.sin(t * 2 + i) * 7;
    ctx.fillRect(xx - 14 - i * 0.4, yy, 28 + i * 0.8, 2.4);
  }
  ctx.restore();
  // God rays
  ctx.save();
  ctx.globalAlpha = 0.07;
  ctx.fillStyle = '#dff4ff';
  for (let i = 0; i < 5; i++) {
    const x = 420 + i * 170 + Math.sin(t * 0.24 + i * 2) * 22;
    ctx.beginPath();
    ctx.moveTo(x, WATER_Y);
    ctx.lineTo(x + 54, WATER_Y);
    ctx.lineTo(x + 150, H);
    ctx.lineTo(x + 40, H);
    ctx.closePath(); ctx.fill();
  }
  ctx.restore();
  // Lake bed, rocks, weed
  ctx.fillStyle = mix('#31586a', '#10283e', G.dayProgress);
  ctx.beginPath();
  ctx.moveTo(0, H);
  ctx.lineTo(0, H - 34);
  for (let x = 0; x <= W; x += 80) ctx.lineTo(x, H - 34 - Math.sin(x * 0.008 + 1) * 13);
  ctx.lineTo(W, H);
  ctx.closePath(); ctx.fill();
  for (const r of G.rocks) {
    ctx.fillStyle = 'rgba(20,40,54,.8)';
    ctx.beginPath();
    ctx.ellipse(r.x, r.y, r.s, r.s * 0.55, 0, Math.PI, 0);
    ctx.fill();
  }
  ctx.strokeStyle = 'rgba(64,150,110,.75)';
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  for (const wd of G.weeds) {
    for (let i = -1; i <= 1; i++) {
      ctx.beginPath();
      ctx.moveTo(wd.x + i * 6, H - 26);
      ctx.quadraticCurveTo(
        wd.x + i * 9 + Math.sin(t * 1.1 + wd.x + i) * 9, H - 26 - wd.h * 0.6,
        wd.x + i * 12 + Math.sin(t * 1.4 + wd.x + i * 2) * 14, H - 26 - wd.h);
      ctx.stroke();
    }
  }
  // Ambient fish shadows cruising their depths
  for (const f of G.ambient) {
    const fx = f.x + Math.sin(t * f.speed + f.phase) * f.range;
    const fy = f.y + Math.sin(t * 0.9 + f.phase * 3) * 7;
    const dir = Math.cos(t * f.speed + f.phase) >= 0 ? 1 : -1;
    drawFish(ctx, fx, fy, f.len, f.sp, dir, t * 6 + f.phase * 9, 0.34);
  }
  // Bubbles
  ctx.strokeStyle = 'rgba(220,245,255,.5)';
  ctx.lineWidth = 1.4;
  for (const b of G.bubbles) {
    const by = H - 40 - ((t * b.speed + b.off) % 210);
    ctx.beginPath();
    ctx.arc(b.x + Math.sin(t * 2 + b.off) * 4, by, b.r, 0, Math.PI * 2);
    ctx.stroke();
  }
  // Surface wave line + foam flecks
  ctx.strokeStyle = 'rgba(235,250,255,.75)';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  for (let x = 0; x <= W; x += 16) {
    const y = WATER_Y + Math.sin(x * 0.045 + t * 2.6) * 2.6;
    if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
  }
  ctx.stroke();
  // Lily pads and reeds on the right bank
  for (const pad of G.pads) {
    ctx.fillStyle = '#2f7d4f';
    ctx.beginPath();
    ctx.ellipse(pad.x, WATER_Y + 3 + Math.sin(t * 2 + pad.x) * 1.6, pad.s, pad.s * 0.3, 0, 0.35, Math.PI * 2 - 0.35);
    ctx.lineTo(pad.x, WATER_Y + 3);
    ctx.fill();
    if (pad.flower) {
      ctx.fillStyle = '#f6a8c9';
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * Math.PI * 2;
        ctx.beginPath();
        ctx.ellipse(pad.x + Math.cos(a) * 6, WATER_Y - 3 + Math.sin(a) * 3, 6, 3.4, a, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = '#ffd94d';
      ctx.beginPath(); ctx.arc(pad.x, WATER_Y - 3, 3.4, 0, Math.PI * 2); ctx.fill();
    }
  }
  ctx.strokeStyle = '#2c6e4a';
  ctx.lineWidth = 3.4;
  for (const reed of G.reeds) {
    const sway = Math.sin(t * 1.2 + reed.x) * 5;
    ctx.beginPath();
    ctx.moveTo(reed.x, WATER_Y + 14);
    ctx.quadraticCurveTo(reed.x + sway * 0.4, WATER_Y - reed.h * 0.6, reed.x + sway, WATER_Y - reed.h);
    ctx.stroke();
    ctx.fillStyle = '#7a4a2b';
    ctx.beginPath();
    ctx.ellipse(reed.x + sway, WATER_Y - reed.h - 9, 4.6, 13, sway * 0.02, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawDockAndAngler(ctx, G, t) {
  // Dock planks reaching from the left bank
  ctx.fillStyle = '#6d4a2f';
  ctx.fillRect(0, WATER_Y - 12, 330, 13);
  ctx.fillStyle = '#845c3a';
  for (let x = 6; x < 330; x += 42) ctx.fillRect(x, WATER_Y - 12, 36, 5);
  ctx.fillStyle = '#54381f';
  for (const px of [36, 150, 292]) ctx.fillRect(px, WATER_Y, 13, 74);
  // Bucket + lantern posts (the lake's namesakes, lit as dusk falls)
  ctx.fillStyle = '#8a97a3';
  ctx.beginPath();
  ctx.moveTo(96, WATER_Y - 12); ctx.lineTo(104, WATER_Y - 40); ctx.lineTo(136, WATER_Y - 40); ctx.lineTo(144, WATER_Y - 12);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#6d7a85';
  ctx.fillRect(102, WATER_Y - 44, 36, 6);
  const lit = Math.max(0, (G.dayProgress - 0.45) / 0.55);
  for (const lx of [52, 318]) {
    ctx.fillStyle = '#4a3421';
    ctx.fillRect(lx - 3, WATER_Y - 96, 6, 86);
    if (lit > 0) {
      const g = ctx.createRadialGradient(lx, WATER_Y - 106, 2, lx, WATER_Y - 106, 74);
      g.addColorStop(0, `rgba(255,205,110,${0.75 * lit})`);
      g.addColorStop(1, 'rgba(255,205,110,0)');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(lx, WATER_Y - 106, 74, 0, Math.PI * 2); ctx.fill();
    }
    ctx.fillStyle = '#2c2c34';
    roundRect(ctx, lx - 10, WATER_Y - 120, 20, 26, 4); ctx.fill();
    ctx.fillStyle = lit > 0.05 ? '#ffd98a' : '#c8d4da';
    roundRect(ctx, lx - 6.5, WATER_Y - 116, 13, 18, 3); ctx.fill();
  }
  // The angler: hat, coat, boots; rod bends with tension
  const ax = ANGLER.x, ay = ANGLER.y;
  const bob = Math.sin(t * 1.6) * 1.4;
  ctx.strokeStyle = '#33414f';
  ctx.lineWidth = 11;
  ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(ax - 4, ay - 52); ctx.lineTo(ax - 12, ay - 2); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(ax + 6, ay - 52); ctx.lineTo(ax + 16, ay - 2); ctx.stroke();
  ctx.fillStyle = '#2b2b30';
  ctx.fillRect(ax - 22, ay - 7, 20, 7);
  ctx.fillRect(ax + 8, ay - 7, 20, 7);
  const coat = ctx.createLinearGradient(ax, ay - 112, ax, ay - 44);
  coat.addColorStop(0, '#d97b3f');
  coat.addColorStop(1, '#b45a28');
  ctx.fillStyle = coat;
  ctx.beginPath();
  ctx.moveTo(ax - 17, ay - 46 + bob * 0.3);
  ctx.quadraticCurveTo(ax - 20, ay - 100 + bob, ax - 6, ay - 108 + bob);
  ctx.lineTo(ax + 13, ay - 108 + bob);
  ctx.quadraticCurveTo(ax + 22, ay - 92 + bob, ax + 18, ay - 46 + bob * 0.3);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#f2c49b';
  ctx.beginPath(); ctx.arc(ax + 3, ay - 122 + bob, 13, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#3d6b4f';
  ctx.beginPath(); ctx.ellipse(ax + 3, ay - 131 + bob, 21, 5.5, -0.06, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(ax + 3, ay - 132 + bob, 12, Math.PI, 0); ctx.fill();
  // Arms to the rod grip
  const grip = { x: ax + 34, y: ay - 84 + bob };
  ctx.strokeStyle = '#c96a33';
  ctx.lineWidth = 9;
  ctx.beginPath(); ctx.moveTo(ax + 12, ay - 98 + bob); ctx.quadraticCurveTo(ax + 30, ay - 92 + bob, grip.x, grip.y); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(ax + 8, ay - 92 + bob); ctx.quadraticCurveTo(ax + 22, ay - 78 + bob, grip.x - 12, grip.y + 9); ctx.stroke();
  ctx.fillStyle = '#f2c49b';
  ctx.beginPath(); ctx.arc(grip.x, grip.y, 5.5, 0, Math.PI * 2); ctx.fill();
  return grip;
}

function rodTip(G, grip, t) {
  const bend = G.state === 'fight' ? G.tension * 46 : G.state === 'charge' ? G.power * 26 : 6;
  const lift = G.state === 'charge' ? -G.power * 40 : G.state === 'fight' ? -18 : Math.sin(t * 1.6) * 3;
  return { x: grip.x + 168 - bend * 0.55, y: grip.y - 118 + lift + bend };
}

function drawLineAndBobber(ctx, G, t, tip) {
  const bob = G.bobber;
  if (!bob.active) return;
  ctx.strokeStyle = 'rgba(245,250,255,.9)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(tip.x, tip.y);
  const sag = G.state === 'fight' ? 4 : 46;
  ctx.quadraticCurveTo((tip.x + bob.x) / 2, Math.max(tip.y, bob.y) + sag, bob.x, bob.y);
  ctx.stroke();
  if (G.state === 'wait' || G.state === 'bite') {
    // Ripples around the float
    for (let i = 0; i < 3; i++) {
      const r = 10 + ((t * 22 + i * 17) % 44);
      ctx.strokeStyle = `rgba(235,250,255,${0.5 * (1 - r / 56)})`;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(bob.x, WATER_Y + 4, r, r * 0.26, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    // Bobber: red top, white belly, antenna
    const dip = G.state === 'bite' ? 9 + Math.sin(t * 30) * 3 : Math.sin(t * 2.4) * 2.4;
    ctx.fillStyle = '#f4f1e8';
    ctx.beginPath(); ctx.arc(bob.x, WATER_Y + dip, 8, 0, Math.PI); ctx.fill();
    ctx.fillStyle = '#d93b30';
    ctx.beginPath(); ctx.arc(bob.x, WATER_Y + dip, 8, Math.PI, 0); ctx.fill();
    ctx.strokeStyle = '#f4f1e8';
    ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.moveTo(bob.x, WATER_Y + dip - 7); ctx.lineTo(bob.x, WATER_Y + dip - 19); ctx.stroke();
    ctx.fillStyle = '#ffd94d';
    ctx.beginPath(); ctx.arc(bob.x, WATER_Y + dip - 20, 3.4, 0, Math.PI * 2); ctx.fill();
    if (G.state === 'bite') {
      const pop = 1 + Math.sin(t * 16) * 0.14;
      ctx.save();
      ctx.translate(bob.x, WATER_Y - 62);
      ctx.scale(pop, pop);
      ctx.fillStyle = '#ffd94d';
      ctx.beginPath(); ctx.arc(0, 0, 21, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#b45a28'; ctx.lineWidth = 3; ctx.stroke();
      text(ctx, '!', 0, 1, 30, '#7a3a12', 'center', 800);
      ctx.restore();
    }
  }
  if (G.state === 'cast') {
    ctx.fillStyle = '#d93b30';
    ctx.beginPath(); ctx.arc(bob.x, bob.y, 7, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#f4f1e8';
    ctx.beginPath(); ctx.arc(bob.x, bob.y + 2.5, 7, 0, Math.PI); ctx.fill();
  }
}

function drawParticles(ctx, G) {
  for (const p of G.particles) {
    ctx.globalAlpha = Math.max(0, 1 - p.age / p.life);
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  for (const f of G.floaters) {
    ctx.globalAlpha = Math.max(0, 1 - f.age / f.life);
    text(ctx, f.str, f.x, f.y - f.age * 44, f.size, f.color, 'center', 800);
  }
  ctx.globalAlpha = 1;
}

function drawHUD(ctx, G, t) {
  // Top centre: the day's score
  panel(ctx, W / 2 - 190, 14, 380, 62, 0.78);
  text(ctx, `${G.coins} coins`, W / 2, 36, 27, '#ffd98a', 'center', 800);
  text(ctx, `${G.dayCatch.length} caught today  ·  best ${G.bestWeight ? G.bestWeight.toFixed(1) + ' kg' : '—'}`, W / 2, 61, 15, '#cfe3ee', 'center');
  // Top left: day + clock
  panel(ctx, 14, 14, 212, 62, 0.78);
  text(ctx, `Day ${G.day}`, 30, 36, 24, '#f4ead2', 'left', 800);
  const remain = Math.max(0, 1 - G.dayProgress);
  roundRect(ctx, 30, 54, 180, 9, 4.5);
  ctx.fillStyle = 'rgba(255,255,255,.18)'; ctx.fill();
  roundRect(ctx, 30, 54, 180 * remain, 9, 4.5);
  ctx.fillStyle = remain < 0.18 ? '#ff8a5c' : '#ffd98a'; ctx.fill();
  // Top right: bait credits (lives) + gear
  panel(ctx, W - 252, 14, 238, 62, 0.78);
  text(ctx, `Bait x ${G.bait}`, W - 236, 36, 24, G.bait <= 3 ? '#ff9d7a' : '#f4ead2', 'left', 800);
  text(ctx, `Rod Lv ${G.rod + 1} · Lure Lv ${G.lure + 1}`, W - 236, 61, 15, '#cfe3ee', 'left');
  // Spot tabs, bottom centre
  const tabW = 196;
  SPOTS.forEach((s, i) => {
    const x = W / 2 - tabW * 1.5 - 12 + i * (tabW + 12);
    const y = H - 52;
    const active = G.spot === i;
    roundRect(ctx, x, y, tabW, 40, 11);
    ctx.fillStyle = active ? 'rgba(255,201,77,.92)' : 'rgba(16,38,52,.78)';
    ctx.fill();
    ctx.strokeStyle = active ? '#b45a28' : 'rgba(255,214,150,.4)';
    ctx.lineWidth = 1.5; ctx.stroke();
    text(ctx, `${s.key}  ${s.name}`, x + tabW / 2, y + 14, 16.5, active ? '#4a2c10' : '#f4ead2', 'center', 750);
    text(ctx, s.depth, x + tabW / 2, y + 30, 12.5, active ? '#7a4a1e' : '#9fc3d4', 'center');
  });
  // Context prompt, bottom left
  const prompts = {
    idle: 'Hold SPACE / mouse to charge the cast · B shop · L log',
    charge: 'Release to cast!',
    cast: '…',
    wait: 'Wait for the bite… (R reel in early)',
    bite: 'NOW! Press SPACE / click to hook!',
    fight: 'Hold to reel · ease off when tension runs red',
    caught: 'SPACE / click to keep fishing',
    escaped: 'SPACE / click to cast again',
  };
  if (prompts[G.state] && G.state !== 'title') {
    panel(ctx, 14, H - 102, 452, 40, 0.72);
    text(ctx, prompts[G.state], 30, H - 82, 16, '#f4ead2', 'left', 650);
  }
  // Charge power arc near the angler
  if (G.state === 'charge') {
    const x = ANGLER.x + 86, y = ANGLER.y - 196;
    roundRect(ctx, x, y, 190, 17, 8);
    ctx.fillStyle = 'rgba(10,26,38,.75)'; ctx.fill();
    const grad = ctx.createLinearGradient(x, 0, x + 190, 0);
    grad.addColorStop(0, '#7fd08a'); grad.addColorStop(0.65, '#ffd94d'); grad.addColorStop(1, '#ff7a4d');
    roundRect(ctx, x + 2, y + 2, 186 * G.power, 13, 6);
    ctx.fillStyle = grad; ctx.fill();
    text(ctx, 'CAST POWER', x + 95, y - 14, 13, '#f4ead2', 'center', 750);
  }
  // Fight gauges: tension + fish stamina + distance
  if (G.state === 'fight' && G.hooked) {
    const x = W / 2 - 250, y = 92, w = 500;
    panel(ctx, x - 18, y - 16, w + 36, 104, 0.82);
    text(ctx, `${G.hooked.species.name} · ${G.hooked.weight.toFixed(1)} kg`, W / 2, y + 2, 19, RARITY_COLOR[G.hooked.species.rarity], 'center', 800);
    text(ctx, 'TENSION', x, y + 30, 13, '#cfe3ee', 'left', 750);
    roundRect(ctx, x + 92, y + 22, w - 92, 15, 7);
    ctx.fillStyle = 'rgba(255,255,255,.16)'; ctx.fill();
    const tw = (w - 92) * Math.min(1, G.tension);
    roundRect(ctx, x + 92, y + 22, tw, 15, 7);
    ctx.fillStyle = G.tension > 0.82 ? '#ff5340' : G.tension > 0.6 ? '#ffb03a' : '#7fd08a';
    ctx.fill();
    text(ctx, 'STAMINA', x, y + 56, 13, '#cfe3ee', 'left', 750);
    roundRect(ctx, x + 92, y + 48, w - 92, 15, 7);
    ctx.fillStyle = 'rgba(255,255,255,.16)'; ctx.fill();
    roundRect(ctx, x + 92, y + 48, (w - 92) * Math.max(0, G.stamina), 15, 7);
    ctx.fillStyle = '#6db7ff'; ctx.fill();
    text(ctx, `distance ${Math.max(0, G.distance).toFixed(1)} m`, W / 2, y + 78, 14.5, '#cfe3ee', 'center');
  }
  void t;
}

function drawCatchCard(ctx, G, t) {
  const c = G.lastCatch;
  if (!c) return;
  const pop = Math.min(1, G.stateAge * 3.2);
  const scale = 0.85 + 0.15 * pop;
  ctx.save();
  ctx.translate(W / 2, 300);
  ctx.scale(scale, scale);
  ctx.globalAlpha = pop;
  panel(ctx, -270, -168, 540, 336, 0.94);
  text(ctx, c.species.rarity.toUpperCase() + ' CATCH!', 0, -132, 21, RARITY_COLOR[c.species.rarity], 'center', 800);
  // Trophy fish on a soft disc, gently swimming
  const g = ctx.createRadialGradient(0, -38, 8, 0, -38, 150);
  g.addColorStop(0, 'rgba(120,200,230,.4)');
  g.addColorStop(1, 'rgba(120,200,230,0)');
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.arc(0, -38, 150, 0, Math.PI * 2); ctx.fill();
  const len = 150 + Math.min(130, c.weight * 16);
  drawFish(ctx, Math.sin(t * 1.4) * 8, -38 + Math.sin(t * 2.1) * 5, len, c.species, 1, t * 7);
  text(ctx, c.species.name, 0, 52, 34, '#f4ead2', 'center', 800);
  text(ctx, `${c.weight.toFixed(2)} kg`, 0, 88, 22, '#cfe3ee', 'center', 700);
  text(ctx, `+ ${c.value} coins`, 0, 124, 27, '#ffd98a', 'center', 800);
  if (c.record) text(ctx, 'New personal best!', 0, 152, 17, '#7fd08a', 'center', 750);
  ctx.restore();
}

function logLines(ctx, G, x, y, maxRows) {
  const rows = [...G.log].slice(-maxRows).reverse();
  if (rows.length === 0) {
    text(ctx, 'Nothing caught yet. The lake is patient.', x, y, 16, '#9fc3d4');
    return;
  }
  rows.forEach((r, i) => {
    const yy = y + i * 27;
    drawFish(ctx, x + 26, yy, 44, r.species, 1, i * 2.4, 0.95);
    text(ctx, r.species.name, x + 74, yy, 16.5, RARITY_COLOR[r.species.rarity], 'left', 700);
    text(ctx, `${r.weight.toFixed(1)} kg`, x + 252, yy, 16, '#cfe3ee', 'right');
    text(ctx, `+${r.value}`, x + 322, yy, 16, '#ffd98a', 'right', 750);
  });
}

export const SHOP_ITEMS = [
  { id: 'bait', name: 'Bait x 5', desc: 'Five fresh casts in the bucket', price: 30 },
  { id: 'rod', name: 'Rod upgrade', desc: 'Stronger line, calmer tension', price: 160 },
  { id: 'lure', name: 'Lantern lure', desc: 'Rare fish notice you sooner', price: 140 },
];

function drawShop(ctx, G) {
  ctx.fillStyle = 'rgba(6,18,28,.55)';
  ctx.fillRect(0, 0, W, H);
  panel(ctx, 190, 92, 900, 536, 0.96);
  text(ctx, 'Dockside Shop & Catch Log', W / 2, 132, 31, '#f4ead2', 'center', 800);
  text(ctx, `${G.coins} coins · bait x ${G.bait} · rod Lv ${G.rod + 1} · lure Lv ${G.lure + 1}`, W / 2, 164, 17, '#ffd98a', 'center', 700);
  SHOP_ITEMS.forEach((item, i) => {
    const x = 232, y = 196 + i * 92, w = 430, h = 78;
    const maxed = (item.id === 'rod' && G.rod >= 3) || (item.id === 'lure' && G.lure >= 3);
    const price = item.id === 'bait' ? item.price : item.price * (1 + (item.id === 'rod' ? G.rod : G.lure));
    const afford = G.coins >= price && !maxed;
    roundRect(ctx, x, y, w, h, 13);
    ctx.fillStyle = afford ? 'rgba(255,214,150,.13)' : 'rgba(255,255,255,.05)';
    ctx.fill();
    ctx.strokeStyle = afford ? 'rgba(255,201,77,.65)' : 'rgba(255,255,255,.16)';
    ctx.lineWidth = 1.5; ctx.stroke();
    text(ctx, `${i + 1}. ${item.name}`, x + 20, y + 24, 20, '#f4ead2', 'left', 800);
    text(ctx, item.desc, x + 20, y + 52, 15, '#9fc3d4', 'left');
    text(ctx, maxed ? 'MAX' : `${price} c`, x + w - 20, y + 38, 21, afford ? '#ffd98a' : '#7d94a5', 'right', 800);
    G.shopRects[i] = { x, y, w, h };
  });
  text(ctx, 'Press 1-3 or click to buy · B / Esc to close', 232, 592, 15.5, '#9fc3d4', 'left');
  // Log on the right half
  ctx.strokeStyle = 'rgba(255,214,150,.3)';
  ctx.beginPath(); ctx.moveTo(700, 192); ctx.lineTo(700, 600); ctx.stroke();
  text(ctx, `Catch log — Day ${G.day}`, 728, 208, 20, '#f4ead2', 'left', 800);
  const dayValue = G.dayCatch.reduce((s, r) => s + r.value, 0);
  text(ctx, `Today: ${G.dayCatch.length} fish worth ${dayValue} coins`, 728, 238, 16, '#ffd98a', 'left', 700);
  logLines(ctx, G, 728, 276, 11);
}

function drawDayEnd(ctx, G) {
  ctx.fillStyle = 'rgba(6,16,30,.62)';
  ctx.fillRect(0, 0, W, H);
  panel(ctx, 300, 96, 680, 528, 0.96);
  text(ctx, `Day ${G.day} — the lanterns are lit`, W / 2, 142, 30, '#f4ead2', 'center', 800);
  const dayValue = G.dayCatch.reduce((s, r) => s + r.value, 0);
  const biggest = G.dayCatch.reduce((m, r) => (r.weight > (m?.weight ?? 0) ? r : m), null);
  text(ctx, `${G.dayCatch.length} fish caught · worth ${dayValue} coins`, W / 2, 182, 20, '#ffd98a', 'center', 750);
  if (biggest) text(ctx, `Biggest: ${biggest.species.name}, ${biggest.weight.toFixed(1)} kg`, W / 2, 212, 17, '#cfe3ee', 'center');
  text(ctx, `Purse: ${G.coins} coins · bait left: ${G.bait}`, W / 2, 240, 17, '#cfe3ee', 'center');
  logLines(ctx, G, W / 2 - 180, 292, 8);
  roundRect(ctx, W / 2 - 170, 536, 340, 54, 14);
  ctx.fillStyle = '#ffc94d'; ctx.fill();
  text(ctx, G.bait > 0 ? `Start Day ${G.day + 1}  (SPACE)` : 'Out of bait — new day, fresh bucket', W / 2, 563, 19, '#4a2c10', 'center', 800);
}

function drawTitle(ctx, G, t) {
  ctx.fillStyle = 'rgba(6,18,28,.34)';
  ctx.fillRect(0, 0, W, H);
  const bobY = Math.sin(t * 1.3) * 5;
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,.5)';
  ctx.shadowBlur = 16;
  text(ctx, 'LANTERN LAKE', W / 2, 168 + bobY, 84, '#fff3d6', 'center', 850);
  ctx.restore();
  text(ctx, 'One dock, twelve fish, and a day that ends at dusk.', W / 2, 224 + bobY, 22, '#eaf3f8', 'center', 650);
  panel(ctx, W / 2 - 330, 262, 660, 196, 0.88);
  const lines = [
    'Hold SPACE or mouse to charge, release to cast.',
    'When the float dips and "!" pops, strike fast!',
    'Hold to reel — keep tension out of the red or the line snaps.',
    'Keys 1 / 2 / 3 pick a spot · B opens shop & log.',
    'Sell the day well: upgrade rod and lure, chase the legendaries.',
  ];
  lines.forEach((s, i) => text(ctx, s, W / 2, 300 + i * 33, 18.5, '#f4ead2', 'center', 600));
  const pulse = 1 + Math.sin(t * 3.4) * 0.03;
  ctx.save();
  ctx.translate(W / 2, 530);
  ctx.scale(pulse, pulse);
  roundRect(ctx, -190, -30, 380, 60, 16);
  ctx.fillStyle = '#ffc94d'; ctx.fill();
  text(ctx, 'CAST OFF  (SPACE)', 0, 1, 23, '#4a2c10', 'center', 850);
  ctx.restore();
  void G;
}

export function draw(ctx, G, t) {
  const pal = palette(G.dayProgress);
  drawBackdrop(ctx, G, t, pal);
  drawWater(ctx, G, t, pal);
  // Hooked fish under the surface, on the end of the line
  if (G.state === 'fight' && G.hooked) {
    const f = G.fishPos;
    drawFish(ctx, f.x, f.y, 84 + Math.min(110, G.hooked.weight * 13), G.hooked.species, f.dir, t * 11, 0.96);
  }
  const grip = drawDockAndAngler(ctx, G, t);
  const tip = rodTip(G, grip, t);
  // Rod
  ctx.strokeStyle = '#5a3d22';
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(grip.x - 16, grip.y + 12);
  ctx.quadraticCurveTo(grip.x + 92, grip.y - 96, tip.x, tip.y);
  ctx.stroke();
  ctx.strokeStyle = '#8a97a3';
  ctx.lineWidth = 2;
  for (const s of [0.35, 0.6, 0.85]) {
    const gx = lerp(grip.x - 16, tip.x, s);
    const gy = lerp(grip.y + 12, tip.y, s) - Math.sin(s * Math.PI) * 26;
    ctx.beginPath(); ctx.arc(gx, gy + 4, 4, 0, Math.PI * 2); ctx.stroke();
  }
  drawLineAndBobber(ctx, G, t, tip);
  if (G.state === 'fight' && G.hooked) {
    // Line from tip straight to the fish's mouth
    ctx.strokeStyle = G.tension > 0.82 ? 'rgba(255,120,90,.95)' : 'rgba(245,250,255,.92)';
    ctx.lineWidth = G.tension > 0.82 ? 2.4 : 1.7;
    ctx.beginPath();
    ctx.moveTo(tip.x, tip.y);
    ctx.lineTo(G.fishPos.x + G.fishPos.dir * (40 + Math.min(55, G.hooked.weight * 6.5)), G.fishPos.y - 4);
    ctx.stroke();
  }
  drawParticles(ctx, G);
  if (G.state !== 'title') drawHUD(ctx, G, t);
  if (G.state === 'caught') drawCatchCard(ctx, G, t);
  if (G.state === 'escaped') {
    panel(ctx, W / 2 - 260, 196, 520, 128, 0.92);
    text(ctx, G.escapeMsg, W / 2, 238, 26, '#ffb59d', 'center', 800);
    text(ctx, 'The lake keeps its secrets a little longer.', W / 2, 278, 17, '#cfe3ee', 'center');
  }
  if (G.shopOpen) drawShop(ctx, G);
  if (G.state === 'dayend') drawDayEnd(ctx, G);
  if (G.state === 'title') drawTitle(ctx, G, t);
  // Dusk vignette
  if (G.dayProgress > 0.7) {
    const v = ctx.createRadialGradient(W / 2, H / 2, H * 0.42, W / 2, H / 2, H * 0.95);
    v.addColorStop(0, 'rgba(10,16,40,0)');
    v.addColorStop(1, `rgba(10,16,40,${(G.dayProgress - 0.7) * 1.1})`);
    ctx.fillStyle = v;
    ctx.fillRect(0, 0, W, H);
  }
}
