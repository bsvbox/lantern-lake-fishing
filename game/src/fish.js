// The lake's twelve residents. Spots: 0 shallows, 1 reedbed, 2 deep lantern water.
// weight in kg, value in coins per kg, fight = stamina, pull = how hard it runs.
export const SPECIES = [
  { name: 'Sunperch',        spot: 0, wMin: 0.2, wMax: 1.1,  perKg: 14,  fight: 0.7, pull: 0.7, body: '#f2b64f', fin: '#d97b2f', belly: '#ffe3a8', rarity: 'common' },
  { name: 'Pebble Minnow',   spot: 0, wMin: 0.1, wMax: 0.5,  perKg: 10,  fight: 0.5, pull: 0.5, body: '#a8c8b8', fin: '#6f9a84', belly: '#e8f2e4', rarity: 'common' },
  { name: 'Reed Pikelet',    spot: 0, wMin: 0.6, wMax: 2.4,  perKg: 22,  fight: 1.0, pull: 1.0, body: '#7fa653', fin: '#4e7038', belly: '#d8e6b0', rarity: 'common' },
  { name: 'Copper Dace',     spot: 0, wMin: 0.3, wMax: 1.6,  perKg: 30,  fight: 0.9, pull: 1.1, body: '#c97e4a', fin: '#96522a', belly: '#f6d9b8', rarity: 'uncommon' },
  { name: 'Mirror Carp',     spot: 1, wMin: 1.2, wMax: 5.5,  perKg: 26,  fight: 1.5, pull: 1.2, body: '#d9c27a', fin: '#a98f42', belly: '#f7ecc4', rarity: 'common' },
  { name: 'Violet Bream',    spot: 1, wMin: 0.8, wMax: 3.4,  perKg: 38,  fight: 1.3, pull: 1.2, body: '#8d7fc0', fin: '#5f4f96', belly: '#ddd2f5', rarity: 'uncommon' },
  { name: 'Lantern Eel',     spot: 1, wMin: 0.9, wMax: 4.2,  perKg: 55,  fight: 1.8, pull: 1.5, body: '#3f7d74', fin: '#26544d', belly: '#bfe8c8', rarity: 'rare', eel: true },
  { name: 'Ember Trout',     spot: 1, wMin: 0.7, wMax: 3.0,  perKg: 64,  fight: 1.7, pull: 1.7, body: '#d95f43', fin: '#9c3620', belly: '#ffd9b0', rarity: 'rare' },
  { name: 'Mooncatfish',     spot: 2, wMin: 2.5, wMax: 9.0,  perKg: 48,  fight: 2.2, pull: 1.5, body: '#5a6b8c', fin: '#39486a', belly: '#cfdaf2', rarity: 'uncommon', whiskers: true },
  { name: 'Glass Koi',       spot: 2, wMin: 1.0, wMax: 4.5,  perKg: 120, fight: 1.9, pull: 1.6, body: '#f3e9e2', fin: '#e08a6d', belly: '#ffffff', rarity: 'rare' },
  { name: 'Old Lanternfish', spot: 2, wMin: 3.5, wMax: 12.0, perKg: 95,  fight: 2.8, pull: 1.9, body: '#2e4a5e', fin: '#1c303f', belly: '#ffe9a3', rarity: 'legendary', glow: true },
  { name: 'Starfall Sturgeon', spot: 2, wMin: 4.0, wMax: 15.0, perKg: 150, fight: 3.2, pull: 2.1, body: '#46586e', fin: '#2c3a4c', belly: '#e8eef7', rarity: 'legendary' },
];

export const SPOTS = [
  { name: 'The Shallows', key: '1', depth: '0-2 m', tint: '#2e7d8c' },
  { name: 'Reedbed',      key: '2', depth: '2-5 m', tint: '#256b7d' },
  { name: 'Deep Lantern', key: '3', depth: '5-12 m', tint: '#1b4f6e' },
];

export const RARITY_COLOR = { common: '#b8c9c2', uncommon: '#7fd08a', rare: '#6db7ff', legendary: '#ffc94d' };
const RARITY_WEIGHT = { common: 46, uncommon: 30, rare: 17, legendary: 7 };

// Pick a fish for a spot; better bait shifts weight toward the rare end.
export function rollFish(spot, baitTier, rand) {
  const pool = SPECIES.filter((s) => s.spot === spot);
  let total = 0;
  const weights = pool.map((s) => {
    let w = RARITY_WEIGHT[s.rarity];
    if (s.rarity === 'rare') w *= 1 + baitTier * 0.55;
    if (s.rarity === 'legendary') w *= 1 + baitTier * 0.9;
    if (s.rarity === 'common') w *= 1 - baitTier * 0.12;
    total += w;
    return w;
  });
  let r = rand() * total;
  let picked = pool[0];
  for (let i = 0; i < pool.length; i++) {
    r -= weights[i];
    if (r <= 0) { picked = pool[i]; break; }
  }
  const t = Math.pow(rand(), 1.6); // big ones are rarer than small ones
  const weight = picked.wMin + (picked.wMax - picked.wMin) * t;
  const value = Math.max(2, Math.round(weight * picked.perKg));
  return { species: picked, weight, value };
}
