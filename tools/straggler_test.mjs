// Stragglers. A body walled off from the party used to stand there until the
// fight could not end — measured once as seven enemies behind a wall on Gentle.
//
//   node tools/straggler_test.mjs
//
// After spawning has stopped, four seconds outside 300 units of every living
// player and the body walks straight through the wall. At most six chase at
// once; each second the next free slots fill, farthest from any player first,
// ties by lower id. Twenty seconds after the last spawn, and only once eight
// or fewer are alive, it dies where it stands and pays the normal loot, and
// the kill is not credited to the player. A boss and a ward pylon are not
// culled. The chase itself must not draw from sim.rng. A fight clear collects
// every pickup still on the floor.

const { FixtureSim: Sim } = await import('./fixture_sim.mjs');
const { CONFIG } = await import('../js/config.js');
const { encodeSnap, decodeSnap } = await import('../js/netcodec.js');

let failures = 0;
const ok = m => console.log(`✓ ${m}`);
const fail = m => { failures++; console.error(`✗ ${m}`); };

function enter() {
  const g = new Sim({ seed: 11, party: [{ idx: 0, key: 'k', name: 'K', charId: 'toh_samurai', color: '#fff' }] });
  const id = g.reachableNodes()[0];
  g.uiAction(0, { kind: 'pickNode', nodeId: id });
  g.tick();
  g.god = true;
  g.wave.done = true;
  g.spawnQueue.length = 0;
  for (const e of [...g.enemyPool]) g.enemyPool.release(e);
  g.projPool.clear();
  g.pickups.length = 0;
  return g;
}

const g = enter();
const p = g.players[0];
const wallX = g.W * 0.5;
// One solid wall, floor to ceiling, so steering has no corner to take.
g.obstacles = [{ x: wallX, y: -400, w: 48, h: g.H + 800 }];
p.x = wallX - 250;
p.y = g.H / 2;

// Far side of the wall, just over 300 from the player, so the away clock runs
// and a straight step is the only way across.
const stray = g.spawnEnemyById('skulker', wallX + 90, g.H / 2, {});
// Damage cannot kill it. The cull goes through _killEnemy, which does not
// consult this flag — so a death here is the cull and not the player's weapon.
stray.nestShielded = true;

// A boss and a pylon, both out of range. The cull must leave them standing.
const boss = g.spawnEnemyById('skulker', wallX + 400, g.H / 2 - 200, {});
boss.boss = true;
boss.bossDef = { name: 'Stub', color: '#fff' };
boss.bs = {};
boss.spd = 0;
boss.straggle = true;
const pylon = g.spawnEnemyById('skulker', wallX + 400, g.H / 2 + 200, {});
pylon.typeIdx = -2;
pylon.spd = 0;

const spawnedAt = g.lastSpawnAt;
const rightOfWall = () => stray.x > wallX + 48;
let draws = 0;
const origNext = g.rng.next.bind(g.rng);
g.rng.next = () => { draws++; return origNext(); };

const dt = CONFIG.DT;
let chaseDraws = null;
let crossed = false;
let sawStraggle = false;
const limit = spawnedAt + CONFIG.STRAGGLER_CULL_S + 1;
let guard = 0;
while (stray.active && g.time < limit && guard++ < 60 * 30) {
  const before = g.time;
  g.setInput(0, { mx: 0, my: 0 });
  g.tick();
  if (!sawStraggle && stray.straggle) {
    sawStraggle = true;
    const waited = g.time - spawnedAt;
    if (waited >= CONFIG.STRAGGLER_CHASE_S - dt && waited <= CONFIG.STRAGGLER_CHASE_S + dt * 2) {
      ok(`chase arms at ${waited.toFixed(3)}s (the rule is ${CONFIG.STRAGGLER_CHASE_S}s)`);
    } else fail(`chase armed at ${waited.toFixed(3)}s, want ${CONFIG.STRAGGLER_CHASE_S}s`);
    chaseDraws = draws;
  }
  if (sawStraggle && !crossed && stray.x < wallX) {
    crossed = true;
    const movedFor = g.time - (spawnedAt + CONFIG.STRAGGLER_CHASE_S);
    if (chaseDraws !== null && draws === chaseDraws) ok('crossing the wall added no sim.rng draws');
    else fail(`the chase drew ${draws - (chaseDraws || 0)} times from sim.rng while crossing`);
    ok(`through the wall ${movedFor.toFixed(2)}s after the chase armed (x ${stray.x.toFixed(0)}, wall at ${wallX.toFixed(0)})`);
    // Park it back in the pocket so the player never walks the kill in, and
    // so the body is still alive when the 20s cull arrives.
    stray.spd = 0;
    stray.x = wallX + 400;
    stray.y = 80;
    g.projPool.clear();
  }
  if (!stray.straggle && g.time - spawnedAt > 3 && !rightOfWall()) {
    fail(`crossed the wall at t=${(g.time - spawnedAt).toFixed(2)}s, before the chase`);
    break;
  }
  void before;
}

