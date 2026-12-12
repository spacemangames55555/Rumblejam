// AFTER A FIGHT, ONE PANEL AT A TIME, IN ONE ORDER — and the wave's clock is
// on screen. In the real page.
//
//   PEERJS_LOCAL=… node --experimental-websocket tools/endroom_order_test.mjs
//
// Reported from a playtest, 12 Dec 2026: "the end of the round sequence of
// spending skill points, buying items, and the champion spoils selection … is
// not clear and seems to change order at times", and "at the end of the round
// all the enemies just die".
//
// Measured before the fix, in this page: the champion spoils opened the moment
// the room cleared, at z-index 20 — under the level-up cards (30) and the skill
// panel (26), over the shop (10) — and nothing held the rest back while they
// were up. So an elite room with level-ups read cards → skill points → spoils →
// shop with the spoils visible underneath the whole time, and an elite room
// without them read spoils → shop. And the horde wave ends on a timer that was
// on nobody's screen, so the cull read as enemies dying on their own.
//
// Asserted here, by what is ON TOP of the page as a player resolves each panel:
//   1. an elite room with level-ups and points: cards → spoils → skill points →
//      shop, never two of those panels showing at once, and the step strip
//      names the panel that is up
//   2. a plain room: cards → skill points → shop, and the strip has no spoils
//   3. a horde room: the HUD shows the wave clock, and the timer's end is
//      announced
const REPO = process.cwd();
const { Page, bootHttpd, bootRelay, startRun, sleep, loadPeerjs } = await import(REPO + '/tools/cdp_harness.mjs');
const { CONFIG } = await import(REPO + '/js/config.js');

let failures = 0;
const ok = m => console.log(`✓ ${m}`);
const fail = m => { failures++; console.log(`✗ ${m}`); };

const PORT = 8791;
bootHttpd(PORT); await sleep(800);
const relay = await bootRelay(9997);
let dbg = 9530;
const URL = `http://localhost:${PORT}/index.html?peerhost=localhost&peerport=${relay.port}&peersecure=0&seed=4242`;
const PANELS = { 'overlay-levelup': 'cards', 'overlay-treasure': 'spoils', 'overlay-skills': 'skills', 'overlay-shop': 'shop' };
const STRIP_NAME = { cards: 'Level up', spoils: 'Champion spoils', skills: 'Skill points', shop: 'Shop' };

async function intoRoom(P, kind) {
  await P.goto(URL);
  await P.exec(`localStorage.clear(); return 1;`);
  await P.goto(URL);
  await P.waitFor(`return !document.getElementById('screen-title').classList.contains('hidden') ? 1 : 0`, 10000, 'title');
  await P.exec(`document.getElementById('name-input').value='P'; document.getElementById('btn-host').click(); return 1;`);
  await P.waitFor(`return (window.uv.lobby && window.uv.lobby.code) || ''`, CONFIG.ROOM_REGISTER_BUDGET_MS + 3000, 'room');
  await P.exec(`document.querySelector('.char-card[data-char="toh_necromancer"]').click(); return 1;`);
  await sleep(300);
  await startRun(P, 1);
  await P.waitFor(`return document.querySelector('#overlay-opening .offer-card') ? 1 : 0`, 8000, 'opening');
  await P.exec(`document.querySelector('#overlay-opening .offer-card').click(); return 1;`);
  await sleep(500);
  await P.exec(`const s = window.uv.sim; const n = s.floor.nodes.find(n => n.kind === '${kind}' && n.col > 0); s._travelTo(n.id); return 1;`);
  await P.waitFor(`return window.uv.sim.phase==='arena' ? 1 : 0`, 12000, 'arena');
  await sleep(1200);
  await P.exec(`window.uv.sim.god = true; return 1;`);
}

// Resolve the end of the room the way a player does and record what was on
// top at each step, what else was showing, and what the strip said.
async function walkEnd(P) {
  const steps = [];
  let last = null, still = 0, stacked = [], stripWrong = [];
  for (let t = 0; t < 500; t++) {
    const st = await P.exec(`
      const ids = ${JSON.stringify(Object.keys(PANELS))};
      const vis = ids.filter(id => { const el = document.getElementById(id); return el && !el.classList.contains('hidden') && el.offsetParent !== null; });
      let top = null, tz = -1;
      for (const id of vis) { const z = parseInt(getComputedStyle(document.getElementById(id)).zIndex) || 0; if (z >= tz) { tz = z; top = id; } }
      const strip = document.getElementById('endroom-steps');
      const now = strip && !strip.classList.contains('hidden') ? strip.querySelector('.es-step.now') : null;
      return { vis, top, now: now ? now.textContent : null, banner: !document.getElementById('hud-banner').classList.contains('hidden') };`);
    const name = st.top ? PANELS[st.top] : null;
    if (st.vis.length > 1) stacked.push(st.vis.map(v => PANELS[v]).join('+'));
    if (name && st.now && st.now !== STRIP_NAME[name]) stripWrong.push(`${name} up, strip says "${st.now}"`);
    if (name && name !== last) { steps.push(name); last = name; still = 0; } else still++;
    if (name === 'cards') await P.exec(`const c = document.querySelector('#overlay-levelup .offer-card'); if (c) c.click(); return 1;`);
    else if (name === 'spoils') await P.exec(`const c = document.querySelector('#overlay-treasure .offer-card'); if (c) c.click(); return 1;`);
    else if (name === 'skills' && still > 3) await P.exec(`const b = document.getElementById('skills-close'); if (b) b.click(); return 1;`);
    else if (name === 'shop' && still > 2) break;
    await sleep(100);
  }
  return { steps, stacked: [...new Set(stacked)], stripWrong: [...new Set(stripWrong)] };
}

