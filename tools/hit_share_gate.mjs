// NO HIT DELETES A TYPICAL CHARACTER, AND SPEED HAS A CEILING (ruling R-23).
//
//   node tools/hit_share_gate.mjs [--verbose]
//
// The owner's playtest (12 Dec 2026): "I die too fast", "I am rarely in
// danger" and "speed boosts are too strong", across several classes. Measured
// (tools/lib/hit_share.mjs): a fodder touch cost 3–6% of a typical character's
// health and a landmark slam 24–84%, a boss slam 43–100% — Mokele-mbembe
// one-shot a typical character. And base speed outran every enemy in the game
// before a single card, while speed stacks reached +60% (fastest class +94%).
//
// Held here, from the live content and fourteen built characters, never from a
// copy of the numbers:
//   1. every committed attack and every touch is within its role's ceiling, as
//      a share of a typical character's health at the level a player meets it
//   2. bonus move speed stops at CONFIG.SPEED_BONUS_CAP, on the sheet and in
//      the body's real movement, and negative speed is untouched
//   3. the speed cards are the sizes the ruling set
import { Sim } from '../js/game.js';
import { CONFIG } from '../js/config.js';
import { STAT_BOOSTS } from '../js/content/statboosts.js';
import { hitShares, HIT_SHARE_CAP } from './lib/hit_share.mjs';

let fails = 0, checks = 0;
const ok = m => { checks++; console.log(`✓ ${m}`); };
const bad = m => { checks++; fails++; console.log(`✗ ${m}`); };
const VERBOSE = process.argv.includes('--verbose');
const pc = x => `${(100 * x).toFixed(0)}%`;

console.log('WHAT ONE HIT COSTS, AND HOW FAST A BODY MAY GO\n');

// ---- 1. the ceilings ----
{
  const rows = hitShares();
  const over = rows.filter(r => r.share > r.cap + 1e-9);
  for (const role of Object.keys(HIT_SHARE_CAP)) {
    for (const kind of ['touch', 'slam']) {
      const mine = rows.filter(r => r.role === role && r.kind === kind);
      if (!mine.length) continue;
      const worst = mine.reduce((a, b) => (b.share > a.share ? b : a));
      const n = mine.filter(r => r.share > r.cap + 1e-9).length;
      if (!n) ok(`${role} ${kind === 'slam' ? 'committed attacks' : 'touches'}: all ${mine.length} within ${pc(HIT_SHARE_CAP[role][kind])} of a typical character's health (worst: ${worst.name}'s ${worst.attack}, ${pc(worst.share)}, region ${worst.region})`);
      else bad(`${role} ${kind}: ${n} of ${mine.length} over ${pc(HIT_SHARE_CAP[role][kind])}: ${mine.filter(r => r.share > r.cap + 1e-9).map(r => `${r.name} ${r.attack} ${pc(r.share)} (r${r.region})`).join(', ')}`);
    }
  }
  if (VERBOSE) for (const r of rows) console.log(`   r${r.region} ${r.role.padEnd(8)} ${r.name.padEnd(28)} ${r.attack.padEnd(13)} ${String(r.raw).padStart(3)} → ${pc(r.share).padStart(4)} of ${r.hp}`);
  if (!over.length) ok(`no hit in the game takes more than ${pc(Math.max(...Object.values(HIT_SHARE_CAP).map(c => c.slam)))} of a typical character's health — no one-shots (${rows.length} hits measured)`);
}

// ---- 2. the speed ceiling, on the sheet and in the body ----
{
  const sim = new Sim({ seed: 5, regionIndex: 1, party: [{ idx: 0, key: 'k', name: 'S', charId: 'toh_wizard', color: '#fff' }] });
  const p = sim.players[0];
  if (p.openingOffer) sim.uiAction(0, { kind: 'opening', id: p.openingOffer[0].id });
  sim._applyPerm(p, { tempo: 200 });
  if (p.stats.tempo === CONFIG.SPEED_BONUS_CAP) ok(`+200% speed from cards and items is capped at +${CONFIG.SPEED_BONUS_CAP}% on the sheet`);
  else bad(`+200% speed reads +${p.stats.tempo}% on the sheet, want the cap +${CONFIG.SPEED_BONUS_CAP}%`);
  const node = sim.floor.nodes.find(n => n.kind === 'combat' && n.col > 0) || sim.floor.nodes.find(n => n.kind === 'combat');
  sim.god = true; sim._travelTo(node.id);
  for (const e of [...sim.enemyPool]) sim.enemyPool.release(e);
  sim.spawnQueue.length = 0; if (sim.wave) Object.assign(sim.wave, { r0: 0, r1: 0, dur: 1e9 });
  sim.hazards = sim.hazards.filter(h => h.type !== 'region');
  p.x = sim.W / 2; p.y = sim.H / 2;
  const steps = [];
  for (let i = 0; i < 12; i++) { const x0 = p.x; sim.setInput(0, { mx: 1, my: 0 }); sim.tick(); steps.push(p.x - x0); }
  steps.sort((a, b) => a - b);
  const perS = steps[6] * 60, want = CONFIG.BASE_SPEED * (1 + CONFIG.SPEED_BONUS_CAP / 100);
  if (Math.abs(perS - want) < 2) ok(`and in the body: it walks ${perS.toFixed(0)} u/s, the capped ${want.toFixed(0)}`);
  else bad(`a capped body walks ${perS.toFixed(1)} u/s, want ${want.toFixed(0)}`);
  sim._applyPerm(p, { tempo: -300 });
  if (p.stats.tempo < 0) ok(`negative speed is not capped (${p.stats.tempo}%) — a slow is still a slow`);
  else bad(`negative speed was clamped to ${p.stats.tempo}`);
}

// ---- 3. the speed cards ----
{
  const sizes = STAT_BOOSTS.filter(b => b.stat === 'tempo').map(b => b.amount).join('/');
  if (sizes === '3/5/8') ok(`speed cards are +3/+5/+8% (were +4/+7/+12%)`);
  else bad(`speed cards are +${sizes}%, the ruling set +3/+5/+8%`);
}

console.log(`\n${checks} check(s), ${fails} failure(s)`);
if (fails) { console.log('A HIT OR A SPEED IS OVER ITS CEILING'); process.exit(1); }
console.log('NO HIT DELETES A TYPICAL CHARACTER, AND SPEED HAS A CEILING');
