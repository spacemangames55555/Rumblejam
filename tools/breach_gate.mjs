// BREACH IS A FIGHT, NOT A MASSACRE (ruling R-24, 15 Dec 2026).
//
//   node tools/breach_gate.mjs
//
// The owner: "the game type breach is way too difficult". Measured with the
// player mortal at the level curve's level: 36 deaths in 36 Breach runs in
// regions 1–3, against 28 of 36 in plain fights at the same depth. A plain
// wave stops on its timer; Breach spawned at a plain room's peak rate (×2.6 in
// region 1) for 3–4 legs of 25–40 s, and over the whole level fielded 4.4–9.6×
// a plain wave's enemies — 2,593 in region 2 against 271 — into one short
// corridor segment, from both ends. Its collapse bit a flat 55 a second: 69%
// of a region-1 character's health, 20% of a region-8 one's.
//
// Held here, on running Sims:
//   1. a whole Breach, start to gate, fields about one plain wave's worth of
//      enemies (0.75–1.3×) in regions 1, 3, 5 and 8
//   2. the collapse bites CONFIG.BREACH_WALL_HP_PCT of max health a second
//   3. three legs, each on a clock inside CONFIG.BREACH_LEG_S
import { Sim } from '../js/game.js';
import { CONFIG } from '../js/config.js';

let fails = 0, checks = 0;
const ok = m => { checks++; console.log(`✓ ${m}`); };
const bad = m => { checks++; fails++; console.log(`✗ ${m}`); };
const BAND = [0.75, 1.3];

function stage(ri, kind, seed0 = 900) {
  for (let k = 0, seed = seed0 + ri; k < 80; k++, seed += 6151) {
    const sim = new Sim({ seed, regionIndex: ri, party: [{ idx: 0, key: 'k', name: 'B', charId: 'toh_blacksmith', color: '#fff' }] });
    const node = sim.floor.nodes.find(n => n.kind === kind && n.col >= 1);
    if (!node) continue;
    sim.god = true; sim._travelTo(node.id);
    if (sim.phase !== 'arena' || (kind === 'breach') !== !!(sim.obj && sim.obj.type === 'breach')) continue;
    return sim;
  }
  return null;
}

// Every body the room fields, start to clear. The player cannot be hurt and
// every body dies the tick it is seen, so the count is the spawner's alone; in
// a Breach the body keeps just ahead of the collapse and walks to the gate.
function fielded(ri, kind) {
  const sim = stage(ri, kind);
  if (!sim) return null;
  const p = sim.players[0]; const seen = new Set(); let t = 0;
  for (let i = 0; i < 400 * 60 && sim.phase === 'arena' && !sim.cleared; i++) {
    const o = sim.obj;
    if (o && o.type === 'breach' && !o.done) {
      const doorX = o.seg < o.doors.length ? o.doors[o.seg] : null;
      p.x = doorX === null ? o.gate.x : Math.max(p.x, Math.min(doorX - 60, o.wallX + 200)); p.y = sim.H / 2;
    }
    sim.tick(); t = i / 60;
    for (const e of sim.enemyPool) if (e.active) { seen.add(e.id); e.hp = 0; }
    if (!o) for (const e of [...sim.enemyPool]) sim._killEnemy(e, p);
  }
  return { n: seen.size, t };
}

console.log('BREACH, MEASURED\n');

// ---- 1. a whole Breach against a plain wave ----
for (const ri of [1, 3, 5, 8]) {
  const a = fielded(ri, 'combat'), b = fielded(ri, 'breach');
  if (!a || !b) { bad(`region ${ri}: could not stage a plain fight and a Breach`); continue; }
  const r = b.n / a.n;
  if (r >= BAND[0] && r <= BAND[1]) ok(`region ${ri}: a whole Breach fields ${b.n} enemies in ${b.t.toFixed(0)} s, ×${r.toFixed(2)} a plain wave's ${a.n} — about one wave's worth`);
  else bad(`region ${ri}: a whole Breach fields ${b.n} enemies, ×${r.toFixed(2)} a plain wave's ${a.n} (want ×${BAND[0]}–${BAND[1]})`);
}

// ---- 2. the collapse bites a share of health ----
for (const ri of [1, 8]) {
  const sim = stage(ri, 'breach');
  if (!sim) { bad(`region ${ri}: no Breach staged`); continue; }
  sim.god = false;
  const p = sim.players[0], o = sim.obj;
  let lost = 0;
  const orig = sim.hurtPlayer.bind(sim);
  sim.hurtPlayer = (pl, raw, src, opts) => { const h0 = pl.hp; const r = orig(pl, raw, src, opts); if (opts && opts.trueDamage) lost += Math.max(0, h0 - pl.hp); pl.hp = h0; return r; };
  for (const e of [...sim.enemyPool]) sim.enemyPool.release(e);
  // the collapse starts off the room's left edge: move it in, and stand inside it
  o.wallX = Math.max(o.wallX, 700);
  for (let i = 0; i < 60; i++) { p.x = o.wallX - 200; p.y = sim.H / 2; for (const e of [...sim.enemyPool]) sim.enemyPool.release(e); sim.tick(); }
  const perS = lost / p.stats.vitality;
  if (Math.abs(perS - CONFIG.BREACH_WALL_HP_PCT) < 0.03) ok(`region ${ri}: a second inside the collapse costs ${(100 * perS).toFixed(0)}% of max health (${p.stats.vitality}) — a share, not a flat number`);
  else bad(`region ${ri}: a second inside the collapse cost ${(100 * perS).toFixed(1)}% of max health, want ${(100 * CONFIG.BREACH_WALL_HP_PCT).toFixed(0)}%`);
}

// ---- 3. the legs ----
{
  const [lo, hi] = CONFIG.BREACH_LEG_S;
  const legs = [];
  let segs = null;
  for (const ri of [1, 4, 8]) {
    const sim = stage(ri, 'breach');
    if (!sim) continue;
    const o = sim.obj; segs = segs === null ? o.segs : segs;
    const p = sim.players[0];
    let last = o.seg;
    legs.push(o.segDur);
    for (let i = 0; i < 300 * 60 && !o.done && sim.phase === 'arena'; i++) {
      const doorX = o.seg < o.doors.length ? o.doors[o.seg] : null;
      p.x = doorX === null ? o.gate.x : Math.max(p.x, Math.min(doorX - 60, o.wallX + 200)); p.y = sim.H / 2;
      for (const e of [...sim.enemyPool]) sim.enemyPool.release(e);
      sim.tick();
      if (o.seg !== last) { last = o.seg; legs.push(o.segDur); }
    }
  }
  const outside = legs.filter(d => d < lo - 1e-6 || d > hi + 1e-6);
  if (segs === CONFIG.BREACH_SEGMENTS && legs.length && !outside.length) ok(`${segs} segments; every leg's clock is inside ${lo}–${hi} s (${legs.map(d => d.toFixed(0)).join(', ')})`);
  else bad(`segments ${segs}, legs ${legs.map(d => d.toFixed(1)).join(', ')} — want ${CONFIG.BREACH_SEGMENTS} and ${lo}–${hi} s`);
}

console.log(`\n${checks} check(s), ${fails} failure(s)`);
if (fails) { console.log('BREACH IS OUT OF ITS BOUNDS'); process.exit(1); }
console.log('BREACH IS ABOUT ONE WAVE\'S WORTH OF FIGHT, AND ITS WALL BITES A SHARE OF HEALTH');