async function scenario(label, kind, levels, want) {
  const P = await new Page('end', dbg++, loadPeerjs()).open();
  try {
    await intoRoom(P, kind);
    if (levels) await P.exec(`const s = window.uv.sim; s._collectMaterial(s.players[window.uv.myIdx], 400); return 1;`);
    await sleep(200);
    const pts = await P.exec(`return window.uv.sim.players[window.uv.myIdx].skillPoints;`);
    await P.exec(`window.uv.sim.debug('F3'); return 1;`);
    const r = await walkEnd(P);
    const order = r.steps.join(' → ');
    if (order === want.join(' → ')) ok(`${label}: ${order}`);
    else fail(`${label}: the panels came ${order || '(none)'}, want ${want.join(' → ')} (${pts} skill point(s) unspent at the clear)`);
    if (!r.stacked.length) ok(`${label}: never two end-of-room panels on screen at once`);
    else fail(`${label}: panels shown together: ${r.stacked.join(', ')}`);
    if (!r.stripWrong.length) ok(`${label}: the step strip named the panel that was up, every time`);
    else fail(`${label}: the strip disagreed with the screen: ${r.stripWrong.join('; ')}`);
    const stripText = await P.exec(`const s = document.getElementById('endroom-steps'); return s ? s.textContent : '';`);
    const spoilsListed = stripText.includes('Champion spoils');
    if (spoilsListed === want.includes('spoils')) ok(`${label}: the strip ${spoilsListed ? 'lists' : 'leaves out'} champion spoils, as this room ${want.includes('spoils') ? 'gives' : 'does not give'} them`);
    else fail(`${label}: the strip ${spoilsListed ? 'lists' : 'omits'} champion spoils in a room that ${want.includes('spoils') ? 'gives' : 'does not give'} them`);
  } catch (err) { fail(`${label}: crashed — ${err.message.slice(0, 200)}`); }
  P.close();
}

await scenario('an elite room with level-ups', 'elite', true, ['cards', 'spoils', 'skills', 'shop']);
await scenario('a plain room with level-ups', 'combat', true, ['cards', 'skills', 'shop']);

// ---- the wave clock ----
{
  const P = await new Page('clock', dbg++, loadPeerjs()).open();
  try {
    await intoRoom(P, 'combat');
    const early = await P.exec(`return document.getElementById('enemy-counter').textContent;`);
    const m = /⏱\s*(\d+)s/.exec(early);
    const left = await P.exec(`return window.uv.sim.waveLeft();`);
    if (m && Math.abs(+m[1] - left) <= 1.5) ok(`the HUD shows the wave clock while the wave runs ("${early.trim()}", ${left.toFixed(1)} s left on the sim)`);
    else fail(`the HUD's enemy counter reads "${early}" with ${left} s left on the wave — no clock`);
    await P.exec(`const s = window.uv.sim; s.wave.t = s.wave.dur - 0.5; return 1;`);
    await P.waitFor(`return /TIME/.test(document.getElementById('hud-banner').textContent) ? 1 : 0`, 3000, 'TIME banner').catch(() => null);
    const ban = await P.exec(`return document.getElementById('hud-banner').textContent;`);
    if (/TIME/.test(ban)) ok(`the timer's end is announced: "${ban.trim()}"`);
    else fail(`the wave timer ran out with no announcement (banner: "${ban}")`);
  } catch (err) { fail(`wave clock: crashed — ${err.message.slice(0, 200)}`); }
  P.close();
}

relay.proc.kill();
console.log(failures ? `\n${failures} END-OF-ROOM FAILURE(S)` : '\nAFTER A FIGHT THE PANELS COME ONE AT A TIME IN ONE ORDER, AND THE WAVE CLOCK IS ON SCREEN');
process.exit(failures ? 1 : 0);
