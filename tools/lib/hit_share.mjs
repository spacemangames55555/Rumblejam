// WHAT ONE HIT COSTS — every committed attack and every touch in the game, as a
// share of a typical character's health at the level a player meets it.
//
// The measurement behind ruling R-23 (12 Dec 2026). The owner's playtest said
// two things at once — "I die too fast" and "I am rarely in danger" — and this
// is the table that reconciles them: a fodder touch cost 3–6% of a character's
// health while a landmark's slam cost 24–84% and a boss's 43–100%. Most of a
// room could not hurt you; one slam deleted you.
//
// "A typical character" is the median of the fourteen classes built by
// tools/lib/build_char.mjs (stat cards spent by its stated policy), at:
//   - a region's map-2 level for its roster (anchor + 1.5): early enough that
//     a landmark met on map 1–2 is judged against a body that is not yet grown;
//   - the level a player meets the boss for the boss (expectedLevelAt(r, 5)).
// A hit is raw × the region's damage multiplier × the median Defense
// mitigation. Dodge is a separate roll and is not counted: a hit that lands is
// the one that matters for "one slam deleted me".
import { Sim } from '../../js/game.js';
import { CONFIG } from '../../js/config.js';
import { buildCharacter } from './build_char.mjs';
import { REGIONS, anchorLevel, regionDmgMult, expectedLevelAt } from '../../js/regions.js';
import { REGION_ENEMIES, enemyRole } from '../../js/content/regions-enemies.js';
import { TREES_BY_CLASS } from '../../js/skills.js';

// The ceilings R-23 sets, by role, as a share of the typical character's health.
export const HIT_SHARE_CAP = {
  fodder: { touch: 0.08, slam: 0.15 },
  special: { touch: 0.08, slam: 0.15 },
  landmark: { touch: 0.10, slam: 0.30 },
  boss: { touch: 0.12, slam: 0.35 },
};

const median = a => { const s = [...a].sort((x, y) => x - y); return s[s.length >> 1]; };
const bodyCache = new Map();
// The typical body at a level, in a region: median health and median Defense.
export function typicalBody(regionIndex, level) {
  const key = `${regionIndex}:${level}`;
  if (bodyCache.has(key)) return bodyCache.get(key);
  const hp = [], grit = [];
  for (const c of Object.keys(TREES_BY_CLASS)) {
    const sim = new Sim({ seed: 11, regionIndex, party: [{ idx: 0, key: 'k', name: 'B', charId: c, color: '#fff' }] });
    const { p } = buildCharacter(sim, { level });
    hp.push(p.stats.vitality); grit.push(Math.max(0, p.stats.grit));
  }
  const body = { hp: median(hp), grit: median(grit), mit: CONFIG.ARMOR_K / (CONFIG.ARMOR_K + median(grit)) };
  bodyCache.set(key, body);
  return body;
}

// Every hit in the game, measured. One row per (unit, attack).
export function hitShares() {
  const rows = [];
  for (const R of REGIONS) {
    const pop = REGION_ENEMIES[R.id];
    const dm = regionDmgMult(R.index);
    const rosterBody = typicalBody(R.index, Math.round(anchorLevel(R.index) + 1.5));
    const bossBody = typicalBody(R.index, Math.floor(expectedLevelAt(R.index, 5)));
    const units = [...pop.enemies.map(e => ({ def: e, role: enemyRole(e), body: rosterBody })), { def: pop.boss, role: 'boss', body: bossBody }];
    for (const { def, role, body } of units) {
      const add = (attack, kind, raw) => {
        if (!(raw > 0)) return;
        const share = raw * dm * body.mit / body.hp;
        rows.push({ region: R.index, id: def.id, name: def.name, role, attack, kind, raw, share, cap: HIT_SHARE_CAP[role][kind], hp: body.hp });
      };
      add('touch', 'touch', def.dmg);
      if (def.telegraph) add('slam', 'slam', def.telegraph.damage);
      if (def.charge) add('charge', 'slam', def.charge.dmg);
      if (def.p2 && def.p2.telegraph) add('phase-2 slam', 'slam', def.p2.telegraph.damage);
      if (def.beam) add('beam', 'slam', def.beam.dmg);
      if (def.boom) add('boom', 'slam', def.boom.dmg);
    }
  }
  return rows;
}