if (!sawStraggle) fail('the walled enemy never started chasing');
if (!crossed) fail('the chase never carried it through the wall');
if (stray.active) fail(`still alive at t=${(g.time - spawnedAt).toFixed(2)}s — the 20s cull did not fire`);
else {
  const diedAt = g.time - spawnedAt;
  if (diedAt <= CONFIG.STRAGGLER_CULL_S + dt) ok(`culled at ${diedAt.toFixed(3)}s after the last spawn (the rule is ${CONFIG.STRAGGLER_CULL_S}s)`);
  else fail(`culled late, at ${diedAt.toFixed(3)}s`);
  const puff = (g.fx.culls || []).find(d => d.x != null && d.y != null);
  if (puff) ok('cull emits an fx.culls puff');
  else fail('cull did not emit an fx.culls puff');
}

if (boss.active) ok('the boss is still standing — bosses are chased, not culled');
else fail('the boss was culled');
if (pylon.active) ok('the ward pylon is still standing — scripted structures are not culled');
else fail('the pylon was culled');

const gold = g.payout.gold;
const xp = g.payout.xp;
if (gold >= 1 && xp >= 1) ok(`cull paid the normal loot into the fight tally (gold ${gold}, xp ${xp})`);
else fail(`cull paid gold ${gold}, xp ${xp} — a skulker is worth 1 material and 1 xp`);
if (p.kills === 0) ok('the cull did not credit the player a kill');
else fail(`player.kills is ${p.kills} — the cull was credited`);
if (g.pickups.length >= 1) ok(`loot is on the ground (${g.pickups.length} pickup${g.pickups.length === 1 ? '' : 's'})`);
else fail('no pickup dropped');

if (g.pickups.length) {
  const mats = p.materials;
  const pxp = p.xp;
  p.x = g.pickups[0].x;
  p.y = g.pickups[0].y;
  for (let i = 0; i < 40; i++) { g.setInput(0, { mx: 0, my: 0 }); g.tick(); }
  if (p.materials > mats && p.xp > pxp) ok(`picking it up pays materials (${mats} -> ${p.materials}) and xp (${pxp.toFixed(1)} -> ${p.xp.toFixed(1)})`);
  else fail(`pickup did not pay (materials ${mats} -> ${p.materials}, xp ${pxp} -> ${p.xp})`);
  if (p.kills === 0) ok('collecting the cull loot still is not a kill');
  else fail(`collecting the loot raised kills to ${p.kills}`);
}

// The chase flag is cleared when the fight ends, including on a body the
// cull was not allowed to touch.
pylon.straggle = true;
g._clearFight();
if (pylon.straggle === false && g.straggleCullAt === null) ok('fight end clears the chase flag and the cull clock');
else fail(`after clear: straggle=${pylon.straggle} cullAt=${g.straggleCullAt}`);

