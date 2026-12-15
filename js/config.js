// UNDERVAULT — global tuning constants and palette. All numbers referenced by the
// simulation live here or in js/content/ data modules.

export const DEV = true; // enables F1–F7 debug keys (host only; see README). Set false for clean runs.

// A LIFETIME THAT IS NOT A CLOCK. `formT` and `shieldT` are countdowns, and a
// persistent state — a form held for as long as its skill is slotted — has to
// sit in those same fields without pretending to be one. `Infinity` would work
// by float accident (`Infinity - dt` is `Infinity`) and an accident is not a
// statement: it reads as "a very long duration" to anyone scanning an expiry
// path, and it leaves "is this persistent?" untestable. A named sentinel is
// checkable by identity, which is what the guard in `tickForm` and the teardown
// in `exitPersistent` both do.
//
// Outside CONFIG because it is not tunable — it is the absence of a duration.
export const PERSIST_T = Number.POSITIVE_INFINITY;

export const CONFIG = {
  TICK_RATE: 60,
  DT: 1 / 60,
  SNAPSHOT_HZ: 15,
  INPUT_HZ: 30,
  INTERP_DELAY_MS: 120,

  ROOM_W: 1280,
  ROOM_H: 720,
  WALL: 36,            // wall thickness
  DOOR_W: 120,         // door gap width

  // FLOORS IS GONE. A run is one region and a region is one tree; there is no
  // floor to count. The world axis that replaced `FLOOR_HP_MULT` is authored
  // per region band in js/regions.js, because §4.3 asks for it to be authored
  // rather than computed from a global curve.
  ROOMS_MIN: 10,
  ROOMS_MAX: 13,

  BASE_SPEED: 300,     // u/s at Speed 0%
  PLAYER_RADIUS: 16,
  PICKUP_RADIUS: 60,
  MAGNET_SPEED: 900,
  CONTACT_COOLDOWN: 0.8,   // s between contact hits from one enemy
  INVULN_AFTER_HIT: 0.35,  // brief player i-frames after any hit

  // ---- crit (§9.5) ----
  // REFLEX DRIVES CRIT CHANCE. Reflex is the variance stat — a chance-based
  // outlier outcome on defence — and crit is the same thing on offence, which
  // makes it two-sided and creates the decision Ferocity cannot: Ferocity buys
  // damage, Reflex buys the chance of much more. Ferocity was rejected for this
  // job precisely because it already multiplies all composed damage, so one
  // point would have bought flat damage and variance damage together and
  // compounded into a strictly dominant stat — which breaks §1.1's trade-off
  // pillar and poisons §9.2's penalty roll, since a penalty into a dominant
  // stat is always the worst roll and the randomness stops mattering.
  //
  // THE RATE IS AN ASSUMPTION, not a ruling. Half a point of crit chance per
  // point of Reflex means a Reflex build at the DODGE_CAP of 60 carries 30%
  // crit alongside 60% dodge. It is set low deliberately: Reflex now pays on
  // both sides of the fight, and the conservative number is the one that can be
  // raised after measurement rather than walked back after a patch.
  CRIT_CHANCE_PER_REFLEX: 0.5,   // % crit chance per point of Reflex
  CRIT_MULT_BASE: 2,             // damage multiplier on a crit, before items

  // ---- skill-era summons (js/minions.js) ----
  // Engine-wide limits and shared kinematics, matching GDD §8.5. Per-summon
  // magnitudes — hp, damage, duration, counts — are NOT here: they live in each
  // tree's TUNING block and arrive on the compose step, so a Necromancer
  // skeleton and a Druid wolf differ as data.
  //
  // THERE IS NO SUMMON SLOT POOL. §8.5 gives the Druid a pack size equal to how
  // many animal skills it took, and the Necromancer capacity from rank alone.
  // SUMMON_SLOTS_BASE and SUMMON_SLOT_CAP lived here and are deleted: they were
  // invented to fix a problem the design does not have, and a shared pool
  // silently couples two engines the section keeps deliberately opposite. If a
  // future class needs standing capacity, it belongs to that class's engine.
  // A taunted enemy swings at the minion holding it from a little further out
  // than body-on-body: `rushMove` targets 240u PAST what it is chasing, so an
  // enemy converging on a minion passes through a near-miss rather than
  // settling into contact. Measured closest approach without this: 44u against
  // a 25u contact sum, which is a taunt that redirects and never lands.
  MINION_CONTACT_REACH: 26,
  MINION_CAP_PER_PLAYER: 64,   // runaway backstop only — §8.5 caps nothing by design
  MINION_SPEED: 250,           // u/s; below BASE_SPEED so a pack cannot outrun its owner
  MINION_AGGRO_RANGE: 420,     // how far a chaser will look for something to fight
  MINION_HEEL_RANGE: 70,       // with nothing to fight, this close to the owner is close enough
  MINION_ORBIT_RATE: 1.6,      // rad/s for orbiters
  MINION_ORBIT_LERP: 8,        // how hard an orbiter corrects toward its station
  // How many of the Priest's marks a marked BOSS counts as (R-22, 17 Nov 2026).
  // The marks engine counts marked ENEMIES, so against a lone boss it sat at 1
  // of its 7, and the Priest took ×1.5–2.0 the roster's time to kill a boss. A
  // boss is a room's worth of judgment: 7 is the engine's reference maximum.
  BOSS_MARK_WEIGHT: 7,
  MINION_CONTACT_CD: 1.5,      // s between contact hits onto one minion (1 until R-13: a body in a crowd took a full hit every second)
  // A TELEGRAPHED HIT IS A QUESTION ASKED OF THE PLAYER'S FEET, and a minion
  // cannot answer it. A zone fills, the player reads it and steps out; a wolf
  // stands in it, because standing next to what it is biting is its whole
  // behaviour. Taking the hit in full, the pack was deleted by the first
  // landmark circle of every late room (region 8's are 216-292 a hit against
  // a 100-health wolf) and then sat out a 23-second revive: measured, the
  // Druid's beasts stood 19-23% of a region-8 room (R-13, 16 Nov 2026).
  // So a minion takes this share of a telegraphed hit. Contact damage is
  // untouched: a body that walks into a crowd pays what the crowd deals.
  MINION_TELEGRAPH_TAKEN: 0.25,
  // A pack reads as a pack at roughly 3 body-widths apart; minion radius is 10,
  // so bodies touch at 20 and this leaves daylight between them without
  // scattering them off the target. The force is well under MINION_SPEED so
  // separation nudges the formation and never overrides the chase.
  MINION_SEPARATION: 58,       // u; closer than this and packmates push apart
  MINION_SEPARATION_FORCE: 95, // u/s of sideways push at full overlap

  // ---- soul tokens ----
  // A world resource read by the ON_TOKEN trigger. Not a Necromancer field: any
  // enemy death can leave one and any class's skill may read one.
  //
  // EVERY enemy death drops one, and there is no cap and no roll (§8.5). The
  // Necromancer's cost is the cold start — a room begins with no tokens because
  // nothing has died in it yet — not scarcity within the fight.
  SOUL_TOKEN_TTL: 30,          // s before it fades

  // ---- structure relocation (turrets/drones follow their owner) ----
  // "Off the owner's screen" is judged against a box GENEROUSLY larger than
  // any real viewport (the renderer shows ROOM_W×ROOM_H of world at the
  // narrow axis and more on wide monitors, up to ~21:9). Erring large means
  // a structure the owner can actually see never packs itself up.
  STRUCT_OFFSCREEN_W: 2100,
  STRUCT_OFFSCREEN_H: 1180,
  STRUCT_CHANNEL_S: 3,      // stand still this long to recall off-screen structures
  STRUCT_REDEPLOY_S: 0.5,   // packed → back online near the owner
  STRUCT_SCATTER: 46,       // ring radius so multiple structures don't stack

  // solo difficulty: a lone player faces +15% count and +15% enemy HP on top
  // of every other scaling knob (co-op curves, floor, patch multipliers)
  SOLO_SPAWN_MULT: 1.15,
  SOLO_HP_MULT: 1.15,

  REVIVE_TIME: 3,
  REVIVE_RADIUS: 70,
  REVIVE_HP: 0.5,          // revived at 50% max HP
  DOOR_COUNTDOWN: 3,

  DODGE_CAP: 60,
  // THE SPEED CAP (R-23, 12 Dec 2026): bonus move speed tops out at +40%.
  // Base speed (300) already outruns every enemy in the game; uncapped speed
  // stacks reached +60% by region 7 (fastest class +94%), the fastest fodder
  // was a third of the player's speed, and a playtest said speed boosts were
  // too strong and the fights rarely dangerous. Negative speed is not capped.
  SPEED_BONUS_CAP: 40,
  // THE ASSASSIN'S KILLBOX. A trap is a world entity on every tick, so the cap is
  // a perf floor before it is a balance one — the same reason the Sundian's coral
  // is capped at eight. Placing past the cap retires the OLDEST trap, so a
  // killbox is a rolling set rather than a refusal the player cannot see.
  TRAP_CAP: 6,
  // How close a cast has to be to a trap to set it off. Read by `detonateTraps`.
  TRAP_DETONATE_RANGE: 190,
  // THE HUNTER'S TWO BODIES. The engine is the SPAN between the Hunter and its
  // nearest beast, in bands rather than raw pixels so a `scaleWith` step reads a
  // legible number. One band per 90 units, capped at six — six bands is 540, a
  // little over half the arena's short axis, which is as far apart as two bodies
  // can be and still be fighting the same room.
  SPREAD_UNIT: 90, SPREAD_CAP: 6,
  // THE MONK'S CHI LOOP. Here rather than in the Chi tree's TUNING for the same
  // reason the killbox constants are: the engine ships and gates BEFORE the
  // content that spends it, so its numbers cannot live in a file that does not
  // exist yet. The tree's TUNING carries skill numbers only.
  //
  // CHI_PER_DAMAGE is the fill rate — one point of Chi per two damage dealt, so
  // a full pool is roughly 80 damage of work and a single spend is a few
  // seconds of fighting rather than a whole engagement.
  CHI_PER_DAMAGE: 0.5,
  CHI_CAP: 40,
  // THE STEP THAT MAKES ZERO A CLIFF (§8.3). `p.engines.chi` publishes 0 at zero
  // Chi and `chi + CHI_FOCUS_STEP` above it, so the first point is worth six and
  // every point after it is worth one. Nothing multiplies a damage number by
  // less than one anywhere; the tree is authored at the floor and this is the
  // bonus on top of it.
  CHI_FOCUS_STEP: 5,
  // The leak. Chi bleeds only once the Monk has gone CHI_IDLE_SECONDS without
  // landing a hit, so the decay never fights the loop while the loop is running
  // — it exists to stop a full pool being carried down a quiet corridor.
  CHI_IDLE_SECONDS: 3,
  CHI_DECAY_PER_SEC: 4,
  // THE SAVAGE'S CASCADE. Advanced by VARIETY rather than by order — see the
  // ruling in §8.3, and the measurement that forced it. A fire by a skill other
  // than the one before it banks a rank; the same skill twice resets to zero.
  //
  // The cooldown term is §8.3's, implemented exactly as specified: each rank
  // removes CASCADE_CD_RATE of the REMAINING REDUCIBLE cooldown, which is the
  // part above the floor. So
  //
  //     cd = base * (FLOOR + (1 - FLOOR) * (1 - RATE)^ranks)
  //
  // and the reduction is ASYMPTOTIC — it approaches the floor at every finite
  // rank and reaches it at none. That is the property that lets ranks be
  // uncapped, and it is the reason cascade is the one exemption from the
  // no-cooldown-reduction rule (§4.2, §9.2). A linear 8%-of-base per rank would
  // cross zero at rank 12.5; this one is still above half at rank 1000.
  CASCADE_CD_RATE: 0.08,
  // 0.85, was 0.5 (R-10, 15 Nov 2026). The floor is reached in the first few
  // seconds of every room and never left — the chain does not break — so it is
  // not a limit on a rare peak, it is the Savage's standing cooldown. At 0.5
  // that was every skill twice as often, on top of the damage term.
  CASCADE_CD_FLOOR: 0.85,
  // THE DAMAGE TERM IS NOT THE COOLDOWN TERM, AND ONLY ONE OF THEM WAS SAFE.
  //
  // "Uncapped" was argued for the cooldown, where the asymptote above bounds
  // it. But a step carrying `scaleWith: 'cascade'` is paid LINEARLY per rank
  // (js/compose.js engineScale), with no asymptote and no ceiling — §13 rule
  // 90 said so and nothing acted on it. Measured 15 Nov 2026 in real rooms
  // (R-10): the chain does not break. Eight slots almost never fire the same
  // skill twice running, so across a 60-second wave it read 43, 121, 275, 428
  // at 10/20/40/60 s against a design reference of 18, and a region-4 Savage's
  // damage went from 172 a second in the first ten seconds to 4,754 a second
  // in the last twenty.
  //
  // So the chain is still uncapped, and still shortens cooldowns toward the
  // floor for as long as it is held; what a skill is PAID for stops at the
  // reference. `p.cascade` is the chain. `p.engines.cascade` — the number
  // every `scaleWith` reads — is min(chain, this).
  CASCADE_SCALE_CAP: 18,

  // RANK SHORTENS THE SKILL'S OWN COOLDOWN, and §4.2 was rewritten to allow it.
  //
  // The old rule was "ranks may not touch cooldown", and its reason was sound:
  // an attack-speed term buyable with points lets a narrow build purchase back
  // its own uptime. What makes this version safe is that it is PER SKILL and
  // bounded — ranking Bone Shard speeds up Bone Shard and nothing else, and it
  // cannot compound across a loadout the way a global stat would.
  //
  // Deliberately NOT routed through `tempo`. A global fire-rate term on that
  // stat would stack multiplicatively with the Bard's Rhythm engine, which is
  // the exact interaction §4.2 existed to prevent; the rule moved, the reason
  // for it did not. `tempo` remains movement only.
  //
  // 0.97 per rank, floored at 70% of base: a rank-10 skill fires about 24%
  // faster, a rank-5 one about 11%. The floor binds at rank 12+, which no
  // skill reaches today — it is there so the number cannot run away if the
  // rank ceiling ever moves.
  SKILL_RANK_CD_RATE: 0.03,
  SKILL_RANK_CD_FLOOR: 0.70,
  // The leak, and the only part of cascade that is actually a tick. Ranks fall
  // off after a gap with no fires at all — a Savage who stops fighting loses the
  // chain, which is what stops a cascade being carried between rooms inside one.
  CASCADE_IDLE_SECONDS: 2.5,
  CASCADE_DECAY_PER_SEC: 6,
  // THE BLACKSMITH'S CRYSTAL FORMS. The engine is BINARY, and that is the whole
  // ruling: a form is a state the player is in, not a resource they hold, so
  // `p.engines.form` publishes FORM_POWER while transformed and 0 otherwise. It
  // reads identically at one second remaining and at five, because a form does
  // not deplete — it ends. `engine_gate` asserts exactly that, since an engine
  // that drifted with the timer would be a quantity wearing a state's name.
  FORM_POWER: 1,
  ARMOR_K: 15,             // damage taken = raw * K / (K + armor)
  NEG_ARMOR_MAX_BONUS: 0.5,

  XP_BASE: 10, XP_PER_LEVEL: 4,       // next level cost = 10 + 4*level
  QUOTA_BASE: 12, QUOTA_PER_FLOOR: 4, // room quota = (12+4*floor) * playerScale
  SPAWN_PULSES: 3,

  // co-op scaling — linear through 4 players, softened above (the Warband):
  // count ×(1+0.5(n−1)) to ×2.5 at 4p, then +0.3/player → ×3.7 at 8p;
  // HP ×(1+0.35(n−1)) to ×2.05 at 4p, then +0.2/player → ×2.85 at 8p.
  COOP_SPAWN_SCALE: 0.5,   // per player through COOP_SOFT_AT
  COOP_HP_SCALE: 0.35,
  COOP_SOFT_AT: 4,         // the knee: linear to here, softened beyond
  COOP_SPAWN_SOFT: 0.3,    // per player beyond the knee
  COOP_HP_SOFT: 0.2,
  // hard alive ceiling (enemies on the field + queued). When it binds, the
  // spawn budget BANKS (capped) and flows in as slots free — fights get
  // longer, not laggier. Sized to the render/tick budget, under POOL_ENEMIES.
  ALIVE_CEILING: 300,
  SPAWN_BANK_CAP: 60,      // banked budget units — bounds the post-ceiling flood
                           // (horde pace: 45 → 60, one extra pack of backlog at the cap)

  // HORDE PACE (pace-spec.md §3–4, user ruling 2 Nov 2026: Brotato / Diablo 2
  // Survivors pacing). Regions listed here spawn in PACKS from the first
  // second, cap the room at HORDE_ALIVE_CAP (map 1: ONBOARDING_ALIVE_CAP), end
  // the wave on the timer with a fodder cull, and pay fodder loot through
  // hordeYieldScale. Regions not listed keep the slow curve until their roster
  // is re-authored into fodder + specials (Xibalba is next; its roster is
  // still 50%+ telegraphing heavies, which at horde rates is a wall, not a pace).
  HORDE_REGIONS: [1, 2, 3, 4, 5, 6, 7, 8],
  HORDE_ALIVE_CAP: 120,    // solo, per horde room; a party scales it like spawn rate, up to ALIVE_CEILING
  PACK_MIN: 4,             // smallest pack a horde wave spends its budget in
  PACK_MAX: 8,
  PACK_SPREAD: 70,         // pack members land within this radius of one centre
  PACK_MARK_R: 70,         // one spawn mark per pack, not per body
  FIRST_PACK_T: 1.0,       // the first pack LANDS at t = 1.0 s (queued at 0.3 with the 0.7 s mark)
  HORDE_RING_R: [500, 640],// ring spawn radius around the anchor (slow pace: 640–820)
  HORDE_RING_MIN: 420,     // and never closer than this to any living player (slow pace: 520)
  // Footing's defensive terms (grit, absorb pool, Iron Sleeve's footing
  // scaling) stop at this many stacks. Mirrors samurai_armor TUNING
  // footingDefenseCapStacks; engines.js asserts the two agree at load.
  FOOTING_DEFENSE_CAP_STACKS: 3,
  // Horde timer end: fodder dies at once; specials chase (the straggler chase)
  // for this long, then die with their loot. Objectives are exempt.
  HORDE_SPECIAL_CHASE_S: 3,
  // Landmark-ROLE enemies (heavy telegraphers, w < 0.5: Bark Hulk, Elk) chase
  // and are culled like specials (Designer call 2 Nov 2026). On map 3 they are
  // part of the ordinary mix: exempting them left up to 14 standing and an
  // 11–20 s tail. A landmark a room must kill to clear opts out per unit with
  // `cullExempt: true` (or `clearObjective: true`); bosses, minibosses and
  // pylons stay exempt regardless.
  HORDE_CULL_LANDMARK_ROLE: true,
  PICKUP_BLOB_CAP: 60,     // ground pickups; past it a drop merges into the nearest blob
  ARENA_CROWD_AT: 5,       // parties this size and up fight in scaled arenas
  ARENA_CROWD_SCALE: 1.25, // bounds ×1.25 (same templates, geometry scaled)

  // The two canonical difficulty knobs (patch 8) — all future density/health
  // tuning is a one-line change here.
  spawnBudgetMult: 1.25,   // arena + siege inflow, and the alive-at-once caps
  enemyHpMult: 1.12,       // every enemy: chaff, ranged, specials, elites, bosses

  // The Friction Patch (patch 9)
  PUDDLE_DPS: 8,           // acid puddle from death-puddle chaff (×floor dmg scale)
  PUDDLE_R: 46,
  PUDDLE_DUR: 6,
  PUDDLE_CAP: 14,          // live puddles at once — oldest fades first
  SIEGE_LOOT_WINDOW_S: 8,  // sweep-the-field countdown after the siege boss dies

  // Stragglers. Once a fight has stopped spawning, a body that stays this far
  // from every living player gives up pathing and walks straight through
  // whatever it was stuck on. Anything ordinary still alive this long after
  // the last spawn dies where it stands and drops its loot — but only once
  // the field is down to STRAGGLER_CULL_ALIVE or fewer. Bosses and scripted
  // objectives are not culled; see Sim._straggleExempt.
  STRAGGLER_NEAR: 300,
  STRAGGLER_CHASE_S: 4,
  STRAGGLER_CULL_S: 20,
  // How many may phase through walls at once, and how often the next batch
  // is allowed to start. Flat on purpose: coopSpawn is ×1.15 solo, and a
  // cap has to be a count. Farthest from any living player goes first.
  STRAGGLER_CHASE_CAP: 6,
  STRAGGLER_PROMOTE_S: 1,
  STRAGGLER_CULL_ALIVE: 8,
  // The clear screen waits this long after the win, so the last death reads.
  STRAGGLER_CLEAR_HOLD_S: 0.5,
  // A player in the end-of-room panels on the exit portal does not start the
  // extraction countdown — for at most this long, so a lost message cannot
  // trap anyone (Sim._tickExtract, 12 Dec 2026).
  EXTRACT_MENU_GRACE_S: 30,
  // BREACH (R-24, 15 Dec 2026 — owner: "way too difficult"). Measured with the
  // player mortal at the level curve's level: 36 deaths in 36 Breach runs in
  // regions 1–3, against 28 of 36 in plain fights at the same depth. A plain
  // wave stops on its timer; Breach spawned at a plain room's peak rate (×2.6
  // in region 1) for its whole length — 355 enemies in its first minute
  // against 121 — into one short corridor segment, from both ends. Over the
  // whole level it fielded 4.4–9.6× a plain wave's enemies (2,593 in region 2,
  // against 271). By region (index 0 = region 1), chosen so a whole Breach
  // fields about one plain wave's worth: plain waves grow across the regions
  // and Breach's length does not, so one flat number cannot fit all eight.
  BREACH_SPAWN_MULT: [0.5, 0.64, 0.77, 0.9, 1.04, 1.18, 1.31, 1.45],
  // The collapse's bite, as a share of max health a second (true damage). It
  // was a flat 55 — 69% of a region-1 character's health a second, 20% of a
  // region-8 one's.
  BREACH_WALL_HP_PCT: 0.25,
  // Each leg's clock: corridor length / per, clamped to [lo, hi] seconds.
  BREACH_LEG_S: [12, 18, 45],   // was [25, 40, 30] (and 4 legs from region 3): 100–160 s of corridor
  BREACH_SEGMENTS: 3,

  // Level-up airhorn (the game's first external asset — see assets/)
  AIRHORN_PATH: 'assets/airhorn.mp3',
  AIRHORN_VOL_OWN: 1.0,    // your own level-up
  AIRHORN_VOL_ALLY: 0.35,  // an ally's level-up (co-op)
  AIRHORN_DEBOUNCE_S: 1.0, // one horn per resolution moment, not per level
  AIRHORN_ALLY_CAP: 2,     // ally horns per debounce window (7 friends ≠ 7 horns)

  ELITE_HP_MULT: 3,
  ELITE_DMG_MULT: 1.5,

  REROLL_BASE: 6, REROLL_PER_REGION: 3, REROLL_GROWTH: 1.5,

  // ---- phase 4: the economy (§9.2, §9.3) ----
  // Respec refunds ALL points at once — per-point respec would let a player
  // micro-optimise between every map, which is the opposite of a build. The
  // cost never resets, so a run's second respec costs 2500 and its fourth
  // 15625: a mid-run correction is affordable, a rebuild-every-region habit
  // is not.
  RESPEC_BASE: 1000, RESPEC_GROWTH: 2.5,

  // Buying a copy of an item you own UPGRADES it rather than stacking a
  // duplicate. Level scales everything the item grants — its bonus, its rolled
  // penalty, and its hook magnitudes — so an upgrade is never a way to buy the
  // upside without the downside.
  ITEM_MAX_LEVEL: 4,
  ITEM_LEVEL_MULT: 0.5,        // each level past the first adds 50% of base
  ITEM_UPGRADE_PRICE_MULT: 1.6,

  // §9.2 late-game weighting. `lateWeight` on an item is 0 for "as likely in
  // region 1 as region 8" and 1 for "strongly a late find". The shop multiplies
  // its roll weight by (1 + lateWeight * progress * LATE_WEIGHT_MAX), where
  // progress is the single normalised scalar the shop already has. That one
  // number is the whole coupling — see §9.2.
  LATE_WEIGHT_MAX: 2.5,

  SHOP_SLOTS: 4,
  RARITY_WEIGHTS: { common: 62, uncommon: 25, rare: 10, legendary: 3 },
  // §4.5 says item prices scale ~25% per REGION BAND, and there are eight of
  // them — so the slope is unchanged and only the axis moved. Region 8 pays
  // ×2.75 where floor 4 paid ×1.75.
  PRICE_REGION_SCALE: 0.25,  // prices *(1+0.25*(region-1))
  WEAPON_SLOT_MAX: 6,
  // ZERO. Weapons are removed from the game, so the chance a shop slot rolls
  // one is not a tuning knob with a small value — it is a rate that must be
  // nothing. Sim._stocksWeapons() gates every weapon branch on the player's
  // real weaponSlots as well, so the two agree and neither alone is load
  // bearing; this constant is the statement of intent, the predicate is the
  // enforcement that follows the game if slots ever come back.
  SHOP_WEAPON_CHANCE: 0,

  HARVEST_GROWTH: 0.05,    // harvesting grows 5% (floored) per room clear

  // The lobby's repeating channel. In-run state rides the 15Hz snapshot stream,
  // which heals a dropped message on the next frame; the lobby has no snapshot
  // stream at all, so its state travelled only as edges and a peer that missed
  // one sat on a stale lobby forever. 3Hz is fast enough that a missed edge is
  // invisible and slow enough to be free — nothing else is on the wire pre-run.
  LOBBY_HEARTBEAT_HZ: 3,

  // Room registration (defect #9). One attempt with a bare 8s timeout and no
  // retry meant any transient signalling failure — or a room-code collision,
  // which can NEVER succeed on a retry of the same code — cost the whole
  // session. Each attempt draws a fresh code; the backoff is per-attempt.
  //
  // THE BUDGET IS THE REAL CEILING, and it exists because the retry is not
  // free. Attempts x timeout is 15s of a player watching "registering room…",
  // and it is 15s the co-op suite has to be told to wait for. The retry earns
  // its keep on FAST failures — a taken code errors immediately, so all three
  // attempts finish inside a second. It earns nothing on slow ones: if the
  // relay did not answer in 5s it will not answer in 5s more. The budget stops
  // the sequence on wall clock so the collision case keeps its retries and the
  // dead-relay case still gives up promptly.
  ROOM_REGISTER_ATTEMPTS: 3,
  ROOM_REGISTER_TIMEOUT_MS: 5000,
  ROOM_REGISTER_BACKOFF_MS: 400,
  ROOM_REGISTER_BUDGET_MS: 11000,

  // Client -> host input delivery (defect #8). Character pick, ready, node tap,
  // buy and stance all leave by one method and used to leave exactly once; if
  // the channel was not open at that instant the action was simply gone.
  //
  // The heartbeat pattern does not transfer here. Host state repeats because
  // repeating it is idempotent — the same roster applied twice is the same
  // roster. Input is not: `ready` TOGGLES, so a second delivery of one press
  // un-readies the player. So the client repeats until acknowledged and the
  // host applies each sequence number once, which is repetition without
  // re-firing.
  //
  // Resend is 4 Hz against a 30 Hz pump, so a lost action costs a quarter
  // second rather than the session. Giving up is loud, not silent.
  UI_ACK_RESEND_MS: 250,
  UI_ACK_GIVEUP_MS: 8000,
  UI_ACK_MAX_PENDING: 64,

  // WEAPONS ARE GONE (patch-trigger-core). Skills replace them entirely. This
  // is the single place that says so: js/game.js forces weaponSlots to 0 from
  // it, and tools/browser_test.mjs skips the checks that cannot pass because
  // of it. It was previously an unconditional assignment buried in game.js,
  // which left a dozen suite checks asserting on content that no longer
  // existed — dead code failing live, and throwing hard enough to end whole
  // suite phases (§15 defect #10). Flipping this back is the phase-4 economy
  // work; the checks come back with it.
  WEAPONS_ENABLED: false,

  DISCONNECT_TIMEOUT: 5,   // s of silence before a client is dropped
  MAX_PLAYERS: 8,

  // snapshot pacing and interest culling (the Warband netcode)
  SNAPSHOT_HZ_CROWD: 12,   // rate at CROWD_AT+ players (interp adjusts itself)
  SNAPSHOT_CROWD_AT: 6,
  SNAP_CULL_R: 1400,       // chaff farther than this from EVERY player is not
                           // sent — off every screen, radar shows elites only

  // performance
  POOL_ENEMIES: 320, POOL_PROJECTILES: 700, POOL_PARTICLES: 900,
  GRID_CELL: 72,       // spatial-hash bucket for collision — NOT the floor grid

  // The floor grid, in world units. One tile source cell draws to exactly one
  // of these, so a tile is square in world units and every tile boundary lands
  // on a grid line. That is what keeps the 2.18 roster scale valid: a character
  // standing on a tile covers the same fraction of it that it covered of a grid
  // square before there were tiles.
  //
  // This was four hardcoded `64`s in Renderer._drawArena() until the tiled
  // floor needed the renderer and the atlas to agree on one number.
  FLOOR_TILE: 64,

  // The F6 telegraph pit — a playtest room, not a level. Density high enough
  // that the hold-or-break decision comes up every few seconds instead of
  // roughly twice a minute, which is what a normal room produces.
  TELEGRAPH_PIT_COUNT: 8,
  TELEGRAPH_PIT_RING: 190,
  TELEGRAPH_PIT_STAGGER: 70,
};