// ---- stagger: farthest first, six at once, the rest on the next second ----
{
  const s = enter();
  const p = s.players[0];
  p.x = 140;
  p.y = s.H / 2;
  const pairX = p.x + CONFIG.STRAGGLER_NEAR + 40;
  const pair = [
    s.spawnEnemyById('skulker', pairX, p.y, {}),
    s.spawnEnemyById('skulker', pairX, p.y, {}),
  ];
  const far = [];
  for (let i = 1; i <= 5; i++) {
    const x = pairX + 80 * i;
    far.push(s.spawnEnemyById('skulker', Math.min(x, s.W - 80), p.y - 30, {}));
  }
  for (const e of [...pair, ...far]) { e.awayT = CONFIG.STRAGGLER_CHASE_S; e.spd = 0; e.nestShielded = true; }
  s.setInput(0, { mx: 0, my: 0 });
  s.tick();
  const chasing = [...s.enemyPool].filter(e => e.straggle);
  const waited = pair[1];
  const want = new Set([...far, pair[0]].map(e => e.id));
  const got = new Set(chasing.map(e => e.id));
  const same = want.size === got.size && [...want].every(id => got.has(id));
  if (chasing.length === CONFIG.STRAGGLER_CHASE_CAP && same && !waited.straggle) {
    ok(`first batch is the ${CONFIG.STRAGGLER_CHASE_CAP} farthest (the nearer tie keeps the lower id ${pair[0].id}, holds ${waited.id})`);
  } else {
    fail(`batch ${chasing.map(e => e.id).join(',')} want ${[...want].join(',')} waiting ${waited.id} straggle=${waited.straggle}`);
  }
  const row = s.getSnapshot().enemies.find(e => e[0] === far[far.length - 1].id);
  if (row && (row[5] & 64)) ok('chase flag rides snapshot bit 64');
  else fail(`snapshot flags for a chaser: ${row && row[5]}`);
  // A free slot does not fill until the next second.
  s.enemyPool.release(far[0]);
  const batchAt = s.straggleBatchAt;
  s.tick();
  if (!waited.straggle) ok('a freed slot waits for the next second');
  else fail('the waiting enemy started on the tick a slot opened');
  let guard = 0;
  while (!waited.straggle && s.time + 1e-6 < batchAt && guard++ < 120) s.tick();
  if (waited.straggle && Math.abs(s.time - batchAt) <= dt * 2) {
    ok(`next batch starts ${ (s.time - (batchAt - CONFIG.STRAGGLER_PROMOTE_S)).toFixed(3)}s later, still farthest-first`);
  } else fail(`next batch at t=${s.time.toFixed(3)} batchAt=${batchAt && batchAt.toFixed(3)} straggle=${waited.straggle}`);
}

// ---- the 20s cull waits while more than 8 are alive ----
{
  const s = enter();
  const bodies = [];
  for (let i = 0; i < 8; i++) {
    const e = s.spawnEnemyById('skulker', 200 + i * 30, 200, {});
    e.spd = 0; e.nestShielded = true;
    bodies.push(e);
  }
  const boss = s.spawnEnemyById('skulker', 500, 400, {});
  boss.boss = true; boss.bossDef = { name: 'Stub', color: '#fff' }; boss.bs = {}; boss.spd = 0;
  s.lastSpawnAt = s.time - CONFIG.STRAGGLER_CULL_S;
  s.setInput(0, { mx: 0, my: 0 });
  s.tick();
  if (bodies.every(e => e.active) && boss.active) ok(`no cull while ${s.enemyPool.count} are alive (the gate is ${CONFIG.STRAGGLER_CULL_ALIVE})`);
  else fail(`culled early with ${bodies.filter(e => e.active).length} ordinary still listed`);
  s.enemyPool.release(bodies[0]);
  s.tick();
  const ordinaryLeft = bodies.slice(1).filter(e => e.active).length;
  if (ordinaryLeft === 0 && boss.active) ok('dropping to 8 alive culls the ordinary bodies and leaves the boss');
  else fail(`after the gate: ordinary left ${ordinaryLeft}, boss ${boss.active}`);
  const puff = s.fx.culls || [];
  if (puff.length === 7) ok(`dissolve puff on each culled body (${puff.length})`);
  else fail(`expected 7 fx.culls puffs, got ${puff.length}`);
  s.tick();
  const back = decodeSnap(encodeSnap(s.getSnapshot()));
  const wired = back.fx.culls || [];
  if (wired.length === 7 && wired.every(c => c.x > 0 && c.r > 0)) ok('the seven puffs pack onto the wire the same way deaths do');
  else fail(`wire carried ${wired.length} puffs`);
}

// ---- a normal clear waits half a second, and leaves the floor loot on the floor ----
{
  const s = new Sim({ seed: 11, party: [
    { idx: 0, key: 'k', name: 'K', charId: 'toh_samurai', color: '#fff' },
    { idx: 1, key: 'm', name: 'M', charId: 'toh_samurai', color: '#fff' },
  ] });
  const id = s.reachableNodes()[0];
  s._travelTo(id);
  s.god = true;
  s.wave.done = true;
  s.spawnQueue.length = 0;
  for (const e of [...s.enemyPool]) s.enemyPool.release(e);
  s.projPool.clear();
  s.pickups.length = 0;
  const a = s.players[0], b = s.players[1];
  a.x = 180; a.y = s.H / 2;
  b.x = 640; b.y = s.H / 2;
  s._dropMaterial(860, s.H / 2, 4, 1);
  const beforeA = a.materials, beforeB = b.materials;
  s.setInput(0, { mx: 0, my: 0 });
  s.setInput(1, { mx: 0, my: 0 });
  s.tick();
  if (!s.cleared) ok('the clear screen waits after the last enemy is gone');
  else fail('the clear opened on the win tick');
  const armedAt = s.time;
  let guard = 0;
  while (!s.cleared && guard++ < 90) s.tick();
  const held = s.time - armedAt;
  if (s.cleared && held >= CONFIG.STRAGGLER_CLEAR_HOLD_S - dt && held <= CONFIG.STRAGGLER_CLEAR_HOLD_S + dt * 2) {
    ok(`clear screen opens ${held.toFixed(3)}s after the win`);
  } else fail(`clear hold ${held.toFixed(3)}s cleared=${s.cleared}`);
  // Owner ruling, 15 Dec 2026: the clear no longer vacuums the floor. The drop
  // stays where it fell and nobody is credited until somebody walks over it.
  const rc = s.events.filter(e => e.k === 'roomClear').pop();
  if (rc && rc.lost === 0 && s.pickups.length === 1 && b.materials === beforeB && a.materials === beforeA && rc.onFloor >= 4) {
    ok(`the clear leaves floor loot where it fell (◆ ${rc.onFloor} on the floor) and credits nobody`);
  } else {
    fail(`clear: a=${a.materials - beforeA} b=${b.materials - beforeB} lost=${rc && rc.lost} onFloor=${rc && rc.onFloor} pickups=${s.pickups.length}`);
  }
}