export const PALETTE = {
  bg: '#14161f', grid: '#1b1e2b', wall: '#2b2f45', wallEdge: '#454b6e',
  floorSafe: '#181b28', doorOpen: '#5ee0a8', doorLocked: '#ff5d6c',
  // 8 seats — chosen against the enemy reds, elite purple and material gold
  players: ['#4fd8eb', '#ffab4f', '#7dee6a', '#ff7ad9', '#6a8dff', '#eef75e', '#b993ff', '#f0f0f0'],
  material: '#ffd45e', materialEdge: '#a87f14',
  hpBar: '#ff5d6c', xpBar: '#5ee0a8',
  outline: '#0b0c12',
  hit: '#ffffff', crit: '#ffd45e',
  telegraph: 'rgba(255,93,108,0.28)', telegraphEdge: '#ff5d6c',
  hazardSpike: '#c8cde8', hazardLava: '#ff7b3a',
  rarity: { common: '#b8bdd4', uncommon: '#5ee0a8', rare: '#5ea8ff', legendary: '#ffd45e' },
  elite: '#c05eff',
  boss: '#ff4560',
};

// Stat registry — the ten player stats (the Great Rebalance sheet).
// `pct` controls tooltip formatting; `base` is the pre-modifier value.
// KEY IS THE IDENTITY, `name` IS ONLY THE LABEL.
//
// The six renames below are a DISPLAY change and nothing else. Every key here
// is load-bearing in a way a label is not: saves store stats by key, item and
// weapon tags scale by key, `doc_gate` matches the GDD's mechanical tables by
// key, and the wire format carries them by index. Renaming a key would break
// every save in existence and silently unmatch half the gates; renaming a label
// costs nothing, because `STAT_NAME` is derived from this table and every piece
// of UI in the game reads it (js/ui/gloss.js `glossName`, `glossify`).
//
// The old names were flavour where the player needed function. "Ferocity" and
// "Attunement" are not distinguishable without the glossary open; "Damage" and
// "Elemental Damage" are. `tools/statname_gate.mjs` asserts none of the six
// retired words survives anywhere a player can read one.
export const STATS = [
  { key: 'vitality',   name: 'Vitality',   pct: false, base: 80 }, // hit points
  { key: 'ferocity',   name: 'Damage',     pct: true,  base: 0 },  // universal damage %  (was Ferocity)
  // MOVEMENT ONLY, and the label was the defect (§9.5). An "attack speed" stat
  // is cooldown reduction renamed — and as of this patch, per-skill RANKS do
  // shorten their own cooldown (§4.2), which is deliberately NOT routed through
  // this stat: a global fire-rate term here would compound with the Bard's
  // Rhythm engine, which is exactly what §4.2 kept off it. Movement is all this
  // buys, and "Speed" says that more plainly than "Tempo" did.
  { key: 'tempo',      name: 'Speed',      pct: true,  base: 0 },  // move speed          (was Tempo)
  { key: 'grit',       name: 'Defense',    pct: false, base: 0 },  // mitigation + knockback resist (was Grit)
  { key: 'reflex',     name: 'Dodge',      pct: true,  base: 0 },  // dodge (cap 60)      (was Reflex)
  { key: 'recovery',   name: 'Recovery',   pct: true,  base: 0 },  // amplifies ALL healing received
  { key: 'ingenuity',  name: 'Summons',    pct: false, base: 0 },  // summon dmg+HP ×(1+0.1×I) (was Ingenuity)
  { key: 'attunement', name: 'Elemental Damage', pct: true, base: 0 }, // burn/chill/chain/nova (was Attunement)
  { key: 'greed',      name: 'Greed',      pct: false, base: 0 },  // rarity bias + floor(G/2) mats per clear
  { key: 'reach',      name: 'Reach',      pct: false, base: 0 },  // weapon reach + pickup radius
];
export const STAT_KEYS = STATS.map(s => s.key);
export const STAT_NAME = Object.fromEntries(STATS.map(s => [s.key, s.name]));
export const STAT_IS_PCT = Object.fromEntries(STATS.map(s => [s.key, s.pct]));
export const STAT_BASE = Object.fromEntries(STATS.map(s => [s.key, s.base]));

// SCALING_RATES USED TO LIVE HERE and is deleted, not deprecated.
//
// It converted a flat stat into a weapon-damage percentage for the weapon's
// scaling tags. Weapons were removed in patch-trigger-core: _tickWeapons is
// never called, so _fireWeapon -> _scalingBonus -> SCALING_RATES was reachable
// only from a test that calls _fireWeapon directly to check line of sight.
//
// A dead constant that LOOKS live is how the README drifted — it documented
// weapon scaling as a live rule for four patches after the rule stopped
// existing. The fix for that is removal, not a comment saying "unused".

// Weapon tier multipliers (I–IV): damage etc. scale, price scales.
export const TIER_MULT = [1, 1.6, 2.5, 3.9];
export const TIER_PRICE_MULT = [1, 2.1, 4.4, 9];
export const TIER_NAMES = ['I', 'II', 'III', 'IV'];

export const NET_PREFIX = 'sg-dungeon-';

// Shared pricing helpers — the sim and the shop UI must agree on sell values.
export function weaponBasePrice(def, tier) {
  return def.price * TIER_PRICE_MULT[tier - 1];
}
export function sellValue(basePrice, regionIndex) {
  return Math.floor(basePrice * (1 + CONFIG.PRICE_REGION_SCALE * (regionIndex - 1)) * 0.3);
}