// HORDE PACE: THE WAVE ENDS ON THE TIMER (user ruling 2 Nov 2026,
// pace-spec.md §3 and §5). On a horde map, at w.t >= dur every FODDER body
// still standing dies with its loot and no kill credit, queued fodder never
// lands, and what is left (specials) is sent straight at the party. The 4 s
// chase and 20 s cull above now only ever see specials and scripted bodies.
{
  const { Sim: RealSim } = await import('../js/game.js');
  const { isOnboardingNode } = await import('../js/arenas.js');
  const { enemyRole } = await import('../js/content/regions-enemies.js');
  const s = new RealSim({ seed: 777, regionIndex: 1, party: [{ idx: 0, key: 'k', name: 'K', charId: 'toh_samurai', color: '#fff' }] });
  const q = s.players[0];
  if (q.openingOffer) s.uiAction(0, { kind: 'opening', id: q.openingOffer[0].id });
  const starts = s.reachableNodes();
  s.uiAction(0, { kind: 'pickNode', nodeId: starts.find(id => isOnboardingNode(1, s.floor.nodes[id])) ?? starts[0] });
  s.god = true;
  q.loadout.fill(null);                     // nobody dies to the player: the timer does the work
  if (!s.wave || !s.wave.horde) fail('horde cull fixture did not enter a horde wave');
  else {
    let guard = 0;
    while (s.wave.t + 1 / 60 < s.wave.dur && guard++ < 60 * 40) { s.setInput(0, { mx: 0, my: 0 }); s.tick(); }
    const fodderBefore = [...s.enemyPool].filter(e => enemyRole(e.def) === 'fodder').length;
    const specialsBefore = [...s.enemyPool].filter(e => enemyRole(e.def) !== 'fodder').length;
    const kills0 = s.payout.kills, gold0 = s.payout.gold, q0 = q.kills || 0;
    s.setInput(0, { mx: 0, my: 0 }); s.tick(); s.tick();
    const fodderAfter = [...s.enemyPool].filter(e => enemyRole(e.def) === 'fodder').length;
    const { ENEMY_BY_ID } = await import('../js/content/enemies.js');
    const queuedFodder = s.spawnQueue.filter(x => !x.elite && enemyRole(ENEMY_BY_ID[x.id]) === 'fodder').length;
    const specialsAfter = [...s.enemyPool].filter(e => enemyRole(e.def) !== 'fodder');
    if (s.wave.done && fodderBefore > 0 && fodderAfter === 0 && s.hordeCulled >= fodderBefore) {
      ok(`horde timer cull: ${fodderBefore} fodder standing at t ${s.wave.dur}s, 0 a tick later (${s.hordeCulled} culled)`);
    } else fail(`horde timer cull: fodder ${fodderBefore} -> ${fodderAfter}, culled ${s.hordeCulled}, wave done ${s.wave.done}`);
    if (s.payout.gold > gold0 && (q.kills || 0) === q0) ok(`culled fodder paid its loot (gold ${gold0} -> ${s.payout.gold}) with no kill credit`);
    else fail(`cull payout gold ${gold0} -> ${s.payout.gold}, player kills ${q0} -> ${q.kills}`);
    if (specialsAfter.length === specialsBefore && specialsAfter.every(e => e.straggle)) ok(`specials survive the cull and come to the party: ${specialsAfter.length} chasing`);
    else fail(`specials after cull: ${specialsAfter.length} (was ${specialsBefore}), chasing ${specialsAfter.filter(e => e.straggle).length}`);
    if (queuedFodder === 0) ok('no fodder lands after the timer'); else fail(`${queuedFodder} fodder still queued after the timer`);

    // THE SPECIAL CULL (Designer ruling 2 Nov 2026): HORDE_SPECIAL_CHASE_S after
    // the timer the specials die too, with loot and no credit — and so do
    // landmark-ROLE enemies (Designer call 2 Nov 2026, HORDE_CULL_LANDMARK_ROLE).
    // Objectives stay: a boss, a landmark opted out with `cullExempt`, and a
    // landmark stamped as the room's clear objective.
    const landmark = s.spawnEnemyById('pnw_bark_hulk', q.x + 300, q.y, {});
    const objLandmark = s.spawnEnemyById('pnw_bark_hulk', q.x, q.y + 300, { cullExempt: true });
    const clearLandmark = s.spawnEnemyById('pnw_elk', q.x, q.y - 300, { clearObjective: true });
    const boss = s.spawnEnemyById('pnw_cedar_warden', q.x - 300, q.y, {});
    boss.boss = true; boss.bossDef = { name: 'Stub', color: '#fff' }; boss.bs = {}; boss.spd = 0;
    landmark.spd = 0; objLandmark.spd = 0; clearLandmark.spd = 0;
    if (enemyRole(landmark.def) === 'landmark' && enemyRole(clearLandmark.def) === 'landmark') ok('bark hulk and elk are landmark-role');
    else fail(`landmark roles: ${enemyRole(landmark.def)}, ${enemyRole(clearLandmark.def)}`);
    const specials = specialsAfter.filter(e => e.active);
    const sc0 = s.hordeSpecialCulled || 0, gold1 = s.payout.gold, k1 = q.kills || 0;
    const tEnd = s.time;
    let early = false;
    while (s.time < tEnd + CONFIG.HORDE_SPECIAL_CHASE_S - 0.1) { s.setInput(0, { mx: 0, my: 0 }); s.tick(); if (specials.some(e => !e.active)) early = true; }
    const heldOn = specials.filter(e => e.active && e.straggle).length;
    for (let i = 0; i < 20; i++) { s.setInput(0, { mx: 0, my: 0 }); s.tick(); }
    const stillUp = specials.filter(e => e.active).length;
    if (specials.length > 0 && !early && heldOn === specials.length) ok(`specials chase for the full ${CONFIG.HORDE_SPECIAL_CHASE_S} s before the cull (${heldOn} chasing)`);
    else fail(`special chase window: ${specials.length} specials, early deaths ${early}, chasing at ${CONFIG.HORDE_SPECIAL_CHASE_S} s ${heldOn}`);
    if (stillUp === 0 && (s.hordeSpecialCulled || 0) - sc0 >= specials.length && s.payout.gold > gold1 && (q.kills || 0) === k1) {
      ok(`then die with their loot and no credit: ${(s.hordeSpecialCulled || 0) - sc0} specials culled, gold ${gold1} -> ${s.payout.gold}`);
    } else fail(`special cull: ${stillUp} still up, culled ${(s.hordeSpecialCulled || 0) - sc0}, gold ${gold1} -> ${s.payout.gold}, kills ${k1} -> ${q.kills}`);
    if (!landmark.active) ok('an ordinary landmark-role enemy is culled with the specials');
    else fail('an ordinary landmark (bark hulk) survived the special cull');
    if (objLandmark.active && clearLandmark.active && boss.active) ok('objectives survive the special cull: the boss, a cullExempt landmark, the room\'s clear-objective landmark');
    else fail(`objective culled: cullExempt landmark ${objLandmark.active}, clearObjective landmark ${clearLandmark.active}, boss ${boss.active}`);
    // Pooled slots must not inherit the opt-out.
    objLandmark.boss = false;
    s._killEnemy(objLandmark, null);
    const recycled = s.spawnEnemyById('pnw_bark_hulk', q.x, q.y + 300, {});
    if (!recycled.cullExempt && !recycled.clearObjective) ok('cullExempt / clearObjective do not ride a recycled pool slot');
    else fail(`recycled slot kept cullExempt ${recycled.cullExempt} clearObjective ${recycled.clearObjective}`);
  }
}

console.log(failures ? `\n${failures} STRAGGLER FAILURE(S)` : '\nSTRAGGLERS CHASE, THEN THE FIGHT ENDS');
process.exit(failures ? 1 : 0);