// ---------------------------------------------------------------- §9.2 the penalty roll
//
// A stat item grants a flat bonus and rolls its penalty RANDOMLY against
// another stat. There is no fixed opposition table, because a fixed one —
// damage always costs speed — is memorised after one run and the shop stops
// being a gamble. Rolling the pairing keeps every offer a real question.
//
// TWO CONSTRAINTS, BOTH FROM §9.2, AND THEY ARE NOT DECORATION.
//
// 1. A penalty may not roll into a stat the character has NONE OF. Reducing a
//    stat already at zero costs nothing, and a shop full of free items has no
//    trade-offs left. This is enforced per roll against the live sheet, not
//    here — eligibility depends on the character, not the catalog.
//
// 2. NOTHING IN THE ROLL TABLE MAY REACH A COOLDOWN, directly or by proxy.
//    §9.2 bans cooldown reduction on every item for the same reason §4.2 keeps
//    it off ranks: it is the one thing that lets a narrow build buy back its
//    uptime, and the depth-versus-breadth pressure disappears with it. Tempo is
//    rollable BECAUSE it is move speed only — that was §9.5's ruling, and the
//    defect there was the label rather than the code.
//
// The exclusion list is empty today and that is a claim, not an oversight: no
// stat in STATS touches a cooldown. `tools/econ_gate.mjs` asserts it by effect
// — it rolls a penalty into every eligible stat and measures whether any skill
// fires more or less often — because §13 rule 24 says an exclusion asserted on
// a table is not an exclusion until something measures it.
export const ROLL_EXCLUDED = [];
export const ROLL_TABLE = STATS.map(s => s.key).filter(k => !ROLL_EXCLUDED.includes(k));
