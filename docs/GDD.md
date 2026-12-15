# Rumblejam — Game Design Document

**Draft 12 · November 2026 — horde pacing**

*Draft 12 replaces the slow-game pacing rules with horde pacing, on the user's ruling of 2 Nov 2026: Rumblejam plays at the speed of Brotato and Diablo 2 Survivors. The sections that carried the old rules — §1.1, §2.2, §2.4, new §2.6, §3.5, §4.3, §6.4, §8.4 and new §5.10 — are rewritten here. The numbers in §2.6 are targets from `docs/design/pace-spec.md` until the engineer's pace branch measures them.*

*Three calls were decided 2026-11-02 (user): (1) the wave ends on the timer and leftover fodder is culled and pays its loot (§2.6 rule 3); (2) elite nodes are a horde with a few champions (§2.4); (3) the Samurai's Footing becomes a burst granted on stepping off after holding (§5.10, §8.4).*

*Draft 11 (August 2026) was reconciled against the code end to end and corrected 22 divergences accumulated since Draft 10 — every one of them an edit that added a claim without deleting the one it replaced. `tools/doc_gate.mjs` now checks the document's counts against the code on every run (§13 rule 70).*

**Status: authoritative.** This file supersedes all prior drafts. Where this document and any other source disagree, this document wins — except for tuning constants, where the per-tree `TUNING` blocks in code are authoritative and this document records intent.

**Reference convention:** a bare §N means this document. Any other source must be named inline.

**How to read this.** Plain text is settled design. Blocks marked **PROPOSED** are not settled and should not be built without a ruling. §15 group B lists design questions awaiting a decision. §16 records implementation status per system.

---

## 1. Concept

Rumblejam is a browser-based co-op action RPG for up to 8 players, played from a link and a room code. Players are monster slayers working through the mythologies of the real world — a swamp, an Egyptian necropolis, a Russian tundra, a Celtic grassland — hunting the creatures, spirits, and old gods native to each region.

Combat is a **horde**: big packs from the first second, dozens of enemies on screen, short intense waves and steady pressure, at the pace of Brotato and Diablo 2 Survivors. Most enemies are fast, weak fodder that the heroes' skills mow down. Only special enemies, elites and bosses wind up visibly before they attack.

Combat is twin-stick movement and positioning. Players do not fire manually. Every ability triggers automatically from a condition the player controls through **where they stand and how they move**, and directs itself by a **selection rule the player chooses when building**. The build decides both what the player's movement means and what their damage lands on.

### 1.1 Design pillars

- **Horde pace.** A fight is a crowd from the first second, never a trickle. If a player is waiting for the next enemy, the pace has failed (§2.6).
- **The heroes are the game.** With that many enemies on screen, what each class's skills look and feel like is the reason to play this game over the ones that already exist. Every projectile and skill has to clear packs with visible impact, and each class has to play unlike the others (§5.10). Maps and enemies come second: their job is to make travelling and conquering the world feel like a journey.
- **Move and react, not menu and think.** Combat stays fast and physical. All complexity lives in the build screen, never in the fight.
- **Engine, not multiplier.** Every class has a distinct mechanical engine. No class is another class with bigger numbers.
- **A link and a room code.** No accounts, no installs, no setup. Any friction added here is a design failure.
- **Trade-offs make decisions.** Power without cost is not a choice. Items, skills, and map routes all cost something.
- **The world is the progression.** Advancement is measured in territory conquered, not in a number going up.

---

## 2. Run Structure

### 2.1 Definitions

| Term | Meaning |
|---|---|
| Map | One playable arena — one node on the region's tree. **Not a floor:** the pre-overhaul floor was a whole dungeon with a boss at the end, and that is what a REGION is now. `CONFIG.FLOORS` and `js/dungeon.js` are both retired |
| Region | A themed area containing 10 maps on a tree, plus a boss map |
| Run | One region, entered from the world map and ended by its boss. A full game is eight of them, persisting across many sittings |
| Character save | One object: class, level, points, items, frontier, parked region state |

### 2.2 Structure

- **8 regions**, fixed order, 1 through 8.
- Each region presents **10 maps on a branching tree**. The player clears **5** to reach the boss.
- Every route also crosses **one reliquary and one trader**, which are not part of the ten: they are full-width bands between columns, so they are on every path rather than being a choice. A five-node route that could miss the shop is a run with no shop in it.
- Clearing the **region boss** unlocks the next region.
- **6 maps per region × 8 regions = 48 maps** in a full run.

Picking 5 of 10 means a region replays with roughly half new content, and gives every region a route decision without touching global difficulty.

**Map 1 is a horde from the first second (region 1 only).** Map 1 used to be the slow room: a fraction of the normal spawn rate (`ONBOARDING_RATE`), a 0.6 wave scale (`ONBOARDING_WAVE_SCALE`) paid back by a 1/0.6 drop scale, and alive caps of 25 enemies and 8 Cedar Wardens. Measured on main at `7e189e5` (solo Samurai, seeds 777, `0xa11ce` and 424242), that room fielded 47–56 enemies over 70–75 s. A median of 2–3 were alive at once and the maximum was 6. The field held two or fewer enemies for 28–52% of the fight, and the first enemy arrived about 2.6–3.0 s in. **Under horde pacing those rules are retired.** Map 1 runs at the full §2.6 curve, with no rate fraction, no wave scale and no drop scale. The first pack lands at 1 s and the map lasts 30 s.

**What still makes map 1 the tutorial is its table, not its density.** It draws fodder plus **one** special. In region 1 that special is the Cedar Warden, whose lane is the first wind-up a player reads, and it keeps its 1.5× wind-up on map 1 (`onboardingCedarWindupMs`). The special is capped at a few alive at once (§2.6) so the lesson stays legible inside the crowd. Map 1 damage stays neutral (×1.0 from every type), derived from the node with no RNG draw, and the arena snapshot still carries `domainNeutral`. Every lever that names an enemy id instead of drawing from the table, such as the profile's `flankers` and `artillery` injections, stays closed on map 1, or the table leaks.

**The level window is still the outcome, and it is re-measured rather than assumed.** A character entered map 1 at level 1 with one slot and left at level 6 or 7. That exit is still the target, because map 2 has to be entered with three slots. More enemies at one material each would overshoot it, so the material and XP yield per map is held to the old totals (±15%) by the fodder drop chance in §2.6, not by thinning the room. `ONBOARDING_LEVEL_FLOOR` (6) stays as the clear-time guarantee. `region_test` asserts the outcome on both measurement seeds and must be re-run on the new curve.

**The map-2 half-step is retired too.** Map 2's 75% rate existed to cushion a build being assembled at slow pace. At horde pace the cushion is the curve itself: map 2 is a step up from map 1, never a step down.

**Column 0 is still mechanically distinct (its table and neutral damage), and that is a hazard for tuning fixtures.** `js/dungeon.js` already keeps objective levels off the entry column. Anything measuring a *ratio* — difficulty scaling, elite-vs-horde, objective clear times — must select a representative room, and `isOnboardingNode(floorNum, node)` is exported so it can assert that it did.

### 2.3 The map tree

Ten nodes in **five columns of two**. Entry connects to both column-1 nodes; each node links forward to one or two nodes in the next column; both column-5 nodes reach the boss gate.

```
        ┌─ A1 ─┬─ A2 ─┬─ A3 ─┬─ A4 ─┬─ A5 ─┐
ENTRY ──┤      ╳      ╳      ╳      ╳      ├── BOSS
        └─ B1 ─┴─ B2 ─┴─ B3 ─┴─ B4 ─┴─ B5 ─┘
```

Every path is exactly five nodes **by construction**, not by validation. Cross-links randomise per generation (`CROSS_LINK_CHANCE = 0.45`) so routes diverge and reconverge without changing path length.

**Two stops sit between the columns**, after map 2 and after map 4 (`STOP_BANDS` in `js/nodetree.js`):

```
ENTRY ─ 1A ─ 2A ─ ⟦RELIQUARY⟧ ─ 3A ─ 4A ─ ⟦SHOP⟧ ─ 5A ─ BOSS
         ×    ×                  ×    ×             ×
        1B ─ 2B ─               3B ─ 4B ─          5B ─
```

Each owns its whole column, so every route crosses both. **Reliquary before shop**, for the reason `_clearArena` already raises the spend step before `_openShop` one level down: what you slot changes what you want to buy. The shop then sits four fights deep, with income behind it and one fight in front of it to test the purchase. The bands carry no combat depth, so `depthMult` still runs 1..5 and the route is still five *fights*.

**Objectives never sit at map 1.** The retired floor map swapped them off its entry column because "the objective levels assume a node or two of build-up behind you"; that reasoning is about a party's first fight, and it binds harder here — map 1 is one of five rather than one of six, and it is the only map in the game played at a single skill slot.

### 2.4 Node types

Distribution per region: **4 Horde, 2 Elite, 2 Objective, 1 Shrine, 1 Cursed.**

| Type | Contents |
|---|---|
| Horde | Standard arena wave combat |
| Elite | The fodder stream at reduced count plus telegraphing champions, ×1.35 damage, ×1.35 gold. **Decided 2026-11-02 (user):** ×0.7 count (was ×0.55), 25% drawn from the region's heavy half (was 75%), so an elite room is a horde with a few champions in it rather than a room of slabs. ×2.4 HP applies to the champions, not the fodder |
| Objective | One of the 8 existing objective types |
| Shrine | No combat. Party chooses: +1 skill point **or** one guaranteed shop reroll. Never both, never rolled |
| Cursed | Region modifier active for that node only, ×1.6 gold |

Placement: Shrine, Cursed and Objective may not sit in column 1; both Elites may not share a column. Node type is **visible before selection** — the route decision does not exist otherwise.

**HORDE PACING SUPERSEDES THE NEXT TWO PARAGRAPHS' NUMBERS.** They were measured at 50–59% telegraph density and the old spawn curve. The Bastion ratio rule stands as a rule, but its figures and the camper-death times must be re-measured on the §2.6 curve before anyone cites them. **Bastion on a horde map (ruled 2026-11-02, Designer):** packs form on the horde ring in an arc facing the room's front, rather than at the arena edge, and the ×0.65 rate is not applied. Bastion keeps its one-front stream and its bans, and its telegraphing units stay specials.

**The Bastion sanction is a RATIO, not a survival.** A camper in the profile that sanctions camping lasts **at least ×1.5 as long** as the same camper in the worst other profile, same room, same seed (`sim_test`). It is stated this way because the survival form encoded one roster: floor 1's table could not touch a statue at all, so "camping must work where sanctioned" was reading the absence of a roster rather than the presence of a sanction, and every roster change since has moved it. Measured — floor-1 control ×1.98–×2.35, region 1 ×1.66–×2.51, region 2 ×1.38–×1.73. The control's figure is a lower bound: its camper never dies, so its numerator is the length of the fight rather than its survival capacity.

**A camper still dying is the density working.** Region 1 kills a level-12 contact tank at 74–82s and region 2 at 37–43s. That is 58% and 59% telegraph density doing what §3.5 says it is for — a stance that cannot be punished is not a decision — and it is not a regression to be tuned away.

**Which two objectives a region deals.** Two of the eight, never the same type twice inside one region, weighted toward what the player has not seen lately: `w(t) = min(4, regions since t was last dealt)`, with a never-seen type at the maximum. Sixteen draws across a full run, so the bias is what stops a playthrough dealing Nest Purge five times and Payload never — measured, a type dealt in the previous region comes back **11%** of the time against ~25% for a flat draw. Recency is the RUN's own history rather than the save: §11.3 lets a guest play the host's rolled tree, which is only coherent if the host can roll it from things the host has.

**What each type is for.** §2.3 exists to create a route decision, and a route decision needs the nodes to reward different builds. The deep-versus-wide sweep at the level-70 anchor (`tools/shape_by_node.mjs`) says they do, and says which way:

| Type | Deep/wide | What it asks |
|---|---|---|
| Horde | 1.33, depth wins 4/6 trees | **Asks the build question.** Many thin enemies reward the specialised answer; a spread build clears the room more slowly than a signature does |
| Objective | 0.82, depth wins 0/6 trees | **Prices breadth.** A structure to hold rather than a crowd to delete — the only shape where spreading points is the better buy, and therefore the only place a breadth build gets paid. Unanimous: every tree, both classes |
| Elite | 1.18, depth wins 4/6 trees | **Compresses the spread.** Depth still wins, but by a narrower margin than in a horde — few-and-fat pulls the two shapes together rather than reversing them |

Region-weighted across the 4/2/2 combat mix: **1.16**. Depth wins a region, but not by enough to make breadth a mistake — which is the shape §4.2 wants and is why no per-class breadth cost was added. The design consequence is that Objective is the node a breadth build routes *toward* and Horde is the one a depth build routes toward, and both are visible on the map before the choice is made.

Depth scaling within a region: `depthMult = 1 + 0.08 * (column - 1)`. Resets each region.

The tree regenerates from the region's node pool on party wipe. A failed region never replays identically.

### 2.5 The world map

A **lobby, not a hub**. No shops, no vendors, no walking around. Shows the eight regions with frontier gating and a stated reason on every locked card, each player's character and level, party difficulty, unspent points, and loadout editing.

### 2.6 Pace — horde rules

**Ruled 2 Nov 2026: Rumblejam plays at Brotato / Diablo 2 Survivors pace.** The benchmark figures and their sources are in `docs/design/pace-spec.md`. Brotato's Crash Zone wave 1 is 20 s long and drops 4–5 Baby Aliens every 3 s from the first second. Waves grow by 5 s each until they reach 60 s. Brotato allows 100 living enemies, and its weakest enemy has 3 HP against a 12-damage starting pistol.

**The rules, in priority order:**

1. **Packs, not singles.** Enemies arrive in clustered packs of 4–8 from one spawn mark, from 1 s into the fight. A lone spawn is the exception, used for specials.
2. **The field is never empty while the timer runs.** With the timer running and spawning, the field holds two or fewer enemies for at most 5% of the fight (measured on main: 28–52% on map 1).
3. **Short maps.** In region 1 the maps last 30 / 38 / 45 / 53 / 60 s, capped at 60 s and +5 s per later region, still capped at 60. The boss map keeps its own structure. The wave **ends on the timer**: fodder still alive dies and drops its loot where it stands. *Since 15 Dec 2026 (owner ruling U-5) nothing is magneted or vacuumed: a player collects the drops they walk over, the cleared room stays open for it, and drops left behind when the party leaves are lost (a toast says how many).* Culled fodder is not credited as a kill. *Decided 2026-11-02 (user).* **Then the tail (ruled 2026-11-02, Designer):** specials and elites still alive at the timer chase the party hard for 3 s, and whatever survives the chase is culled and pays its loot. Bosses, pylons and landmarks are objectives: they are exempt from the cull and have to be killed. Target: the fight ends within 5 s of the timer. This replaces the 4 s chase and 20 s straggler cull on horde maps.
4. **Fodder dies to one hit — in every region.** A fodder unit's live HP is at most the weakest opener's packet at the level a player arrives, so every class's opener one-shots it. Specials take 3–5 hits and landmarks take 10 or more. **Fodder does not ride the world axis** (§4.3, ruled 2026-11-14): its HP follows the size of one hit, which is flat, and the horde grows across regions in **count** instead.
5. **Fodder converges.** Fodder moves at 0.55–0.8× player base speed (Brotato's range is 0.44–0.89 of 450), and packs spawn close enough to arrive within about 2.5 s.
6. **A crowd has a ceiling.** A solo horde room holds at most 120 alive (map 1: 60), scaled by party the same way spawn rate is, up to `ALIVE_CEILING` (300). The cap banks budget rather than discarding it.
7. **The yield is held, not the density.** More bodies must not mean runaway levels. Materials and XP per map stay within ±15% of the pre-horde totals, through a fodder drop chance, until a progression pass says otherwise.

**Targets for region 1 (solo, effective rates after co-op and budget multipliers; targets, not measurements):**

| Map | Length | Spawn rate start → end | Enemies spawned | Median alive | Peak alive |
|---|---|---|---|---|---|
| 1 | 30 s | 1.6 → 4.0 /s | ~85 | ≥ 10 | ≤ 60 |
| 2 | 38 s | 2.0 → 4.8 /s | ~130 | ≥ 15 | ≤ 90 |
| 3 | 45 s | 2.4 → 5.6 /s | ~180 | ≥ 20 | ≤ 120 |
| 4 | 53 s | 2.8 → 6.4 /s | ~245 | ≥ 25 | ≤ 120 |
| 5 | 60 s | 3.2 → 7.2 /s | ~310 | ≥ 30 | ≤ 120 |

**Map 1 runs at the curve above ×1.45 (about 120 spawned).** *Ruled 2026-11-02 (Designer).* At the raw curve (about 85) the kite bot sat at a median 8–13 alive and missed the density bar. Density is the bar, so the rate moved rather than the bar. Revisit after the opener pierce/splash pass (`docs/design/pace-spec.md` §12), since faster openers thin the field.

**All eight regions run at horde pace (14 Nov 2026, rulings R-6).** Region 2's roster is re-authored into fodder and specials as `docs/design/pace-spec.md` §15 specified, and `HORDE_REGIONS` is every region. *History: the first horde build covered region 1 only (ruled 2026-11-02, Designer); region 2 was to go horde before or with region 3 (ruled 2026-11-04).*

**The horde's growth is the fodder's.** A region's spawn rate is the region-1 curve × `HORDE_REGION_RATE`, and that factor is divided back out of every telegraphing unit's draw weight, so specials and landmarks arrive at region 1's rate *per second* however large the crowd around them is. They already scale with the player — their HP rides the world axis (§4.3) — and multiplying their arrival rate as well multiplied that axis twice. Measured before the split, a region-8 room fielded about fourteen landmarks where region 1's fields one or two, and thirteen of fourteen classes sat pinned at the alive cap for the whole wave.

`HORDE_REGION_RATE` is set by measurement against the density bars above (`tools/region_pace.mjs`, all fourteen classes), not by formula:

| Region | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 |
|---|---|---|---|---|---|---|---|---|
| Fodder rate × | 1.00 | 1.30 | 1.00 | 1.00 | 1.80 | 1.00 | 1.10 | 1.10 |
| Median alive, map 3 | 43 | 56 | 66 | 76 | 53 | 61 | 61 | 57 |

It is not a smooth climb because it depends on what a roster does to its own crowd: Egypt's mummies split into more bodies, Central Africa's bombers remove themselves, and an orbiter-heavy roster accumulates. At these rates no room is ever near empty (two or fewer alive for at most 5% of the wave outside region 1's first map) and almost no class is pinned at the cap.

**The horde does not yet grow much across the run, and the reason is the classes.** The median class clears about 5–7 fodder a second at level 4 with two skills and about the same at level 70 with eight; half the roster's pack-clearing does not grow with level at all. The rate table can only follow that. Raising it is owed to the class pass (§5.10), after which this table is re-measured.

The measured baseline on main was 47–56 enemies over about 70 s on map 1, and 111 over 75 s plus a 20–30 s mop-up on map 3 (`docs/design/pace-spec.md` §1).

**What this pacing costs, stated so nobody rediscovers it.** Telegraph density by encounter weight falls from 50–59% to roughly 10–25%. That breaks the old hold-or-break arithmetic Footing was tuned against, so Footing is redesigned as a step-off burst (§8.4, decided 2026-11-02 (user)). It also makes single-target openers the weakest classes in a room, which §5.10 answers with pack clear rather than with HP.

---

## 3. Regions

Fixed order, permanently tuned to a difficulty band. Because the order is fixed, each region's enemies, hazards, and boss are hand-authored against a known player power level.

### 3.1 Scope

**Eight regions is the complete game.** The target is eight regions fully developed rather than a larger number partially realised. Anything beyond region 8 is a post-launch expansion. No system should be built to accommodate hypothetical regions 9 and up.

### 3.2 The eight regions

| # | Region | Native class | Domain skew | Mythology |
|---|---|---|---|---|
| 1 | Pacific Northwest | Druid | Physical | Coast Salish and Cascadian folklore, forest spirits, old-growth beasts |
| 2 | Central America | Savage | Spiritual | Aztec and Maya underworld, jaguar cults, Xibalba |
| 3 | Great Britain | Bard | Mental | Celtic myth, fae courts, standing stones, hill gods |
| 4 | Egypt | Wizard | Spiritual / Mental | Ancient Egyptian necropolis, animal-headed gods, tomb constructs |
| 5 | Central Africa | Witch Doctor | Spiritual / Physical | Primal Congo spirit cosmology, swamp, rot, masked ancestors |
| 6 | Northern Russia | Necromancer | Physical / Mental | Slavic myth, frozen dead, deep-winter horrors |
| 7 | Off Indonesia | Sundian | Mental | Sunken aquatic city, drowned Sundaland, tide gods |
| 8 | Australian Outback | Hunter | Even across all three | Aboriginal Dreaming, desert megafauna |

No region exceeds **60%** one domain. Region 8 is deliberately even, so the endgame demands full party coverage rather than one counter-build.

### 3.3 The roster

**There is one roster: the fourteen classes in §8.2.** The 33-character classic roster was pre-overhaul content and has been retired to `archive/classic-roster/`. Roster-switching machinery, `setRoster()`, and the silent `charId` fallback are all removed — an unknown id now throws, because a fallback that kept a character's stats while losing its trees is how a totally unplayable party survived an entire patch.

**Take the design from the archive, not the data.** Archived traits are engine hooks keyed to `trait.key` values that mostly no longer exist.

### 3.4 Class unlocks and selectability

The **six non-region classes are the starting roster** — Blacksmith, Mage, Samurai, Monk, Assassin, Priest. The **eight region-native classes unlock by clearing their home region.** Unlocks live on the **player**, not the character — the point of unlocking the Wizard is to create a *new* Wizard.

Clearing region 8 completes the run. The Hunter unlocks at that moment and pays off on the next character.

**Selectability is derived from tree data, not listed.** A class is selectable when it has a tree with a damaging tier-1 active; otherwise it is visible, greyed, and states why. As phase 5 authors trees, classes become selectable with no code change.

The lobby card is an affordance, not a boundary: the host validates the pick and the sim refuses to start on an unplayable class, because a client can send anything.

Asserted at load: every selectable class has a tier-1 active **carrying damage**. "Has a tree" is not enough — a tree of passives arms nobody.

### 3.5 Region identity checklist

1. A tileset and palette recognisable in one frame.
2. **Six or more enemy archetypes**, at least two unique to the region.
3. **One environmental hazard** that changes how players move. Built from five primitives in `js/hazards.js` — a slow, a burn, a current, ice, a sweeping front — placed in plain fights only (not map 1, not objective rooms, not sieges), affecting players only, so it changes where you stand and never how fast the horde arrives. The movement half is one function shared by the host and a guest's prediction. `hazard_gate` measures each on a running Sim (ruling R-20).
4. **A damage-domain skew** per §3.2.
5. **One boss** with at least two phases and a mechanic that is not a bigger normal enemy. Phase 2 must change the zone's *shape* (a load assertion). The mechanic is declared as **signature blocks** on the boss def — `adds`, `ring`, `volley`, `pools`, `vortex`, `beams`, `ward` — each driving a sim primitive that already exists (§3.7). `boss_gate` fights every boss and checks each declared block against what it left in the world.
6. **One Cursed modifier** unique to the region.
7. **Fodder plus a few specials.** Fodder makes up most of the encounter weight and never telegraphs. Specials, elites and the boss always telegraph, at 8–25% of the weight, with at least two telegraph shapes per region. See §2.6 and §6.4.
8. A node pool large enough to generate a varied 10-node tree.

### 3.6 Where to spend effort

Region 1 is played more than regions 6, 7 and 8 combined — every new save starts there, every new player's first impression is there, every wipe replays it. It gets the most map variety, the most polish, the most archetypes. If scope must be cut, it is cut at the top of the list.

### 3.7 The eight rosters

Every roster is authored to the same role bands (§4.3) whatever its index, so **a region's identity is what it asks of the player, never how much HP it has.** Each region adds one thing the regions before it did not ask.

| # | Region | What it asks | New to the game here | Light special | Boss · signature | Curse |
|---|---|---|---|---|---|---|
| 1 | Pacific Northwest | Learn to read a wind-up | — | lane | The Cedar Mother · `adds` (phase 2) — her children wake | Gloom |
| 2 | Central America | Zones overlap | orbiter | lane | Ixkik, the Blood Moon · `ring` then `pools` — the moon's halo, then its blood | Bloodprice |
| 3 | Great Britain | Distance, not direction | the light circle | circle | The Hollow King · `volley` then `adds` — elf-shot, then the Wild Hunt | Glamour |
| 4 | Egypt | The kill is not the end of the body; the threat is not where the crowd is | **splitter** as the commonest body, **sniper** | cone | Apep, the Unmaking Coil · `adds` — the dead rise for him | Sandglass |
| 5 | Central Africa | The crowd is not uniform: kill this first, do not stand on that | **bomber**, **medic** | lane | Mokele-mbembe, the River-Stopper · `pools` — the ground rots | Fever |
| 6 | Northern Russia | The crowd is not always one hit | the ally aura on a **special** (a shield-wall) | cone | Koschei the Deathless · `ward` — his death is elsewhere | Deep Winter |
| 7 | Off Indonesia | Nothing comes at you in a straight line | an **orbiter** as the commonest body | the longest lane | The Drowned King · `vortex` then `ring` — drawn in, thrown out | Undertow |
| 8 | Australian Outback | Everything at once, and no single answer | one fodder per domain at near-equal weight; a 40% domain cap | lane | Megalania, the Last Dragon · `beams`, `ring`, `adds` — the last fight | Big Country |

**The three bosses of regions 1–3 were the same fight at three sizes until 17 Nov 2026** (ruling R-18). Each now has a signature that teaches one read the later bosses build on: the Cedar Mother only a crowd in phase 2 (the first boss stays a lesson in the slam and the lane), Ixkik a slow radial ring — step into a gap — and then pools, the Hollow King an aimed fan — cross his line — and then adds. Every boss in the game now declares at least one block, and `volley` is used for the first time.

**Curses are one lever each, and each lever is read at one site.** Gloom (sight ×0.55 — a render-only shroud around your own character; wind-ups, boss telegraphs and enemy shots are drawn through it), Bloodprice (no room heal), Glamour (late telegraph tint), Sandglass (the wave runs ×1.3), Fever (fodder's touch ×1.5), Deep Winter (the player moves ×0.85 — host and guest prediction through one function), Undertow (every body ×1.2 faster), Big Country (telegraphing units drawn twice as often). `curse_gate` stages a cursed and a plain room in the same region for every one and reads the lever off the running Sim.

**How they are drawn (ruled 2026-11-15, R-9).** No enemy has a painted sprite on disk, and until this ruling that meant every monster above was `def.shape` — six kinds of coloured polygon across eight regions, told apart by hue. Each now has a **code-drawn glyph** (`js/glyphs.js`): a silhouette of a handful of vector parts, shaded from the unit's own colour, facing the way it moves, on an eight-frame motion (`bob`, `sway`, `float`, `scuttle`, `pulse`, `slither`). The drawings follow the one-clause notes in `docs/silhouettes.json`, which are also what the painted sprites are briefed from (`docs/prompts.json`), so the placeholder and its replacement describe the same creature — and **a painted sprite wins the moment one is installed; the glyph is the fallback, never the art.** Three rules the renderer holds for them: the body is painted into the same cached cell the polygon was, so a glyph costs a copy per frame and not a redraw; the domain ring sits **under** the body, a creature standing on its ring rather than a ring struck through its antlers; and the radius stays the truth — a picture must sit on the disc that gets hit (`tools/glyph_gate.mjs`). Megalania alone is drawn from above: a body that low has no side view that fills a 56-unit hitbox. `tools/glyph_sheet.html` shows all of them.

**On source material (ruled 2026-11-14, R-3).** Regions 5, 7 and 8 are built from invented creatures, a river cryptid and extinct megafauna. No figure from a living tradition's sacred stories is used as a monster to be killed — in particular nothing from any Aboriginal people's Dreaming, which §3.2 names as region 8's mythology. That is a ruling made on the user's behalf and is theirs to revisit.

---

## 4. Difficulty and Scaling

### 4.1 Three separate axes

**GENTLE — the floor below the ladder (×0.5 on HP, damage and density).** The four settings are a preference ladder tuned around Standard, and the softest of them is ×0.85 — a lighter touch, not an easier game. A playtester learning a class, or a player who needs one, cannot use a 15% discount. Gentle is deliberately outside that tuning and is not a rebalance of it: **nothing about Measured, Standard, Harrowed or Unmade changed.**

It obeys both of §4.1's rules rather than being excused from them. Gold is 0.7, because the ladder is asserted strictly monotonic on all four axes and a floor paying Measured's 0.9 would not be below it. It declares no `xp`, because the exclusion is what stops the hardest setting becoming the only correct choice — and an easiest setting that paid less XP would turn the accessibility option into a penalty. Measured in a real fight: 28 enemies at 6 HP against Standard's 60 at 11, and XP per kill flat at 1.83 against 1.76.

**And the ladder is now reachable, which it had never been.** See §13 rule 71.

| Axis | Granularity | Controls |
|---|---|---|
| Region band | Coarse, permanent | Baseline enemy HP, damage, density, archetypes |
| Map depth | Fine, within region | Escalation across the 5 chosen maps plus boss |
| Difficulty setting | Party-selected | Global multiplier, adjustable per region |

Four difficulty settings scale HP, damage, density, and gold. **Standard is exactly 1.0 on every axis**, and the ladder is monotonic — otherwise two settings are the same choice.

**XP is never scaled by difficulty.** Asserted at load: a difficulty declaring an XP multiplier fails import. If the hardest setting paid more XP it would stop being a preference and become the only correct choice.

The difficulty setting's primary purpose is replay — a maxed character levelling an alt through region 1.

**Measured, not declared** (`tools/difficulty_gate.mjs`). The table above was true and unreachable from phase 2b until D-24: `difficultyOf()` was called from one function, and that function had no callers. The load assertion passed the whole time because it checked that 1.3 is bigger than 1.0 in a table nothing read. What a 60-second room now fields, per setting:

| Setting | Density | HP | Damage | Gold | XP per kill |
|---|---|---|---|---|---|
| Measured | ×0.87 (0.85) | ×0.87 (0.85) | ×0.89 (0.85) | ×0.93 (0.9) | 1.86 |
| Standard | 1.00 | 1.00 | 1.00 | 1.00 | 1.78 |
| Harrowed | ×1.23 (1.2) | ×1.26 (1.3) | ×1.28 (1.25) | ×1.29 (1.35) | 1.70 |
| Unmade | ×1.56 (1.45) | ×1.69 (1.7) | ×1.53 (1.5) | ×1.76 (1.8) | 1.74 |

Four axes move in the declared direction and within 25% of the declared magnitude; the fifth is flat within 10%, which is §4.1's exclusion observed rather than asserted.

Two things had to change for the gold axis to be real. **A multiplier applied to an integer of 1 or 2 rounds to identity** — the gold factor was scaling `e.mats` at spawn, where `Math.round(1 × 0.9)` is 1, so every setting below Standard paid exactly Standard's gold. It now multiplies on the kill path with the fraction carried across kills. And because gold and XP had ridden the same number since phase 1, more gold meant more XP: **each dropped material now carries its own XP value**, and the extras a difficulty adds carry zero. A player's own doubling hook still carries XP with it — the exclusion is on the difficulty axis, not on multipliers in general, because a hook the player built for is a build paying off.

The measurement denominator is its own lesson. The first version of the gate stood a level-1 character still, divided by the 0.02–0.06 materials it had banked per enemy, and reported the game paying ×0.58 where the table says ×0.9. The game was right; the denominator was a bot's walking pattern. Gold and XP are now read from `sim.payout` — what the kill path paid, per enemy killed — with the banked figures kept only as the end-to-end check that the zero-XP split survives the pickup path (Harrowed banks 1.33 materials per XP against Standard's 1.00).

### 4.2 The player power curve

- **1–2 levels per map — 1.5, held.** Six fights a region, nine levels a region, and a run that ends at about **level 77**. Region 1's first map is the one exception: it is the onboarding room and leaves a character at level 6–7 with three slots (ruled 2 Nov 2026).

  *This rule was in every draft and was only ever checked on that one map.* XP rides materials, and materials are sized for the shop by spawn count; nothing sized them for the level curve. Measured on main at `22419eb`, region 1 paid five to seven levels a map, a character arrived at region 2 at level 23 against an anchor of 10, and at region 4 at about level 50 against 28. `MAP_XP_MULT` (`js/arenas.js`) now multiplies **XP only**, at the one site it is credited, by a measured factor per region and map; gold is untouched. `tools/level_curve_gate.mjs` plays every map and every boss in every region and asserts 1.0–2.0 levels and that each region's six fights join the next region's anchor (rulings R-7).
- **No rank cap.** A skill accepts unlimited points.
- **Per-rank increment: +4% of base damage, +3% of base duration, linear against base.** Never compounding — `damage *= 1.04` per rank is explosive at rank 40.
- **Ranks raise damage and duration only.** Not radius, not cooldown, not projectile count, not trigger thresholds.

#### Why no cap self-balances

Skills fire on cooldowns. A character running few skills has long gaps and spiky damage. A character running many has syncopated fire rates and smooth damage, but each skill is under-invested and hits softly. Neither extreme wins; the optimum sits in the middle and moves with enemy HP and density.

#### MEASURED — the claim holds, but across a region rather than within a fight

`tools/shape_by_node.mjs` measures deep-versus-wide for six trees at the level-70 anchor, in four encounter shapes rather than one. **Depth does not win everywhere, and where it wins depends on the node.**

| tree | Horde | Elite | Objective |
|---|---:|---:|---:|
| `samurai_armor` | 2.42 | 1.00 | **0.93** |
| `samurai_tactics` | 1.63 | 1.25 | **0.86** |
| `necro_marrow` | **0.25** | **0.48** | **0.61** |
| `necro_dark_matter` | 1.02 | 1.76 | **0.82** |
| `necro_summons` | 1.86 | 1.65 | **0.91** |
| `druid_beasts` | **0.80** | **0.92** | **0.79** |
| **depth wins** | 4/6 | 4/6 | **0/6** |
| **mean ratio** | 1.33 | 1.18 | **0.82** |

Measured against a **real** Elite node — §2.4's modifiers applied, not reconstructed (D-24). Elite fields 69 enemies at 23 HP against Horde's 118 at 9.

The Elite column moved when the gold multiplier moved to the kill path: a node paying ×1.35 gold now drops extra materials, each drop consumes the shared RNG stream, and the sequence downstream differs. Horde and Objective, which pay ×1.0, are unchanged to the digit. That is worth stating rather than quietly re-running — **a balance number carries the build it was measured on**, and this one is measured on the build where difficulty and node gold are both real.

**Objective nodes favour breadth in every tree measured.** A nest is a structure to reach past tough company, and covering several situations beats doing one thing hard. Horde and Elite both favour depth in four of six.

**Elite pulls toward breadth, but by less than the reconstruction suggested.** Its mean is 1.18 against Horde's 1.33 — a real narrowing, and it pulls the extremes in from both ends (`samurai_armor` 2.42 → 1.00, `druid_beasts` 0.80 → 0.92). Fewer-and-fatter compresses the spread rather than reversing it. **Objective, not Elite, is the node that prices breadth.**

**Region-weighted, the claim holds.** §2.4 gives a region 4 Horde, 2 Elite and 2 Objective combat nodes. Weighted by that mixture the ratio is **1.16** — mildly depth-favouring, not the runaway a single horde arena suggests.

So the optimum sits in the middle **across a region, not within a fight**. A player who optimises for the horde nodes pays for it at the objective, and the route decision in §2.3 is what prices the choice. **No per-class breadth cost is needed**, and the Druid's revive scale is a flavour of its engine rather than the only thing holding the design up.

**CORRECTION to the previous entry.** This section briefly claimed depth won in "three of four measured trees" at the endgame. That was drawn from a four-tree table which omitted `necro_marrow` and `necro_dark_matter` — both breadth-dominant in the same run. The full six-tree set was 3 deep / 3 breadth even in a single arena, and the conclusion was an artifact of a subset chosen for a table rather than a measurement. A ratio reported over a chosen subset is not a finding.

#### Measure a ratio at more than one level, and in more than one arena

Two anchors matter because a rank-11 skill is 92% of a level-12 character's points and 16% of a level-70 one's. **Capping skeletons from the level-12 ratio would have capped the endgame using the tutorial.**

Two *arenas* matter for the same reason in a different axis. The single-arena reading also depended on a harness detail: an early version of the sweep restored the player to full HP every tick, which reported `druid_beasts` at 1.46 where a survival-faithful harness said 0.69 — the same tree at the same level, two answers. Two harnesses disagreeing means one is measuring something else.

#### The two levers that must stay off ranks

**Cooldown** is load-bearing. If deep investment bought both damage and uptime, wide builds would lose on every axis and the tension would collapse. A narrow build must always pay in gaps. **Cooldown reduction is off ranks and off items.**

**Radius** is off ranks. Radius growth comes only from modifier items, which raises the item pool's value and keeps skill investment about output.

#### Rank-1-only passives

**A passive granting neither damage nor duration is rank-1 only.** It is an unlock, not an investment.

This ruling exists because "ranks raise damage and duration only" said nothing about a passive granting max stacks or accrual speed, and the ambiguity resolved toward the most permissive reading available — which breached a designed hard cap. Left unstated it recurs across all ~420 skills.

Enforced at import **and** in `canLearn`. A cap that lives only in a data file and an assertion is a label. Classification is a declared registry; an unclassified passive key fails the load.

#### Engine capacity is a declared exception

One skill in the game breaks "damage and duration only": **Raise Skeleton**, where each rank grants one summon slot (§8.5).

It is written as an explicit declaration — `rankGrants: 'summonSlots'` — and asserted at load, so no other skill can acquire the behaviour by accident. This matters because the unstated version of exactly this already happened once: Set Stance granted max Footing stacks per rank, nothing in the rules covered it, and it silently breached a designed hard cap.

**An engine capacity granted by rank must be declared. There is currently one, and adding a second is a design decision, not an implementation detail.**

### 4.3 Enemy scaling

Authored per region band, not computed from a global curve. Expected player level on entry:

| Region | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 |
|---|---|---|---|---|---|---|---|---|
| Level | 1 | 14 | 23 | 32 | 41 | 50 | 59 | 68 |

*These read 1, 10, 19 … 64 until 14 Nov 2026 — nine levels a region from level 1. Region 1 now runs 1 → 6.5 on its first map and 1.5 a fight after it, arriving at region 2 at 14; every later region is nine levels (§4.2). `expectedLevelAt(region, fight)` in `js/regions.js` is the level a character carries into any fight, and a load assertion holds the anchors, each region's `expectedLevel` and the 1.5-a-fight rule to each other.*

If a party arrives significantly above or below the anchor, that is the difficulty setting doing its job, not a bug.

**HORDE PACING (§2.6) REPLACES THE SINGLE PARITY BAND WITH ROLE BANDS. THE WORLD AXIS IS STILL THE SOLE DIFFICULTY MULTIPLIER — BUT IT IS SPLIT BY ROLE (below).** Every region's roster is authored to the same bands whatever its index, and the world axis is what makes region 8 harder than region 1. **Fodder** has a live map-1 HP at or under the weakest rank-1 opener packet, authored at about 3–4 HP. **Specials** take 3–5 opener hits, and **landmarks** take 10 or more. The old single band was a weighted mean of 7.9 HP and 3.45 damage, ±15%. It is retired, because a horde roster's weighted mean is almost all fodder and would gate the wrong thing. *The paragraphs below record why parity was introduced. Their rule, no band scaling inside a roster, still holds.*

*Historical:* a roster was authored to a weighted mean of **7.9 HP and 3.45 damage**, ±15%, whatever its index. A roster that also carries band scaling multiplies the axis a second time: Central America was authored at ×3.3 the floor-1 table *and* multiplied by ×2.13, arriving at 7.02× floor 1 for a player roughly 2.1× stronger.

**A region's identity is composition, never weight** — which behaviours it fields, what shapes its telegraphs draw, how its slabs and its lights are distributed. Region 1 teaches circle, cone and line separately with small close zones; region 2 overlaps them, fields an orbiter region 1 has no equivalent of, and keeps three chaff archetypes where region 1 has two. Two regions with identical weighted means can play nothing alike; two differing only in weight are the same region twice with one of them wrong. `tools/roster_weight_gate.mjs` asserts the band on every built region, and **reports the composed figure without gating it** — composed is `mean × axis`, a derived quantity, and gating it would invite satisfying the check by moving the axis, which is the one number here that was measured rather than authored.

**The weight has to be in the multiplier, not in the units.** Region 1 replaces floor 1 at ×1.00, so its roster should weigh what floor 1's table weighed — and the first version did not: ×2.14 the weighted mean HP and ×1.69 the damage, all of it authored into the units. The cause was a coupling rather than a tuning error. §3.5 then required ≥50% telegraph density for readability (retired by §2.6), and the only behaviours permitted to telegraph were the three the roster had authored as slabs, so **a readability goal imported a weight goal.** Telegraph is an animation and timing property; it has no necessary relationship to HP. Region 1 needs the most density and the least weight, and it had the most of both. `tools/roster_weight_gate.mjs` now asserts both halves together, because either alone is satisfiable by breaking the other.

**The multipliers those anchors buy** (`REGION_HP_MULT` / `REGION_DMG_MULT` in `js/regions.js`), measured by `tools/region_curve.mjs` against composed player output at each anchor, targeting flat time-to-kill:

| Region | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 |
|---|---|---|---|---|---|---|---|---|
| HP × | 1.00 | 4.74 | 10.04 | 10.04 | 12.16 | 14.64 | 17.04 | 20.92 |
| damage × | 1.00 | 1.80 | 2.54 | 3.48 | 4.56 | 5.11 | 5.60 | 6.34 |

**Re-measured 14 Nov 2026 (rulings R-8).** These read ×1.00 / 2.13 / 3.84 / 4.33 / 5.29 / 6.02 / 7.35 / 7.36, measured honestly against a character that does not exist: four classes, at anchors the XP economy overshot by two regions, built by assigning `p.level` — which grants a level's skill points and none of its stat cards. By region 8 that fixture was missing sixty-three cards, most of a character's Damage stat. Re-measured across all fourteen classes, at the anchors the game now pays, on characters built through the game's own level-up path (`tools/lib/build_char.mjs`), median output runs 16.3 → 77.1 → 163.1 → 155.9 → 197.7 → 237.9 → 276.9 → 340.0: **a region-8 character puts out about 21× a level-1 one, and the axis said 7.36.** Everything that rides it was a third as tough as flat time-to-kill asks by the end of the run. Region 4 measures a hair under region 3 and holds region 3's value; the axis may flatten and never reverse.

Damage kept `HP^0.608` — and that was checked only at the end of the curve (effective HP ×7–9 by region 8 against ×6.34). **Re-ruled 17 Nov 2026 (R-15) for regions 2–4.** The exponent was applied to *output* growth, and early on output grows far faster than health: at level 14 a character deals ×4.7 and carries only ×1.8 the effective health (health × armour × dodge; median of fourteen classes × four seeds, cards spent). So a hit cost 1.43× its region-1 share of a character's health in region 2, 1.60× in region 3 and 1.17× in region 4 — the early-middle of the run was the hardest arithmetic in the game. Those three regions now track effective-health growth (were 2.57 / 4.06 / 4.06). Regions 5–8 already cost *less* than region 1 (0.65–0.83×) and are unchanged: nothing is made harder without evidence a player survives it. A build that takes only damage cards grows its effective HP ×1.2 and will find the late regions lethal — that is the card's price.

*History:* the table replaces `FLOOR_HP_MULT ^ (floor-1)`, a geometric ramp over four points, and it was **re-derived rather than rescaled**. The old curve reached ×2.46 by floor 4; this reaches ×4.33 by region 4, whose anchor is level 28 — so the four-floor curve was scaling enemies slower than it scaled players, and a run got easier the longer it ran. Regions 7 and 8 are flat because three of four measured classes stop gaining output between level 55 and 64: the trees absorb every point, but the last nine buy ranks, and a rank is −3% cooldown against a floor of 70%. Region 8's difficulty comes from its even domain spread (§3.2) and its boss, not from this axis.

Damage is not measured separately — player effective HP grows from banked stat picks, which are a choice rather than a table. It keeps the relationship the old curve authored between the two axes, `ln(1.20)/ln(1.35) = 0.608`, so damage grows as HP^0.608.

#### The world axis is split by role — fodder rides the hit, not the output

*Ruled 2026-11-14 (Claude, under the user's delegation of 14 Nov — see `docs/design/rulings-2026-11.md` R-1).*

`REGION_HP_MULT` is the player's **total output** growth, and it is measured honestly: ×7.36 by region 8. But that growth is almost entirely **rate**. A level-1 character fires one skill; a level-64 character fires eight. The size of a single hit barely moves, because a rank is +4% of base and a breadth-first build puts one or two ranks in an opener. Measured across all fourteen classes at every anchor, on the same build the world axis was measured against:

| Region | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 |
|---|---|---|---|---|---|---|---|---|
| Weakest opener hit | 5 | 5 | 5 | 5 | 5 | 5 | 5 | 5 |
| Fodder HP on `REGION_HP_MULT` | 3.9 | 8.2 | 14.8 | 16.7 | 20.4 | 23.3 | 28.4 | 28.4 |
| Hits to kill it | 1 | 2 | 3 | 4 | 4 | 5 | 6 | 6 |

§2.6 rule 4 says fodder dies to one hit and that later regions keep the same hit counts. Multiplying a one-hit body by a rate-growth number breaks exactly that, and **no authored HP can repair it**: 1 HP × 4.33 is already over the packet by region 4. The Designer's ruling of 4 Nov named "authored fodder HP 3 → 2 for the whole region" as the lever if the gate said no; the gate says no from region 2 onward and that lever runs out at region 3.

So the axis is split by what each half measures:

| Role | Rides | Why |
|---|---|---|
| **Fodder** | `REGION_OPENER_PACKET[n] / REGION_OPENER_PACKET[1]` — the weakest opener hit at the anchor | It is meant to die to **one hit**, so it scales with how hard one hit lands |
| **Special, landmark, elite, boss, pylon, nest** | `REGION_HP_MULT` — unchanged | It is meant to take **a fight**, so it scales with total output |
| **The horde's size** | the spawn rate, per region | The player's growth is in rate, so the crowd grows in **count** |

`enemyHpAxis(regionIndex, def)` in `js/regions.js` is the one place that decides which axis a body rides. The spawn path and `roster_weight_gate` both call it, so they cannot disagree about what "live HP" means. The split applies only in a **horde roster** (`REGION_ENEMIES[id].horde`): a region still on the slow curve fields 6–9 HP chaff that was tuned against the world axis and keeps it.

`REGION_OPENER_PACKET` is **measured, not authored**, and the gate re-measures every entry for all eight regions and fails on drift in either direction. It is flat today. If openers are ever given real per-level growth, the table moves with them and fodder thickens to match — which is why the multiplier is derived from the packet rather than written as eight ones.

**What this costs, stated so nobody rediscovers it.** A landmark is worth 11 fodder in region 1 and well over a hundred by region 8. That is the intended shape — a crowd you mow and a few things you fight — and it means **the horde's threat in later regions comes from count, speed and contact damage, never from fodder HP.**

**CORRECTION (14 Nov 2026).** This paragraph first went on to say that a region whose spawn rate is not raised to match the player's "will play as an empty room". **Measured, that is wrong**, and in the opposite direction: with every region on the horde curve at the old rate, median alive at map 3 ran 49–107 and from region 4 on nearly every class was pinned at the alive cap. Specials and landmarks keep the world axis and carry most of a room's health, so a room fills rather than empties. What followed from the measurement is §2.6: the horde's growth is the fodder's, and the per-region rate is a measured table.

**PER-BODY TUNING FOR REGIONS 3–8 IS PROVISIONAL.** Those six regions have **no authored rosters** and fall back to the base 12-enemy table, so every per-body figure measured for them describes the fallback rather than the region. `tools/power_curve_phase2.mjs` §6 shows the shape of the problem: once the world axis is divided out, mean per-body HP still declines 14.0 → 11.3 across regions 3–6, which is spawn composition drawing from a table that was never written for those bands. **Any per-body tuning applied to regions 3–8 must be re-derived when real rosters land** (42 units and 6 bosses, `docs/regions-3-8-roster-brief.md`), and a survey quoting those numbers should cite this paragraph.

**The curves are commensurate; the tuning target is band 1→2 alone.** Measured across all 14 classes at the anchors above, offence (player DPS ÷ mean enemy HP) reads 2.3 / 4.3 / 3.6 / 4.9 / 4.8 / 4.3 / 4.9 / 4.4 — flat within ±16% from region 2 onward against a ×7.36 axis. The one real outlier is region 1→2, where the player gains ×5.89 against the bodies' ×3.13, and its cause is the **slot ladder** rather than any damage number: a region-1 character has one loadout slot and a region-2 one has three. Region 1 is also not a fight (0.3 incoming HP/s; 348 seconds to die standing still). Band 3→4 looks like a second outlier and is not — see rule 94.

---

## 5. Combat Model

### 5.1 The core change

Weapons are gone. Skills replace them, and conditions replace the firing timer. A skill does not fire because time passed; it fires because the player created the situation it was waiting for.

**Two separate jobs.** A trigger decides **when** a skill fires. A selector decides **what it hits**. Both are declared per skill, and both are build decisions.

### 5.2 Trigger taxonomy — *when*

Every active declares exactly one trigger and one cooldown. Triggers evaluate **on the host only**, on a fixed interval.

| Trigger | Params | Fires when |
|---|---|---|
| `PROXIMITY` | `radius`, `count` | `count` or more enemies within `radius` |
| `NEAREST` | `range` | Any enemy within `range` |
| `ISOLATED` | `radius`, `count` | Fewer than `count` enemies within `radius` |
| `ON_KILL` | — | The owning player kills an enemy |
| `ON_HIT_TAKEN` | — | The owning player takes damage |
| `ON_DODGE` | `window` | Player was inside a committed zone at commit and outside at resolve |
| `SELF_THRESHOLD` | `pct` | Own HP crosses below `pct`, edge-triggered |
| `TARGET_THRESHOLD` | `pct`, `range` | An enemy within `range` drops below `pct` HP |
| `ON_STATUS` | `status`, `range` | An enemy within `range` carries `status` |
| `MOVEMENT` | `mode`, `seconds` | Moving or still, sustained |
| `ON_TOKEN` | `range` | A soul token lies within `range` — see §8.5 |

**No unconditional trigger.** There is no "fires when off cooldown" kind and none may be added. The moment one exists it becomes correct for every skill, positioning stops mattering, and the game is an idle auto-battler. Any trigger added later must still depend on a player-controllable condition.

`ON_TOKEN` is the eleventh trigger and the only addition since the taxonomy was written. It qualifies because a token exists only where the player killed something — the condition is created by play, not by waiting.

`ISOLATED` is true in an empty room — a skill rewarding solitude should not also require company. Steps needing a target no-op when there is none.

**`from` — *where the question is asked*.** A skill may declare `from: 'pet'` beside `select` and `domain`. The trigger then evaluates at the position of the caster's nearest living minion instead of at the caster. Six of the eleven triggers ask a spatial question — `NEAREST`, `PROXIMITY`, `ISOLATED`, `TARGET_THRESHOLD`, `ON_STATUS`, `ON_TOKEN` — and only those have an origin to move; declaring `from: 'pet'` on any of the other five fails at load, because there is no position in the question to relocate.

Three properties define it, and each one is a ruling rather than an implementation detail:

- **The origin is a property of the SKILL, not the player.** It sits in the skill definition, so one Hunter can hold a shot that watches the bird and another that watches their own feet. A player-level flag would have made it a *mode*, and a mode is not a decision — it is just standing where the pet is.
- **It moves the QUESTION, not the ANSWER.** Compose steps still resolve from the caster: the bolt leaves the Hunter, the line is drawn from the Hunter. The beast is a remote **sensor**, not a second caster. An entity that *acts* is an actor running compose steps (§13 rule 23) and that is what a summon's own `attack` block already is; this is the other thing entirely, and keeping them separate is why the whole write path touches `js/triggers.js` and nothing else.
- **No pet, no fire.** A `from: 'pet'` skill does not fall back to the caster when every beast is dead. That refusal is the class's cost: it is what makes the body load-bearing instead of decorative, and it is asserted in `engine_gate` rather than described.

**`chi` — *what the skill costs*.** A skill may declare `chi: N`, and it does not fire unless the caster can pay. The check sits one line after the cooldown check, in the same function and in the same shape: a skill that cannot pay costs one number comparison and is skipped. Two things are refused at load — a **damaging** skill declaring a cost, because damage generates Chi and a skill doing both funds and drains the same loop in one cast; and a cost on any class with no `monk_chi` tree to generate any, because a cost nothing can pay is a skill that never fires. The full ruling, including why refusing beats clamping at zero, is in §8.3.

**Cooldowns may be SHORTENED in exactly two places, and one of them is new.** Items still may not (§9.2), and no engine but the Savage's does.

1. **A skill's own rank shortens its own cooldown** — `rankCooldown` in `js/skills.js`, `base × 0.97^(rank−1)`, floored at 70% of base. Rank 1 is exactly base, so no authored cooldown in the game changed meaning. This **reverses the old §4.2 rule** that ranks may not touch cooldown; the reason for that rule was that buyable attack speed lets a narrow build purchase back its own uptime, and what makes this version safe is that it is **per skill and bounded**. Ranking Bone Shard speeds up Bone Shard and nothing else, so it cannot compound across a loadout the way a stat would. It is deliberately **not** routed through `tempo`: a global fire-rate term there would stack multiplicatively with the Bard's Rhythm engine, which is the precise interaction the old rule existed to prevent. The rule moved; its reason did not, and `tempo` remains movement only.
2. **The Savage's cascade** — `cascadeCooldown` in `js/engines.js`, gated on the tree that pays for it, with its own asymptote and floor. Ruled in §8.3.

The two compose multiplicatively and each keeps its own floor. `patch_gate` asserts the rank half by **counting casts over a fixed window at rank 1 against rank 5**, not by reading the constant back; `engine_gate` asserts the cascade half and that no other class can reach it.

**`form` — *what the player must BE*.** A skill may declare `form: 'pyrite'` and then fires only while that form holds, checked one line after the cooldown and Chi checks. It is deliberately **not** a loadout change: §5.5 permits those between rooms only, and a form that swapped slotted skills would be §9.2's deleted trigger-swap item pointed at the player by their own class. The skill stays slotted and visible; what the form changes is whether its condition can hold. A `form` naming a state no `form` step anywhere enters fails at load.

### 5.3 Selectors — *what*

Every active declares a `select`. **There is no default**, and a missing selector fails at load.

```js
trigger: { kind: 'PROXIMITY', radius: 140, count: 3 },   // when
select:  'highest_hp',                                    // what
```

| Selector | Picks |
|---|---|
| `nearest` | Closest valid target |
| `farthest` | Most distant within range |
| `highest_hp` | Fattest target — elites, heavies |
| `lowest_hp` | Weakest — finishers, execution |
| `densest_cluster` | The point maximising enemies hit |
| `objective_target` | Role-tagged objective entities: nest → mark → boss → elite, distance as tiebreak |
| `self` | Nothing. The honest declaration for a step that writes the caster, the party or the field and picks no target — see §5.7 |

#### Why selectors exist

Weapons had varied targeting rules built in — a shotgun hit everything close, a sniper took the farthest or fattest, a homing weapon tracked one thing — and the player chose the rule by choosing the weapon. The first trigger taxonomy collapsed all of that into position and health fraction, so every skill converged on *whatever is nearest*, and chaff is always nearest.

The measured consequence: an armed necromancer dealt 4230 damage in Elite Arena with **zero kills**, spreading it across forty enemies instead of concentrating into one, and never damaged a single nest across a full Nest Purge. Objectives assume the player can choose targets. Splitting selection out of the trigger restored that as a build decision — after the split, the same test cleared Elite Arena outright.

#### Two rules selectors must obey

1. **A selector re-ranks only what the skill's own range already returns.** It never widens the search. A selector that could reach past a skill's range would silently hand every skill infinite reach.
2. **A selector never picks a target that cannot be hurt.** `objective_target` skips shielded nests — preferring one would fire into a wall while the ring that drops the shield went unkilled.

A passive declaring a selector is an error.

### 5.4 Evaluation

```
TRIGGER_TICK_MS            = 100    // 10 Hz
GRID_CELL_PX               = 128
MAX_TRIGGER_EVALS_PER_TICK = 256
```

Cooldown is tested **before** any spatial query. This ordering is most of the performance win — measured at 8 players, 20 skills, 8 slots, 200 enemies: 25.8 evals/tick, 0.280 ms median, 0 cap hits. Roughly 0.9% of a 60 fps frame.

Clients never evaluate a trigger, never decide a skill fired, and never predict locally.

### 5.5 The loadout

Passives are always on; actives must be slotted.

| Slot | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 |
|---|---|---|---|---|---|---|---|---|
| Level | 1 | 5 | 12 | 21 | 31 | 42 | 54 | 66 |

**8 slots is a hard ceiling** — beyond that the screen stops being readable on a phone.

**Anti-softlock floor:** the loadout UI refuses to leave a player with zero damaging actives slotted. With a 1-slot start this is load-bearing from the first minute.

Loadout changes happen at the world map, at Shrine nodes, and between rooms — never mid-fight.

#### The map-end spend step — points before items

**Nothing in the run ever pointed at the tree screen.** Reported from play: level 7 after map 1 of region 1, six unspent points, never once prompted. The screen had existed since phase 1, the points were correct, and every sim assertion about them passed — because "the player has points" was never the claim in doubt.

The moment is the post-clear lull in `_clearArena`, which already hosts the shop. **The order is the ruling, not merely the presence:** what you slot changes what you want to buy, so the spend step is raised before `_openShop`. The same at the siege's `_tickLoot`.

The rule above already permits it and needed no change — the map-end lull *is* "between rooms". Checked at the instant rather than assumed from the phase: `canSlot` is `!(phase === 'arena' && !cleared)`, and `this.cleared` is set before the shop opens, so the loadout row is unlocked there despite `phase` still being `'arena'`.

**It does not gate the shop, and that is §5.6's lesson rather than timidity.** D-32 was a live offer whose panel never rendered; had the shop been held behind this one, a client that misses the panel would lose the shop too. The host opens both, `pend` carries presence, and the client stacks skills (z 26) above the shop (z 10). Worst case is a missed prompt, never a stalled run — and what the player experiences as "first" is therefore entirely the stacking, which is why the browser check asserts `elementFromPoint` at the panel's centre lands inside it.

**And a moment can be dismissed, so the state outlives it.** The ◆ button carries a pulsing count whenever `skillPoints > 0` — a count rather than a dot, because six waiting and one waiting are different decisions.

Two things found while building it, both invisible to the sim:

- **`#skills-btn` had no CSS rule at all.** Its three neighbours on the bottom-right rail are absolutely positioned; the button that opens the build screen was the one that was never placed, so it sat in the document flow. The badge check asserts geometry — button on the rail, badge on the button — because a badge anchored to an unplaced button is a badge nobody finds.
- **The panel shipped in the client's `st.pend` block alone and never rendered in solo.** That is D-32 verbatim, on a new panel, three paragraphs below a comment in the same file explaining that the host never applies `st` to itself. The browser suite caught it inside one run. See §13 rule 64.

### 5.6 The opening ability

Characters start with **no abilities at all**. The first point spent is the character's opening ability, chosen from the tier-1 nodes of their trees. **Every tree's tier-1 node must be a damaging active**, asserted at load.

### 5.7 The composed-action schema

Any active is data: an ordered list of steps from **eighteen** primitives plus riders.

**Primitives:** `strike` · `bolt` · `cone` · `line` · `hazard` · `gravity_pull` · `aura` · `channel` · `heal` · `shield` · `ward` · `drain` · `summon` · `plague` · `shift` · `trap` · `form` · `stealth`

**A ZONE HAS NO IMPACT MOMENT, so `hazard` takes only `slow`.** Every other damaging primitive accepts the full impact set — stun, root, knockback, taunt, the weakens, mark, doll, drench, sluice — because each of them has a moment where a hit LANDS on a specific enemy, and that is where a rider hangs. A `hazard` builds a zone with a damage cadence: nothing lands, there is no impact frame and no single target, so `slow` (a field the zone can hold and apply continuously) is the only rider with anywhere to attach.

**This is a design property, not a defect, and it is recorded because it is invisible until you hit it.** The consequence for authoring is real: a branch built on ground control has a materially narrower rider vocabulary than a branch built on strikes, and a capstone that wanted to stun will have to want something else. `bard_requiem`'s Dirge branch met exactly this — its tier-10 node was authored with `stun` and became a slow. Plan a zone branch's payoff around denial and attrition rather than around control, or put the control on a `strike`/`cone` step in the same skill, which is legal and is the intended escape hatch.

**`form: 'none'` — the gap between forms.** `formHolds` could only ask *"is this the form I need"*, so the interval between forms — cooldowns up, health high, no state — was the one condition no skill could name. Since §8.3's forms enter on `SELF_THRESHOLD`, that interval is most of a good fight, and the Blacksmith is **strongest when hurt and hollow when healthy**. `none` is a VALUE of the existing `form` field rather than a new flag, so one declaration covers both readings and one gate covers both directions; it is asserted against `FORM_NAMES` at load, so a typo'd form name still fails rather than silently reading as "the gap". Gated in `engine_gate` through the real trigger loop — fires out of form, silent in one — before `smith_anvil` was authored against it.

**`stealth` — the eighteenth primitive, and the second admitted by EXPOSURE.** A concealment window: while it is open the character cannot be hit and enemies lose track of them. It deals no damage, by ruling, which is what keeps it on the right side of the statue test — a concealed character standing still clears nothing.

**The source material breaks concealment on attack, and that cannot work here.** Everything auto-fires, so a twenty-second cloak would end on its first tick, every time. The ruled mechanic is a periodic window instead: on for `windowMs`, gated on an enemy inside `radius`, repeating at the skill's own cooldown. Attacking does not end it; the timer does.

**Two thirds of the cycle were already in the engine and the primitive does not rebuild them.** The interval IS the cooldown and the gate IS the step's radius, so `intervalMs` is refused at load with a message naming where it lives — the same treatment `range` gets on a plague step. Only `windowMs` is genuinely new. The untargetable half was already there too: `p.vanishT`, the Assassin contract's post-kill beat, which `targetable()` and `nearestLivingPlayer()` have always excluded, carrying with it the all-players-hidden fallback that an eight-player party of concealed characters now makes reachable. Concealment joins that path through `untargetable()` rather than opening a parallel one.

**Concealment blocks the floor as well as the swing, and that is the engine's shape rather than a ruling.** `hurtPlayer` cannot tell an attack from a hazard at the point the check has to sit: an enemy projectile, a beam tick and a turret boom all arrive with a null source, exactly as a zone does. Only the objective hazards are separable, through the `trueDamage` flag they already carry, and those stay lethal — a concealed player still burns in the storm. Splitting attacks from fields would mean tagging thirteen call sites.

**`aura` — the seventeenth primitive, and the first admitted by EXPOSURE rather than construction.** A field bound to the caster's body instead of to a patch of floor, which is the whole difference between it and `hazard`: a hazard is placed, and the floor does not move.

**The mechanism was already here three times over, reachable by no skill.** `contactAura` (`js/game.js:1873`) has been a caster-following damage pulse on a 0.4s cadence since items shipped; `allyAura` (`js/game.js:604`, `:4941`) is a caster-following stat grant that is already published for render; telegraphs have carried `follow` since phase 1. What was missing was a door, not a mechanism — so unlike `gravity_pull`, where `pullSpd` looked like machinery and turned out to be three lines inside somebody else's loop, this one is what it appeared to be.

**One lifetime field separates the three shapes the conversion docs ask for, and nothing else does.** `Infinity` is always-on — Osteo Aura, Blight, Dominance. A form's length is a form-bounded aura — Elemental Storm, Miasma Armor, Crystal of Celestial Calcite. A plain duration is a timed mobile field — Prayer Wheel, whose own note observes that every other aura in the game is anchored and offers itself as the conversion model. **Seven nodes across five classes, one record.**

**Two doors, one mechanism — and they did not fork.** A cast-bearing aura arrives through the `aura` step. An always-on one cannot: it has no cast, and none of the eleven `TRIGGER_KINDS` is "always" — every one of them is reactive. It arrives instead through `startRoomMinions`, the one function the sim runs per player per door, from a passive the player owns, because a passive is already the shape of a node with no trigger that is simply true. Both doors call `sim.addAura`. This is the shape `gravityPull` already has, where a primitive and a trait call one mover.

**`field` — the third thing a rank may buy.** `damage` and `duration` were the whole list because every passive before this one bought a multiplier. An always-on aura buys RADIUS — "+12px per rank (not damage, not magnitude)" in all three blocks that declare one — and the rank-1 rule would otherwise force `maxRank: 1` and delete the only growth these nodes have. It is a `PASSIVE_EFFECT` class rather than a `RANK_GRANTS` entry, because the load assertion is right that a structural grant belongs on the skill that uses it and a passive already is that skill.

**Source-attributed amplification, which nothing else in the damage chain does.** `defDownMult` and `vulnPct` are source-agnostic: anything that hits a weakened enemy gets the bonus. Osteo Aura reads "+25% damage **from you**", so the enemy has to remember whose field it is standing in. The precedent is the Priest's judgment mark, which writes `e.markBy = p.idx` for exactly this reason. Every other term in `skillDamage` is a property of the attacker or of the target; this is the only one that is a property of the pair. **A summoner's minions count as "you"**, because the minion facade carries the owner's `idx` — measured, ruled, and the reading under which the node is worth +20.2% instead of +1.5%.

**A CONTINUOUSLY DAMAGING AURA CANNOT EXIST IN RUMBLEJAM, and this is the ruling rather than a tuning note.** Blight was built as one, with the magnitude the game had been shipping since phase 1 — 4 damage per 400ms, radius 120. A **never-moving** Necromancer then cleared **20 of 25** statue rooms. At 1 damage per second with the slow removed it still broke **12 of 25**. No magnitude fixes it, because time is what does the work: a field that never stops removes the cost of not playing, which is exactly what the statue test exists to catch.

**So an always-on damaging aura must pulse with gaps.** The gap converts uptime into hit-rate, and hit-rate has a ceiling a stationary player cannot raise. Measured across all 25 rooms, the cadence is the whole design and the magnitude is nearly free inside it:

| cadence × per-pulse | statue | moving ÷ stationary |
|---|---|---|
| 400ms × 4 | **cleared 19** | — |
| 1000ms × 10 | **cleared 18** | — |
| 2000ms × 20 | **cleared 8** | — |
| 3000ms × 30 | cleared 0 | 1.14 |
| **4200ms × 30** | cleared 0 | **1.74** |
| 6000ms × 60 | cleared 0 | 0.79 |

**Slower is not safer.** The ratio peaks and then falls, because a rare pulse pays whoever happens to be surrounded when it fires and a statue always is. The bar is **clearing zero rooms**, not surviving: the configurations that "survived" every room were the ones doing no damage.

**Non-damaging always-on auras are unaffected.** Osteo Aura's amplification and `allyAura`'s stat grants clear nothing on their own and are not subject to this. Blight's `slow` rider is also exonerated *by the cadence*: applied continuously, slow alone broke 14 of 25; pulsed at 4200ms it breaks none. It was never the slow — it was the continuity.

**An aura takes only `slow`, for `hazard`'s reason.** Its pulse has no single target and no impact frame; `slow` is the one rider a field can hold and apply continuously.

**`channel` — the sixteenth primitive, and the one the file asked for in writing.** `js/compose.js` carried the sentence *"a channel would need its own primitive and does not exist yet"* beside `multiPulse` since phase 1. Four nodes across three classes declare `TYPE: channel` — the Mage's Photon Beam, the Priest's Judgment Ray, and the Necromancer's Death Channel and Dark Energy Beam. All four are the same shape: a beam locked on one enemy, ticking on an interval up to a maximum duration.

**§5.7 condition 1, demonstrated rather than asserted.** `multiPulse`'s pulses land on the SAME TICK — it is a damage shape, and nothing else in the vocabulary spends real time between its own hits. `hazard` has a cadence and no target: it damages a patch of floor, cannot follow anyone, and cannot end because the thing it was aimed at died. `plague` has a duration but no rate the caster can affect and no way to break. A channel is a **lock**, and the three things it ends on — the target's death, the target leaving range, the clock — are all things no existing primitive can observe.

**Movement costs rate, not the channel (roster ruling 5).** Movement is the player's only input, so a channel that breaks on it can never complete. `moveRate` scales the CLOCK the cadence is measured against — 0.6 in every block that asks — so a moving caster gets fewer full ticks rather than weaker ones. A partial tick is not a tick.

**The cooldown can run from the channel's END.** `cdFromEnd` stamps the cooldown when the channel finishes rather than when it starts, which is the only reading under which a 1200ms cooldown on a 10000ms channel means anything: started at the cast it is spent nearly nine seconds before the channel is over. It is opt-in because only the two Necromancer blocks ask for it. Either way **the skill cannot re-fire while its own channel runs**, enforced by holding `skillCd` above zero for the channel's remaining life — otherwise "up to 10000ms" refreshes forever and is not a maximum. The held value is read by the check the trigger loop already makes first, so it costs one number write rather than a second lookup in a loop whose whole performance story is that a skill on cooldown costs one comparison.

**A channel tick is an impact, so it carries the full impact set** — one named enemy, one moment, which is the entire test. It re-applies them on **every tick**: `stun` on a 400ms cadence is a permanent stun. That is legal and is almost never what a block meant; `slow`, `weakenDamage`, `mark` and `impactDot` are the riders that read as intended under repetition.

**`gravity_pull` — the fifteenth primitive, and the first added for cross-class demand rather than for one class.** Six nodes across three classes ask for it in the conversion docs — the Mage's Contraction, Graviton Surge, Singularity Collapse and Black Hole, the Necromancer's Singularity, and the Sundian's Riptide — and the Mage's whole identity is built on it: its doc engine pays **+2 energy per enemy pulled**, so the count is the primitive's return value rather than something a caller re-derives.

**It looked like exposure and it was not.** `pullSpd` existed already, and it was tempting to read as machinery waiting to be reached. It is a field on a `singularities` record, consumed by three lines inside a loop that also applies vulnerability, counts down a lifetime and detonates. Enemies had no displacement channel at all: the boss vortex and the `magnetic` elite mod both drive `p.pullX/pullY`, which is the PLAYER channel — Defense-resisted and cleared every tick — and `e.knockX/knockY` is a velocity with a `0.0001^dt` decay, right for an impulse and wrong for "drag exactly 14px". So there was arithmetic to reuse and no mechanism to expose. §5.7 condition 1 answered by demonstration.

**One mover, two callers.** `sim.gravityPull(x, y, radius, distance)` moves bodies and returns how many it moved; the singularity trait now calls it too, integrating over time by passing `pullSpd * dt`. `distance` is a distance rather than a speed because every doc block asks in pixels per application, and *"up to"* is literal — the drag stops at the centre instead of overshooting it, which the inline loop did not do. Bosses are not dragged. Measurement is centre-to-centre: a well's radius is the well's radius, not the well's radius plus the body's.

**Once or repeatedly, decided by `duration`.** Without one the pull lands in the call and is done — Contraction drags 120px and ends. With one it registers a zone that deals no damage and pulls on the zone tick's own 400ms cadence, so "eight pulses of 14px" is eight slices of a 3200ms field, pulse-locked and therefore the same 112px on any frame rate. Repetition needs no second list, no second lifetime and no second room reset, because `this.zones` already has all three. A pull takes **no riders**, for the reason `trap` and `shift` take none: riders resolve on a target at the moment of impact and a pull has no impact. Graviton Surge's stun rides its damage step.

**`mend` — the fifteenth rider, and the pack's only heal.** §5.7's first condition was *demonstrated* rather than asserted: minion HP is written in exactly three places, all structural (full at spawn, full at revive, zero at death), and no primitive touches it — `heal` iterates `sim.livePlayers()`, `drain` heals the caster, `plague` writes the enemy. So a pack could be worn down with no answer in the vocabulary, which is what blocked the Druid's Restoration tree.

The second condition settles it as a **rider rather than a primitive**, and the precedent is one line up in the same function: `healPerHit` is already an impact rider that heals somebody who is not the thing being hit. A pack heal has the two properties a rider needs — a target and a moment — and writes **no caster state**, which is exactly what made `shift`, `trap` and `form` primitives instead. It is additive rather than a reshape of `healPerHit`, because the two have different recipients and five shipped skills declare `healPerHit` as a plain number.

Gated before any tree was authored against it, per the sequence every prior write path followed: `rider_gate` probes it on a synthetic host with a borrowed, deliberately damaged pack, and the probe was verified to go red when the write is removed. **Restoration returns to §8.2's list as the Druid's third tree, now unblocked.**

**`select` and the `self` selector.** Six of the fourteen primitives — `shield`, `ward`, `form`, `shift`, `heal`, `summon` — never consult `select`: they write the caster, the party or the field and have no target to choose. Those skills declare **`select: 'self'`**. The rule is asserted in both directions from a table DERIVED from the primitive sources (`PRIMITIVE_SELECTS`), so a skill that picks nothing must say so, and a skill that picks something may not claim otherwise.

**Impact riders** (13, land wherever damage lands): `stun` · `taunt` · `root` · `knockback` · `slow` · `weakenDamage` · `weakenDefense` · `healPerHit` · `mend` · `mark` · `doll` · `drench` · `sluice`
**Shape riders** (3, shape a swing): `windUp` · `multiPulse` · `carry`
**Projectile riders** (4): `pierce` · `splash` · `impactDot` · `defenseDown`

**`arc` is a step PARAMETER, not a rider**, and it was listed here as one for several drafts. It is a required field on `strike` and `cone` — the width of the swing — read directly off the step by the primitive. Riders are optional keys inside a step's `riders` object and are enumerated in `IMPACT_RIDERS` / `SHAPE_RIDERS` / `BOLT_RIDERS`; `arc` is in none of them. The distinction matters because `rider_gate` iterates those three lists, so anything called a rider here that is not in them is a capability nobody checks.

This decomposition replaced an earlier per-primitive rider split that could not express a bolt carrying `weakenDamage`.

**Hard rule: every number lives in its tree's `TUNING` block. No constant is ever inline in behaviour code.**

**Result:** 420 skills across 42 trees, zero bespoke handlers. Summons were the largest bespoke category in the source project and cost one primitive and one trigger (§8.5). The Wizard and the Priest each cost a write path ruled ahead of their trees and then nothing else — two publish lines apiece.

#### The primitive set is OPEN, and what admits a fifteenth

The set was eleven from phase 1 to phase 5 and the discipline that kept it there is worth stating, because it is now fourteen and will not stop on its own.

**A primitive is admitted when a class engine needs a WRITE PATH no existing primitive provides.** Not when a skill would read nicely as one, not when a class has a distinctive verb — those are compose steps, and the whole point of the schema is that a distinctive verb is a list of existing steps. The bar is that content cannot produce the state at all.

**Ruled before the tree, never during.** This carries the same weight as `rankGrants` and is enforced the same way: `rankGrants` is a declared, asserted-at-load exception because the unstated version of it silently breached a hard cap once. A primitive added while authoring a tree is a design decision made by whoever happened to be writing content that afternoon.

**Three conditions, all of them:**

1. **No existing primitive writes the state.** Demonstrated, not asserted — `bestDomainMult` read `p.hookAgg.domainAdd` and nothing else, and the only primitive writing a domain at all was `ward`, writing `p.wardDomain` for the ward's reflect.
2. **A rider will not do.** Riders resolve on a target at the moment of impact. State on the *caster* has no impact to resolve on, which is why the Priest's mark is a rider and the Wizard's shift is a primitive: one writes the enemy, the other writes the player.
3. **The write path passes its gate before a single tree is authored against it.** `engine_gate` for a caster-state primitive, `rider_gate` for a rider — and `rider_gate` now probes riders no content declares yet on a synthetic host, precisely so a write path can be proven in the window between ruling and authoring.

**The twelfth is `shift`** (§8.3, the Wizard). Recorded here rather than in a commit message so the thirteenth has to argue against the same three conditions.

**The thirteenth is `trap`** (§8.3, the Assassin), and it argued against them. Both cheaper options were tested first and both were rejected on the conditions rather than on taste:

- **Could `hazard` carry it with a dormant flag?** No — and the demonstration is what a zone IS, not what it looks like. `addZone` makes `{t, acc, x, y, r, dps, dur, hurts}`, and the zone tick advances a clock, accumulates against a cadence, damages everything inside every 0.4 s, applies the slow rider and splices the zone at `t >= dur`. A trap does **none** of that: no cadence, no damage while it sits there, and it ends by being **consumed** rather than by expiring. Carrying it on `hazard` means a dormant flag, a branch in the tick that skips every single thing the tick does, a payload the tick must ignore, and a consumption path — at which point the object shares its geometry with a zone and not one of its behaviours. That is condition 1 answered by demonstration: no existing primitive writes an inert object.
- **Is the detonation a rider on the triggering skill?** No, and **condition 2 is exactly the test**. Riders resolve on a target at the moment of impact; a detonation has neither. The skill that sets a trap off may be a heal, a shield, a ward or a shift — none of which touches an enemy — so there is no impact to hang it on. What the moment has is a *cast at a position*, which is caster state. By the same condition that made the Wizard's shift a primitive rather than a rider, the detonation is a property of the **object**, checked in `fireSkill` where casts are already observed.

There was also a cost that is not aesthetic: `fireSkill` runs on every cast in the game, so scanning `sim.zones` — which holds enemy hazards, objective hazards and every player's ground — to find one class's traps would be O(all zones) on every cast forever. `sim.traps` is O(traps).


**The fourteenth is `form`** (§8.3, the Blacksmith), and it is the last one phase 5 needs. It was ruled the same way, after an archaeology pass rather than from taste:

- **Is it already expressible?** No. `shield` and `ward` write absorb *pools*; `shift` writes one field with no clock and no stat effect. Nothing anywhere writes a **named, timed player state that changes the stat sheet** — and the source project's field for exactly that, `p.tempStats`, was initialised in the player reset and read by nothing at all. One more declared capability with no reader, found by looking rather than by a red check.
- **Could a rider do it?** No, and condition 2 is again the test. A rider resolves on a target at the moment of impact; a form has no target. It is caster state, exactly like `shift`.
- **Gated before the trees.** `engine_gate` asserts the primitive enters the state, that the state reaches the sheet, that entering a second form *replaces* the first, that the engine reads identically fresh and nearly-expired, that expiry releases the stats, and that a `form`-gated skill fires in its form and no other.

**Fourteen is where the set closes for phase 5** — every class in §8.2 is built and no fifteenth is needed. That is worth stating because the set was declared OPEN and the conditions were written to keep it honest; the record is that it grew by three across eleven classes, and each one had to demonstrate rather than assert.

#### What a primitive owes the world, not just the enemy

A primitive that deals damage is not finished when it has damaged bodies. **`game.js` has one rule for destructible scenery — "every splash, nova and blast chews barricades as well as bodies" — and every damage primitive owes it.** `strike`, `cone` and `line` did not pay it for an entire era, so a melee class could not take down a Nest Purge barricade at all; see D-27 in §15 and §13 rules 30 and 31.

| Primitive | Barricades | How |
|---|---|---|
| `strike`, `cone` | yes | `_sweepWalls` at the step's own reach, **full circle** — a barricade in reach is struck regardless of which way the swing aimed (§13 rule 31) |
| `line` | yes | `_areaDamageWalls` at the beam's clipped end: the beam stops at the wall, so the wall it stopped on takes the hit |
| `bolt` | yes | already, via the friendly-projectile tick |
| `hazard` | yes | already, via the zone tick's `_areaDamageEnemies` |
| `drain` | **no, by design** | single-target on a living thing, paying the caster back out of what it took. There is nothing to drain from a barricade, and giving it one would invent a behaviour rather than restore one |

**A thirteenth primitive that deals damage must answer this table before it is admitted.**

### 5.8 Engine scaling — `scaleWith`

A step may declare `scaleWith: '<engine>'`, reading `p.engines[name]`. **The hook knows no engine by name.** Footing and Marrow's `armor` engine both ride it with zero engine-specific code.

#### The per-point value is derived, not authored

A step used to declare `scalePer` alongside it: a raw per-point multiplier. That number only means something against its engine's ceiling, and **the ceilings run from 1 (`form`) to 45 (`chi`)** — so the same figure is +5% on one engine and +225% on another. Nine third trees were each authored with a flat `scalePer: 0.05` copied from the last one. Every load assertion passed; the class DPS gate could not see it (§8.1.2); the per-tree gate measured the Monk's Empty Hand at **625 DPS against a class median of 60**, riding ×4.64 engine scaling where its own class's other two trees ride ×1.52–1.66.

The older trees were never following a `0.05` convention. Read against their engines' ceilings they agree closely — rhythm +40%, crystal +40%, killbox +36%, chi +54%, form +24%, doll +60% — every one an author who did the arithmetic. **The convention that was actually being followed was invisible, so what got copied was the number, which is the one part of it that does not travel between engines** (§13 rule 60).

`js/enginescale.js` publishes two figures per engine and derives the rest:

| | means | example |
|---|---|---|
| `max` | what the engine publishes when full | `chi` 45 = `CHI_CAP 40` + `CHI_FOCUS_STEP 5` |
| `contribution` | how much of a skill's damage a full engine is worth | `chi` +54% → a Monk at 45 Chi deals ×1.54 |
| `hard` | whether `max` is enforced or a design reference | nine enforced (`cascade` joined them on 15 Nov 2026 — its *chain* is still uncapped, what a step is paid for is not; §8.3); `drench`, `shift`, `marks`, `pack`, `armor` have no clamp in the code at all |

Content declares **which** engine and, optionally, a dimensionless `scaleWeight` whose default is 1 — a multiple of that engine's standard. Copying `1` from a chi tree to a form tree is correct, which is the property `scalePer` could never have. The whole roster spans 0.5–1.6.

**`scalePer` is rejected at load**, as is the old `<engine>DamageBonus` passive field, which held a per-point number in the same units and had the same defect — the Monk's `chiDamageBonus: 0.010` was +45% on everything the class did. Passives now declare `<engine>ScaleWeight`. The error is unmakeable rather than detectable: there is no per-point field left to copy, and an author reaching for one is stopped at load with the replacement named.

The initial contributions are the median of what the fourteen older trees' authors had already converged on per engine, so the migration re-scaled nothing that was authored with the arithmetic done — 126 sites moved, and **the worst effective drift across all 181 was 1.0%**. The nine that copied a number were the only content it moved.

This is what makes the remaining class engines data rather than engineering — but only the READ side (§13 rule 29). `shift` and `marks` joined `footing`, `armor` and `pack` on this hook with no change to it at all; what each of them cost was a **publish line**, and two of them cost a write path before that. Every one of them has since given the same two answers — drench, crystallize, killbox, two bodies, Chi, cascade and the forms. None is outstanding.

### 5.9 Selection is not delivery

A selector picks the right entity. Whether damage reaches it is a separate question.

Measured on a bounty mark: 23 of 23 shots correctly selected the mark; **2 arrived.** The other 21 were intercepted by the escort pack that spawns with every mark by design — `bolt` stops at the first body it meets.

**This is intended.** Escorts are a wall you clear first, and that is what distinguishes a mark from a nest. **`pierce` remains a §9.2 modifier item**, not a property of `objective_target` — a party that wants to punch through buys it and slots it, which is a build decision with a cost.

Consequence: until phase 4 ships modifier items, bounty marks are clear-the-escort-first. Tests for this objective assert **selection correctness**, never mark kills, so a throughput change cannot silently satisfy a targeting test.

### 5.10 Skills at horde pace

**The heroes are the emphasis of the game (§1.1).** At §2.6 density, a skill is judged by what it does to a *pack*, not to a dummy.

- **Every tier-1 opener clears something.** At rank 1 on map 1 it one-shots fodder (§2.6 rule 4). Single-target bolts get pierce, chain or splash on their tier-1 or tier-2 node, so no class's opening tree is a single-target pea-shooter in a crowd. This changes §5.9's ruling that `pierce` is only an item: pierce stays an item for bolts that lack it, but a tree may author it.
- **Impact is visible.** A hit that kills shows it. Fodder pops, packs scatter and big skills shake the screen. That feedback is owned by the hit-feel work and the skill-effect art, and it is part of the skill rather than polish on top.
- **Classes stay distinct in a crowd.** Each class clears a pack in its own *shape* (lane, ring, cone, chain, pet swarm, ground zone), and the engine decides *when* that shape is strongest. Two classes that clear a pack the same way are one class twice. `docs/design/pace-spec.md` has the per-class sketch.
- **Samurai: Footing pays on the step, not the stand.** *Decided 2026-11-02 (user).* Footing still builds while he stands still, but it is spent as a burst the first time he steps off: a released, iaido-style sweep through the crowd. At horde density a reward for standing still would make holding the answer to every room, so the stance becomes a pack-clear charge he chooses when to release (§8.4). *Ruled 2026-11-02 (Designer):* Footing's grit and shield stay alongside the burst only if neither one scales with time stood still. All of the extra payoff for holding comes from stepping off.
- **The DPS gates measure kill rate on packs as well as single-target output.** A single-target band alone cannot see the difference between a class that clears a horde and one that doesn't.

---

## 6. Telegraphs

Not present in Draft 7. Added because `ON_DODGE` had nothing real to bind to, which made the Footing decision unjudgeable — and because positional combat is only readable if a player can see what is about to hurt them and where.

### 6.1 State machine

```
IDLE  →  WINDUP  →  RESOLVE  →  RECOVER  →  IDLE
```

**The danger zone is computed once at the start of `WINDUP` and never updates.** The enemy does not track the player through the wind-up. A committed attack is a promise about a piece of ground, which is what makes stepping off it a skill rather than a stat. An enemy that reaims produces an undodgeable attack.

An enemy commits only if the zone it just built **actually contains someone**. Committing against a target already outside the zone produces attacks nobody was ever caught by — which reads as "telegraphs feel bad" and is not.

Knockback during `WINDUP` moves the enemy but **not** the zone. A stun during `WINDUP` cancels the attack outright.

`recoverFrozen` is declared explicitly as a boolean either way — a telegraph that omits it is one where nobody decided, and the punish window is too load-bearing for a default.

### 6.2 Zones and timing

Shapes reuse the compose geometry (`inZone`, `inCone`, `inLine`) so an enemy telegraph and a player skill ask the same question of the same shape. Two implementations would drift, and the drift is an attack that looks dodged and lands anyway — the one bug that makes telegraphs worse than none.

```
TELEGRAPH_MIN_WINDUP_MS = 350
```

Wind-ups run 450–700 ms scaled to zone size. Bigger zone, longer read.

### 6.3 Rendering

The zone draws on the ground in its committed shape. **Fill sweeps 0→100% over the wind-up — the fill is the timer.** Domain-tinted, outlined so overlapping zones stay legible, cleared immediately on resolve. **No telegraph may depend on sound**; the game runs in muted tabs.

### 6.4 Density

**Specials, elites and bosses telegraph. Fodder never does.**

Under horde pacing (§2.6), most of the screen is fodder, and fodder is answered by killing it: by build, by pack clear, and by not standing in the crowd. A wind-up on every fodder unit would bury the few wind-ups that matter in clutter. So the telegraph is reserved for the enemies that are supposed to be *read*: the special that commits a lane or a cone, the elite champion, the boss.

Target: **8–25% of encounter weight telegraphs** in a horde room, asserted at load (`roster_weight_gate` A′). That means at least one telegraphing archetype per region and at least two telegraph shapes. Elite rooms are more telegraphed than their region's baseline. A telegraphing unit must be visibly distinct from fodder in silhouette and size, because it has to be found inside a crowd.

**Two different telegraph numbers, not one.** The 8–25% above is a *share*: how much of the roster's encounter weight telegraphs. `roster_weight_gate` check D is a *punish*: each special's telegraphed hit (`telegraph.damage`) divided by the vitality of a character at the region's anchor level, banded at **6–9%**. It says how much one read you missed costs, not how often there is something to read. *Ruled 2026-11-02 (Designer):* D stays 6–9% for now, applied to specials only. The Cedar Warden measures 7.5% (6 of 80). The 8–15% re-band floated in `docs/design/pace-spec.md` §5 is withdrawn until a content pass gives specials harder hits. Note that the harness never spends banked stat picks, so every anchor reads 80 vitality and D is currently a flat band rather than a level-scaled one.

*Retired:* the old floor of **at or above 50% by encounter weight** existed so a stance (Footing) faced a live hold-or-break decision. It was measured as the dial that balanced Footing: at 21% density the holder led by ×2.24, and at 50% by ×1.08. Horde pacing drops density into the range where holding won, so Footing was redesigned rather than retuned: it is now a burst granted on stepping off (§8.4, decided 2026-11-02 (user)).

### 6.5 `ON_DODGE`

Fires when a player was **inside** a committed zone at commit and **outside** it at resolve. Positional, requires actual movement, cannot be satisfied by a stat roll.

The Dodge stat remains as a defensive mechanic and **does not feed `ON_DODGE`**. Conflating them made dodge-triggered skills reward Dodge instead of movement.

---

## 7. The Damage Triangle

```
physical  beats  spiritual   →  red    #C0392B
mental    beats  physical    →  blue   #2E6DA4
spiritual beats  mental      →  violet #7D4A9E

ADVANTAGE_MULT    = 1.25
DISADVANTAGE_MULT = 0.80
```

All damage routes through the triangle, including hazard and plague ticks. There is no unrouted damage path. Every skill and every enemy declares a domain. Enemies render a **4px domain-coloured rim**, always visible, no inspection required.

**Domain, trigger, selector, and TUNING assignment all happen while writing a tree, never afterward.** One extra field during authoring; a 420-item audit with no context otherwise.

---

## 8. Skill System

### 8.1 Shape

- **14 classes × 3 trees × ~10 skills ≈ 420 skills.**
- Trees run tier 1 → tier 10, terminating in a capstone.
- **1 skill point per level**, spendable freely across all three of a character's trees. No per-tree budget.
- **Trees are branching graphs, in the Diablo 2 sense.** A node may have several children, so a tree offers paths rather than an order. No cross-tree prerequisites.
- **One prerequisite per node.** Branching comes from a parent having many children, never from a child having many parents — **convergence is out of v1.** A capstone requiring two branches is the part of D2's model that costs the most authoring care for the least legibility, and `prereq` stays a single id.
- **Tiers unlock by CHARACTER LEVEL; nodes unlock by prerequisite.** Those are the only two gates. There is deliberately **no points-spent-in-tree requirement** — that is WoW's mechanism, and it exists to force specialisation. This game does not want specialisation forced: a player may spread across all three trees freely.
- **Scarcity is ranks, not branches.** 407 of 420 skills are rank-uncapped. Against a run's ~69 points, unlocking every node of three trees costs 30 — so the build decision is *which few skills absorb twenty ranks each*, not which branch is foreclosed. **Branching is organisation and dependency, not exclusion.** Taking every node at rank 1 is a legitimate build, and a bad one.

**THE SHAPE SPEC, established by `samurai_agility` and asserted at load.** The first branching tree is the reference every remaining tree is authored against:

| | | |
|---|---|---|
| **Nodes** | **10** | §8.1's point budget, asserted (`TREE_NODES`) |
| **Depth** | **tier 10** | the capstone tier, so the gate table's top entry is reached |
| **Tiers used** | **1 / 2 / 4 / 6 / 8 / 10** | six of ten gates — tiers are SPARSE |
| **Branch points** | **1**, at tier 2 | one node with two children |
| **Nodes per tier** | 1, 1, 2, 2, 2, 2 | the two branches run in parallel through the last four tiers |
| **Capstones** | **2**, one per branch | symmetric — both branches end at tier 10 |

**Sparse tiers are what make the spec and the gate table compatible.** Ten nodes across ten *dense* tiers is one node per tier, which is a chain — the shape spec and §8.1.1 conflict outright unless a tree may skip tiers. **Tier is a level gate, not a depth counter**, and the enforced rule is that a prereq sits at a *strictly lower* tier, not at the tier immediately below.

*History, once:* that rule was "exactly one tier below" until the first branching tree forced the question, and the reachability assertion had been written in advance of precisely this relaxation — a chain cannot strand a node, a branch can. The check armed in the same patch that loosened the rule it guards.

**Symmetric on purpose.** An asymmetric tree — one long branch carrying the only capstone — is a main line with a detour, not a choice. Both branches are four nodes deep and both terminate at tier 10, so the tier-2 decision is which capstone arrives first. With ~69 points against 30 nodes a player eventually owns both sides; what the branch buys is the ORDER, which at one point per level is most of a run.

**What the assertions enforce** (all at import, all throwing): exactly `TREE_NODES` nodes; exactly one tier-1 node and it must be a damaging active (§5.6's opening pick); every prereq in the same tree; tier strictly decreasing along every prereq edge; every tier within `TIER_LEVELS`, so no node exists that no level unlocks; and every node reachable from the root. They enforce **structure, not shape** — nothing requires a tree to branch. Conversion is in progress: **24 branching trees and 18 chains**, and the chains stay legal until they are converted.

**A THIRD TREE'S TIER-2 PASSIVE IS THE ONE NODE THE DPS GATE CAN SEE, so price it against what its engine PUBLISHES.** `measureDps` runs at level 12: the tier gate reaches tier 4, and a class's two older trees fill all three slots first, so none of a third tree's actives are ever slotted there. The tier-2 passive is always on regardless. Monk Empty Hand's `chiDamageBonus` at 0.010 against an engine publishing up to 45 (CHI_CAP 40 + the focus step) is **+45% on everything** — measured, exactly the outlier the gate reported, and cutting the branch's damage numbers moved the reading by zero. Per-point passive values are not comparable between trees; only value × published maximum is.

**Authoring done; conversion under way, two trees a patch.** The 14 new trees were authored against the proven spec first and the original 28 follow. The engine never forced a big bang, and a spec proven on 14 real trees is a better thing to convert 28 to than one proven on paper.

**The conversion moves no content.** Every chain is the same shape — ten nodes on dense tiers 1–10, one capstone — so re-tiering to 1/2/4/6/8/10 and re-parenting tiers 4–10 into two branches of four is all of it. No skill's numbers, triggers, riders or compose steps change; only `tier` and `prereq` move. What is NOT mechanical is the split: which four nodes go on each side, and which mid-chain node becomes the second capstone. That is a per-tree design judgement and it is what makes this two a patch rather than one script.

**It costs unlock levels, uniformly and on purpose.** The chain schedule is 1/3/6/10/15/21/28/36/48/60; the branching one is 1/3/10/21/36/60 with the last four doubled. Summed across ten nodes that is **228 → 258**, and mid-tree nodes arrive later — the old tier 3 unlocked at level 6, its replacement at level 10. The 14 authored trees already pay exactly this, so conversion makes the older trees consistent with the newer ones rather than introducing a new cost. A player's total point spend is unchanged; what moves is when the middle of a tree opens.

**THE SPEC CONSTRAINS STRUCTURE, NOT NODE TYPES — AND PASSIVE PLACEMENT IS RULED OUT OF IT.** The spec is five things: node count, tiers, branch point, capstones, symmetry. **Where passives sit is not one of them.**

The fifteen authored trees all put a passive at tier 2 and one per branch at tier 6, and that will read as a rule to the next author unless it is denied here. It is not a rule. It is where their engine `scaleWeight` passives happened to land, and a pattern that emerged from one accident of authoring is not a specification. **Where a passive sits is a property of what a tree does.** Chains carry between zero and two, converting them adds and moves none, and a branch of four actives is fully conforming — `samurai_armor`'s absorb half carries its tree's one passive and its counter half carries none; `wizard_arcana` has no passives at all and both its branches are legal.

This is written down because the alternative was demonstrated at length: **the linear-prereq comment described one accident of authoring as law and 28 trees were built to it** before anybody checked whether the engine required it. It did not. Forcing content changes on 24 remaining trees to match where `scaleWeight` passives fell would be the same mistake with a different field, and it would be worse, because this time it would move content rather than merely describe it wrongly.

#### 8.1.1 Tier unlock levels — RULED AND ENFORCED

Enforced in `canLearn` (`TIER_LEVELS` in `js/skills.js`), not merely tabled. Measured, not assumed: full runs to victory for all 14 classes end at **level 68–70**, reaching ~21 by the end of floor 1, ~35 by floor 2 and ~52 by floor 3. (Two classes measured as outliers here — Assassin 115 and Priest 102. The Assassin was an economy defect and is fixed: D-34 brings it to 70, inside the band. The Priest's is D-35, still open. Neither is a property of the curve.)

| Tier | Level | Slot | Where that lands |
|---|---|---|---|
| 1 | 1 | 1 | §5.6's opening ability, chosen at character start |
| 2 | 3 | 2 | first map |
| 3 | 5 | 3 | end of map 1 |
| 4 | 8 | — | mid floor 1 |
| 5 | 11 | 4 | floor 1 |
| 6 | 15 | 5 | floor 1 |
| 7 | 19 | 6 | **end of floor 1** |
| 8 | 24 | — | floor 2 |
| 9 | 30 | 7 | floor 2 |
| 10 | 36 | 8 | **the capstone, and the last lock of any kind** |

**Level 36 is the line, and that is the whole design of this table.** At 36 a character has every tier in all three trees and all eight loadout slots; there is nothing left that a level unlocks. Everything from 36 to the measured end of a run at 68–70 is rank investment in a build the player already holds — which is the range the power curve has to hold up in, and the range that could not be measured while the loadout was still assembling itself.

The first six gates track D2's shape at the front: its 6/12/18/24/30 of 99 is 6–30% of the cap, which against 69 is levels 4/8/12/17/21. Where this departs from D2 is the top: D2 keeps gating into the back half and this stops at 52% of the run, on purpose. A capstone that arrives with a third of the run left is a decision the player then gets to *play*; one that arrives at 87% is a trophy.

**Slots and tiers are one ladder.** Eight slots against ten gates, so tiers 4 and 8 carry no slot; both ends are shared, so slot 1 is free at level 1 and the eighth opens at 36 with the last tier. Asserted at load in `assertTrees()` — every entry in `SLOT_LEVELS` must appear in `TIER_LEVELS`, and the last must equal the last — because two schedules is exactly what this replaces.

**What this changed, and why the ladder is ten rows rather than eight.** It ended at 60, with slots on a separate ladder ending at 66. All 42 trees reach tier 10, so an eight-row table would leave tiers 9 and 10 with no gate at all — content that loads, renders and can never be bought, which `assertTrees()` already refuses. Compressing the *schedule* rather than the *trees* leaves the shape spec, the prereq graph and every render column exactly as authored.

Two properties worth stating because they are consequences rather than choices. The gate is per-tier and not per-tree, so a player who spreads reaches tier 10 in all three trees at the same level — correct, since branching is not exclusion. And **the shape spec's node count is the real balance lever**: at 3 trees × 10 nodes a player spends 30 of ~69 points on unlocks and has 39 left for ranks; at 14 nodes per tree that becomes 42 and 27. Fixing the gates does not fix the rank budget, and the shape spec has to be read against this table.

#### 8.1.2 The DPS gate could not see a third tree at all

`measureDps` in `sim_test` levels a character to **12** and lets the auto-slotter fill the loadout from every tree the class owns. Level 12 is three slots (`SLOT_LEVELS`), and a class's two older trees reach them first. **No third tree's actives have ever been measured — on any of the fourteen.** Every third tree authored so far was scored on its tier-2 passive alone, because a passive is always on and needs no slot.

That is not a flaw in `measureDps`: it answers "is this CLASS in band", and a class is what a player at level 12 actually fields. It is a *blind spot* of the same kind as crystal's — a gate passing while measuring a world the content does not live in (§13 rule 24) — and it was live across nine authored trees.

`tools/tree_dps.mjs` answers the other question. Three things make its number readable:

1. **Level 60, not 12.** Every node is learnable from 36 now that the ladder tops out there; 60 is kept because the question is what a tree does at full investment, and once level stops being an unlock gate it is the rank budget.
2. **Slots pinned to the tree** — eight at level 60, filled with that tree's own actives in tier order and nothing else.
3. **The band is within-class.** A summon tree and a strike tree are not comparable; a roster median would be §13 rule 28 again, an anchor derived from the population it measures. A player picks among exactly three trees, so the class's own median is the only thing "in band" can honestly mean. The fixture stands in the onboarding room, where live damage is neutral. The band is the rest of the game, so the reading sets `domainNeutral` to 0 after that room is entered and changes nothing else about it. `--map1` reports the neutral rule instead.

And the staging answers declarations rather than assuming them (§13 rule 61): a tree firing on `ON_DODGE`, `SELF_THRESHOLD` or `MOVEMENT` produces zero unstaged, and **a zero meaning "never triggered" reads identically to a zero meaning "deals no damage"**. Every condition the fixture cannot arrange is named in the output, so an unstaged trigger is visible as a gap rather than hiding inside a low number.

**What it found beyond the scaling defect.** Two third trees scale on an engine that is at zero while they play, so their `scaleWith` is inert:

- **`wd_swarm`** declares `scaleWith: 'doll'`, and nothing in the tree feeds the doll. Measured `doll = 0`; the declaration multiplies by exactly 1.
- **`samurai_agility`** declares `scaleWith: 'footing'` and triggers on `MOVEMENT` — and footing **drops to zero on movement past the grace window**. The tree scales on an engine its own play pattern destroys.

Neither is a tuning error. Both are a tree naming an engine it cannot supply, which is §13 rule 29 from the content side: a generic read tells you nothing about whether anything writes.


### 8.2 Class roster

**Built: 14 of 14 — 42 trees, 420 skills, every class at the ruled three.** Phase 5's class authoring is complete.

The original design named three aspirational trees per class (Blacksmith: Tank / DPS / Runes; Monk: Melee Heals / Gauntlets / Traps; and so on). **Those names are superseded by the built ones below and the table has been removed.** Keeping both invites a reader to cite the target instead of the thing — which is how the README came to describe Footing as granting Reflex.

The Sundian's `classId` is **`toh_sundian`**. Saves store the class id — `js/saves.js` writes it as `class` and validates it against `TREES_BY_CLASS`, with no migration table anywhere — so **do not rename it, or any class id.** Earlier drafts of this line said the id was held at `atlantean` for save compatibility; no such id has ever existed in `js/`, in this build or in any commit. The rule was right and its referent was not, which is the failure `tools/class_doc_gate.mjs` now closes: every class id the design documents name is checked against the live set in both directions.

| # | Class | Home | Trees as built |
|---|---|---|---|
| 1 | Necromancer | Murmansk | Dark Matter, Marrow, Summons — the only class that shipped with three |
| 2 | Samurai | Kyoto | Armor, Tactics, **Agility** — the first BRANCHING tree, and §8.1's shape-spec reference |
| 3 | Bard | London | Cadence, Ensemble, **Requiem** — what to do when the rhythm breaks |
| 4 | Mage | Moscow | Crystalblade, Collapse, **Refraction** — output that does not require being hit first |
| 5 | Assassin | Dubai | Killbox, Shadow, **Range** — output that does not require having arrived first |
| 6 | Blacksmith | Munich | Crystal, Forge, **Anvil** — the gap between forms, made playable rather than shorter |
| 7 | Witch Doctor | Kinshasa | Effigy, Blight, **Swarm** — what a class built on designating ONE enemy does about a room |
| 8 | Monk | Lhasa | Chi, Stone Garden, **Empty Hand** — what a Monk at zero Chi still is |
| 9 | Wizard | Cairo | Attunement, Arcana, **Dissonance** — the cost of a domain shift that lands wrong |
| 10 | Priest | Rome | Judgment, Grace, **Reckoning** — what the class is worth alone, when a mark has nobody to heal |
| 11 | Sundian | Bali | Tidewrack, Reef, **Undertow** — the fight that ends before a soak is worth cashing |
| 12 | Savage | Mexico City | Primal Fury, Bloodbound, **Aftermath** — the sawtooth, and what survives the break |
| 13 | Hunter | Sydney | Longshot, Houndmaster, **Pincer** — the middle distance the trait abandons |
| 14 | Druid | Enumclaw | Tapestry of Beasts, Wild Kin, **Restoration** — keeping an animal alive rather than waiting out its revive |

**Bold is the third tree**, authored in phase 5 against §8.1's shape spec. All fourteen branch; all fourteen carry ten nodes across tiers 1/2/4/6/8/10 with one branch point and two capstones.

**Every third tree answers a question its first two pose.** That is the authoring rule, not a theme requirement: the Monk's two trees fill and spend Chi and neither says who decides, so Empty Hand is what a Monk at zero still is; the Hunter's trait pays at both ends of the leash and nothing between, so Pincer is the band it abandons. A third tree that added a fourth flavour instead would be content, not an answer.

### 8.3 Class engines

**EVERY ENGINE WRITE-UP BELOW PREDATES §5.8's DERIVED SCALING, and one sentence updates all of them.** These sections were written when a step declared `scalePer` — a per-point multiplier chosen by whoever authored the tree — and several of them still read as though the per-point value is a design decision of the engine's. **It is not, and cannot be.** Each engine now publishes two numbers in `js/enginescale.js`: its `max` (what it reads when full) and its `contribution` (how much of a skill's damage that full engine is worth). The per-point value is their quotient and nobody chooses it.

What content declares is which engine a step rides and, optionally, a dimensionless `scaleWeight` — a multiple of that engine's standard, defaulting to 1. So where a write-up below says an engine is "worth 0.06 a stack" or similar, read it as *the engine's contribution at full*, and the authoring lever as the weight. `scalePer` is rejected at load. The ceilings that make this necessary are exactly the thing these write-ups differ on: `form` publishes 1 and `chi` publishes 45, so the same per-point number was +5% on one and +225% on the other.

Every class has a mechanical engine no other class has. Each must interact with the trigger system differently — that is the test for whether an engine is real.

| Class | Engine |
|---|---|
| Savage | **Cascade** — firing something DIFFERENT from the last thing banks uncapped ranks; the same skill twice running breaks the whole chain. Each rank shortens every cooldown by 8% of the *remaining reducible* part, floored at **85%** of base, and pays `scaleWith` steps up to **18** ranks (both re-ruled 15 Nov 2026 after measurement — the chain does not break, see below). **Ruled from "an ordered 3-skill sequence" after measurement** — see below |
| Sundian | **Drench stacks** — its own status, applied by `drench` and cashed by `sluice`. The engine counts STACKS across the room, and spending them is the class's own best move |
| Mage | **Crystallize** — damage TAKEN accumulates crystal; crystal drives melee output. The only engine filled by the enemy rather than by the player's own action, and **the only one two defensive stats fight**. Defense is the named cost — crystal accrues off MITIGATED damage, so armour means less crystal. **Dodge is the sharper one and nothing documents it:** the dodge branch returns at `js/game.js:2886`, before `tohOnHurt` at `:2911`, so a dodged hit yields ZERO crystal rather than reduced crystal. A Mage buying Dodge also buys hidden crit and switches their own engine off. |
| Witch Doctor | **Voodoo doll** — damage to a doll mirrors onto a distant target |
| Druid | **The pack** — one summon per animal skill, revive timer scales with pack size (§8.5). Morph layers on top: animal DNA visibly mutates the character |
| Blacksmith | **Crystal Forms** — timed transformations on `SELF_THRESHOLD`: Iron Pyrite, Prism Quartz, Celestial Calcite. **The only engine that is a STATE rather than a quantity** — it has a name, a duration, a stat delta, and skills that fire only inside it |
| Necromancer | **Soul tokens** — kills drop tokens, `ON_TOKEN` raises skeletons into rank-granted slots, all wiped at room end (§8.5) |
| Bard | **Rhythm** — attacking without a gap builds stacks; missing the window drops every one of them at once. **The only engine with a loss condition** |
| Wizard | **Domain shift** — the only class that changes its own damage domain mid-fight |
| Priest | **Judgment marks** — marks detonate on the target's death, healing nearby allies |
| Samurai | **Footing** — see §8.4 |
| Monk | **Chi loop** — damage skills put Chi in, heals and traps take it out, and at zero Chi the damage skills are at their floor. **The only engine that runs in two directions**, and the only one the player empties on purpose |
| Assassin | **Killbox** — traps placed inert, detonating when other skills fire nearby. The only engine banked by BEING SOMEWHERE rather than by acting |

**The Assassin's `contract` trait is the roster's one compounding economy, and it is named here so nobody rediscovers it.** Three facts that are individually reasonable close a loop:

1. The Assassin is the **only class with base Greed** (8; the Druid's 5 is the only other non-zero).
2. The contract **payout scales on Greed** — `5 + Greed` materials per closure.
3. Greed **drives shop rarity** (`_rollRarity`), so materials buy better items, and better items carry more Greed.

Each step feeds the next, so the trait's income grows superlinearly across a run rather than tracking the fight. Measured, the Assassin ends a shopping run at **Greed 95.5 against the Samurai's 57.5** from the same seed and the same shop offers. D-34 caps the payout per room and strips XP from it, which bounds the loop's output — but **the loop itself is still there**, and any future change that raises Greed, the payout, or rarity's sensitivity to Greed will amplify it again. A second fix is not proposed; a second reader is warned.
| Hunter | **Two bodies** — a skill may declare `from: 'pet'` and evaluate its trigger at the beast instead of at the player. The engine, `spread`, is the distance between them in bands: **the only engine that measures a relationship rather than a quantity** |

#### Batch order for phase 5 — engine shape decides it

`p.engines` is a bag of readable numbers and `engineScale()` reads it by name, knowing none of them. That is why a class costs two content files and one registration line — **as long as its engine is a resource something already computes.** A class whose engine needs a new per-tick behaviour costs a function in `skillsim.js` alongside the content, and that function is the one thing `engine_gate` was built to catch: an engine tick written and never called returns exactly 1.0 through `engineScale`, so the class plays slightly weak rather than broken.

The eleven unbuilt classes sort into three shapes. **The sort is the batch plan.**

#### Phase 5 batch order — the write-path audit, run

The first sort asked "does it need a tick" and that was the wrong question. `engineScale()` reads `p.engines[name]` knowing no engine by name, and that read-side generality was mistaken for the whole story. **Nothing publishes into the bag generically** — `tickFooting()` is a registered accumulator, `armor` is one line in `tickSkills`, `pack` is one line in `tickMinions` — so every engine costs at least a publish line, and two classes needed a write path the engine did not have at all.

Both of those are now built and gated: the `shift` primitive (§5.7) and the `mark` rider. **The audit below was then run across the remaining nine**, asking of each: what state must a skill produce, and can content produce it today?

**CONTENT-SHAPED — a publish line, batchable two per patch.**

| Class | Engine | What exists | Cost |
|---|---|---|---|
| **Wizard** | domain shift | `shift` primitive, `p.domainShift`, read by `bestDomainMult` — **built, gated and AUTHORED** | 2 tree files + `p.engines.shift = p.domainShifts` |
| **Priest** | judgment marks | `mark` rider, `e.markT/markBy/markHeal/markRadius`, `_killEnemy` detonation — **built, gated and AUTHORED** | 2 tree files + a publish line counting marked enemies |
| **Bard** | **rhythm** *(ruled)* | `tohOnFire` writes `p.rhythm` on every cast, `tohTick` runs the decay — **built, gated and AUTHORED** | 2 tree files + `p.engines.rhythm = p.rhythm` |
| **Mage** | **crystallize** *(ruled non-consuming)* | one line in `tohOnHurt`, which `hurtPlayer` already called — **built, gated and AUTHORED** | 2 tree files + `p.engines.crystal = p.crystal` |

#### The second pair, checked before authoring — and only one of them survived

Rule 29 says a generic read is not a generic write. **Both of these classes were filed content-shaped on a read, and neither claim held.** The check is cheap and it is the whole reason phase 5 is estimable, so it is recorded rather than left in a commit message.

**The Bard: `p.stance` is the Samurai's field, and the audit verified the Samurai.** It is initialised to 0 for every player and read in eight places, which is what "verified present" saw. Every write is inside `tohSwapStance`, and its first line is `if (!has(p, 'three_stances') …) return false` — `three_stances` is the **Samurai's** trait. Measured on the live path, four swap attempts each:

| class | trait | `p.stance` | `tohSwapStance` returned |
|---|---|---|---|
| Samurai | `three_stances` | 0 → **1** | true, true, true, true |
| Bard | `rhythm` | 0 → 0 | **false, false, false, false** |
| Mage | `singularity` | 0 → 0 | **false, false, false, false** |

And sharing the field would be wrong even if it were writable. `p.stance` is 0/1/2 = IRON/PRECISION/FLOW, and each value is read by Samurai-specific code — `ironGrit`, the `ironBank` refund, the precision crit and bleed, the flow tempo stacks. **A Bard writing `stance = 1` would inherit the Samurai's precision crit.** That is the drench-into-`weakened` mistake in a different costume: one class's engine coupled to another class's trait through a shared generic field.

**But the Bard has a real engine, and it is Rhythm.** `p.rhythm` is written by `tohOnFire`, which `fireSkill` calls on **every** skill cast (unconditionally — see `skillsim.js`, the hook that was orphaned when weapons were removed and has been reconnected since). The decay is already live too: `tohTick` drops every stack the moment the window lapses. Measured by lending the Bard a tree so it could cast at all — **`p.rhythm` 0 → 3 in thirty seconds of play, with no engine code of any kind.**

So the Bard is content-shaped — **cheaper than the Wizard or the Priest, both of which needed a write path built first** — under Rhythm rather than under Stances.

#### RULED: the Bard's engine is Rhythm

"Stances" was written into the table before any engine existed, and it has since collided with the Samurai's `three_stances` trait — a collision that has already produced one false positive in an audit, which is a cost the name was never going to stop paying.

Rhythm is right on identity: the Bard's entire character sheet is Rhythm — stacks, a window, ensemble sharing, solo doubling — and Group A's red check is named `Bard rhythm never built` after it.

**And it passes §8.3's structural test in a way nothing else does: it is the first engine with a LOSS CONDITION.** Record that as the distinguishing property, because it is what makes the engine a different *kind* of thing rather than a differently-named counter:

| engine | how it is produced | can play lose it? |
|---|---|---|
| footing | stationary time | drops on movement past the grace budget — but the budget is a **defended** loss, not a missed one |
| armor | derived from Defense | no — it is a stat reading |
| pack | count of standing animals | only by the animals dying |
| shift | count of casts this room | no — monotonic until the door |
| marks | count of live marked enemies; a marked boss counts as 7, a room's worth (R-22) | only by the marks being paid out |
| **rhythm** | **casts inside a rolling window** | **yes — one gap longer than the window drops every stack at once** |

Every other engine is *spent* or *reset*; rhythm is the only one a player can simply **drop**. That gives it a different relationship to the trigger system: a Bard is not choosing when to cash a resource in, it is choosing whether to keep the chain alive at all, and every cooldown in the build is a threat to it. **That is the property the class is designed around, and it is what a Rhythm tree must be authored against.**

#### What authoring against a loss condition actually cost — measured

The trees are **Cadence** (the engine tree, scaling `scaleWith: 'rhythm'`) and **Ensemble** (support, mostly flat, one node reading the engine — the heal). Two findings came out of tuning them, and both are the kind that only a measurement produces.

**The trait was ALREADY a damage engine, and the tree charged for it twice.** Rhythm grants +3% Damage per stack, doubled when solo, and Damage multiplies all composed damage (§9.5). At ten stacks that is +60 Damage — measured, an average sheet of 56.1 against 2.3 with the chain suppressed. A Cadence tree that ALSO scales damage by the same stacks is billing one resource on two lines. First measurement: **137.5 DPS against a 29.5 anchor, +366%**, and the anchor did not move — which is the pinned reference set (§13 rule 28) doing exactly the job it was pinned for.

**And the cooldowns were the real culprit, not the damage.** "Cadence has the shortest cooldowns in the game" is right for the *metronome* nodes and wrong applied across a tree: the AoE and multi-target nodes were priced at 2–4× the cast rate of comparable Wizard nodes at similar damage. Corrected against Arcana as the reference — Ley Surge's cone at 5400 ms, Starfall's three bolts at 6200 — and then damage trimmed to pay for the trait's multiplier, which no other class carries.

**The curve that came out is the class:**

| | DPS | vs anchor |
|---|---|---|
| chain held, ten stacks | **36.9** | +25% |
| chain dropped | **20.7** | −30% |

Both ends inside the ±40% band, which is the property worth having: the Bard is balanced **at both extremes** rather than on average, and the loss condition costs 44% of output. Opening Note keeps the shortest cooldown in the game (900 ms) and is single-target and cheap *because* it is — a node that comes up that often cannot also hit the room.

**One more thing the gate found, and it is content rather than harness.** Slotted alone, `bard_quickstep` reached exactly **one** stack: its 2000 ms cooldown is longer than the 1.5 s window, so the chain lapsed between every cast. **A Cadence node slower than the window cannot hold its own chain** — which is precisely why the tree opens with a metronome, and why `engine_gate`'s filler for rhythm is derived as "any active whose cooldown fits inside the window" rather than by naming a skill. Retune a cooldown past that line and the gate says so.

#### DEFINED, and then checked: crystallize

The engine had been one word in a table — no mechanic in the GDD, none in the compendium, and no field matching `/cryst/i` anywhere in a Mage's player object or in the sim. (`crystal_infusion` is the **Blacksmith's** trait; `crystal_pyrite`/`quartz`/`calcite` are its post-fight boons. Different class.) That is §13 rule 33, and the definition below closes it.

**CRYSTALLIZE. The Mage accumulates crystal on damage TAKEN, and spends it on melee output.** It is the only engine in the game filled by the enemy rather than by the player's own action, and that is what makes the class the Arcane Warrior: it rewards standing in melee and eating hits, and converts absorbed damage into dealt damage. Every other engine is paid for in the player's own initiative — time stood still, casts made, animals kept alive, marks placed. This one is paid for in health, by someone else's decision.

**The rule-29 result: the accumulate half passed, the spend half did not — and the spend was then ruled away.**

**A — accumulation. PASSES, with one line, in a hook `hurtPlayer` already calls.** `hurtPlayer` calls `tohOnHurt(this, p, raw, dmg)` — both the pre-mitigation and post-mitigation amounts, which is exactly what "converts absorbed damage into dealt damage" needs. **The pattern is not hypothetical: `karma` already accumulates on damage taken through that hook**, measured live at `p.karma` 0 → 40.0 over 45 s. A Mage standing in a fight took 40 damage events in 36 s — 259 raw, 238 actually taken — from both enemy-attributed and unattributed sources, all of them reaching the hook. Four paths bypass it and each is correct to: `opts.trueDamage` (objective hazards are the level, not an attacker), a Dodge roll, the auto-block item, and a ward that absorbs to zero. **Damage that was avoided should not crystallize.**

**B — the spend. FAILED, for two independent reasons.** Nothing writes an engine value down: all five engines at the time were either recomputed from a source every tick or a monotonic counter reset at the door, and `engineScale()` reads. And the trait layer cannot tell a melee cast from a ranged one — `tohOnFire`'s only call site passes `{ def: null, a, tx, ty }`, no skill, no step, no primitive kind, while "melee" is a property of the **step** (`strike`) in `compose.js`.

#### RULED: crystallize is NON-CONSUMING, and the health is the spend

Crystal ramps within a room and resets at the door, the same shape as the Wizard's shift. Melee steps read it through `scaleWith: 'crystal'`. **There is no consumption step and no step-level spend hook**, and that is a design decision rather than a concession to the engineering.

**The player has already paid.** Every point of crystal was bought in health, in the only currency that matters, at the moment it accrued. Charging again at the point of use taxes one decision twice — and the room reset already gives the ramp an end, so nothing runs away. The Mage becomes content-shaped and needs no new machinery: one line in `tohOnHurt`, one field, one room reset, one publish line.

**And it is NOT Footing wearing a different hat**, which is worth stating because Footing is its nearest neighbour and the two would collapse into each other if the distinction were left implicit. **Footing is stationary TIME and rewards holding ground; crystal is damage ABSORBED and rewards being hit.** A Samurai who holds a corner nothing reaches still banks a full stance; a Mage who kites perfectly gets nothing at all. The melee-only ruling below sharpens it further — Footing pays out wherever the Samurai is standing, crystal pays out only in reach of the thing that filled it.

**AND THE BUILT-IN COST §8.3 REQUIRES IS GRIT.** Crystal is written off `mitigated` — what actually got through — so **armour is anti-synergistic with the engine**. Mitigation means less damage taken means less crystal. The Mage is **the only class in the game punished for playing safely**, and that is the tension the engine exists to create rather than a bug to tune out later. Every other class's engine is paid for in the player's own initiative — time stood still, casts made, animals kept alive, marks placed; this one is paid for in health, by someone else's decision, and the obvious defensive answer makes it worse.

**Asserted, not described.** §13 rule 24 says a claim of the form "X reduces Y" is not real until something moves X and reads Y, so `engine_gate` does: two identical Mages eat twelve identical blows through `hurtPlayer`, one of them wearing armour. **5.8 crystal bare, 1.4 at 40 Defense — a 75% cut.** The gate also asserts that crystal does not survive a door, for the same reason a shift must not.

**Melee only, and that is also a ruling.** Every `scaleWith: 'crystal'` step in Crystalblade is a `strike`. A crystal-scaled bolt would let the Mage bank the engine at the back of the room and spend it from safety, which is the exact play the class exists to refuse — so the ranged half lives in Collapse and is paid in flat numbers. The depth-versus-breadth decision §4.2 wants is therefore a decision about **distance** on this class: deep in Crystalblade and the Mage has to be hit to be strong, wide into Collapse and it does not, and the crystal it never earns is the price.

**Measured at both ends, per rule 34:**

| | DPS | vs anchor |
|---|---|---|
| pool full (10 crystal) | **37.5** | +27% |
| pool empty, straight through the door | **30.3** | +3% |

#### The DPS gate could not fill this one, and that was a real blind spot

Every other engine fills itself in `measureDps`: footing accrues because the harness pins the player still, rhythm and shift accrue because it casts, marks accrue because it marks. **`crystal` is the exception, and it is the exception by design** — the fixture's dummies deal no damage on purpose, because the gate measures output rather than survival. So the Mage would have been scored forever at an empty pool: **30.3 against 37.5 with the pool full, and only the second number is the class anyone plays.**

The first tuning pass proved the cost of that. At the numbers the tree was authored with, the Mage read **34.9 at an empty pool (+18%, in band) and 45.2 with the pool full (+53%, OUT)** — a class that passes its own gate and is out of band in every fight it has ever been in. The harness now stages any engine it cannot fill, **named rather than inferred**, because the alternative is a silent zero and that is the whole failure mode `engine_gate` exists to prevent.

#### The rest of the sort, as it now stands

**WRITE-PATH — a new primitive or rider first, alone, gated before any tree.**

| Class | Engine | What is missing |
|---|---|---|
| ~~**Witch Doctor**~~ | voodoo doll | **BUILT, GATED AND AUTHORED.** The `doll` rider — see below. It was the cheapest write path yet, because the mirror was already live and only the DESIGNATION was missing |
| ~~**Sundian**~~ | drench stacks | **BUILT, GATED AND AUTHORED.** Two riders, not one — see below |
| ~~**Assassin**~~ | killbox | **BUILT, GATED AND AUTHORED.** It did need the thirteenth primitive — see §5.7 |
| ~~**Hunter**~~ | two bodies | **BUILT, GATED AND AUTHORED.** The only write path that touched the TRIGGER layer instead of `p.engines` — see below |

**TICK-SHAPED — a stateful accumulator or decay, alone.**

| Class | Engine | Why |
|---|---|---|
| ~~**Monk**~~ | Chi loop | **BUILT, GATED AND AUTHORED.** The registry came due with it — see below |
| ~~**Savage**~~ | cascade | **BUILT, GATED AND AUTHORED** — and the specification did not survive the measurement. See below |
| ~~**Blacksmith**~~ | Crystal Forms | **BUILT, GATED AND AUTHORED.** It needed the fourteenth primitive AND a registry row — see below |

#### The Witch Doctor: the mirror was live, the CHOICE was not

`voodooMirror` has sent 35% of everything the Witch Doctor deals onto `p.voodooId` — through walls, across the map — since the trait era. What did not exist was any way to say **which** enemy. `tickVoodoo` binds the NEAREST and rebinds on death or drift, so the doll was whatever trash happened to be closest, and the class's whole fantasy — pour damage into a doll and have it come out of something that matters — was unreachable.

**So the write path is a rider, not a primitive, and §5.7 condition 2 is what decides that**: a designation resolves on a target at the moment of impact, so there is an impact to hang it on. The rider writes `p.voodooId` on the caster rather than state on the enemy, which is unusual and is exactly right — the doll *is* an enemy identity, and impact is when the game knows which one.

**Designation is STICKY, and that half is load-bearing.** `p.voodooDmg` is per-doll and `tickVoodoo` zeroes it on every rebind, so a rider that re-designated on every hit would reset the bank on every swing — a cone touching four bodies would end each cast with a fresh doll and an empty engine. The rider binds only when the slot is open: no doll, or a doll that has died. The player's choice is still expressed, through the skill's own **selector** — `wd_pin` takes `highest_hp`, so it pins the elite the moment the last doll dies.

**The engine is the debt, and it dies with the doll.** `p.engines.doll` is what the bound enemy has absorbed, capped, zeroed on rebind. Every point in it arrived as damage *to the doll*, so the Witch Doctor is always killing the thing it is loading. **Marks pay out on death; the doll pays out by staying alive** — the opposite half of the same idea, which is what keeps the Priest's engine and this one from being the same engine. Measured ramp in a real fight: 2.1 stacks at 10 s, 4.0 at 20 s, 6.0 at 30 s, cap around 50 s.

**Cost of the write path:** one entry in `IMPACT_RIDERS`, one branch in `applyImpactRiders`, two numbers on the trait, one publish line, one `engineScaleBonus` reader, one `PASSIVE_EFFECT` entry. No primitive, no new field on the enemy, no tick.

#### The test for content-shaped, stated so the sort stops producing false positives

Three checks now, and a class must pass all of them. Each one exists because it caught something the previous ones let through.

1. **Can content WRITE the value?** Not "does the field exist", not "is the function live" — can *this class*, casting a skill, move it. Rule 29. This caught the Wizard and the Priest (no write path at all) and the Bard (a write path owned by the Samurai).
2. **Is the engine SPECIFIED?** A word in a table is not a mechanic. This caught the Mage, where the audit ran against a name and found the nearest live counter.
3. **Does the tree need a new PASSIVE KEY?** If it does, the class is not content-shaped and the sort was wrong.

**The third check has already paid, and it paid by rejecting.** Two Wizard/Priest nodes were authored as passives keyed to `healPerHit` and `regen`, and `PASSIVE_EFFECT` refused both — those are **item** hooks, not registered passive keys. That refusal was the right outcome and it is worth stating why, because the cheap fix was to register the keys.

**A new passive key is not content. It is a reader in `skillsim.js`** — the passive has to be summed and then consumed somewhere in the shared tick, which is engine code in shared code, which is precisely what "content-shaped" promises the class will not cost. A class that needs one has an engine the game does not model yet, and it belongs in the write-path or tick-shaped group where its real cost is visible. Registering the key instead would have moved a class between groups silently, by making the estimate true after the fact.

Both nodes were rewritten as actives — a `heal` and a `drain` — and say the same thing about the character while costing nothing. **`PASSIVE_EFFECT` is therefore load-bearing on the batch plan, not just on balance**: it is the only thing standing between "this class costs two content files" and a patch that quietly grows a reader.

#### Drench is not one of `ON_STATUS`'s four — ruled, and closed

The cheap reading of the Sundian was to fold drench into `weakened` and call the class content-shaped. **It is not, and the reason is a category error rather than a tuning one.**

`dot`, `slow`, `plague` and `weakened` are **effects**: each one describes something happening to the enemy right now, and `ON_STATUS` fires because that thing is true. **Drench is a counter that pays out in burst** — it is not doing anything to the enemy while it sits there; it is a number the Sundian spends later. Those are different kinds of object, and the taxonomy only works because everything in it is the same kind.

The cost of folding them is not local. `ON_STATUS` reads the four generically, so admitting drench as `weakened` would make **every `ON_STATUS` skill in the game fire on drench** — and the Sundian's engine would then be coupled to the whole status taxonomy, in both directions, forever. A later change to what counts as `weakened` would silently reprice the Sundian, and a change to drench would silently reprice every other class's `ON_STATUS` node.

**The Sundian therefore keeps its own status, and stays WRITE-PATH: a rider plus an enemy field, ruled and gated before its trees, exactly like the Priest's `mark`.** This is settled; it is not to be reopened as a scoping shortcut when the Sundian comes up for batching.

#### BUILT: two riders, because a counter and its payout are one mechanic

The ruling said "a rider plus an enemy field". Building it found that **it is two riders**, and the pair is the mechanic:

| rider | what it does |
|---|---|
| `drench` | adds stacks to the enemy, capped, with a clock. Writes `e.drench` / `e.drenchT` / `e.drenchBy` |
| `sluice` | reads what the target was carrying, turns it into burst damage, and **clears it** |

**A counter with no payout is a number, and a payout with no counter is a multiplier.** Neither half can be gated alone — which the rider gate proved twice, once on each path. The synthetic probe adds one rider at a time and read `sluice` DROPPED because it found an empty counter; the declared-content probe stages a skill ALONE, by design, and read the Sundian's two sluice skills DROPPED for the same reason. Both are now staged with the precondition: `SYNTH_WITH` names companion riders for the synthetic path, and the counter is pre-staged **on the targets** for the content path — on the targets rather than by slotting a second skill, so the burst stays attributable to the skill under test.

**Ordering inside `sluice` is load-bearing, and it is the mark's lesson reused.** The stacks are cleared *before* the burst damage lands, because `damageEnemy` can kill and a death that re-entered the rider while it still held its stacks would pay twice — the same recursion the Priest's `grace_and_judgment` produced through `_killEnemy`.

**The engine counts STACKS, not enemies.** `p.engines.drench` sums across every enemy this player has soaked, in the same tick sweep that counts the Priest's marks. A Sundian who has soaked one body four times has four times the payout waiting, and a counter that measured bodies would price that identically to four bodies at one stack each.

**And that makes it the only engine whose loss condition is the player's own best move.** The Bard drops rhythm by playing badly; the Sundian spends drench by playing well. Every `scaleWith: 'drench'` skill in the build reads the room-wide count, so sluicing pays out on one target and makes everything else weaker in the same instant. The tree is authored against exactly that: spread versus cash.

Measured in the DPS harness, which soaks its own dummies: **24 stacks standing, 33.7 DPS, +14% against the anchor.**

The general form is §13 rule 25's neighbour: **a taxonomy read generically is a contract with everything that reads it. Adding a member is not a local decision.**

**The Savage cascade is exempt from the no-cooldown-reduction rule** because its ranks are banked by in-combat play rather than point investment. Uncapped linear reduction would run away with no investment cost, so the reduction is asymptotic with a hard floor. It lives in one function and `engine_gate` asserts both that it works and that no other class can reach it. It is no longer the *only* cooldown reduction in the game — per-skill rank reduction was added and §4.2 rewritten to allow it — but it remains the only **engine** that shortens a cooldown, and the only one whose reduction is earned in combat rather than bought with points.

#### The Blacksmith: the only engine that is a state, and the archaeology that ruled its shape

The last class, and the one whose engine is different in kind from all thirteen before it. Every other engine is a **quantity** something scales off — seconds stood still, casts made, stacks applied, objects placed, damage absorbed, bands of ground, points of Chi, ranks of chain. A Crystal Form is a thing the player **is**: a name, a duration, a stat delta, and skills that fire only inside it.

**THE ARCHAEOLOGY, RUN BEFORE ANYTHING WAS DECIDED.** §8.3 lists the Druid's morph beside this, so the first question was what already exists:

| candidate | what it actually is |
|---|---|
| `wildshape` (the Druid's "morph") | **`prism` reskinned** — a boon picker. The mutation is cosmetic; nothing about the player's state changes |
| `crystal_infusion` (this class's own trait) | a **permanent** stat grant after every fight — an accumulator, the exact opposite of a timed form |
| `p.tempStats` | **initialised in the player reset and read by nothing.** `permStats` is live and summed in `_recomputeStats`; its timed twin is a dead field, the vestige of the source project's transformation system |

So nothing survived except one dead field, and the shape was ruled from §5.7's conditions rather than from the old design:

- **Not already expressible.** `shield` and `ward` write absorb pools; `shift` writes one field with no clock and no stat effect. Nothing writes a named, timed player state that reaches the sheet.
- **Not a rider** (condition 2). A rider resolves on a target at impact; a form has no target — it is caster state, exactly like `shift`.
- **So: the fourteenth primitive AND a registry row.** The primitive enters the form. The registry's tick runs the clock and recomputes the sheet on expiry. And the registry's **`stats` hook** — built for Footing in the Monk patch and used by nothing else until now — is what makes a form change what the player *is* rather than only what their skills multiply by. It was generalised in that patch to pass any stat key through, so **three forms cost three data blocks and no code at all.**

#### RULED: the engine is BINARY, because the state is

`p.engines.form` publishes `FORM_POWER` while transformed and `0` otherwise. It reads identically with five seconds left and with less than one — asserted, because an engine that drifted with its timer would be a quantity wearing a state's name and nothing else in the gate could tell the difference. **A form does not deplete. It ends.**

Two more properties are asserted rather than described. **Entering a form replaces whatever is held** — two at once would stack their deltas and make the deepest threshold strictly the best, which erases the choice between them. And **expiry releases the stats**, via a recompute; a delta dropped without one would leave the bonus standing on a player who is no longer transformed, which is the silent-persistence failure `shift` and `crystal` each needed a door reset to avoid.

#### RULED: two trees, and the three forms all live in one of them

§8.2's aspiration was Tank / DPS / Runes-Crystal Forms. All thirteen built classes shipped two trees, and **the forms are the engine** — one per tree across two trees would mean a Blacksmith who took the other half owned a third of an engine, which is not a §4.2 decision but a broken class.

So all three forms are in Crystal, and Tank and DPS fold together into Forge: the heavy end of a Blacksmith who never transforms. That makes the decision on this class the sharpest of the fourteen, because **every form is on a SELF_THRESHOLD** — Crystal only pays when the fight is going badly. A Blacksmith deep in Crystal is strongest at 35% health; a Blacksmith deep in Forge would rather not be there at all.

**The three forms are the trait's three crystals.** Crystal Infusion permanently grants Iron Pyrite (Defense), Prism Quartz (Elemental Damage) or Celestial Calcite (Recovery) after every fight; the forms are the temporary version of the same three, at seven seconds instead of a whole run. The class's slow accretion and its emergency transformations are one material at two timescales, which is identity the trait had already written.

#### The DPS harness could not fill this one either, and it is the Mage's case with the sign flipped

Every form fires on a SELF_THRESHOLD and the harness runs in **god mode**, so the Blacksmith's HP never falls and no form ever fires. Worse than the Mage's empty crystal pool, because two of the three slots the auto-slotter fills are the form itself (which deals no damage) and a `form`-gated skill that **cannot fire at all**:

| | DPS | vs anchor |
|---|---|---|
| no form — what the harness measured by default | **11.9** | −60%, and an outlier |
| in Iron Pyrite | **25.7** | −13%, in band |

Pyrite is staged rather than the strongest form, because it is the shallowest threshold and therefore the one a Blacksmith is in most often. This is the third instance of §13 rule 36 and the reason the rule says *named rather than inferred*: the harness now stages two engines it cannot fill, and each one is a line that says which and why.

#### The Savage: the specification did not survive the combat model, and the measurement is what said so

Cascade was written before any of this machinery existed — the first engine fully specified in this document, and the only one specified against a game that was still a shooter. It asked for **an ordered 3-skill sequence**. Measured against auto-triggered combat, that is not a decision a player can make, and the way it fails is more interesting than a simple no.

**MEASUREMENT 1 — what fire order actually looks like.** Real 60-second fights, built classes, continuously fed:

| class | stream that is the same skill twice running | distinct 3-grams | most common 3-gram |
|---|---:|---:|---|
| Samurai | **63%** | 9 | `cross_guard > cross_guard > cross_guard` at 49% |
| Monk | 48% | 4 | `open_palm > rolling_fist > open_palm` at 26% |
| Druid | 35% | 23 | `thorn_lash > thorn_lash > call_wolf` at 15% |

The dominant pattern is **repetition**, not rotation: the shortest-cooldown skill whose trigger holds most often fires again and again, and everything else fires in the gaps. Where a cycle does appear it is a cooldown ratio — the Monk's 1000ms against 2000ms — not a choice.

**MEASUREMENT 2 — can a build be constructed to sequence deliberately?** Three skills, and every lever pointed at producing `A > B > C`:

| fixture | the intended cycle |
|---|---:|
| as authored (different cooldowns, different triggers) | **2%** of windows |
| cooldowns forced identical | 14% |
| cooldowns identical **and** triggers identical and always-holding | **100%**, perfectly, forever |

So it is producible — and the third row is the finding, not a success. What produces it is `for (let i = 0; i < slots; i++)` in `runTriggerTick`: three skills that become ready in the same tick fire in **loadout array index order**. The "sequence" is a for-loop over an array the player arranged once, between rooms, and never touched again. There is no in-fight decision anywhere in it, and no cost.

**Both ends are useless and there is nothing in between.** Either the skills differ, and the order is cooldown arithmetic and crowd geometry the player does not control; or they are identical, and the order is free. No tuning reaches a third state, because the player's only in-fight inputs are position and movement, and those decide *which triggers hold* — never *which of several ready skills goes first*.

#### RULED: cascade counts VARIETY, not order

A fire by a skill other than the one before it banks a rank. **The same skill twice running breaks the whole chain to zero.**

Everything §8.3 reasoned about is kept — uncapped ranks, damage per rank, the asymptotic cooldown floor that makes uncapped safe. What is replaced is the one clause the combat model cannot express, and it is replaced by the closest thing it *can*: the fire stream's own variety, which the table above shows is a real, measurable, wildly build-dependent quantity.

**It is a decision on both axes the player actually has.** Build: a loadout of skills whose triggers hold in *different* situations. Position: standing where several triggers hold rather than one. Measured on the finished class, that reads directly off the slot count:

| level | slots | stream that is a repeat | cascade mean | peak |
|---:|---:|---:|---:|---:|
| 12 | 3 | 26% | 1.7 | 10 |
| 40 | 5 | 14% | 4.9 | 18 |
| 70 | 8 | 6% | **8.9** | 42 |

That is §4.2's breadth-versus-depth pressure turned into a class engine. Depth in Primal Fury buys bigger per-rank multipliers; breadth buys a chain that breaks less often. Neither dominates.

**And it is distinct from Rhythm, which is its nearest neighbour.** The Bard counts *gaps in time* — attack without pausing. The Savage counts *variety* — attack without repeating. The Samurai's 63%-repeat stream would max a Bard's engine and hold a Savage at nothing, which is the measurement showing the two are orthogonal rather than the argument claiming it.

**THE BUILT-IN COST IS THE ENGINE'S OWN FEEDBACK, not a bolt-on.** Each rank shortens every cooldown, so the *fastest* skill returns soonest, so it is the likeliest to be the one that fires twice and breaks the chain. **The deeper the cascade, the harder it is to hold** — which is precisely what lets the ranks be uncapped.

#### RE-RULED 15 Nov 2026 (R-10): the chain does not break, so what it pays is capped

The table above was measured on an earlier Savage. Measured again on the finished class in **real rooms**, not on a fixture: across a 60-second wave the chain read **43, 121, 275 and 428** ranks at 10, 20, 40 and 60 seconds, with **zero or one break per room**. The built-in cost does not bind — with eight slots the same skill almost never fires twice running. And the damage term was linear in ranks with no ceiling (§13 rule 90 had said so): a region-4 Savage dealt **172 a second in the first ten seconds of a room and 4,754 a second in the last twenty**. On the dummy ring the class read ×2.5–4 the roster median, and the answer depended on how long the window was.

Three numbers changed, and the mechanic did not:

- **The chain is still uncapped** and still shortens cooldowns for as long as it is held. `p.cascade` is the chain.
- **What a `scaleWith: 'cascade'` step is paid for stops at 18 ranks** (`CONFIG.CASCADE_SCALE_CAP`, the engine's own design reference). `p.engines.cascade = min(chain, 18)`.
- **The cooldown floor is 85% of base, not 50%, and the engine's contribution is 0.25, not 0.50.** With the cap alone the class still read ×1.5–2.2: an engine that is always on, halving every cooldown *and* adding half again to every hit, is a ×3 multiplier where every other class's engine is worth about ×1.5. With no engine at all the Savage's skills already read ×0.84–1.07 of the median, so the engine is the premium and nothing else. At 0.85 and 0.25 the class reads ×1.05–1.35 across the anchors from region 2 on, kills bosses at ×0.89–0.98 the median time, and clears real rooms inside the pack.

**What this does not fix, and is the design question left open:** a chain that never breaks is a ramp, not a decision. The engine now pays a bounded amount for a state the player reaches in five seconds and never loses. KNOWN-DEFECTS #19 (repoint the Savage's skills at the trait's own momentum engine) is still the real answer and still its own patch.

**It gets its own memory.** `p.trigEvents.lastFired` already holds exactly the id this needs, and its only readers are the debug overlay and four test harnesses. Reading it here would make a diagnostic load-bearing — which is how `sim.summons` became D-29 — so `p.cascadeLast` is one field that owes nothing to an instrument.

#### The floor is asserted three ways, because the bound alone cannot see the mechanic

`cd = base × (F + (1 − F) × 0.92^ranks)` with `F = CASCADE_CD_FLOOR` (0.85 since 15 Nov 2026; 0.5 before). A **clamped-linear** reduction satisfies "never below the floor" exactly as well and is a different mechanic — the same trap as the Monk's cliff-versus-slope, where the bound was true of both and only the ratio told them apart. So:

1. **Monotonic** across 0–60 ranks — deeper is never worse.
2. **Strictly above the floor at rank 40**, where a linear 8%-of-base would read **−2310ms**, having crossed zero at rank 13.
3. **Every rank worth less than the one before it** — 42.0ms for the first, 7.93ms for the twenty-first, 0.2822ms for the sixty-first. A *constant* decrement here is clamped-linear wearing an asymptote's result, and this is the only one of the three that can see the difference.

**One finding came out of asserting it rather than implementing it.** The first version claimed "strictly above the floor at every finite rank" and checked rank 1000. It failed — correctly. `0.92^1000` is about 5×10⁻³⁷, which is far below the ULP of the floor term, so `floor + tiny` **rounds onto the floor**. The asymptote is exact in mathematics and finite in doubles: it lands exactly on 525ms at **rank 441** and stays there. The assertion now claims what is true — strictly above at any reachable rank, and never *below* at any rank from 0 to 2000 — and names the boundary in place so a future reader does not rediscover it as a defect. The direction it lands is the safe one: it reaches the bound and never passes through it.

#### The trait was tuned for a game with weapons, and it is a ×2.3

The Savage's first reading was **64.2, +118%, the only outlier**. Cascade was not the cause: pinned to zero the class still read 58.2. The cause was measured directly — **live Damage 130 against a base stat of 10.**

Blood Dance grants +8% Damage per connecting hit up to +120%, falling off 3s after the last one. In the weapon era that condition meant something: a swing or two per second, and a lapse was a real risk. In the skill era, eight actives fire on their own triggers into a crowd, so the cap is reached in about two seconds and **never drops for the rest of the fight**. The trait's condition has quietly become vacuous, and its value is a flat, permanent ×2.3 on all damage.

**The trait was not touched** — unlike the Hunter's free beast, these numbers have an author and are in the character's own description. The trees were authored against them instead, which is why every damage number in both Savage files is roughly half its neighbours' in other classes. That is not the class being weak; it is the class being written at the baseline it actually plays at. This is §13 rule 43's family again, with the arrow pointing at a *condition* rather than a number: **a trait whose trigger was hard in the old system and is automatic in the new one is a flat bonus wearing a condition**, and it should be re-read whenever the system under it changes.

Measured after: **33.1, +12%, in band**, with the cascade contributing 4.0 of it and the cooldown term adding 5% more casts.

#### The Monk: the first engine that runs in two directions

Every engine before this one only accumulates. Footing, marks, drench, crystal, the killbox, spread and the rest all move one way and are emptied by a door or by a mistake — never by the player deciding to empty them. Chi is put in by dealing damage and taken out by the Monk's own heals and traps, so the class's sustain is funded by its offence and every point of health bought is damage the next few seconds will not do.

Three things had to be ruled before a line of content was written, because each one had an obvious reading that was wrong.

**RULING 1 — the tick belongs in a registry, and the registry came due at two.**

`tickFooting` was a function in `js/skillsim.js` with a hardcoded `treesFor(p).includes('samurai_armor')` guard and a hardcoded `import { TUNING as SAM } from './content/skills/samurai_armor.js'`. §16 has carried it as the only per-class hardcode in shared code since phase 2. The flag was right about the shape and understated the cost: **the dependency runs backwards.** Shared engine code importing a content file is the one arrow the architecture exists to avoid, and the sort in this section already names four classes that would each have drawn it again.

So the accumulators moved to `js/engines.js` and register themselves in a table, and `tickSkills` iterates the table knowing no class:

```js
for (const e of ENGINE_TICKS) if (trees.includes(e.tree)) e.tick(sim, p, dt, passiveSum);
```

Same shape as `PRIMITIVES`, `IMPACT_RIDERS` and `PASSIVE_EFFECT` — a table keyed by name, populated by data, iterated generically. **The stat contribution moved with it**, because `engineStatBonus` read the Samurai's TUNING too: migrating only the tick would have left the arrow pointing backwards and called the job done. `js/skillsim.js` now imports no content file at all.

**The decisive argument for doing it at two rather than at five is that the third and fourth are already on the plan in this very section.** Generalising ahead of a known end state is not speculation; it is the difference between one table and four hardcodes. And the table can be **asserted**, which the hardcode could not: `engine_gate` now checks that every registration names a live tree and a key in the bag, that no two claim the same key, and — the assertion that separates a registry from a list — that a class *without* the tree does not accrue the key. A Samurai dealing 40 damage banks no Chi, measured.

**RULING 2 — "weakens at zero Chi" is the AUTHORED FLOOR, not a penalty applied to it.**

The obvious reading is a multiplier below 1.0 on damage steps at zero Chi, and it would have made this the only thing in the game that subtracts. §9.2's rule — *an item may add, never take away* — is stated about **items**, and its reason is about acquisition: finding a modifier should never feel like a capability leaving. An engine is not acquired, so the rule does not literally bind here. **It was still followed, because the alternative reading is better design as well as more consistent.**

The numbers in the Chi tree ARE the winded numbers. They are what a Monk at zero Chi deals, they are what the tree was balanced at, and `scaleWith: 'chi'` adds on top of them. Nothing anywhere multiplies a damage number by less than one.

**The cliff survives, because the published value carries a STEP rather than a slope.** `p.engines.chi` is `0` at zero and `chi + CHI_FOCUS_STEP` above it, so the first point of Chi is worth six and every point after it is worth one. Measured through `engineScale`: ×1.000 at zero, ×1.060 at one, ×1.450 at forty — **the first point is worth 6.0× a later one**. Crossing zero downward is a fall, which is the feeling the design asked for, reached by adding. Had the step been a slope, "weakens at zero" would have been `scaleWith` wearing a costume, and `engine_gate` asserts the ratio for exactly that reason.

**RULING 3 — spending is CONDITIONAL. A skill that cannot pay does not fire.**

Everything auto-triggers, so a heal that spends Chi fires on its own trigger and the Monk can drain itself standing near a hurt ally. That cost is real and it is **kept** — it is the class's built-in cost and it is what makes Chi a decision rather than a meter. What is not kept is the pathological half. The two alternatives to refusing were letting the spend clamp at zero, which makes a heal *free* exactly when the Monk is broke, and letting Chi go negative, which invents a state no other engine has.

Refusing is neither, and it costs nothing conceptually: the check sits one line after the cooldown check, in the same function, and is the same shape — a skill that cannot pay costs one number comparison and does not fire. It also keeps §5.2's "no unconditional trigger" honest from a new direction: a Chi cost is another player-controllable condition on when a skill goes off.

Two consequences were predicted before building and both landed. **A Chi-costing skill is a PAIR** (§13 rule 41) — `skill_sweep` stages each skill alone, so all six spends read *"trigger never fired with its condition staged"* on the first run, about a trigger that was never the thing being asked. The sweep now pre-stages the pool. And a **damaging skill may not declare a Chi cost**, asserted at load: damage generates Chi, so a skill doing both funds and drains the same loop in one cast and its net rate is an accident of tuning rather than a decision.

**Cost of the tick:** one new module (`js/engines.js`), the footing tick and its stat contribution moved into it unchanged, one `tickChi` of five lines, three helpers (`gainChi`, `spendChi`, `chiPublished`), one call site in `skillDamage`, two lines in `runTriggerTick`, one publish line, one `engineScaleBonus` reader, one `PASSIVE_EFFECT` entry, one load assertion, and five constants in CONFIG. **`js/skillsim.js` got shorter.**

#### The DPS fixture fills this one by itself, and that is worth stating

The Mage needed staging because `crystal` is filled by the *enemy* and the gate's dummies deal no damage (§13 rule 36). Chi is filled by damage **dealt**, which is the one thing the fixture does constantly, so it fills honestly with nothing added: measured, 0 → 40 in seven seconds and pinned at cap for the remaining thirteen.

That makes the reading the class's **ceiling** rather than its average, because the fixture's Monk also never spends — god mode keeps it above every heal's threshold. So both ends were measured:

| | DPS | vs anchor |
|---|---|---|
| pool full, never spending | **34.7** | +18% |
| pool pinned empty | **23.1** | −22% |

**Both ends are inside the ±40% band, and that is the outcome the ruling was aiming at.** A Monk who has lost its engine is a weak class, not a dead one; a Monk holding a full pool is a strong one, not an unanswerable one. The band containing both is what says the floor was authored rather than derived.

#### The Hunter: the only write path that never touched `p.engines`

Every previous write path added a way to *produce a resource*: a primitive that writes the caster's domain, riders that write state on an enemy, a primitive that places an object. **Two bodies is not a resource at all** — it is a change to where a trigger asks its question, and it lands in `js/triggers.js`. The full ruling is in §5.2 under `from`; what belongs here is why the class is shaped that way and what it costs.

**The engine measures a RELATIONSHIP, and it is the only one that does.** `p.engines.spread` is the distance between the Hunter and its furthest living beast, in bands of 90 units, capped at 6. Every other engine in the game counts a quantity the player has accumulated — seconds stood still, casts made, stacks applied, objects placed, damage absorbed. This one is a fact about **two things the player owns at once**, which is the only reading of "two bodies" that is actually about both of them. A Hunter standing on its bird has no engine.

**The trait is the built-in cost, and it pays at both ends of the same axis.** Pack Tactics gives **ALPHA** — +20% Damage and +10% Speed to the Hunter and every beast — for two or more beasts within 120, and **MARKSMAN** — one extra pierce and +8% damage per living beast — for no beast within 250. It pays nothing in between. `spread` agrees with Marksman and fights Alpha, so the §4.2 decision on this class is not "how deep" but **which shape of Hunter**: one bird a long way out reading the room, or a pack underfoot making everything hit harder. Longshot scales with the span and sends bodies away; Houndmaster reads no engine at all, is paid in flat numbers, and short-leashes every summon with `move: 'orbit'` so the pack stays inside Alpha's 120.

**Cost of the write path:** two exports in `js/triggers.js` (`SPATIAL_TRIGGERS`, `TRIGGER_FROM`), one `triggerOrigin()` function, two lines at the head of `triggerHolds` and the same origin threaded through its six spatial cases, one origin claim in `triggerConsume`, and one load assertion in `js/skills.js`. **No primitive, no rider, no field on the player, no publish line into `p.engines` for the mechanic itself** — `spread` gets its own publish line the same as any other engine, but that is the *scaling* half, and it would exist whether or not `from` did.

#### The free beast was statted by a shop weapon, and it out-damaged the trees

The Hunter's first DPS reading was **56.8, +93% and the only outlier in the table.** Split by source it was player casts 22.2, the bird 18.4, and **the free trait beast 16.2** — a unit the class is given at the start of every floor, up to four, at no cost in points, gold or slots. That free body alone was **55% of the anchor class's entire output**, and by floor 4 there would have been four of it.

The cause was not tuning. `pack_tactics` spawns its beast as `guard_drone` because that is what gave it a body, and `_summonStats` therefore read the **Guard Drone's numbers**: 6 damage on a 0.55-second cycle, the fastest bite in the game, written for an item somebody buys once. Nobody ever wrote a number for the Hunter's beast. §13 rule 35 — a cast rate is a damage number — and this one had no author.

Fixing it in the trees would have been the wrong lever twice over: the Hunter's own casts were already **below** the anchor at 22.2 against the Samurai's 29.5, so paying for the free half would have made the paid half the weakest content in the game. The beast now carries its own `beastDmg` / `beastCd` on the trait, sized for something given away four times over. Measured after: free beast 5.1, bird 10.8, player casts 19.6 — **35.5 total, +20%, in band**, with both trees within a few points of each other and of the Druid.

**The general form is the one §15 keeps rediscovering: a number inherited from a system that no longer owns it is not a default, it is an accident.** Recorded as §13 rule 43.

### 8.4 Footing

> **DECIDED 2026-11-02 (user): under horde pacing, Footing is a burst granted on stepping off.** Everything below was measured at 50% telegraph density, where hold-or-break balanced (holder ×1.08). Horde rooms sit at 8–25%, where the same measurement had the holder ahead by ×2.24, so a stance that pays for standing still would dominate. Footing keeps its build rule (one stack per 500 ms stationary, cap 10), but the first step after holding **spends the stacks as a burst**, a released iaido-style sweep through the nearby crowd, instead of holding them as standing safety. Burst damage per stack and radius are tuning for the pace branch. The first build has a 3-stack minimum, 1.5 damage per stack, and a radius of 70 + 8 per stack. **Defense and shield (ruled 2026-11-02, Designer):** both stay, but as flat values granted while Footing is active, not per stack. Neither may grow with time stood still. Every extra reward for holding longer goes into the burst. The text below is kept as the record of the stance version. The holder / sidestepper / breaker comparison is re-run against the burst version on the §2.6 curve, and the failure condition below still applies.

The Samurai's engine, and the most-iterated design in the project.

```
footingTickMs         = 500     // one stack per half-second stationary
FOOTING_MAX_STACKS    = 10      // hard cap, no skill may raise it
footingShieldPerStack = 4
footingGritPerStack   = 2
footingGraceMs        = 400
footingGraceRefill    = 1.0
```

**Footing grants a shield pool and grit. It does not grant Vitality, and it does not grant Dodge.**

- *Vitality was removed* because max HP has a destructive removal path — dropping stance clamped current HP, so dodging cost health in an amount unrelated to the attack, invisibly, scaling worst at high stacks. The shield pool loses protection you had not spent, not health you had.
- *Dodge was removed* because a stance that makes you harder to hit contradicts the mechanic. The Samurai has surrendered his ability to dodge anything telegraphed; granting dodge chance does the opposite.

The shield lives in its own field, not the general shield pool, so breaking stance drops exactly the Footing part and does not eat an unrelated absorb.

#### The grace window is a budget, not a timer

Movement under `footingGraceMs` does not drop the stack. Movement accumulates against the budget; standing still refills it at `footingGraceRefill`.

**A timer reset by standing still would let a player cross the entire map at full stance in 300 ms hops.** The budget prevents that structurally.

400 ms is chosen against the shortest wind-up on the roster, so **one sidestep out of the fastest committed zone fits and a room crossing does not.**

Gated explicitly: sidestep keeps, reposition drops, wiggle drops, settling recharges, and inside the window the stance holds without growing so moving never pays.

#### What the engine is for

Hold ground through untelegraphed trash; break stance for committed zones. Measured at 50% density, three strategies:

| | damage dealt | damage taken |
|---|---|---|
| holder vs sidestepper | ×0.84 | ×0.60 |

Roughly **+19% damage for +67% damage taken** — a live trade, which is what the engine exists to offer.

**Failure condition:** if tuning ever makes it correct to always hold or always break, the engine has failed and that should be reported rather than tuned around.

#### History worth keeping

Two earlier versions failed:

- **Iaido** (skills charge while idle, damage scales with time since last fired) was rejected: rewarding a skill for *not being used* runs against the short intense bursts the game is built on.
- **Instant drop** made the defensive gap ×0.37 and completely insensitive to every dial tried — per-stack Defense, removing Dodge, tripling telegraph density. Movement cost the entire stance and the rebuild was slower than commits arrived, so a moving player was never *choosing* to fight without a stance; it was never allowed one. The grace window moved the number 60% on the first attempt.

The lesson generalises: **a measurement insensitive to every dial you try is measuring something other than what you think.**

### 8.5 Summoning

Summons were the largest bespoke category in the source project and are the largest untested area of the composed-action schema. Two classes use them, and they are deliberately opposite engines rather than one mechanic with different art.

**Implementation status: built, and diverging from this section in eight places.** The engine, both trees and the instrumentation shipped before this section was available to build against. The divergence log at the end of §8.5 lists every gap; **§8.5 wins on all eight and the code changes to match.** Nothing below is a proposal.

#### A minion is an ACTOR, not a behaviour

**This is the pattern the remaining classes should follow, and it is the reason summoning cost one primitive instead of a handler per archetype.**

The instinct is to model a summon as a *behaviour*: a skeleton knows how to swing, a hawk knows how to dive, and each new archetype brings the code that makes it act. That is what the source project did, and it is why summons were its largest bespoke category — every summon carried its own spawn, attack and death path, so adding one meant editing the engine.

A minion here is an **actor**. It does not know how to do anything. It is a position, a body and an allegiance, handed to the same machinery a player is handed to. Two halves make that work:

1. **Its attack is a compose step**, run through the same `PRIMITIVES` table a player's skill uses (§5.7). A skeleton's cleave *is* `strike`. A hawk's dive *is* `bolt`. There is no minion attack code, because an attack is already a thing this codebase knows how to resolve, and a minion has no better claim to a private version of it than a skill does.
2. **Its identity fields are the owner's, by reference** — `idx`, `stats`, `hookAgg`, `char`. Only the spatial fields are the minion's own. So a skeleton's kill is the Necromancer's kill, its lifesteal heals the Necromancer, and the damage ledger attributes to the Necromancer, with **no special case in `damageEnemy` or `skillDamage`**. Attribution is not forwarded; it never diverged.

What falls out: a new archetype is a row of data. `js/minions.js` does not know what a skeleton is, and neither does `js/compose.js` — asserted by a scan in `sim_test` that searches every engine file for any skill id or archetype name, reading the needles out of the live registry so a rename cannot empty the search, and carrying a negative control that plants a handler and confirms the scan sees it.

**Generalise it as: give the new thing an actor, not a vocabulary.** The Monk's traps, the Assassin's killbox, the Hunter's second body and the Priest's judgment marks are all the same shape — an entity that acts somewhere the player is not. Each should borrow the primitives and the owner's identity rather than grow its own verbs. Recorded as §13 rule 23.

#### The shape

```
{ kind: 'summon', archetype: 'wolf', move: 'chase', maxAlive: 1,
  slotted: true, revives: true, hp, radius, spawnRadius, duration,
  attackCd, reviveBase, revivePerAnimal,
  attack: { kind: 'strike', damage, arc, reach, select: 'nearest' } }
```

`move` is a closed taxonomy (`MOVE_KINDS`: `chase`, `orbit`), asserted at load like `TRIGGER_KINDS` (§5.2) and `SELECT_KINDS` (§5.3). A third kind, `guard`, was written and deleted before shipping because no skill used one — §13 rule 1.

**`select` on the *attack* step is the minion's own targeting rule, not the summoner's.** The summoner chose where to put it; the minion chooses what to bite. A summon step therefore carries two independent selection decisions, and collapsing them would make every pet a mirror of its owner's build.

`maxAlive` caps one archetype without capping the rest. It exists because the cheapest-triggering summon otherwise takes every available place: the first armed Druid fielded three wolves and never once a bear.

**Tier 1 in both summoner trees is a direct attack, not a summon.** §5.6 requires a tree's opening pick to be a damaging active, and a summon defers its damage behind a spawn, a walk and an attack cooldown — "something that kills" has to kill now. The first animal and the first skeleton are tier 2.

#### Druid — the pack

- **One summon per animal skill.** Additional ranks make that animal stronger, not more numerous.
- **All animals spawn at the start of every map**, fully restored, alongside the room-start HP restore in §10.
- **A dead animal revives at the Druid's current position** after a timer.

```
reviveMs = 6000 + 2000 × (totalAnimals − 1)
```

| Animals | Revive |
|---|---|
| 1 | 6s |
| 2 | 8s |
| 3 | 10s |
| 4 | 12s |
| 5 | 14s |
| 6 | 16s |

*Re-ruled 16 Nov 2026 (R-13); it was `15000 + 4000 × (N−1)`. Measured in real rooms with `tools/minion_uptime.mjs`, a three-animal pack stood 15–67% of a fight and less every region: enemy damage rides the world axis (×6.34 by region 8) and an animal's health did not. A pack that is down most of the fight is not a cost the player weighs, it is a class that does not work. The shape — owned not alive, one more step per animal — is unchanged.*

**`totalAnimals` counts animals owned, not animals alive.** If it counted the living, losing the whole pack would make revives fastest — the cost would invert exactly when the player is most punished. Each dead animal runs its own independent timer at the same N-derived duration.

**The engine's built-in cost is opportunity, not the timer.** Points spent on animals are points not spent on the Druid's own offence, so a Druid whose pack is down has to survive on badly reduced damage output. The revive scale exists so that going wide has a price at the moment it matters: a six-animal Druid waits more than twice as long as a one-animal Druid to get anything back.

**Depth versus breadth, expressed as shape.** Six animal skills at rank 1 is six weak pets on a 16s revive. One animal at rank 20 is a single strong pet back in 6s. Neither is obviously correct, which is the test.

#### Necromancer — soul tokens

- **Every enemy killed drops a soul token** at the place it died.
- **Tokens are visible only to Necromancers.** They are state and ride the snapshot per §12.1, but render per-player.
- **Tokens expire after 30 seconds.**
- **Raise Skeleton is triggered by `ON_TOKEN`** — a token within range. The skill fires a projectile at the token, and a skeleton rises where it lands.
- **Each rank of Raise Skeleton grants one skeleton slot.** Ranks buy capacity; kills fill it.
- **Skeletons are weak**, and they **wipe at the end of every room.**
- With two Necromancers in a party, **one token drops per enemy and it is shared.** First to fire claims it.

**No cap beyond rank.** A rank-20 Raise Skeleton means twenty skeletons, each earned by a kill. This is deliberately uncapped for first playtest; a cap may follow.

**The built-in cost is the cold start.** A Necromancer begins every room with nothing and must kill with its own skills to get the first token, so points cannot all go into Raise Skeleton — a build with twenty slots and no offence fills none of them. And because skeletons wipe at room end, the count never compounds across a map: every fight ramps from zero.

**Shared tokens make two Necromancers a weaker pairing** than two of any other class, since each token can only raise one skeleton. That is a known consequence rather than a defect.

#### Why they are different engines

| | Druid | Necromancer |
|---|---|---|
| What breadth buys | More pets | Nothing |
| What depth buys | Stronger pets | More pet capacity |
| Where pets come from | Free at map start | Earned by killing |
| Across a room | Persist, revive on a timer | Wipe, rebuild from zero |
| Cost | Offence forgone; revives slow as the pack grows | Cold start every room; capacity is useless without offence |

#### The token is a place, not a counter

Row 4 is the substantial one, and it matters beyond correctness. A token that is merely *spent* is a counter: it could be an integer on the player and nothing about the game would change. A token that is **thrown at, and raises a skeleton where the throw lands**, is a position on the floor — and positions are what this game is made of.

**This is §5.1's premise applied to a resource.** Players do not fire manually; every ability triggers from a condition the player controls through where they stand and how they move. Until row 4, the Necromancer's positioning was about where enemies *are*, like everyone else's. Now it is also about **where things died** — a fought-over corner is a place worth standing near, a body dropped behind a wall is a skeleton you cannot reach, and a kill in the wrong spot is a resource wasted. The build reads the floor's history rather than only its present.

It is also why the Necromancer's cold start is a real cost rather than a tax. A room begins with no tokens because nothing has died in it yet: the floor has no history to read.

Mechanically this is a `deliver` block on the summon step — a property of the step, not of the skill — so any future summon can be thrown without the engine learning what a skeleton is. `claimToken()` returns the position rather than a boolean for the same reason; a boolean would reduce it back to a counter in the one function that decides.

#### Divergence log — CLOSED

All eight rows are closed. The summoning engine now matches this section; the log is kept because the shape of the mistake is worth remembering — the engine, both trees and the instrumentation were built from a brief citing a §8.5 that had not yet reached the repository, so the magnitudes and several mechanics were invented at the keyboard. §8.5 won on every row.

| # | §8.5 | how it was closed, and what asserts it |
|---|---|---|
| 1 | **Every** kill drops a token | No roll, no cap. Asserted by counting: 40 kills, 40 tokens, exact equality — a rate looks identical to certainty on a lucky sample |
| 2 | Visible only to classes that can read them | A **view** filter, not a wire filter — tokens stay on the snapshot for everyone because they are state. Derived from tree data (`readsTokens()`), so the Wizard's Soul tree inherits it with no code change |
| 3 | Expire after 30 s | Read off a token dropped through the real kill path |
| 4 | Thrown at the token; rises where it lands | See above. Asserted spatially: 4u from the token, 264u from the caster |
| 5 | Skeletons wipe every room | Asserted across a **real node transition**, never a timer — a wipe that happened to look right because a duration expired would pass a timer check and fail a player walking through a door |
| 6 | No cap beyond rank | `SUMMON_SLOTS_BASE` and `SUMMON_SLOT_CAP` deleted. Asserted at **rank 12**, chosen because the old ceiling of 8 would have bitten: 12 slots granted and 12 skeletons standing |
| 7 | Animals present at map start, fully restored | Restored at the room-start HP restore, where this section puts it. Asserted by downing an animal, travelling, and checking it arrives standing at full HP |
| 8 | `6000 + 2000 × (N−1)` (was `15000 + 4000`, R-13) | Asserted at **five** pack sizes with slope and intercept checked separately — one sample cannot see a wrong slope, and two cannot tell a wrong slope from a wrong intercept |

**`SUMMON_SLOTS_BASE` is gone and must not return.** It was invented to give the Druid somewhere to put an animal. This section solves that differently: a Druid's pack size is how many animal skills it took, its animals are **not slotted at all**, and the Necromancer's capacity is rank alone. A shared pool would couple two engines this section keeps deliberately opposite. If a future class needs standing capacity, it belongs to that class's own engine.

#### Balance pass, at two anchors

Measured by `tools/balance_summoners.mjs` against the four already-tuned trees, at both build shapes, at **two levels**. One anchor is not enough: a depth-versus-breadth ratio is a point on a curve that moves with how much of a character's total investment one rank represents.

| | level 12 (3 slots, region 2) | level 70 (region-8 anchor) |
|---|---|---|
| a rank-11/69 signature is | 92% of every point owned | 99% of every point owned |
| `necro_summons` wide → deep | 14.2 → 24.6 (1.74) | 26.1 → 48.3 (**1.85**) |
| `druid_beasts` wide → deep | 18.0 → 7.8 (0.43) | 27.5 → 19.0 (**0.69 — live decision**) |
| `samurai_armor` wide → deep | 25.9 → 16.4 (0.63) | 29.0 → 49.3 (**1.70**) |
| `samurai_tactics` wide → deep | — | 39.6 → 55.8 (**1.41**) |

Both trees sit inside the reference band at both shapes and both anchors.

**No skeleton cap. The earlier reading was an artifact of the anchor.** "Depth dominates at 1.90 against the Samurai's 0.63" was measured only at level 12 — and at level 70 the *already-tuned* Samurai trees flip to 1.70 and 1.41. Depth favouring the endgame is the norm for a tuned tree here, not a Necromancer anomaly, and the Necromancer's 1.85 sits beside `samurai_armor`'s 1.70. Capping skeletons from the level-12 number would have capped the endgame using the tutorial.

**The Druid's shape problem resolved without a balance patch.** §9.5's ruling that minion HP is the rank's duration term is what fixed it: a rank now raises a minion's damage *and* how long it survives, so investment stops buying a pet that hits harder and dies just as fast. The ratio moved 0.43 → 0.69 at the endgame anchor, from BREADTH DOMINATES to a live decision. The flat HP inflation applied earlier as a balance patch has been **reverted** — it moved the number (0.53 → 0.84 animals standing) without moving the shape, which was the evidence that the constant was never what was wrong.

---


## 9. Economy and Shop

*Not yet built. Phase 4.*

### 9.1 The problem

The pre-overhaul shop pays out fast because a run was one floor. Across 48 maps that curve produces a party that has bought everything relevant by region 4 and then accumulates gold with nothing to spend it on.

Two levers together: **slower income** and **escalating prices**. Price escalation matters more.

### 9.2 Item categories

| Tier | Changes | Rarity |
|---|---|---|
| Stat items | Flat + with a **randomly rolled** − on another stat | Common |
| Magnitude | Splash radius, projectile count, **pierce**, chain jumps, duration | Common–Rare |
| Rider | Adds an effect the skill did not have | Rare |
| Domain add | A skill also resolves the triangle as a second domain, whichever reads better | Rare–Legendary |
| Selector add | The skill **also** hits what a second selector picks | Rare–Legendary |

**Radius lives in magnitude items exclusively**, since ranks no longer grant it.

**No cooldown reduction on any item.** Same reasoning as ranks: an item that shortens cooldowns lets a narrow build buy back its uptime and the depth-versus-breadth pressure disappears.

**Pierce is the answer to escorted targets** (§5.9) and belongs in magnitude.

#### Items add, they never take away

**The tier is "domain ADD", and that is the design rather than a compromise.** It was drafted as "domain swap" and the two halves of the section disagreed: a swap replaces, and the governing rule below says an item may never take away. **The governing rule wins over the label.** A skill resolves the triangle as the best of its own domain and any an item grants, so a build gains the matchup it lacked and keeps every matchup it had. A literal replacement would let a single shop roll invert a build's whole triangle position — the exact failure that deleted trigger-swap items from the design — and shipping it would have re-introduced that failure under a different name.

**Trigger-swap items are deleted from the design.** An item that changed *when* a skill fired could invalidate a build mid-run — a player who had spent forty points around a trigger could have it rewritten by a shop roll.

The late-game power spike that tier was meant to deliver is better served by items that **add** to what a skill already does: hit the nearest two targets instead of one, add a little splash, add an effect it did not have. Those are the magnitude and rider tiers, which already exist and need no new machinery.

The same principle governs selection. **Selector-add, not selector-swap.** An item does not change `nearest` to `highest_hp`; it makes the skill *also* strike the highest-HP target in range. A crowd-clearing build that finds one gains an elite-killer without losing its crowd clear and without spending a point.

**The rule for every modifier tier: an item may add, never take away.** Finding a modifier should feel like a new capability arriving, never like a familiar one leaving.

#### Late-game weighting

Magnitude, rider, and selector-add items weight toward later regions. That is where an additive spike belongs — the maps are harder, and a build has settled enough by then for a new capability to read as a change rather than as noise. It is also the second reward curve in the game: §3.4's class unlocks pay off on the *next* character, while modifiers pay off on this one.

#### Stat items and the random roll

A stat item grants a flat bonus and rolls its penalty **randomly against another stat**. There is no fixed opposition table.

A fixed table — damage always costs speed — is memorised after one run, and the shop stops being a gamble. Rolling the pairing keeps every offer a real question: sometimes the penalty lands somewhere the build does not care about, sometimes it lands on the stat the whole character rests on. That variance is the point, and it is the same lottery the reroll economy is built around.

**OPEN — penalty weighting.** Fully random means an item can roll its penalty into a stat the build does not use at all, which makes it free. Roll enough offers and the correct play becomes shopping for the free one, and the trade-off stops existing. The candidate fix is to weight the penalty *lightly* toward stats the build actually uses — still random, still occasionally lucky, rarely free. Needs a ruling before the roll table is built.

**Weapons are gone from the game. `SHOP_WEAPON_CHANCE = 0`.** A shop stocking unequippable items is a bug, not a design question.

#### Where each modifier is read

The tiers above are not new machinery. Every one of them already had an item hook and an aggregate field; what they lacked was a reader on the skill path, because the readers were all in `_fireWeapon` and `_hitEnemy` and nothing has called those since weapons were removed (D-25). Recorded here so the next tier is authored against a site rather than a hope:

| Tier | Hook | Read in | Notes |
|---|---|---|---|
| Magnitude | `extraProjectiles` | `PRIMITIVES.bolt` — added to the target `count` | The tier's headline shape: "hit the nearest two targets instead of one" |
| Magnitude | `extraPierce` | `spawnSkillProj` — added to `pr.pierce` | **No skill declares a `pierce` rider**, so the item is the whole of pierce. §5.9 puts it in the shop deliberately |
| Magnitude | `eliteBossDamage` | `skillDamage()` | Beside Damage and the domain triangle |
| Magnitude | `knockbackBoost` | `applyImpactRiders` | Scales a declared knockback; see rule 25 for why there was nothing to scale |
| Magnitude | `nextAttackAfterDodge` | `fireSkill` → `stepDamage` | Consumed once per fire, for the whole fire, exactly as the weapon path spent it |
| Magnitude | `summonBoost` | `minions.js` — damage and HP terms | Beside Summons, not folded into it, so a report can say which one moved |
| Rider | `burnOnHit`, `chillOnHit`, `chainOnHit` | `skillDamage()` → `applyOnHitRiders` | |

**`skillDamage()` is the modifier path**, for the same reason it is Damage's: it is the one function every composed impact passes through, so no primitive has to know a modifier exists. That is the property that makes phase 5's twelve classes free — a tier added here reaches skills nobody has written yet.

**Impacts, never ticks.** Zones, burn and plague damage through `_areaDamageEnemies` and direct HP subtraction, not through `skillDamage`, so a 15%-chance proc rolls on hits rather than sixty times a second inside a hazard. That is a property of the call graph rather than a guard, and `item_gate` measures it.

**A minion's hit procs its owner's riders**, because §13 rule 23 makes `hookAgg` the owner's field by reference on the actor facade. A skeleton carrying its summoner's burn is the same statement as a skeleton's kill being its summoner's kill.

#### Crit — RULED

Crit did not exist in the skill era. It was decided only in `_fireWeapon`: no composed step rolled it, no rider granted it, no stat carried a crit term, and this document had never mentioned it — while six items sold it and a seventh healed off it.

**Crit is a roll inside `skillDamage()`**, the same single path that made Damage work, so every composed source inherits it without a per-primitive decision and phase 5's twelve classes get it free.

**Dodge drives crit chance.** Dodge is already the variance stat — a chance-based outlier outcome on defence — and crit is the same thing on offence. That makes it two-sided the way Defense is, and it creates the decision the design needs: **Damage buys damage, Dodge buys the chance of much more.**

**Damage was rejected for the job, and the reason is the ruling's whole point.** Damage already multiplies all composed damage, so a crit term would have made one point buy flat damage and variance damage together, compounding into a strictly dominant stat. That breaks §1.1's trade-off pillar, and it poisons §9.2's penalty roll specifically: a penalty into a dominant stat is always the worst roll, so the randomness that makes the shop a gamble stops mattering.

Two terms in one formula, not two definitions of one thing:

| Term | Sources |
|---|---|
| chance | Dodge × `CRIT_CHANCE_PER_REFLEX` + item `critChance` |
| multiplier | the player's base (`CONFIG.CRIT_MULT_BASE`, or a trait's) + item `critMult` |

Splitting a *mechanic* across two sources is what rule 25 warns about. Splitting one *formula* across two terms is arithmetic, and both resolve in one roll on one path.

The six conditional grants — after a kill, every Nth hit, versus chilled, versus burning, versus full HP, first hit of a room — resolve **before** the roll and do not consume it. An item promising "every 10th hit crits" delivers on the 10th hit whether or not the dice agreed.

**The RATE is an assumption, not a ruling.** `CRIT_CHANCE_PER_REFLEX = 0.5` means a Dodge build at the `DODGE_CAP` of 60 carries 30% crit alongside 60% dodge. It is set low deliberately, because Dodge now pays on both sides of the fight and a conservative number can be raised after measurement rather than walked back after a patch.

**The roll draws from a dedicated seeded stream** (`sim.critRng`), for two reasons. Determinism: same seed, same crits, so a gate compares exact numbers instead of averaging variance out — a variance mechanic measured by washing variance out is a gate that cannot tell a small effect from none. And isolation: crit rolls do not consume from the shared `rng`, so adding crit did not shift the sequence every existing balance measurement was taken against. §4.2's sweep moved once already when a gold multiplier started drawing from the shared stream, and once was enough.

**`stat_gate` measures both halves of Dodge.** It now sweeps *channels* rather than stats — 11 channels across 10 stats — because proving one channel says nothing about the other, and a single-probe gate would have reported Dodge green with half of it unmeasured.

#### BUILT — what phase 4 shipped, and the two answers it owes

`item_gate` reports **48 of 48 hook kinds live across 173 items**, and refuses to let anything into the shop that does not move an observable. `econ_gate` asserts §9.2's and §9.3's constraints by effect rather than by name.

| Tier | Items | Read in |
|---|---|---|
| Stat, rolled penalty | 9 | the sheet, via `_itemStats` — level scales bonus and penalty together |
| Magnitude | 8 | `bolt` count, `spawnSkillProj` pierce, `skillDamage`, `applyImpactRiders`, `minions.js` |
| Rider | 4 | `skillDamage` → `applyOnHitRiders` |
| Domain add | 3 | `skillDamage` → `bestDomainMult` |
| Selector add | 3 | `PRIMITIVES.bolt` |

**ANSWER 1 — the free-roll rate with a real item pool is 10.8%, not 28%.** Measured the way `penalty_roll` measured it, with every build run twice: bare, and holding what a run of that length actually hands it (`level/3` items drawn through the shop's own rarity roll and late-weighted picker).

| | mean | worst build |
|---|---:|---:|
| No items — the old measurement | 18.8% | 29.3% |
| Real pool | **10.8%** | 25.8% |

The gap is the measurement's own bias, and it is exactly the one flagged when the 28% was first reported: with no items, `druid_rejuvenate` is the only healing source in the game, so Recovery reads free in every build that is not a Druid. Give the build the regen, lifesteal and kill-heal items a run supplies and Recovery becomes a stat it can feel. What survives at 10.8% is genuine build shape — a Samurai still does not care about Summons, because it has no summons and never will.

**Weighting is still not added.** One in ten rolls landing somewhere harmless is variance, not a broken trade-off, and §9.2 already argues that the occasional lucky roll is the point. Re-measure when phase 5's twelve classes widen the spread of what a build can ignore.

**ANSWER 2 — late-game weighting is data on the item, at a cost of one number.** `lateWeight` (0..1) lives on the item; the shop holds no region table and knows nothing about which items belong where. It passes a single normalised progress scalar to `_pickWeighted`, and the item's own data decides.

That one number is the whole coupling and is worth naming rather than pretending it is zero: weighting is a function of the item *and* the position in the run, so something must know the position. The choice was whether the shop knows **region semantics** — a table of which items appear where, which grows with every region and every item and is exactly the sort of thing that spreads — or a single float. It is the float. **Adding region 5 changes no shop code.** Measured: late-weighted rares are 16.3% of region-1 rolls and 34.0% of region-8 rolls.

### 9.3 Sinks and respec

Shop rerolls escalating within a visit; item upgrades; **skill respec at 1000 gold base, multiplying ×2.5 per use, never resetting**. Respec refunds all points at once — per-point respec would let players micro-optimise between every map.

**Built and measured** (`econ_gate`). Rerolls run 6 → 9 → 14 → 20 within a visit and reset to 6 at the next shop: escalation is the pressure inside one browse, not a tax across a run. The respec ladder is 1000 → 2500 → 6250 → 15625 and survives a floor change — never resetting is the whole mechanic, since a cost that reset per region would make rebuilding a routine rather than a decision.

**An item upgrade is a duplicate purchase**, priced at ×1.6, capped at level 4, and it deepens *both halves*: the bonus and the rolled penalty scale together, so buying a second copy is never a way to acquire the upside alone. Hook payloads are not scaled by a blanket multiplier — an item declares an explicit `perLevel` block instead, because "stronger" is not the same direction for every field and a generic ×1.5 would quietly weaken a lower-is-better one.

### 9.3.1 OPEN DESIGN GAP — nothing punishes concentration

**Stated as a gap rather than a defect, because whether concentration *should* be punished is undecided.** The design has long assumed a tension between spreading points across a loadout and pouring them into one skill. Measured as clear time on a region-8 room (`tools/power_curve_phase2.mjs` §7), that tension does not exist:

| class | concentrated | spread |
|---|---|---|
| priest | cleared 162.9 s, min HP 38.4% | cleared 145.7 s, min HP 61.8% |
| savage | cleared 119.8 s | cleared 119.8 s |
| hunter | died 18.8 s | died 17.5 s |
| monk | died 29.8 s | died 27.8 s |

Spread is 12% faster for one class, *identical* for another, and irrelevant for the two that die either way.

**Why there is nothing to tune.** Both shapes field **eight** slotted skills — the difference is only where the ranks went, so concentration is never "one skill" in play. Its sole structural downside is that its damage sits behind one cooldown, and `SKILL_RANK_CD_RATE` **shortens that cooldown as rank rises** (0.97/rank to a 0.70 floor), partially refunding the very penalty that was supposed to bite. Nothing else in the system prefers breadth.

So a mechanism would have to be **added**, not tuned. Candidates exist (diminishing returns per skill, a loadout-diversity term, cooldowns that scale with concentration) and none is chosen here. A survey that rediscovers this should cite this section rather than re-derive it.

### 9.4 Numbers

All placeholders for playtest. Income roughly flat within a region, scaling ~15% per band; item prices ~25% per band; reroll cost doubling within a visit. **Target: 1–2 purchases per shop visit throughout the run, never 6.**

### 9.5 Stats

Ten stats. This section records what each is **for** — the code in `js/config.js` records what each is worth. Where they disagree, this section wins.

Three stats are currently dead (D-23) and one is half-live. Their entries below state the intended job, not the current behaviour; §15 tracks the gap.

#### The ten

This table is keyed by the INTERNAL KEY, which is what saves, item tags, the
wire format and every gate match on. The player-facing label is the second
column and is the only thing the renames touched — see §4.1.1.

| Key | Shown as | Job | Reads |
|---|---|---|---|
| `vitality` | Vitality | How much punishment the body absorbs before it stops | Max HP, room-start restore, `hpAbove`/`hpBelow` conditions, objective %-max true damage |
| `ferocity` | **Damage** | The general offence stat — **multiplies all composed damage** | The compose damage path, via `ferocityMult` |
| `tempo` | **Speed** | How fast the body moves. **Movement only** | Move speed, Wizard decree tick |
| `grit` | **Defense** | Damage mitigation and staying put | Mitigation, knockback resistance, Quill reflect, and `p.engines.armor` for `scaleWith` |
| `reflex` | **Dodge** | Avoiding a hit outright | Dodge roll in `hurtPlayer` |
| `recovery` | Recovery | How much healing is worth | `_heal()`, every healing source; Priest shield scaling |
| `ingenuity` | **Summons** | **The summoner stat** — minion damage and minion HP | Every summoned actor's damage and HP |
| `attunement` | **Elemental Damage** | **Status potency** — the strength and duration of slows, weakens, and damage-over-time | Wherever a status is written, including the composed path |
| `greed` | Greed | Wealth and luck | Tithe on fight clear, rarity bias in `_rollRarity`; Assassin contract payout |
| `reach` | Reach | How far the body's influence extends | Pickup magnetism, ToH trait radii |

*The Reads column for `ferocity`, `ingenuity` and `attunement` read "Dead. Intended: …" for four drafts after those three channels were connected. `stat_gate` proves all ten by effect (11 channels across 10 stats), so the table was describing a state the code had left; corrected here rather than left standing.*

#### 4.1.1 Display names

Six stats were relabelled. **Only the label moved.** Keys are unchanged — renaming one would break every save in existence, unmatch the mechanical tables above, and shift the wire format.

| Internal key | Was shown as | Now shown as |
|---|---|---|
| `attunement` | Attunement | **Elemental Damage** |
| `ferocity` | Ferocity | **Damage** |
| `tempo` | Tempo | **Speed** |
| `grit` | Grit | **Defense** |
| `reflex` | Reflex | **Dodge** |
| `recovery` | Recovery | Recovery *(unchanged)* |
| `ingenuity` | Ingenuity | **Summons** |

There is one source of truth: `STATS[].name` in `js/config.js`, from which `STAT_NAME` is derived. Every label a player sees resolves through it — including item and skill descriptions, which are template literals interpolating `STAT_NAME` rather than prose containing the word. `statname_gate` asserts that no retired name survives anywhere a player can read one, and that the render layer contains no stat word at all.

**One filed collision:** the Wizard's skill tree is *named* **Attunement**. It is a proper noun about shifting damage domains, not a reference to the stat, and it keeps its name; the gate allowlists it explicitly with that reason and fails if the tree is ever renamed, so the exemption cannot go stale.

#### `tempo` is movement, and the label was the bug — now fixed

`tempo` reaches only move speed. **That is correct and has not changed.** It is now *shown as* **Speed**, which says so on the character sheet instead of requiring the glossary to explain it.

An "attack speed" stat on `tempo` would be global cooldown reduction wearing a different name, and it would stack multiplicatively with the Bard's Rhythm engine. That is why §4.2's rewrite put cooldown reduction on a skill's **own rank** instead: per skill, bounded at 70% of base, and unable to compound across a loadout. Items still may not touch cooldown at all (§9.2).

**The defect was the UI claiming attack speed while the implementation withheld it.** Both halves are now answered — the label tells the truth, and the thing players actually wanted has a home that does not break the Bard.

#### The three stats that were dead, and how they were revived

`ferocity`, `ingenuity` and `attunement` were all alive in the weapon era and left behind by the migration that moved the damage path. None was a new stat needing a new design, and each old read-site pointed at what it was for:

- **`ferocity`** (shown as *Damage*) was weapon damage; its skill-era job is the same one generalised — a multiplier on all composed damage, the offence counterpart to Vitality.
- **`ingenuity`** (shown as *Summons*) was read only by `_summonStats` — the summon stat in a game that then had no summons. §8.5 gave it minion damage and minion HP.
- **`attunement`** (shown as *Elemental Damage*) was applied by `_applySlow` but not by `applySlow`, the one every composed skill calls. Its job is status potency.

**A stat is defined by what it multiplies, not by which function happens to call it.** All three are now live and asserted by effect in `stat_gate`.

#### Minion HP is duration

A summoned actor's HP is how long it lasts. Under §4.2 — ranks raise damage and duration — **a rank in a summon skill raises both its minion's damage and its minion's HP**, because for an actor those are the two terms.

This is the intended reading and it resolves a measured problem: a rank-11 wolf that hits harder but dies just as fast, then costs a 15-second revive, makes depth strictly worse than breadth for the Druid. HP scaling as the duration term is not a balance patch; it is the rank rule applied correctly to a thing that has a body.

#### Which stats feed `scaleWith`

Defense already bridges to skills as `p.engines.armor`. Any stat may be exposed the same way, but exposure is a design decision per stat, not a default — a stat readable by every skill stops being a stat and becomes a global multiplier.

Currently exposed: **Defense**. Nothing else, deliberately.

#### The penalty roll — constraints and measurement

*§9.2 states the rule; this states what the roll may not do, and what it measures at.* Both sections were headed "Stat items and the random roll" until the merge that folded the last web upload found two identical headings in one document — the only structural defect it turned up, and pre-existing rather than merge-made.

§9.2's stat items grant a flat bonus and roll their penalty **randomly against another stat**. There is no fixed opposition table, because a fixed one is memorised after a run and the shop stops being a gamble.

Two constraints on the roll:

1. **A penalty may not roll into a stat the character has none of.** Reducing a stat already at zero is free, and a shop full of free items has no trade-offs.
2. **Speed is rollable; cooldown is not a stat.** Nothing in the roll table may reach a cooldown, directly or by proxy.

**OPEN — penalty weighting. MEASURED, NOT YET RULED.** `tools/penalty_roll.mjs` applies a real penalty to each eligible stat, replays the same fight from the same seed, and calls it free when nothing observable changes.

| build | eligible pool | free-roll rate | free for this build |
|---|---:|---:|---|
| Necromancer L12 | 7/10 | 40.3% | reflex, recovery, reach |
| Druid L12 | 7/10 | 28.5% | reflex, recovery |
| Samurai L12 | 7/10 | 42.3% | reflex, recovery, ingenuity |
| Necromancer L70 | 10/10 | 9.8% | recovery |
| Druid L70 | 10/10 | 17.8% | reflex, recovery |
| Samurai L70 | 10/10 | 29.3% | grit, recovery, ingenuity |

**Mean 28.0%, worst 42.3%.** The zero-stat constraint alone removes only 1.5 of 10 stats from the pool on average, so **it is not sufficient** — roughly one roll in 3.5 lands somewhere the build cannot feel.

**But the number is inflated by content that does not exist yet, and weighting should not be added on it.** Recovery is free in **five of the six builds**, and it dominates the result for one reason: `druid_rejuvenate` is the only healing skill in the game. A stat is free for a build with no source for it, and eleven of fourteen classes have no tree at all — so the measured pool of "stats a build engages" is small because the content is missing, not because the design leaks.

**Re-measure when phase 5 has landed healers, status classes and more summoners.** If the rate stays near 30% with a full roster, weighting is justified; if it falls, fully random stands and the lottery is preserved unmodified. Adding weighting now would tune against a three-class game.

*Known limitation:* three cells read UNTESTED — a build owns a status or summon source that the 45-second staged fight never fired. They are counted as neither free nor felt rather than assumed.

#### The stat gate

**Everything the game sells must be read by something in the live path, proven by effect rather than existence.** `tools/stat_gate.mjs` stages each stat in the situation where it would matter and compares a bumped run against an unbumped one from the same seed.

A grep cannot do this job: `p.stats.ferocity` appears at four read sites and all four are dead code. Nor can a single arena run — Dodge read as dead until the probe arranged to be hit, and Greed read as dead until the probe learned the tithe fires on fight clear rather than per kill.

This is the stat-system counterpart to the offence gate, and its absence is the same gap that let a party with no offence pass a green suite for an entire overhaul.

**Any stat displayed to a player, offered on level-up, or sold in a shop must pass the gate.** A stat that cannot be shown to move something is not a stat.

#### Dead constants

`SCALING_RATES` was weapon-era and unread by the combat path. **It is deleted, not deprecated** — `js/config.js` keeps a comment where it stood, naming what it did and why it went, because a dead constant that looks live is how the README drifted the first time.

This line said "scheduled for removal" for two drafts after the removal had happened. It was caught by the merge that folded the last web upload, not by a check — the GDD has no gate, which is the argument for it having exactly one writer.

---

## 10. Failure and Death

**Party wipe resets the current region.** The tree regenerates, region progress is lost, the party re-enters at the first node. Level, points, and items are kept in full.

**Downed, not dead.** A player at zero HP is downed and revivable by a teammate. A wipe is declared only when the whole party is down simultaneously. In an 8-player game, removing a player for the rest of a 10-minute map means they sit and watch.

**No solo exception.** A solo player who goes down restarts the region.

Full HP restore at the start of every room, except under the `bloodprice` curse.

---

## 11. Saves and Multiplayer

### 11.1 One object per character

There is no separate world save. World progress lives on the character:

```js
{
  id, class, level,
  points: { spent: {...}, unspent: n },
  items: [...],
  frontier: 2,
  parked: { region, tree, cleared, difficulty },
  carry: { level, xp, skillRanks, skillPoints, loadout, items, weapons, boosts, … }
}
```

Opening a character in solo sets the world map to that character's frontier, restores its parked tree **and restores its build**. A character can never be in two worlds at once, because the character **is** the world.

**The build is saved with the frontier (18 Nov 2026).** `carry` is the Sim's carry block for the character (`CARRY_FIELDS` in `js/game.js`); `level`, `points` and `items` above are a readable summary of it. Until then nothing wrote them: the frontier was saved at every boss kill and the build lived only in the session, so a reload kept the map and threw away the character — a region-3 frontier with a level-1 body. The host's build is now written at the end of every region (win or wipe), when a region is left halfway, and on every return to the node map, and a later session entering a region starts from it. A guest's build is still session-only, because per-peer saves do not travel yet. `carry_gate` holds the save functions and `save_persist_test` holds the page: play, leave, reload, resume, reset.

**Reset character** (world map) starts the character over — frontier 1, no parked region, level 1, no build — and asks twice. It resets the map and the build together, never one without the other, because one without the other is exactly the state a player cannot recover from.

A separate small player-level store holds unlocked classes and nothing else.

### 11.2 The frontier rule

- The **host's active character sets the region** for everyone.
- A character advances its frontier **only by clearing the region that is its frontier**.
- Playing below it is a replay and grants nothing new.
- Playing above it — being carried — grants **levels and items but no world progress**.
- Frontier advances on **presence at the region boss kill**.

Hosting is not privileged; it only decides which region everyone is in. Two friends at the same frontier both advance by playing together.

**Carry, and say so.** There is **no entry check over the party**. A joiner admitted at a world map stop enters whatever region the party enters, whatever their own frontier — a frontier-1 friend walks into region 5 with you. `partyCanEnter` in `js/worldmap.js` states the rule in runnable form and is deliberately **not wired into the running game**: as a gate it deadlocks, because a party standing at region 2 that admits a frontier-1 joiner could then enter nothing.

**Frontier does not travel**, which is what makes the open door safe. On the boss kill a member's frontier advances **only if their frontier already equals or exceeds that region's index**. A carried member takes levels, xp and loot as normal and no frontier advance. You unlock a region by clearing it **at your own frontier**, never by being carried past it.

**Class unlocks follow the frontier, not the kill.** A carried member does not earn the region's native class either — being present at a boss you could not have reached alone is not the achievement the unlock is for. This is currently true by call site rather than by rule: `recordUnlock` reads the region index and the device-wide player store, and no frontier at all. It is flagged in `js/saves.js` and is the first thing to fix when per-peer saves travel.

### 11.3 Mid-region state parks

A character three maps into region 3 who joins a friend's region 3 plays the host's rolled tree for that session. Their own tree and cleared nodes are untouched.

The save format follows: a frontier integer and parked region state, nothing more. Nodes cleared in someone else's game never write back.

### 11.4 Levelling alternate characters

Finishing with one character leaves every other at level 1. Replaying regions is the intended path. **Replay difficulty is the lever** — and XP is not tied to difficulty, so the reward for raising it is that content stays playable, not that it goes faster.

The other path is being carried, which gives established players a standing reason to host.

### 11.5 Mismatched levels

**No clamping.** A high-level character may join a low-level world and power-level the party. The lobby shows each player's level against the region's expected level so a party sees the mismatch before committing.

### 11.6 Storage

localStorage or IndexedDB, with **export and import to a file**. **Clearing browser data destroys saves** — stated plainly in the UI, with an export prompt after each region clear.

Client-authored saves are trivially editable and that is accepted. The consequence: **this model cannot support leaderboards or public matchmaking**, and neither should be proposed without revisiting the architecture.

---

## 12. Netcode

### 12.1 State versus event

**If losing it breaks the game, it is state and rides the snapshot. If losing it is cosmetic, it is an event and may be dropped.**

This rule was derived from a live defect: an event sent while a peer's channel was not open was gone permanently — no buffer, no replay, no error. Snapshots survive this because they repeat at 15 Hz carrying whole state; one-shot events do not.

Examples: the region node map, cleared nodes, frontier, difficulty, loadout, boss phase, and arena geometry are **state**. A per-floor biome string is an **event** — losing it costs a flat floor, not a run.

**Send-on-change is not an acceptable optimisation for state.** A client that misses the single snapshot carrying a change is back where it started — this reintroduces the exact bug it appears to fix. Redundant transmission is the mechanism. Measured cost: 22.9 KB/s on the map screen, 4.9 KB/s in an arena.

### 12.2 Any screen holding co-op state needs a repeating channel

The lobby had none, so lobby state travelled as a one-shot broadcast with the same drop hazard. It now carries a **3 Hz heartbeat**. Screens that cannot carry state redundantly cannot hold state that matters.

### 12.3 Never swallow a failed send

A silent drop with a clean console cost seven runs to diagnose. Every skipped send logs peer id and event type, and the counter is asserted at suite teardown.

**Both directions must be instrumented.** "Zero drops" was true and useless for a full session because only `HostTransport` was instrumented while the failing path was `ClientTransport.send`.

Drops are classified: `ui` resends until acknowledged, so a drop there is a delay; `in` and `ping` are lossy by design; anything else fails. A `GAVE UP` line fails regardless — that is an action resent for its whole budget and never acknowledged.

---

## 13. Engineering Standing Rules

Each has caught a real defect on this project. They are design constraints on how the game is built, not preferences.

1. **Runtime-path tests, not definition tests.** The source project shipped 19 skill kinds wired to nothing, all passing existence checks.
2. **A harness that clears fights cannot launder a combat result.** `nuke()` killed every enemy every 240 ticks, so the suite stayed green against a party with **no offence at all**, for the entire overhaul. It is now `clearFieldForSetup(sim, p, reason)` — it demands a reason, stamps the sim, and a stamped sim may not carry a combat result. Every run prints how many fights the harness ended.
3. **An instrument no test reads is not an instrument.** A drop log written to a console the harness did not pipe caught nothing.
4. **Gates assert their own instrument before measuring.** Seven instances, including a 12-second offence test that declared a working engine broken, and a three-branch classifier that read 2-of-23 hits as regeneration.
5. **Assertions read the event log, never derived state.** HP has misled three times, in both directions.
6. **A count is not a set.** Regressions are reported by set diff, always.
7. **A suite that stops early is not a suite that passed.** A crash is not one failure — fixing it reveals what it was hiding.
8. **A suite that dirties the working tree is a failed suite.** Prefer making a reflex unavailable over detectable — `.gitignore` over a gate.
9. **Enumerated resets are the defect.** Pool reuse wipes every own field; anything forgotten reads `undefined` at the point of use rather than a plausible value from another entity.
10. **Determinism is a prerequisite for measurement.** Same seed → byte-identical run, with a negative control that fails if the sim ignores its seed.
11. **A failure name describes the cause, not the symptom that tripped first.** Five instances: "co-op is flaky" covering three defects, a "coilgun pair" read as PeerJS pairing, a compound `client ready`, one unplayable-run defect wearing three names, and a cogsmith check naming the wrong gap.
12. **A test's negative case must be unreachable by search-and-replace over the thing it tests.** A bulk rename rewrote a deliberate retired-id literal into a valid class, turning the test into a tautology — twice. `RETIRED_ID = ['bul','wark'].join('')` is ugly on purpose.
13. **A number impossible on its face is a free bug detector.** "78 of 52 elites" caught a miscount before anyone quoted it.
14. **Guards use `&&`, never `;`.** A guard that cannot fail the command is not a guard.
15. **Strip comments before pattern-checking code.**
16. **Vary test staging** — more than one seed, more than one position.
17. **All numbers in `TUNING` blocks.**
18. **Verified push** — confirm with `git ls-remote` before treating a branch as landed.
19. **Save tests round-trip through a real file.**
20. **A harness must arrive in the state a player would arrive in.** Level, slots and items are part of the FIXTURE, not incidental setup. Objective harnesses dropped a party in at level 1, and `spendSkillPoint` auto-slots only into an already-unlocked slot while `setLoadout` refuses mid-fight — so a party that learned ten skills fought entire objectives with **one**, however high it levelled during them. That hid a build-depth constraint behind an apparent HP constraint for three patches: at three slots, with nothing tuned, Nest Purge at 4p went from 1/3 to cleared and Elite Arena solo from zero kills to cleared.
21. **Everything the game SELLS a player must be read by something in the live path, and a gate must prove it by effect rather than by existence.** This is the stat-system form of the offence gate, and its absence was the same gap: a green suite once hid a party that could not deal damage, and a green suite then hid three stats that did nothing while being offered at every level-up. A search for the identifier is not evidence — `p.stats.ferocity` is read in four places, all of them dead code. `tools/stat_gate.mjs` stages each stat in the situation it would matter in and compares a large swing against an unbumped run from the same seed; a stat that moves no observable fails. Extend it to any other currency the game offers, and never let a probe that could not run report as a pass.
22. **A ratio reported over a chosen subset is not a finding.** Six trees measured deep-versus-wide at the endgame anchor came out 3 depth-dominant and 3 breadth-dominant. A four-tree table drawn from the same run — omitting the two breadth-dominant Necromancer trees — read as "3 of 4 depth-dominant" and sent a design conclusion the wrong way: it argued that §4.2's self-balancing claim was half broken and that every class might need its own breadth cost. Neither was true. Report the whole population or state the selection rule in the same sentence as the number; a subset chosen while building a table is a selection rule nobody declared.
23. **An entity that acts is an ACTOR, not a behaviour.** Give it the existing primitives and the owner's identity by reference; do not give it verbs of its own. A minion's attack is a compose step through the same `PRIMITIVES` table a player's skill uses, and its `idx`/`stats`/`hookAgg` *are* the owner's fields, so attribution never has to be forwarded because it never diverged. This is why summoning — the largest bespoke category in the source project, where every summon carried its own spawn, attack and death code — cost **one primitive and one trigger** here, with zero per-archetype handlers across twenty new skills. The same shape is waiting for the Monk's traps, the Assassin's killbox, the Hunter's second body and the Priest's judgment marks. See §8.5.

24. **An exclusion asserted on a table is not an exclusion until something measures the effect.** §4.1 has said "XP is never scaled by difficulty" since phase 2b and asserted it at load — by checking that no difficulty row *declares* an XP multiplier. That assertion was true and irrelevant for four phases, because gold and XP rode the same number: a difficulty's gold multiplier paid XP with it through a shared quantity the assertion never looked at. The exclusion was not written down wrongly; it was written down in a place that could not see the leak. The general form is worse than a dead constant, because a dead constant merely does nothing while a declared exclusion actively tells the reader a risk has been handled. **Any rule of the form "X never affects Y" needs a probe that moves X and reads Y**, and the probe belongs in the same patch as the rule. Three separate defects have now been found this way — Damage, §2.4's Elite modifiers, and the difficulty ladder — each after a check on the declaration had passed for months.

25. **A rider table that lists a rider is not a primitive that applies one.** `RIDER_TABLE` declared `cone: [...IMPACT_RIDERS]` and `line: [...IMPACT_RIDERS]` while neither primitive called `applyImpactRiders`, so Bone Nova's knockback 300, Wrecking Ball's knockback and stun, Stampede's knockback, and the Banshee's and Dread Howl's `weakenDamage` were authored, validated against the table, and silently dropped at the moment of impact — five skills across two classes. This is rule 24 in the content layer: the table said the capability existed, and nothing measured whether it arrived. It was found by an item gate measuring something else entirely (`knockbackBoost` had no live knockback to scale), which is the argument for gates that assert by effect even when the effect is somebody else's.

26. **A probe that stages the wrong precondition is measuring a different game, and it fails in the direction that looks like a finding.** The rider gate's first run reported twelve declared riders DROPPED. Two were real. The other ten were one room: a crowd of six full-HP dummies satisfies `PROXIMITY` and `NEAREST` and *defeats* `ISOLATED`, which is "fewer than count within radius"; it never dips under a `TARGET_THRESHOLD`; and a Dodge roll is deliberately not an `ON_DODGE` (§6.5), so hitting the player until the dice saved them armed nothing. Add an observer reading `burnDps` for a rider that applies plague and the count reaches ten. **Every one of those failures pointed at the game and was in the harness** — which is the dangerous direction, because a red gate reads as evidence. Stage per-trigger, name the mechanism rather than the flavour in every observer, and give any "it moved" observable a stripped-rider baseline: six bodies packed around a player separate by collision alone, and every knockback row passed on that drift before the baseline existed.

27. **A new stochastic mechanic gets its own RNG stream, or it silently reprices every measurement taken before it existed.** §4.2's deep-versus-wide sweep moved when the difficulty gold multiplier started drawing from the shared `rng` — not because build shapes changed, but because extra material drops consumed floats and every downstream roll shifted. The sweep had to be re-measured and the old number retired. Crit and the economy's penalty roll both arrived after that lesson and both got their own streams (`sim.critRng`, `sim.econRng`), which buys two things: a gate can compare exact numbers from one seed instead of averaging variance out of a variance mechanic, and adding the feature does not invalidate the balance table. The cost is one line at construction. **`econ_gate` asserts the isolation by effect** — twenty penalty rolls must leave the shared stream in the same place — because "it has its own stream" is a declaration, and rule 24 applies to this rule too.

28. **An anchor derived from the population it measures cannot detect a bad population.** The DPS gate compared every class against the median of every class, which is a tautology at scale: author twelve mediocre classes together and they become the median, and the one check that would catch a systematically weak batch reports "all within band". Worse, it had been measuring the wrong thing entirely — the harness was weapon-era and spent no skill points, so after weapons were removed every BUILT class read 0.0 while two classes with no tree read 3.2 and 16.2 off trait damage alone. The table was upside down for months and the median hid it, because the median was computed from the same broken numbers. **Anchor a band to a declared reference set, not to a live aggregate** — a constant list of things that have actually been balanced, which a new entry joins by an edit rather than by existing. And exclude the unbuilt: "has no tree yet" and "is badly tuned" are different findings (rule 11), and averaging them together produces neither.

29. **A generic READ is not a generic WRITE, and only one of them makes something content.** `engineScale()` reads `p.engines[name]` knowing no engine by name, and that read-side generality was mistaken for the whole story when phase 5 was scoped: the batch sort promised six "resource-shaped" classes that could be authored two per patch with no engine code. Checking before authoring found that nothing publishes into `p.engines` generically — all three live engines are hand-written in shared code — and that two of the six needed a write path the engine does not have at all, one of them a twelfth entry in a primitive set closed since phase 1. **The question that decides whether a feature is content is not "is there a generic reader" but "can content produce the value the reader wants".** Ask it of the write side, per feature, before estimating anything.

30. **A capability the old system enforced is not inherited by the new one, and the gate that "covers" it may be reading a fixture that still has it.** `game.js` has stated one rule since patch 9 — "every splash, nova and blast chews barricades as well as bodies" — and enforced it on every weapon path: melee arcs called `_sweepWalls`, blasts went through `_areaDamageEnemies`, a straight shot damaged the wall that absorbed it. Composed primitives inherited none of it. Weapons were then removed, so in the skill era `strike`, `cone` and `line` swept **through** a Nest Purge barricade without scratching it, and a melee class had no way to damage a wall at all — measured, a Samurai parked against a ring for six minutes took twenty-four barricades down to twenty-two, and every point of that came from splash it had not aimed. **The gate that should have caught it said the level was completable**, because `bolt` reaches walls through the projectile tick and `hazard` through the zone tick, and the fixture happened to be holding a class with one. It surfaced only when registering the Wizard's trees moved which class `SELECTABLE[0]` returns — which is rule 28 a third time, now about a claim on a LEVEL decided by a positional class. Two habits follow. **When a subsystem is retired, enumerate what it was the only enforcer of** — grep the rule, not the identifier, and check each new path states it. And **a claim about a level is only as strong as the worst class that has to finish it**: `sim_test`'s solo objective fixture is now a named class chosen for being the hardest, and a separate check proves every built class can break a barricade in the situation the level presents (staged fight, ~14–74 s across the five).

31. **A composed skill aims itself, so anything that used to depend on the player's aim needs re-ruling, not re-plumbing.** The fix above was not simply "call `_sweepWalls` from the primitives". A weapon arc tested facing against a wall because `p.aimA` was the player's own aim; a composed skill's direction comes from `facing()`, which follows the skill's selector to an *enemy* (§15 defect #13, changed deliberately). Restoring the arc test verbatim would therefore have restored the *mechanism* while leaving the *capability* removed — a melee player could no longer choose to hit a wall, and the measurement said so: with facing respected, the Samurai went 24 → 22 barricades; with the ruling below, 24 → 11 and the level clears. **Ruled: a barricade within reach is struck regardless of which way the swing aimed.** A barricade does not dodge and fills the space it occupies, so range still matters and facing does not. **When authority over an input moves from the player to the system, every rule that read that input is now a design question.**

32. **A live write path is not YOUR write path. Check the guard, not the function.** The phase-5 audit filed the Bard as content-shaped on the finding "`p.stance` exists, initialised to 0, with `stanceCd` and `tohSwapStance` live" — every clause true, and the conclusion wrong. `tohSwapStance`'s first line is `if (!has(p, 'three_stances')) return false`, and `three_stances` is the **Samurai's** trait; measured, a Bard calling it gets `false` four times out of four while a Samurai moves 0 → 1. The field exists for everyone because initialisation is generic; the *write* is one class's. This is rule 29 sharpened: it is not enough to ask whether a generic reader exists, or even whether a writer exists — **ask whether the writer accepts this caller**, and prove it by calling it as this class. Worse, the read side was also unshareable: `p.stance`'s three values are read by Samurai-specific code, so a Bard that *could* write it would have inherited the precision-stance crit. **A shared field with a per-class guard is a private field wearing a public name**, and the audit that only greps for the name will file it wrong every time.

33. **An engine that is one word in a table cannot be audited, and auditing it anyway invents one.** The Mage's engine is listed as "Crystallize" and that word appears exactly twice in the project — the table row, and the audit line derived from it. No mechanic in the GDD, none in the compendium, and no field matching `/cryst/i` anywhere in a Mage's player object or in the sim. Asked "does it have a write path", the first audit found the nearest live counter — the `singularity` trait's per-fire tally — and proposed it, which would have given the Mage the **Bard's** engine (casts made) under a different label, breaking §8.3's one structural test that no two engines share a shape. Every other row in that table carries a clause saying what the engine *does*; the ones that do not are not scoped, they are named. **Before estimating a feature, check that the feature has a definition, and treat a bare name as an open design question rather than as a specification with the details omitted.**

34. **A trait that grants a damage stat is already an engine, and a tree that scales off the same resource bills it twice.** The Bard's Rhythm grants +3% Damage per stack (doubled solo), and Damage multiplies all composed damage — so a Cadence tree that also read `scaleWith: 'rhythm'` charged one resource on two lines and measured **137.5 DPS against a 29.5 anchor, +366%**. This is the compounding argument that disqualified Damage from driving crit (§9.5), arriving from the other direction: there the worry was one stat buying two kinds of damage, here it was one resource paying out through two systems. **Before authoring a tree against an engine, check what the class's TRAIT already converts that engine into.** The trait layer and the skill layer are different files, different eras, and nothing joins them but a measurement.

35. **A cast rate is a damage number.** The same tree's real fault was not its damage values, it was pricing AoE and multi-target nodes at 2–4× the cast rate of comparable nodes elsewhere while giving them comparable damage. "This class has the shortest cooldowns" is a legitimate identity and it belongs on the *single-target metronome* nodes that justify it; applied across a tree it silently multiplies everything. Tune a new tree against a NAMED existing tree node-for-node by shape — cone against cone, multi-bolt against multi-bolt — rather than against a feeling about the class, because a cooldown is the one number whose effect on output is invisible in the table it lives in.

36. **An engine the fixture cannot fill must be STAGED, or the class is measured in a state it never plays in.** The DPS gate fills most engines for free — footing because it pins the player still, rhythm and shift because it casts, marks because it marks — and `crystal` not at all, because its fixture's dummies deal no damage *on purpose*: the gate measures output, not survival. So the one engine filled by the enemy was the one engine the gate could never see, and the Mage would have been scored forever at an empty pool. The cost was concrete: at the numbers its trees were first authored with, the Mage read **+18% in band at an empty pool and +53% out of band with the pool full** — passing its own gate while being out of band in every fight it had ever been in. This is rule 28's family (a fixture deciding a claim it was never meant to decide) and rule 20's (arrive in the state a player arrives in) meeting on one line. Stage it, and **name the staging rather than inferring it** — a list of "engines this harness cannot fill" is reviewable, and a silent zero is exactly what `engine_gate` exists to prevent.

37. **A saturated instrument reads identical for a working mechanism and a broken one.** The probe asserting Defense's anti-synergy with crystallize first ran for six seconds and reported **10.0 crystal bare and 10.0 at 40 Defense** — no difference, because both had pinned `crystalCap` long before the window closed. The engine was working perfectly; the measurement had run off the end of its own scale. Sized to twelve blows, comfortably under the cap, the same probe reads **5.8 against 1.4, a 75% cut**. Any probe measuring a RATIO has to stay inside the region where the quantity can still move, and a capped resource makes that region finite — so check the cap before choosing the window, not after reading a null result.

38. **Retiring a subsystem orphans every hook it was the sole caller of, and the hooks do not announce it.** `tohOnFire` was found and reconnected when weapons were removed; its two siblings — `tohHitDamage` and `tohOnHit` — were not, and stayed dead for the whole skill era, taking four traits with them across three classes including one shipped as BUILT (§15, D-28). Each was a live function, exported, imported, and referenced in `game.js`; a grep for any of their names finds them and finds them "used". **What makes a hook orphaned is not the absence of a reference but the absence of a CALLER THAT STILL RUNS**, and that is invisible to every check the project had. Two habits follow. When a subsystem is removed, enumerate the functions it was the sole caller of and re-home each one deliberately — the same discipline rule 30 asks for capabilities. And prefer gates that assert a trait's EFFECT over gates that assert its existence, because the only reason this was ever found is that a write path was gated before the content that would have quietly absorbed the loss.

    **The audit that followed found two more, and a gate now stands where the audit was.** All fourteen roster traits were walked: which hook handles each, who calls that hook, whether any caller still runs, and — the question the static answers cannot reach — whether the trait's own observable moves in a real fight. Two were dead, both through `sim.summons` rather than through a function (§15, D-29). `tools/trait_gate.mjs` is the standing version of that walk, and it is the shape every future subsystem removal should be checked against.

39. **The control for "does this feature do anything" should be the feature's own switch, not a hand-built neutral fixture.** Every branch in `traits-toh.js` is guarded by `t.key === '<name>'`, so `trait_gate` runs each probe twice on the same seed, the same room and the same tree, swapping only the trait key for a sentinel. That is a starve with no teardown, no per-trait neutral variant to maintain, and no risk of the control differing in some second way — the failure mode that made the first knockback probe pass on collision drift. Look for the guard the code already branches on; it is usually a better control than anything a gate can construct.

40. **A gate's first red is a claim about the FIXTURE until proven otherwise, and the message should say so.** `trait_gate`'s first run reported five traits dead. **All five were staging.** The voodoo mirror banked nothing because a symmetric ring made every selector pick the same dummy the doll was pinned to — measured, 10 hits out of 10 landed on the doll, and `voodooMirror` skips the bound target by design. Bone dust read zero because a greedy deepest-first spender put all sixty points into the Necromancer's own trees and never reached the lent one that carries the summons. The Hunter's pack read alive-when-dead because the observable added a beast count the staging provided either way. Each looked exactly like a finding. **Write the failure message to name both hypotheses and their order** — "either its hook has no caller that still runs, or this probe stages the wrong situation; check the caller before the trait" — because a red gate reads as evidence, and the harness is the more likely author of it. §13 rule 26 is the same lesson; this is the instruction that follows from it.

41. **A mechanic that is a PAIR cannot be gated one half at a time, and a gate that stages one skill alone will say the second half is dead.** The Sundian's `drench` puts a counter on an enemy and `sluice` cashes it; each is useless without the other, and the rider gate reported `sluice` DROPPED twice — once on the synthetic path, which adds one rider at a time, and once on the declared path, whose whole idiom is a skill staged ALONE so that a landing rider is attributable. Both reds were the fixture. The fix is not to relax the isolation, which is what makes the gate trustworthy, but to **stage the precondition rather than a second actor**: companion riders are named per-rider for the synthetic host, and for real content the counter is written directly onto the targets. The measured skill stays the only thing in the room that could have produced the observable. Ask of any new rider whether it READS state something else writes; if it does, its probe needs that state staged, not inferred.

42. **When a primitive is proposed, test the cheap option by asking what the existing thing IS, not what it looks like.** The Assassin's killbox looked like a `hazard` with a dormant flag — same circle, same placement, same owner. It is not, and the way to see that is to read what a zone actually does rather than what it is shaped like: `addZone` makes a clock, and the zone tick advances it, accumulates against a cadence, damages on that cadence, applies riders and expires. A trap has no cadence, deals nothing while placed, and ends by being *consumed*. Carrying it on `hazard` would have meant a flag, a branch skipping every behaviour the tick has, an ignored payload and a consumption path — an object sharing its geometry with a zone and none of its verbs. **Shape is not identity.** Two things that occupy the same circle can still be two things, and the test that separates them is the list of behaviours, written out. Where that comparison lands also tells you where the code goes: `engine_gate` now asserts both halves of the answer — inert while placed, consumed by a cast — so the ruling is measured rather than remembered.

43. **A number inherited from a system that no longer owns it is not a default — it is an accident.** The Hunter's free beast was spawned as `guard_drone` because that gave it a body cheaply, and it silently kept the drone's damage and cadence: 6 on a 0.55-second cycle, the fastest bite in the game, written for a shop item somebody buys once and never for a unit the class is *given*, four times, for free. Measured, that one body was 55% of the anchor class's entire output and the trees were being asked to pay for it. Nothing was broken; every function did what it said. **The tell is ownership, not correctness** — when a class reaches into an archived catalogue for a body, ask which of the borrowed fields anyone chose *for this class*, and give the ones nobody chose an author before tuning anything that stands on them. This is the same family as D-28 and D-29 with the arrow reversed: those were callers that stopped existing, this is a number that never had one.

44. **A facade that forwards state is an allowlist, and every shared path that writes a COUNTER has to be on it.** The minion actor forwards `hp`, `damageDealt`, `shield` and `ward` to its owner, and that list was assembled from the fields a swing was known to touch. `skillDamage` also rolls a crit and can kill, and both of those write counters back onto whatever object dealt the blow — `kills`, `critCounter`, `firstHitUsed`, `frenzy`. None were forwarded, so `killer.kills++` was `NaN` written to an object discarded at the end of the swing: every kill a summon made went uncredited, `critEveryN` never advanced behind a pet, and `firstHitCrit` re-armed on every swing. **All of it silent, for as long as the facade has existed.** The one field that was an *array* threw on `.length`, and that is the only reason the family was found. A missing scalar on a forwarding facade reads as a plausible zero; prefer a shape where absence is loud, and when that is not available, re-derive the allowlist from the callers rather than from the fields you remember.

45. **Generalise a per-class hardcode when the SECOND one arrives, if the plan already names the third.** `tickFooting` sat in shared code behind a hardcoded tree-id guard and a hardcoded content import for three phases, correctly flagged and correctly left alone — one instance is not a pattern. The Monk made it two, and the argument for a registry was not "two is enough" but that §8.3's own sort already named four. Generalising ahead of a *known* end state is not speculation; generalising ahead of a guessed one is. The test is whether you can point at the later instances in a document rather than imagine them. **And take the whole dependency, not the part you came for**: migrating the tick and leaving `engineStatBonus` reading the same content file would have moved the smell rather than removed it, and would have read as done.

46. **A registry you cannot assert is a list.** The value of turning four hardcoded calls into a table is not that the call site got shorter — it is that a table has rows to check. `engine_gate` now asserts that every registration names a live tree and a live engine key, that no two rows claim the same key, and that a class *without* the tree does not accrue the key. That last one is the assertion that matters, because it is the only one that distinguishes a registry the sim iterates from a registry nothing reads: without it, a guard that had quietly stopped applying would leave every class running every accumulator and every gate still green. When you replace a hardcode with a table, write the assertion that would fail if the table were decorative.

47. **A mechanic specified before its system exists is a hypothesis, and the first thing to do with it is measure whether the system can express it.** Cascade was written as "an ordered 3-skill sequence" against a game that was still a shooter, and it survived four phases of design review unchallenged because it *reads* fine. Auto-triggered combat cannot express it: measured, a deliberate A>B>C appears in 2% of windows when the three skills differ and 100% when they are made identical, and the 100% is `for (let i = 0; i < slots; i++)` walking the loadout array. **Both ends are useless and there is nothing between them.** The tell is that the spec names a player ACTION — "cast these in order" — in a game where the player casts nothing; whenever an older spec's verb belongs to the player, check who actually performs it now. And when the answer is "nobody", redesign around what the system *can* express rather than bolting on a way to fake the old verb: the replacement here (variety rather than order) kept every other clause of the spec intact, and the class got a better engine than the one it was promised.

48. **When a system changes underneath a conditional bonus, the CONDITION is what to re-read, not the number.** Blood Dance grants +120% Damage for keeping up a stream of connecting hits — a real risk when a player swung a weapon a couple of times a second, and automatic once eight skills fire on their own triggers into a crowd. Measured: live Damage 130 against a base of 10, reached in about two seconds and never dropping. Nothing about the trait changed and nothing is broken; its condition simply stopped being a condition, and it is now a flat ×2.3 that a class must be authored against. This is rule 43's family with the arrow moved: that rule is about a number nobody chose for this context, this one is about a *gate* nobody re-checked for it. **A conditional whose condition is always true is a constant**, and the migration that made it always true is exactly the moment nobody looks.

49. **A fixture's precondition can expire, and the failure looks like a crash rather than a red.** `sim_test` asserted that starting a run as an unselectable class is refused, and found its subject with `CHARACTERS.find(c => !isSelectable(c.id))`. That worked for eleven classes and threw `Cannot read properties of undefined` the moment the fourteenth shipped, because there is no longer an unselectable class to point at. Nothing about the game was wrong — the check had outlived its own subject. **Delete is the wrong reflex and so is a guard clause that quietly skips**: the fix asserts the invariant that now holds ("every roster class is playable") *and* re-arms the original assertion automatically if a fifteenth class ever ships without trees. A test that silently does nothing is worse than one that crashes, because the crash is what told us.

50. **When you generalise a hook for one caller, the second caller is the proof — and it should arrive before you believe the generalisation.** The registry's `stats` hook was built in the Monk patch with exactly one user (Footing) and a hardcoded `{grit, vitality}` return. Crystal Forms was its second, needed Elemental Damage, Damage and Recovery, and turned the return into a pass-through in three lines — which is what the hook should always have been, and what one caller could never have shown. The generalisation was still right to make early (rule 45), but "generalised" and "general" are different claims: **until a second caller with different needs has used it, a hook is a refactor of one thing, and its shape is a guess.** Where the second caller is already on the plan, expect to widen it once and budget for that rather than treating it as rework.

51. **A harness that provisions its own fixture cannot see a provisioning bug, and OVER-provisioning is the dangerous direction.** Rule 17 warns about fixtures too poor to reach the thing they measure; that failure is loud, because the check goes red. The inverse is silent by construction. `offence_test` called `fight(id, {arm: true})` and spent the opening skill point itself, so it proved every tree can arm a level-1 character — a true and useful statement — while the game shipped with no way for a player to spend that point at all. Eleven of fourteen classes dealt zero damage on map 1 and **every gate in the suite was green**, because each one built the character it wanted to measure. **For any resource a player must acquire, one check must acquire it the way the player does — including doing nothing.** The `arm` flag already existed and had never been called with `false`; the missing test was one line away for the whole of phase 5.

52. **Assert the mechanism separately from the safety net, or the net becomes the mechanism.** Closing D-31 added both an offer and an anti-softlock floor. The floor alone makes "a new character can deal damage" pass, which would have left the gate proving the net works and saying nothing about whether the panel exists — so a later refactor could delete the offer entirely and stay green. The gate now asserts the offer is PRESENTED (every class holds N tier-1 picks, one unspent point, zero learned ranks) *and* that the provisioning arms them. Two assertions because they are two claims, and the one that would rot silently is the one about the mechanism.

53. **A fixture that was accidentally clean stops being clean the moment a defect is fixed, and it will look like the FIX broke it.** D-31 granted every character its §5.6 opening ability. Two green checks went red immediately, and neither was about the opening ability: `trait_gate`'s Blacksmith probe read 39.0 with the trait on against 40.0 with it off, and the D-24 elite-node gate's gold axis slid 1.05 → 1.01 and tripped a band it had only ever passed by a hair. Both fixtures said, in their own comments, that they measured something else — *"enemies touching the Blacksmith take contact damage"*, *"measuring the ROOM, not the player"* — and both had been true only because a level-1 character could not attack. One had a skill firing into its three bodies; the other had a player killing the spawns it was sampling. **A precondition nobody wrote down is a precondition nobody maintains.** When a fix changes what a character can do, re-read every fixture whose observable that character could now reach, and make the isolation explicit — an emptied loadout is one line and it is the difference between measuring a thing and measuring near it.

54. **A panel is not delivered until you have watched a browser open it.** The skill screen's sim side was asserted from six angles and every one passed; the first time a real page was driven, the §5.6 card from the previous patch turned out never to appear at all in solo — the sim holding a live offer and the screen showing nothing. The cause was structural rather than a typo: **the host never applies its own state block.** Clients derive open panels from `st.pend`, the host drains only events, and an event pushed during construction has no listener yet. No sim-level test can see that, because the gap is between the sim and the DOM and both halves are individually correct. **For anything a player must SEE, one check has to render it in a browser** — and when a host and a client take different paths to the same panel, assert the path that is not the one you built first.

55. **"The element exists" and "the player can see it" are different assertions, and the first one passes during the defect.** Reproduced at the broken commit, the §5.6 panel read `{panel: "HIDDEN", cards: 2}` — the picks had been rendered into a hidden container. Every natural way to write that check is green: counting cards, querying them, reading their text. Only `offsetParent !== null` distinguishes built from shown. **When a check is about something a player must SEE, assert visibility explicitly**, because the DOM being right is exactly the state a broken panel is in — the failure is in whether anything revealed it, and nothing about the markup records that.

56. **A safety net will answer the question you meant to ask about the mechanism, and the check will not tell you which one replied.** The gate said all fourteen classes deal damage as the game provisions them. That was true at the commit where no player was ever offered an opening ability — because the anti-softlock floor granted one on arena entry. The assertion could not distinguish "the offer works" from "the offer is dead and the net caught it", and it reported the outcome both produce. §13 rule 52 says to assert the mechanism separately from the net, and that was done for the OFFER; what was missed is that the *outcome* check silently depends on whichever of the two fires. **Where a net exists, one check must run with the net's effect visible in the result** — name which path produced the outcome, or the net will keep answering for a mechanism that has stopped working.

57. **Visible is not reachable, and the check that proves one says nothing about the other.** Rule 55 came from a panel whose cards were built inside a hidden container, and the fix was to assert `offsetParent`. The very next defect in the same panel passed that check: the card was visible, its `pointer-events` were `auto`, and the map screen was painted over it because `.overlay` declares no z-index. `elementFromPoint` at the element's own centre returned `screen-map`. **`.click()` cannot see this class of bug at all** — it dispatches at the node and skips hit-testing, which is exactly the step that was broken. For anything a player must press, the assertion is *"the topmost element at its centre is the element"*; for anything they must merely see, `offsetParent` is enough. Two questions, two checks, and a suite that asks only the easier one will keep passing through the harder one's failures.

58. **The moment you make one instance of a thing special, every fixture that grabbed an arbitrary instance is holding the special one — because "arbitrary" and "first" are the same line of code.** Region 1's onboarding ramp changed exactly one room: floor 1, column 0. Six independent fixtures went red in a single patch — `offence_test` named six working classes as dealing zero damage, `difficulty_gate` reported the HP ladder inverted and non-monotonic, and `sim_test` lost Nest Purge, Bounty Hunt at 4p, the Druid's revive path and the D-24 elite comparison. Not one of them was about density. All of them reached for a room with `nodes.find(x => !['shop','treasure','siege'].includes(x.kind))`, which had been a perfectly good way to say "somewhere to stand" for as long as every combat node was the same room with different furniture. **A fixture that does not say which room it wants has silently chosen the first one, and the first one is where designers put the exceptions** — tutorials, entry rooms, safe zones. The generator had already encoded that: `dungeon.js` swaps objectives off column 0 because "the objective levels assume a node or two of build-up behind you", so those fixtures had been measuring a room the game refuses to build long before it started failing. Export the predicate that defines the exception, make the fixtures that want a *typical* room select against it and **assert the selection**, and pin the room's template and profile wherever a measured budget is the assertion — a leash timed in `pillared_field` is not a leash in `long_hall`.

59. **When a calculation moves, every reader upstream of its new home keeps returning the input and calls it the output.** §2.4 asks an elite node to pay ×1.35, and the D-24 gate measured that by averaging `e.mats` across everything that spawned. It had been correct once. Then the difficulty gate caught gold rounding to identity at spawn — `Math.round(1 × 0.9)` is 1 — and the payout multiplier moved to the drop path, where a fractional accumulator carries it exactly. Nothing moved the gate with it, so for three patches it read the value the multiplier is applied *to* and reported ratios of the raw spawn table: 1.05 against a table saying 1.35, close enough to pass, and rule 53 had already noticed it "passing by a hair" without asking why it was so near the edge. **A check that passes for a reason unrelated to its claim is not a weak check, it is a different check wearing the name** — and the tell is a number that is directionally right and never quite lands. When a fix relocates a computation, grep for everything that reads either side of it; the readers that now sit on the wrong side will not fail, they will drift.

60. **A convention followed everywhere is invisible, and consistency is not evidence.** Three defects in three consecutive patches had the same shape and none of them was found by a check: `p.movingT` was read by the MOVEMENT trigger and written by nothing (D-36); duplicate skill ids silently shadowed real skills through `Object.fromEntries` (D-37); and **59 skills declared `select: 'nearest'` while the six primitives they use never consult a selector at all** (D-38). Each survived for the same reason — every instance looked exactly like every other instance. Nothing was anomalous, so nothing drew the eye, and code review reads *differences*.

The scale is the lesson. One skill with a pointless field is a typo; **59 is a convention**, and a convention is precisely what nobody re-examines. It also made the rule uncheckable in the strongest possible way: with every skill naming a real selector there was no data left for an assertion to distinguish the honest cases from the meaningless ones. The uniformity *was* the camouflage.

Two handling rules come out of it. **Give the vocabulary a way to say "nothing"** — `self` is the honest answer for a skill that picks no target, and adding it is what let one assertion fire in both directions (must-be-`self`, and must-not-be). A field that can only hold meaningful values cannot express its own absence, and the absence is what you need to check.

And **derive the discriminator from the code that actually reads it, then guard the derivation.** `PRIMITIVE_SELECTS` reads `skill.select` out of each primitive's own source rather than restating a list, so it cannot drift from the behaviour it classifies (§13 rule 12) — and because that trick depends on `Function.prototype.toString` returning real source, an assertion fails loudly if the split ever comes out all-or-nothing. A derived fact with no guard is one toolchain change away from silently classifying everything the same way, which is the same failure one level up.

**The audit that finds this class of defect is a census, not a review**: for every declared thing, count the content using it and the code reading it. Zero on either side is the signal. It found `ON_KILL` (declared, wired, no content — safe to build on), `pierce` (no content *by design*, §5.9), and the 59. Run it before authoring, not after.

61. **A fixture that infers a declaration's meaning from its shape breaks the moment the field gains a value — and that is rule 60 one level up.** `sk.form` meant "enter this form" for every value that had ever existed, so `skill_sweep` and `rider_gate` both staged one whenever the field was present. When `form: 'none'` arrived meaning *the opposite* — fires only while NO form holds — both fixtures dutifully entered a form and three working skills read as dead triggers while two riders read as never landing. Neither fixture was wrong about anything it had seen; they had generalised from a set of examples that happened to be unanimous, which is exactly rule 60's camouflage applied to test code instead of content.

It is the second time in three patches: `select` gained `self` and 59 skills had to be converted, `form` gained `none` and two fixtures had to be taught. **The engine change is never the whole change.** When a field gains a value, grep every reader — including the harnesses — and ask each one whether it is *reading* the declaration or *assuming* it. A fixture that stages a precondition has to answer what the skill declared, not what skills have historically declared, and the tell is a staging block written as `if (sk.field)` rather than `if (sk.field === X)`.

The cheap defence is to make the new value's first content arrive *with* a gate that exercises both readings — `engine_gate` asserts `form: 'none'` fires out of form and is silent in one, through the real trigger loop. A gate that only proves the new value works will pass while every fixture around it quietly mis-stages.

62. **An alarm that fires a thousand times a run has been switched off by volume, not by anyone's decision.** The §5.6 anti-softlock floor is deliberately loud: if it fires in a real run, a player was offered an opening ability and never reached the card, which is a defect. Across one pass of the suites it emitted **1005 `[DEFECT] opening-floor` lines — 507 from `sim_test` alone — and not one of them was about the game.** Every harness constructed characters and marched them into arenas without ever making the pick, so the floor rescued each of them exactly as designed and the channel filled with fixture bugs. A real one arriving in that stream would have scrolled past unread, which is rule 53's "noticed and not asked why" with the noticing removed as well.

The fix is never to quieten the alarm. Rule 17's principle generalises: **a fixture arriving unprovisioned has the fixture's bug**, and the harness answers the card the way a player does. The trap on the way there is worth recording, because the first attempt fell into it — answering unconditionally at construction silenced all 1005 lines *and* auto-slotted the opening pick into slot 0 before any fixture ran, which at level 1 is the only slot. `sim_test`'s necromancer summon check dropped from 2 minions to 1, the druid pack from 10 deaths to 7, the token check from 3 claims to 1: eight gates still green, all measuring less than they were written to measure. **A change made to remove noise must not move what a gate reads**, and the proof obligation is a full-output diff, not a pass count — the version that shipped is byte-identical across `sim_test`'s 390 checks apart from one wall-clock timing figure.

`tools/fixture_sim.mjs` is one subclass rather than a converted call site per harness, for the reason rule 60 gives: a factory only covers the sites somebody remembered, and the next `new Sim(` written in a harness would silently go back to arriving empty-handed.

63. **A number that can be copied becomes a convention nobody re-examines — so publish the inputs and derive the number.** Nine third trees each carried `scalePer: 0.05`, copied from the one before it. The figure is a per-point multiplier and only means anything against its engine's ceiling; the ceilings run 1 to 45, so one number was **+5% on `form` and +225% on `chi`**. The fourteen older trees had it right — read against their ceilings they agree on +24% to +60% per engine — but *that* convention was arithmetic, and arithmetic does not survive copy-paste. What travelled between files was the only part of it that was engine-specific.

Detecting this is not enough, because an audit only runs when somebody suspects something. **The fix is to delete the field.** `js/enginescale.js` publishes each engine's `max` and its intended `contribution`; content names the engine and, optionally, a dimensionless `scaleWeight` defaulting to 1. Copying `1` between engines is *correct*. There is no per-point number left to get wrong, `scalePer` is rejected at load, and the old passive field `<engine>DamageBonus` — same units, same defect — is rejected too rather than reinterpreted, because a stale value under a name that still reads is worse than one that errors.

The general form: **when a declaration's correct value depends on something the author has to look up, the author will eventually not look it up.** Move the lookup into the code and leave the author a number whose default is right. The tell that a field is in this category is that two sites with the same value mean different things.

Two corollaries this migration produced. **Prove a mechanical migration preserves calibration by re-deriving every site, not by counting them** — 126 sites moved and the worst effective drift across all 181 was 1.0%, which is a claim a diff can support and a pass count cannot. And **a load assertion written against the new units catches the old content by construction**: the codemod faithfully preserved the Monk's broken calibration as `scaleWeight: 4.17`, and the gate refused it on the first load. The migration did not need to know which content was wrong.

64. **A known defect's fix does not generalise on its own — the next thing built on the same route walks into it again.** D-32 was a live §5.6 offer whose panel never rendered in solo: the host derives nothing from the state block it builds, so panels driven off `st.pend` work for clients and are invisible to the host. It was found, fixed, and written up in a fourteen-line comment. §5.5's map-end spend step then shipped in the `st.pend` block alone — **three paragraphs below that comment, in the same function** — and was invisible in solo for exactly the same reason.

The comment was not ignored; it was read as a description of a closed defect rather than as a constraint on every panel that follows. **A postmortem explains what went wrong once. Only a check refuses it twice.** The browser suite caught this inside one run and named the state precisely — `offer: 5, skillsOpen: 0` — which is the whole argument for rule 54 restated from the other end: the sim assertions were green the entire time, and they were green about a different claim.

The practical form: when a fix hardens ONE consumer of a shared route, ask what else takes that route, and write the check at the route rather than at the consumer. Here that means every entry in `pend` needs a host-side presence read, and the browser test asserts panels *render*, not that offers *exist*.

65. **Rule 29 from the content side: a `scaleWith` declaration is a read, and nothing makes it a write — but "can this be supplied" is a question about the CLASS, and asking it of a tree gives the wrong answer ten times out of fourteen.** Two trees looked like they scaled on engines nothing fed. Checked per tree with the loadout pinned — which is what measuring output requires — **ten of the thirty-seven came back starved**, and most were reading an engine a *sibling* tree supplies: `asn_shadow` reads `killbox` because the Assassin's traps live in Killbox, `priest_grace` reads `marks` because the marks live in Judgment. Points spread freely across a character's three trees (§8.1), so cross-tree supply is the design. **One fixture cannot answer both questions**: pinning is correct for "what is this tree worth" and actively wrong for "can this ever be non-zero".

Asked of the class — every tree spent, every slot window swept — all fourteen supply everything they read. Getting there cost two more false defects, both the fixture's: the Necromancer "could not produce `pack`" because seven slots against twenty-eight actives never slotted the summon, and the Hunter "could not produce `spread`" because `spread` is the distance to its beast and a fixture that pins the player has the beast standing on them. **A fixture that cannot stage a condition reports its own limitation as the content's defect** (rule 17 again), and the tell both times was a class failing at the one thing it is famously for.

What survived is narrower and worth naming on its own. `samurai_agility` read `footing` while every trigger it owned was `MOVEMENT`, and movement drops Footing to zero in one step. The Samurai supplies footing 10 easily, so the class-level check passes — **the engine is full right up until the instant these skills can fire, and firing them is what empties it.** A tree whose trigger destroys its own scaling term. The comment above the declaration asserted the opposite ("the point of the tree is that you keep the stance"), which is the misstated-comment pattern for the fourth time. It now scales on `armor`, which a moving Samurai keeps.

**No automated check catches that last one**, and pretending otherwise would be worse than the gap: distinguishing "my sibling supplies this" from "my own triggers destroy this" is not decidable from the data. So `tree_dps` prints each tree's engine peak *as its own play leaves it*, unconditionally, next to the DPS. A zero there beside a healthy class-level supply is the signature, and it is left for a human to read.

66. **A measurement can be sound in every part and still be unsound as a whole, and the tell is that it only ever errs in one direction.** The per-tree DPS gate read eight trees out of band, `wd_swarm` at **+5012%** — and the number was the fixture. Two assumptions were each individually right. Immortal dummies stop a tree that clears the room in ten seconds from measuring its kill speed instead of its output. Holding a trigger's condition true every tick stops an `ON_KILL` skill from reading as a dead trigger. Together they describe a fight no room produces: a body that never dies, accumulating `plagueDps += amt/dur` without limit while `plagueT` is merely refreshed, struck by a skill that believes the player killed something sixty times a second. `wd_swarm` measured **52 unstaged, 1251 with `kill` held, 1587 with both, and 12 when the enemies actually die.**

The tell was there before the bisect: every out-of-band tree was hot and none was cold, and every one of them was event- or threshold-triggered. **A gate whose failures all point the same way is describing itself, not its subject** — an unbiased instrument mismeasures in both directions.

The fix is not a better fixture; it is a second one that fails differently. `--mortal` respawns the dummies, which removes the unbounded accumulation and introduces its own distortion in exchange — damage past an enemy's last hit point is not counted, so it compresses the roster toward kill rate. **Neither reading is a tuning target alone. A tree out of band under both is genuinely hot; a tree out of band under one is telling you about the instrument.** Under the second reading all thirty-seven trees are in band, and the tuning pass the eight red rows seemed to demand had nothing under it.

The discipline this generalises: before tuning content to a gate, move one of the gate's assumptions and see whether the finding survives. That is cheaper than the retune and it is the only thing that distinguishes a defect from a fixture. It also caught a smaller instance in the same pass — the fixture staged `ON_STATUS` by calling `applyPlague` with a magnitude, and `applyPlague` credits its damage to the caster, so **29% of the Necromancer's class median was damage the harness dealt on the player's behalf**. The yardstick was inside the thing being measured.

67. **A rider whose observable its own step consumes reads as a rider that never landed.** `rider_gate` watches `drench` as standing stacks on an enemy. `sun_undertow`'s Riptide branch declares `drench` and `sluice` on the same step — deliberately, because the branch exists to fit the soak/hold/cash loop inside one cast for chaff that will not survive three beats — and `applyImpactRiders` runs drench first, then sluice, which clears what drench just applied. Peak 0, and three working skills reported as doing less than they say.

The rider lands; its evidence is somewhere else. Measured: 204 damage with the sluice stripped against 215 as authored, and the target's stacks 12 against 0. So the honest observation is the one `sluice` itself already uses — strip the rider and compare damage — rather than reading a counter that was never going to survive the same tick.

This is rule 61 in a third costume. The observer generalised from every previous instance of `drench`, all of which stood alone, and **the field did not gain a value this time — it gained a COMBINATION.** A fixture can be correct about each declaration in isolation and wrong about them together, and that is a larger surface than new values: `n` riders admit `n²` pairs, and nothing enumerates them. The defence that worked here is the one rule 61 already names — the new content arrived with a gate run, and the gate failed loudly rather than quietly measuring the wrong thing.

**It recurred in the very next patch, which is the argument for the entry.** `hun_quarry` is the first `from: 'pet'` skill in the game to carry a rider. `rider_gate` had never lent the Hunter a beast, because it had never needed to — `skill_sweep` has staged the pet since the write path shipped, and this file's cases had all been Hunter-less. With no beast, `triggerOrigin` returns null, the skill never fires, and the gate reported the RIDER as dropped: a sentence about the wrong thing entirely. Neither `from` nor `multiPulse` was new; only their meeting was. **Two independent axes, each fully covered, and the untested cell is their intersection** — which is why per-declaration checking cannot close this and why every new tree gets the full gate run rather than the gates its own fields suggest.

68. **Avoiding a named defect is not the same as not having it, and the second-cheapest engine is where it hides.** `druid_restoration`'s Bramblehide branch exists for the moment the pack is gone, so reading `pack` would have made it weakest exactly where it is needed — `samurai_agility`'s defect restated, and the file's own comment says so in those words. The draft avoided `pack` and then read `armor` instead. **The Druid has no Defense.** Measured peak 0 with every tree of the class spent, so the clause multiplied by 1 forever, in the same patch whose comment cites the rule it was breaking.

Knowing a failure mode makes you dodge its *instance*, not its *shape*. The reasoning that produced the bug was "not pack, then — something else", and "something else" was chosen for what it was not rather than for what the class produces. **The question a `scaleWith` has to answer is never "is this engine wrong for the branch" but "does this class make this number", and only a measurement answers it.**

Two things made this cheap rather than shipped. The class-level supply pass ran on the same commit as the content — a gate written one patch earlier for a defect found the patch before that, doing its job on the author who wrote it. And the branch's own paragraph already said "flat numbers, and they are the point": the prose was right and the data disagreed with it, which is the tell rule 24 keeps naming from the other direction. **When a comment and its code disagree, the comment is usually the design and the code is usually the bug** — read it as a specification, not as documentation.

69. **A render function that rebuilds its DOM is a render function that destroys the element the browser is scrolling.** `showSkills` replaces the panel's whole `innerHTML`, and `updateSkillsMeta` called it on every meta update — many times a second in an arena, because the meta channel carries materials, HP and every engine, none of which is on that screen. Each rebuild threw away the scrolled node, so `scrollTop` returned to 0 before the player's thumb left the glass. Reported from playtest as "won't scroll, snaps back", and the real cost was larger than the symptom: 578px of panel against 817px of content, so **a third of every tree was permanently unreachable on the one screen whose entire job is choosing between nodes.**

Both halves are worth fixing and only one is the bug. Preserving `scrollTop` across the swap closes the report; gating the re-render on a signature of the six fields the screen actually displays is what stops it recurring, and also stops the panel dropping hover, focus and in-flight taps sixty times a minute. **The general form: state the browser owns — scroll offset, focus, selection, an open `<details>` — is destroyed by innerHTML and restored by nobody.** Either preserve it explicitly or do not rebuild.

And the regression test has to be shown to fail. This one was: with both halves disabled it reports `scrolled back to 0`, `scrolled out of view`, `visible but unreachable`; with them restored, all four pass. **A UI check that passes before and after the fix is measuring something else** — which is not hypothetical, because the same pass produced one.

**A third instance, and it is the sharpest of them.** `skillscreen_test` asserted the branching shape by counting forked columns — and counted them by grouping every node on the screen by horizontal offset, which collapses all three trees' tier-4 columns into one bucket. The total read **4 whether one tree branched or all three did**. It passed the entire time, it would have passed through all fourteen conversion patches, and it would have passed if a conversion silently un-branched a tree.

That is the coilgun pair's shape exactly: **a number that cannot move is not measuring the thing it is named for.** The tell is available without running anything — ask what value the check would report if the system changed in the direction it is guarding, and if the answer is "the same", the check is decoration. Counted per tree it reads 8 with two trees converted and rises to 12 with the third, which is a number a reader can use to see how far the conversion has got.

The false alarm is the other half of the entry. A first draft of the horizontal check measured `panel.scrollWidth` and reported a tier-10 node as 451px past the edge with no way to reach it. The scroller is `.tree-scroll`, per tree, and it offers exactly the 484px needed. **Measuring the wrong element reports a working screen as broken just as readily as a broken one as working**, and the tell was the same one rule 66 names: a finding that arrives with no corroborating symptom from play. The check now names the scroller it asserts about.

70. **A document with no gate drifts faster than the code it governs, and every drift is an edit that added a claim without deleting its predecessor.** Draft 11 was a full reconciliation and the findings were monotonous: §8.2 said the Druid was the only class short of three trees in one sentence and that it had one tree in the next; §5.7's heading asked what admits a *twelfth* primitive above three sections documenting the twelfth, thirteenth and fourteenth; §15 declared Group A "closed for good" and then listed four classes it was waiting on. Four drafts, nineteen instruments on the code, **none on the document that rules it.**

That is rule 68's shape at the level of prose. There, knowing a failure mode made the fix dodge its instance and not its shape; here, knowing a fact made the edit *add* it without asking what it replaced. **An edit to a spec is a replacement, not an append**, and the tell is a paragraph that reads correctly on its own and contradicts the one above it — which no author ever sees, because nobody reads a spec end to end except when reconciling it.

**And most of it was mechanically checkable the whole time.** Not one divergence in the report was a matter of judgement; all but three were a number that had moved, and every one of those numbers exists in the code — trees, skills, classes, primitives, riders, selectors, triggers, engines, the tier table, the instruments in `tools/`. `doc_gate.mjs` compares them and fails when they disagree. It reads counts, never meaning: prose is not assertable and pretending otherwise would produce a gate nobody trusts.

Three properties earn it its place. A claim it cannot FIND fails rather than passes, because a silently-absent assertion is how §16 lost a whole instrument for a draft. It checks membership as well as arity — every tree, primitive and engine must be *named*, since a count can be right about a set with the wrong members (rule 43). And it caught an error in the reconciliation that created it, on its first run: this pass wrote the Druid's second tree as "Beasts" where the registry says "Tapestry of Beasts". **A gate written to catch the last four drafts' mistakes caught the fifth before it shipped**, which is the only evidence that a new instrument is real.

71. **A field that is read and never written fails silently forever, and the gate that owns it can be green the whole time if the gate assigns the field itself.** §4.1's four difficulty settings worked: `DIFFICULTIES` was a table, `difficultyOf` read it, `difficulty_gate` proved all four axes moved in a real fight. **`this.difficulty` was assigned by no constructor and `app.lobby.difficulty` by no code at all.** Every run in the game's history was Standard through a fallback, and a player looking for an easier setting found a lobby with two buttons on it — reported from play, five phases in.

The gate was green because it did `g.difficulty = difficultyId` by hand. That is rule 17 pointed at a product rather than a fixture: **the harness provisioned what the game never does**, so it measured a configuration no player could reach. The tell is available cheaply — grep the field, and if every write is inside `tools/`, the feature is a fixture's.

This is the third instance of the larger pattern, after the §5.6 opening card and unspent skill points, and the three together say something the individual fixes did not: **a system is not shipped when it works, it is shipped when a player can reach it.** The check that catches it can only be a browser one, and it has to assert the chain rather than its ends — the control exists, clicking it moves the field, *and* the field survives into the run. `difficulty_gate` now drives a real page for exactly those three, and the third caught a second missing writer the first two would have passed.

72. **An audit that found something is a gate you have not written yet.** The rule 71 sweep was a one-off grep: every `kind` the sim's `uiAction` switch accepts, against what anything in `js/` actually sends. Nineteen kinds, one dead — the 1000-gold respec, whose handler works and which `econ_gate` proves the ladder for, and which no player can ask for. Two more turned up by hand: `shrineOffer()` and `worldMapState()` are exported and called by nothing.

The finding is not the point. **The grep is**, because the twentieth kind will ship unreachable exactly the way the first nineteen did, and the next person to notice will be somebody playing. `tools/reach_gate.mjs` is that grep, run every time.

Three properties, and the middle one is what makes it survive contact with a backlog. **Known-unreachable is an allowlist with reasons**, so the gate is GREEN on the filed state and a NEW dead action is a red line rather than one more entry in a list nobody reads — a gate that ships red is a gate that gets ignored (rule 62). **It is asserted both ways**: a filed row that gains a caller fails too, because a stale exemption keeps a fixed thing filed as broken. And **it states what it does not prove** — a sender in `js/` means the code can produce the action, not that a button exists, is on screen, or is clickable. Only a browser answers that. This is the cheap half, and it catches what all three known instances actually were: no path at all.

Both failure directions were driven as negative controls before the gate was believed, which is the standard rule 69 set on this project after a fork count that could not move.

73. **A check that enumerates its own inputs is only as complete as that list, and the list is maintained by whoever remembers it exists.** Third instance of one shape, and the shape is now named rather than rediscovered.

`doc_gate` was written because the GDD's counts were right about sets with the wrong members. `reach_gate` was written because nineteen `uiAction` kinds included one nothing could send. The third: `sim_test`'s sprite gate printed **"spriteId on every def: 14 characters, 12 enemies, 4 bosses, 26 weapons, 173 items"** — green, and green about a set less than half the size of the one it named. Fourteen region units (twelve enemies and two bosses, `js/content/regions-enemies.js`) had no `spriteId` at all, because the gate read `ENEMIES` and `BOSSES` — the base tables — and had never heard of the file. The consequence was not a missing sprite. It was that **the art pipeline could not address them**: absent from `assets/assets.json`, absent from `docs/prompts.json`, and `gen_unit.mjs` refusing them by name.

**The distinguishing symptom is a check that names its own scope in its success message.** "12 enemies" was true of what it read and false of what it claimed. A gate that says *how many* it checked is telling you where to look for the ones it did not.

Widening the imports fixes today's miss and nothing else — the next population added to content and not to that list fails identically and silently. So the fix has two halves, and the second is the one that generalises:

- **Prefer a composed name to a call-site union.** `enemies.js` published `ALL_ENEMY_DEFS`; `bosses.js` published no counterpart, so "all bosses" had no name and every consumer reached for `BOSSES`. That asymmetry is the whole defect — **consumers reach for the name that exists.** `ALL_BOSS_DEFS` now exists, and a new region joins by construction rather than by amendment.
- **Ask the property from an authority outside the plumbing.** The gate now also derives its set from `REGIONS` in `js/regions.js`, which is written by whoever adds a region rather than by whoever maintains the gate. Not circular with the manifest: the manifest is *generated from* the defs, so asking it proves only that the generator ran.

That second check earned itself immediately. `js/regions.js` declared `central_america`'s population as six `ca_*` ids — `ca_jaguar_priest`, `ca_bloodletter`, `ca_xib_shade`, `ca_obsidian_knight`, `ca_howler`, `ca_skull_rack` — none of which any file defines; the region actually ships `xib_*`. They were placeholders from when the table predated the content, and the load assertion beside them checked `r.enemies.length !== 6`, counted six and passed for both regions. **Rule 43 with a gate attached**: the count was right, the set was fiction. The assertion now resolves every id against the population for any region marked `contentReady`.

74. **When an API exposes a typed parameter for a property, prose asking for that property is the weaker lever, and it should not be the first thing tried.** Read the schema before writing the sentence.

Two full round trips — sixteen generations — went into wording a thing the endpoint had a field for. The Druid's style clause asked, in English, for "strong dark outline and deep shadow mass". PixelLab's `/generate-image-bitforge` takes `outline` as an **enum** whose values include `"single color black outline"`, and `shading` as an enum from `"flat shading"` to `"highly detailed shading"`. Nothing in this pipeline had ever set either. When attempt 1 came back a quartile too bright with no black in it, the response was to rewrite the sentence — leading with value structure, naming the floor, placing the body, forbidding "pale or washed-out" by name — and attempt 2 moved the median ten points against the fifty-three needed.

**The tell is a failure that does not respond to being said more clearly.** Prose enters a text encoder and competes with every other clause for the same budget; a typed parameter is read by the endpoint as a parameter. Saying it four ways does not make it four times louder — it makes the request longer. If restating a requirement more precisely buys nothing, stop restating it and go and look at what the schema accepts.

This generalises past art. The same shape is any place we describe in a string what an interface takes as structure: a config value passed inside a free-text field, a constraint written into a comment when the type system could carry it, an intent explained in a prompt when the callee has an argument for it. `openapi.json` was already being read in this repo for endpoint *shapes*; it was not being read for what those endpoints let you *ask*.

75. **A module can be imported and still be a graveyard.** Reachability at the module level is not reachability of anything inside it.

`js/worldmap.js` was imported by `js/main.js` and `js/ui/screens.js`, so an import-graph walk from `index.html` reported 92 of 93 modules live. Both importers wanted `DIFFICULTIES`. `worldMapState`, `partyCanEnter`, and through them every export of `js/saves.js` — `park`, `unpark`, `canEnter`, `onRegionCleared`, `recordUnlock`, `exportBundle`, `importBundle` — had no caller anywhere. **The region layer had never executed in 165 commits**, and the one thing that would have said so was a check on the EXPORT surface rather than on the file list.

`reach_gate` had two rows for this, naming `shrineOffer` and `worldMapState` individually, and that framing is what let it hide: the gate stayed green about one function while the module behind it was equally dead. It now asserts every export of both progression files. **Name the surface, not the instance** — the instances you write down are the ones you already know about.

79. **A check that passes because its subject is absent is not a passing check.** "Camping must work where sanctioned" was green for the life of the floor-1 roster, and the reason was that the roster could not touch a statue at all.

Measured, a camping level-12 Blacksmith took **zero damage** in a floor-1 Bastion room. The assertion was reading the absence of pressure as the presence of a sanction, so every roster with any pressure in it broke the check — region 1's five reds, then region 2's — and each time the roster looked like the regression. The Bastion profile's actual claim is comparative: a single front is a queue, and holding ground against a queue beats holding it anywhere else. Stated as a RATIO against the worst other profile in the same room on the same seed, it survives a roster change because both sides move together.

**When a check has never failed, ask what would have to be true for it to fail.** If the answer is "the thing it measures would have to exist", it has been measuring nothing.

80. **The bound you calibrate from is often a floor rather than a ceiling, and pinning a gate to the top of a noisy band asserts the noise.** The floor-1 control's sanction ratio measured ×1.98, and that is the least the sanction is worth there, not the most: the camper never dies, so the numerator is the length of the FIGHT rather than its survival capacity.

The same room also measured ×1.89 standalone and ×1.66 inside the suite — KNOWN-DEFECTS #1 has `rushMove()` drawing from global `Math.random()`, so a fixture's result depends on how many fixtures ran before it. A floor set at 1.75 would have been calibrated to one end of that spread and would fail on ordering. Set at 1.5 it sits below every observation on every roster and still states the claim.

77. **A set's NAME is a claim, and content will be authored to it.** `HEAVY_BEHAVIORS` governed which units may telegraph — a timing property — and every roster authored to the word.

The rule it enforced was readability: at least half a region's population, by encounter weight, must commit visibly so the hold-or-break decision is a read rather than arithmetic. The only way to raise that share was to add units from the permitted set, and the set was called *heavy*, so the Pacific Northwest came out at **×2.14 the HP and ×1.69 the damage** of the floor-1 table it replaces, at a world multiplier of ×1.00. A level-12 contact tank that held ground on floor 1 indefinitely died in 46 seconds. Nothing in the rules said a telegrapher must be tough; the name did, and the name is what got read.

It is `COMMITTING_BEHAVIORS` now, with the same three members and both rules unchanged. **When a predicate is named for one property and gates another, the content will drift toward the name** — and the drift is invisible, because every individual unit looks reasonable and only the weighted mean says otherwise.

78. **A weighted mean can land on target while the fight still plays wrong, and the way to know is to measure time, not tables.** HP parity did not fix the room on its own.

Re-authored to ×1.06 mean HP and ×1.03 mean damage, region 1's camper still died — at 71s instead of 46s, with **58% of everything reaching it coming from telegraph zones**. The stat table said parity; the fight said a 7 HP unit was landing 9 damage every 2.2 seconds, hitting harder per commit than a 34 HP Bark Hulk does per second. A unit's PUNISH has to be sized to its cost, not only its hit points, and no mean over `hp` and `dmg` can see that — the telegraph's damage and cooldown are not in either column.

Instrument time-to-kill and time-to-die. The means are the mechanism; the clock is the claim.

76. **Every lever that names an id instead of drawing from the table has to be closed, and there is always one more.** This is the third time the same sentence has been written in this repo about a different lever.

The onboarding patch closed two: the profile's `flankers` injection hard-assigning `gyre`/`lancerfish` and its `artillery` injection hard-assigning `lobber`, both bypassing `ONBOARDING_TABLE`. Wiring regions found the third and the fourth. The levers named base-roster ids, so a Pacific Northwest fight fielded a Gyre — and `_regionPick` was evaluated *before* the table and won, so region 1's **map 1**, the tutorial built to field three archetypes at half density, fielded all six including both heavies. Measured, it killed a Bastion camper that survives the base roster indefinitely.

Both are now roles rather than ids: the levers resolve `behavior` against the region's own roster, and the onboarding table is derived from it (two commonest chaff, the gentlest telegrapher). `nestIdFor` does the same for Nest Purge's keep, which had `wombden` hard-named. **When a system gains a new source of content, audit every place that names content directly** — the audit is cheap and the failure is invisible, because a hardcoded id always spawns something.

**And it is cheap to check.** The parameters were three lines of schema away for the whole of both attempts. Reading the enum takes a minute; two round trips took thirty-two generations of budget and two rounds of wrong conclusions about the anchor.

81. **When a subsystem is removed, the rules that only ever ran inside it leave with it — silently, because nothing deletes the code.** Weapons were retired and `_tickWeapons` stopped being called. `_fireWeapon` was its only caller, and `_fireWeapon` held three rules nothing else did: attacks test line of sight, a barricade competes as a target so a wall nothing shoots at is a wall nobody can break, and auto-aim never picks something the shot cannot reach.

`js/config.js` even says so in as many words — "_tickWeapons is never called, so _fireWeapon -> _scalingBonus -> SCALING_RATES was reachable only from a test that calls _fireWeapon directly to check line of sight." That sentence was written about a scaling table and is equally true of the line-of-sight rule sitting beside it. `losBlocked` and `_nearestVisibleEnemy` were correct the whole time, fully tested, and reachable only from a gate that called the dead function on purpose. Composed skills — the live path — selected and struck through walls for the entire skill era.

**When a subsystem is retired, list the rules it enforced, not the functions it owned.** A function with a caller looks alive; a rule with no caller does not look like anything at all. §13 rule 75 is the general form and this is its sharpest instance: the graveyard had a test suite.

82. **A gate's fixture can make its subject unreachable, and then the gate measures the fixture.** Four separate probes in this patch reported "no defect" about rooms where the defect could not occur.

Enemies were probed before the wave spawned, so a line-of-sight check ran against an empty field. A "do enemies lose the player" check used a stationary player, and a body cannot lose something that never moves. An arrival check picked whatever enemy was first in the pool and got a spitter holding `keepDist` and a mortar in its 340–640 stand-off band — units for which not arriving is correct behaviour. A boss's zone-tracking check orbited the player at 380 units against a 165-radius circle, so the boss correctly never committed and the check proved nothing.

Every one of those returned a clean number. **Before believing a green probe, ask what it would have taken for that probe to go red** — and state the staging preconditions as assertions inside the gate, so a fixture that fails to stage says so instead of passing.

83. **Two systems can each be right and still leave a hole between them, and the hole is usually a category the shared vocabulary does not have.** Adding line of sight to target selection made two ranged classes unable to break a Nest Purge barricade at all.

`addWall` pushes barricades into `sim.obstacles`, which is correct — they stop swings, blasts and committed zones. Selection then consulted the same list, which is also correct, and the combination said "do not shoot at something behind a barricade". But a shot at something behind a barricade is not a shot through it: the projectile tick puts it *into* the wall and calls `damageWall`. The missing category was *destructible*: permanent geometry is cover, a barricade is a target. `losBlockedPermanent` is that category, and everything downstream got simpler once it existed.

**The same patch produced the mirror of this.** Giving minions obstacle collision — a plain fix for a plain defect — took away the Hunter's only route to a barricade, because its hounds used to chew one as a side effect of drifting into it. sim_test's own comment had already recorded that the mechanism was accidental: "a bolt only touches a wall when the dummy it was aimed at happens to be on the far side." **An accident that a gate depends on is load-bearing, and removing it is a behaviour change whether or not it was ever designed.** The replacement has to be deliberate: a minion with nothing in reach now strikes the barricade in front of it, the way `chewWalls` has always done for a player.

84. **Changing what a LEVEL means re-baselines every fixture pinned to that level, and those fixtures do not mention the thing that changed.** Moving slot unlocks onto the tier ladder turned level 12 from three loadout slots into four. `ARM_LEVEL = 12` is the level almost every fixture in `sim_test` arms at, chosen as "a party a few rooms into a floor" — a statement about progress, not about slots.

Five checks went red on a patch that edited two arrays of numbers. The class DPS median rose 61% (29.5 → 47.5) because thirteen of fourteen classes gained a slot's worth of output, and three classes that gained less fell outside a ±40% band measured against that risen median — §13 rule 28 again, an anchor derived from the population it measures. A camping statue then survived four profiles in `open_expanse` where the Statue Test requires it to die, because the same fixture is now a quarter stronger.

Neither is a defect and neither was retuned here: they are the balance shift the patch exists to cause, arriving where the gates could see it. **Isolate before reporting.** Re-running with only the old slot ladder restored — tier ladder untouched — returned the red set to baseline exactly, which is what makes "the slot count at level 12" a cause rather than a hypothesis.

85. **A fixture that picks a room by predicate picks a DIFFERENT room in each region, and the comparison it then makes is not the one it reports.** `depth > 1 && template && kind !== 'shrine'` reads like "a representative fight". Measured, it selects an `elite` node with profile `artillery` in region 2 and a `relic` node with profile `puddle` in region 8.

The elite node carries `fightMods.hp` ×2.40 and its profile draws heavies, so the same roster comes out at ×3.01 the authored composition. Region 2 therefore measured 171 mean HP against region 8's 68.8, and the survey concluded that the world axis was not raising late-game threat — the single most consequential finding in that pass, and an artefact of comparing two different node kinds.

Like for like on a plain combat node, per-body HP runs 8.6 → 85.0 across the eight regions and incoming damage 0.3 → 30.0 HP/sec. The axis works.

**Name the node kind in the fixture, not a predicate that happens to match one.** A predicate over a generated tree is a sampler, and a sampler that returns different strata per condition is measuring the strata.

86. **Capstone depth variance is KNOWN AND TOLERATED. Do not re-flag it.** At an equal 82-point budget, a build that learns every node in all three trees and equips the eight deepest actives differs from one that stops at the early tiers and ranks those to 10 — by −78% output (necromancer) to +186% (monk), depending only on which capstone the class happens to own.

Breadth does buy capability: 14 of 14 classes gain something the shallow build lacks (`stun` in 13, `multiPulse` in 11, `ward` in 10, `cone` in 8), plus 2–5 more always-on passives. And eight slots means depth SWAPS a kit rather than extending it — the shallow build keeps `hazard`, `slow`, `shield` and `heal` the deep one drops.

This spread is accepted as-is. It is not a defect and it is not on the tuning list; a later tree pass may narrow it, and until someone decides to, a survey that rediscovers it should cite this rule and move on.

87. **Pin a fixture to its MEANING and derive the number; a fixture that hard-codes the number keeps the literal and loses the meaning.** Rule 84 recorded the damage; this is the fix. `ARM_LEVEL = 12` and `DPS_LEVEL = 12` both meant "three loadout slots", and when the ladders merged the literal stayed put while the meaning moved to four. `levelForSlots(n)` is now the inverse of `slotsAtLevel`, asserted as an inverse in `assertTrees()`, and both fixtures say `ARM_SLOTS = 3` / `DPS_SLOTS = 3`.

The re-pin is not free and the cost is the point: four Statue Test reds cleared (a three-slot statue dies, which is what the check asserts), and the DPS gate went from 3 outliers to 6 as the roster spread widened from [26.4, 60.7] to [23.4, 74.0]. A gate flagging 43% of its population discriminates less than one flagging 21%. That is a calibration question for whoever owns the gate, and it is now visible instead of buried in a literal.

88. **A check that samples one instant of a CHURNING state passes by seed luck, and the luck is what you are testing.** `p.contractId !== null` read the Assassin's contract at the last tick of an 8 s run. The mark clears the moment its target dies and re-arms after `remarkDelay`, so an Assassin who is killing things is unmarked for 32–69% of a fight — measured null on 2 of 5 seeds at *every* level tried (5, 8, 11, 12, 15). It had nothing to do with the level it was pinned at. Count the events over the window and check each one names something real; do not photograph the state and hope.

89. **Staging a trigger must not cost the thing being staged.** The first fixture for MOVEMENT drove a slow circle — genuine travel, genuine `movingT`. It also walked characters away from their own pets and placed effects: a level-82 hunter read 8114 DPS standing and 417 circling, a 19× collapse that says nothing about movement. Flipping the input axis every frame (`mx: i % 2 ? 1 : -1`) keeps `p.moving` true at ~0 net displacement, and costs a kit with no movement node 1%. Check the staging against a subject that should not care: if the control moves, you are measuring the harness.

90. **An engine that is uncapped BY DESIGN is only bounded on the term its safety argument covers.** `cascade` is deliberately uncapped (§8.3), and the reasoning is sound for the cooldown term: `cd = base * (FLOOR + (1 − FLOOR)(1 − RATE)^ranks)` is asymptotic to `CASCADE_CD_FLOOR`, still above half at rank 1000. But `js/compose.js:54` turns any engine into a *linear* damage multiplier with no ceiling, and 12 savage steps carry `scaleWith: 'cascade'`. Measured on mortal targets, a level-82 savage runs 4325 → 19896 DPS across 120 s and is still rising, cascade 1155. Fed by firing VARIETY rather than kills, decaying only after `CASCADE_IDLE_SECONDS` of total silence, so no target arrangement bounds it. **Closed 15 Nov 2026 (R-10):** the damage term is clamped at `CASCADE_SCALE_CAP`, and `class_band_gate` check C fails any class whose second ten seconds on the ring pay more than ×2.5 its first ten — the rule, asserted for every engine rather than remembered for one.

Two consequences. The measurement one: a savage number is meaningless without its window, so every fixture states one (`MEASURE_SECONDS`, matched to a ~45 s room). The design one is **reported, not fixed** — whether an unbounded damage term is intended is a tuning ruling, not a fixture's call.

91. **A build that dies never records a low-health moment, so survival statistics and threat statistics must not be averaged over a roster containing both.** In a region-8 room, 10 of 14 itemised level-82 builds die — most inside 30 s — and the 4 that live are never below 66% health. Averaged, that reads "the endgame does not threaten"; it is the exact opposite. The endgame is BIMODAL: sustain classes cannot be killed and everyone else dies in half a minute. Read the died column before the min-HP one, and report a distribution rather than a mean whenever the population can contain both outcomes.

92. **"Survived" and "cleared" are different questions, and a fixture that never presses a direction answers neither.** A stationary level-82 hunter dies in a region-8 room at 17.8 s; a stationary priest survives 180 s and never clears it, because a room ends when its wave budget is spent AND the field is empty, and a statue cannot go and empty it. The Statue Test asks its own question deliberately and correctly (§13 rule 84's fixture); every other room-level measurement needs a driver. `driveEngage` is that driver, shared from `difficulty_gate`, and it is a FLOOR: it advances and holds, never kites or retreats.

93. **When a resource has two doors, a cap on one door is a redirection, not a cap.** `js/compose.js` writes `p.hp` directly in three places — the `heal` primitive (:452), `drain`'s lifesteal (:483), the `healPerHit` rider (:609) — so skill-composed healing never passes `_heal` and never sees the `recovery` multiplier, the `healHalf` curse, or the Priest's Grace hook. Measured, a level-82 bard takes **zero** `_heal` calls in 15 s and gains 31.8 HP anyway; the sundian is the same. Any sustain cap written against `_heal` would leave both untouched. The same shape recurs wherever a stat, a resource or a cooldown has more than one writer — find every writer before capping any of them.

*(A related trap in the same measurement: not all HP that ARRIVES is healing. `_recomputeStats` grants the difference when Vitality grows (js/game.js:631), and a room hands out enough XP to level mid-fight — which credited the blacksmith with 0.9 HP/s of "sustain" that was 14 HP of level-ups.)*

94. **A cross-group difference smaller than the within-group spread is not a finding.** Measure the within-group spread first, and quote it next to the difference; if the difference does not clear it, there is nothing to explain and nothing to tune. This is the general rule — it governs seeds against regions, classes against classes, builds against builds, runs against runs.

Two apparent defects died of it in one pass, both from single-seed comparisons in procedurally generated rooms. The regions 4–5 "incoming dip" (22.6 → 17.5 → 10.2) is a generator artifact: within ONE region, incoming ranges ×3.5 across seeds — region 5 alone runs 10.2 to 27.3 — while the spread across regions 3–6's means is only ×1.3. Band 3→4's enemy-HP step (×0.98 against the axis's ×1.13) sits inside a within-region spread of ×1.15–1.28. Both were closed as measurement error, and the cost of not checking is a tuning pass aimed at a coin flip.

### 13.1 The through-line

**After a migration this large, a red check is more likely to be a test still describing the old world than a bug in the new one.** Of the last ten failures triaged, nine were tests measuring something that no longer existed. This will recur in phase 5, when twelve more classes arrive and every trait test written against two gets re-exercised.

---

## 14. Build Order

| Phase | Scope | Status |
|---|---|---|
| 1 | Trigger system, composed-action schema, damage triangle, 2 classes × 1 tree | **Done** |
| 1.5 | Telegraphs, positional `ON_DODGE` | **Done** |
| 2 | Region systems, node trees, saves, second trees | **Done** |
| 2b | Node behaviour, world map, difficulty, regions 1–2 | **Done** |
| 3 | Co-op hardening, roster retirement, selectors, offence gate | **Done** |
| 4 | Economy: stat items, modifier tiers, sinks, respec, §9.5 stats | **Done** |
| 5 | Remaining 12 classes, 38 trees, regions 3–8 | **CLASSES COMPLETE** — 14 of 14 built (28 trees, 280 skills, 14 selectable). **REGIONS COMPLETE** — 8 of 8 built (14 Nov 2026). Hazards, nests and painted sprites remain |

Phase 5 is the bulk of remaining work by volume, but phases 1–3 established that it is authoring rather than engineering: zero bespoke handlers across 40 skills, `scaleWith` generalising with no engine known by name, and selectability derived from tree data so a new class needs no code. **The binding constraint on phase 5 is art** — 36+ enemies and 6 bosses.

---

## 15. Open Items

**None of the current sim_test red is a defect.** `tools/sim_test.mjs` reports **9 failing checks**: 0 are content not authored, 2 await a design decision, 7 are weapon leftovers waiting on a ruling. The counts sum to 9 with nothing double-counted, and all 23 focused instruments are green — `offence_test`, `skillscreen_test` (the first that drives a real page), `determinism_test`, `snapstate_test`, `region_test`, `room_reg_test`, `uiack_test`, `telegraph_test`, `skill_sweep`, `footing_grace_test`, `phase2_gates`, `stat_gate`, `difficulty_gate`, `item_gate`, `rider_gate`, `econ_gate`, `engine_gate`, `trait_gate`, `tree_dps`, `doc_gate`, `reach_gate`, `secret_gate`, plus `validate_items`.

**Group A closed on the Hunter patch, and that is the whole of the 10 → 9 move.** The set diff added nothing: `expected 2 beasts across 2 Hunters` left, and the two reds the patch created along the way — a `penalty_roll` crash and a DPS outlier at +93% — were both closed inside the same patch as **D-30** and the free-beast retune (§8.3), rather than being carried.

**The count did not move when the Wizard and the Priest landed, and one line inside it did.** `DPS gate` closed (Group A), and the weapon-cap pair renamed itself — see Group C. Registering two classes turned `nest (1p)` red on the way, which was **D-27**, a real defect, now closed below.

**Group D holds one open item, D-35, and it is an instrumented question rather than a defect.** Both it and D-34 were found by measuring the level curve for the tier gates rather than by a red check — no suite covers per-class income, which is why a class finishing a run at level 124 against a norm of 69 was invisible. D-34 is closed; D-23 through D-33 are all closed. **D-31 is the only one of them found by a human playing the game rather than by measurement**, which is worth its own line: every gate in the suite passed while the game was unplayable, because every gate provisioned its own fixture. Every one was found by measurement rather than by a red check, and the last two were found by a gate written *before* the content it guards — D-25 by an item gate built ahead of the item pool, D-26 by a rider gate built to generalise a defect the item gate had stumbled into. That is the argument for keeping the measuring tools between patches, and for writing the gate first.

**A failing check and an open question are not the same thing**, and this section previously counted them together. Group B below lists six items; only three of them are red lines. The other three are decisions with nothing currently failing, marked *no failing check*.

### Group A — waiting on phase-5 trees (0)

**No class has no trees.** All fourteen are built. Weapons are removed, so a class without a tree cannot attack, cannot trigger an attack hook, and cannot finish a level. **Nothing here is repairable by code.**

| what fails | count | why |
|---|---:|---|
| ~~`no coral planted`~~, ~~`toh blob`~~ | 0 | **BOTH LEFT THIS GROUP.** `no coral planted` closed by content: the Sundian has trees, so it casts, so `tohOnFire` plants coral every fourth cast. `toh blob` needed one more thing — the snapshot fixture seated a Samurai beside a Samurai, so no class present could produce the coral the check asserts rides the wire. `toh blob: null` was a statement about the fixture (§13 rule 20). It now seats a Sundian and reads 3 nodes. |
| ~~`no singularity in 30s`~~ | 0 | **LEFT THIS GROUP by gaining content.** The Mage's trees landed, so it casts, so `tohOnFire` counts to nine and the singularity forms. Nothing about the trait changed. |
| ~~`Bard rhythm never built`~~ | 0 | **LEFT THIS GROUP — half by gaining content, half by rule 20.** The Bard's trees landed, and the check still read 0 because the trait fixture spent no skill points: `tohOnFire` runs only from `fireSkill` now, so a bot with a tree it never learned still never attacks. Arming the fixture the way a player arrives (§13 rule 20) closes it at **10 stacks, +60% Damage, +95% Speed solo**. The remaining three stay red for the reason this group gives — those classes genuinely have no tree. |
| ~~`expected 2 beasts across 2 Hunters`~~ | 0 | **LEFT THIS GROUP — half by gaining content, half by rule 40.** The Hunter's trees landed, so it is selectable and no longer needs `allowUnplayable` to be constructed at all. The check still read 0 because the two-player fixture seated the **reference class**, and the reference is the Samurai, which has no beast: the probe was asking two beastless players for two beasts and reporting the answer as a beast-vs-beast collision failure. Both seats now name `toh_hunter`, and the pair stack. |
| ~~`DPS gate`~~ | 0 | **LEFT THIS GROUP, and not by gaining content.** The harness was weapon-era: it spent no skill points, so with weapons removed every BUILT class measured 0.0 while two classes with no tree measured 3.2 and 16.2 off trait damage alone. The table was upside down since `patch-trigger-core` and nothing said so, because the median it compared against came from the same broken numbers. It now spends the class's trees, and the anchor is a declared reference set rather than a live median. |

**Three entries have now left this group.** `elite_arena (1p) never cleared` went green when the Necromancer's Summons tree landed — the class gained a third tree, the solo build got deeper, and the objective cleared with nothing tuned. `toh_druid` left with its own tree. That is the group working as labelled: it said "not built yet", something got built, and it closed.

**GROUP A IS NOW CLOSED FOR GOOD.** With the Blacksmith the roster is complete — fourteen of fourteen built, all selectable, all inside the DPS band — so there is no longer any class this group could be waiting on. It stays in the document as the record of how the group behaved, not as a live section.


### Group B — waiting on a design decision (2 failing, 3 open questions)

| Item | Question |
|---|---|
| **Throughput: Nest Purge** | **CLOSED — working as intended.** Measured at both party sizes with the party arriving at level 12: 4p clears 3/3 at 213 s of 360 s. Solo reaches 2/3 and is not the target. The deciding factor was **loadout slots, not HP** — see §13 rule 20. *No failing check.* |
| **Throughput: Bounty Hunt** *(1 failing)* | **1p only now — 4p CLEARS.** See below; the EXPECTED-RED ruling has moved. The 1p number is now **0 of 5**, down from 1, because the solo fixture is a named worst-case class — **expected, and explained below so a diff does not read it as a regression.** |
| **Summoner harness gap** *(1 failing)* | Narrowed by §8.5, not closed. Skill-era summons exist and the Necromancer fields them, but they are *units* — they walk, they die, they are re-raised. Structure **recall** (`STRUCT_CHANNEL_S`) still has nothing to act on: `bonelord` builds its structure via `_addWeapon` and `weaponSlots` is 0. The decision is whether recall survives the removal of weapons at all. |
| **Penalty weighting on stat items** | **MEASURED AGAIN, still not added.** With a real item pool the free-roll rate is **13.7% mean / 35.3% worst**, down from 20.1%/50.2% with no items — the old number was inflated because one healing skill in the game made Recovery free in every non-Druid build. Roughly one roll in seven landing harmlessly is variance, not a broken trade-off. Re-measure when phase 5 widens what a build can ignore. *No failing check.* |
| **#8 — `ready` toggles even** | Every message delivered and applied, zero drops, and `ready` is still false — so `p.ready = !p.ready` fired an even number of times. Two mechanisms remain and they call for opposite fixes: one press became two messages, or one message was applied twice. **Deliberately unfixed** — two diagnoses have already been overturned by the next measurement, both times because the fix was chosen before the data. *No failing check.* |
| **§9.5 stats** | **CLOSED — §9.5 is written and D-23 is fixed.** All ten stats are read by the live path and proved by effect at 10/10 (`stat_gate.mjs`). Speed's defect was the *label*, not the code: it reaches move speed only, and nothing shortens a skill cooldown. The glossary and compendium now say so. *No failing check.* |

#### Bounty Hunt is EXPECTED-RED until phase 4. Do not re-diagnose it.

`bounty (1p) never cleared` and `bounty (4p) never cleared` are **§5.9's design resolution appearing as a red line.** The specific thing to not do is reach for mark HP.

- Marks spawn with an escort pack **by design**. Escorts are a wall you clear first, and that is what distinguishes a mark from a nest: a nest is a structure you reach, a mark is a target you earn a line on.
- Punching straight through needs **pierce**, a §9.2 modifier item at the magnitude tier. It does not exist until phase 4.
- A 4-player armed party reaches **3 of 5 marks** in the full budget, which is the correct number for a party with no pierce.

Measured twice so nobody re-derives it: per-target attribution on the 1p mark showed the selector chose the mark on **23 of 23** fires with **2** arriving; across `offence_test` the selector chooses the mark on **93.4%** of objective-targeting fires. It is not a targeting failure — the shots are intercepted. `offence_test` therefore asserts **selection correctness** for this objective and never mark kills, because asserting kills would demand a capability the game has not shipped and would quietly become a retune request on mark HP.

**UPDATE — 4p now clears, and nothing was tuned to make it.** The line above used to read "these two go green when pierce exists, not before; if they go green earlier, something has been tuned that should not have been". That test has now fired, and the honest answer is that the condition was written before Damage had a job.

`bounty (4p)` went green when §9.5 gave Damage its job as a multiplier on all composed damage. No mark HP was touched, no escort was weakened, and the selector is unchanged at 100%. A four-player party simply now has enough throughput to grind through an escort pack the long way. Pierce would still be the *efficient* answer, and remains a §9.2 modifier item.

**`bounty (1p)` stays EXPECTED-RED and the original reasoning holds for it**: one player cannot out-throughput a wall built for a party, and the wall is the point.

#### The 1p number moved from 1 of 5 to 0 of 5, and that is the fixture, not a regression

**Recorded so a set diff never reads it as one.** `bounty (1p)` is the same expected-red check it has always been; what changed is who is standing in it. The solo objective fixture used to be positional — whichever class headed `SELECTABLE` — and it is now a **named** class chosen for being the hardest to finish a level with (`toh_samurai`; see D-27 and §13 rule 30). The Samurai is the only built class with neither a projectile nor a ground hazard, so against five escorted marks it reaches **0 of 5** where the Necromancer reached 1.

That is the guard working exactly as §5.9 describes it, not failing. **Escorts are a wall, the wall is built for a party carrying pierce, and a melee class solo has neither.** Pinning the fixture made the test measure the worst case on purpose; a worse number from a harder fixture is the intended consequence of that choice, and reverting it to recover the 1 would be tuning the harness to flatter the result.

**The guard below still reads correctly and is unchanged.** The question to ask if this row ever goes green is still "is the party carrying pierce yet" — the class in the string does not change that. What a future diff must not conclude is that throughput regressed between the two numbers: nothing about marks, escorts, or damage moved in the patch that changed them.

**WARNING — the guard's condition has moved, and the next patch could trip it.** The old line said "if the solo row goes green before pierce exists, that IS the tuning failure". Pierce now exists: `extraPierce` is live on the skill path (D-25) and reads a real projectile. It is not *sold* — no item pool is authored — so nothing has been tuned and the row is still red. But it is much closer: across the crit ruling and the rider fixes the solo mark went from **20.5% HP remaining to 0.4%**, on 159 stream kills against 108. If it clears in a later patch, the question to ask is not "did we tune the mark" but "is the party carrying pierce yet" — and if the answer is no, the wall has been eroded by throughput after all.

### Group C — weapon leftovers, waiting on the structure-recall ruling (7)

**REFILED.** This group was labelled "phase 4, the economy" and phase 4 has shipped — stat items, four modifier tiers, upgrades, respec, weighting, all gated. None of these seven has anything to do with that economy. They are **weapon** checks: combine, sell, extraction-shop buy, weapon caps. They are skipped rather than deleted — named, counted, and reported separately so a skip never reads as a pass — and restored by flipping `CONFIG.WEAPONS_ENABLED`.

**What they are actually waiting on is Group B's summoner-structure question**: whether structure recall survives the removal of weapons at all. `bonelord` builds its structure through `_addWeapon` and `weaponSlots` is 0 for the whole roster, so the answer to that one decides whether these seven get restored or deleted together. **Nothing in phase 5 will close them**, and scoping phase 5 as if it might is the mistake this refiling exists to prevent.

`below-max duplicate` · `combine result wrong` · `manual combine broke` · `extraction shop buy failed` · `sell weapon: mats 0→0` · `toh_necromancer weapon cap 0` · `toh_samurai weapon cap 0`.

#### RULED: the 34 orphaned classic-roster trait keys are DELETED, with this group

`game.js` branches on 34 trait keys that **no living character carries** — `slipstream`, `afterimage`, `glass`, `soulbond`, `immovable`, `prism`, `overwatch` and 27 more, from the archived classic roster. **90 references across three files**, 87 of them in `game.js`.

They are the same category as the seven checks above, and the same category as D-28 and D-29: **code whose caller stopped existing.** The difference is only that these branches are unreachable rather than merely unfed — no character has the key, so no guard ever passes — which is why nothing has broken and why nothing will notice them until an audit finds them again. It already has: they turned up in the D-28 follow-up walk, and without a ruling they will turn up in the next one.

**They are deleted with Group C.** Not before it, because the same structure-recall ruling that decides whether `bonelord`'s structure returns also decides whether any of this era's machinery does; and not after it, because leaving 34 inert branches behind a resolved group is how a cleanup becomes two cleanups. When Group C is executed, the 34 keys go with it.

**Recorded here so it is a decision rather than a rediscovery.** §16's line that "the archived classic roster is design reference, not data" states the intent; this states the disposal.

**The weapon-cap pair used to name whichever two classes headed `SELECTABLE`, and it has now been pinned.** It read `toh_samurai`/`toh_necromancer` before the Druid gained a tree, then `toh_druid`/`toh_necromancer`, and when the Wizard's trees landed both positional references collapsed onto the Necromancer and the check reported the **same class twice**. `T1_REFERENCE` and `T2_REFERENCE` are now named constants (`toh_necromancer`, `toh_samurai`) covering 36 checks between them, so the strings stop moving. A set diff across this patch therefore shows `toh_druid weapon cap` leaving and `toh_samurai weapon cap` arriving: **the same two skipped checks, renamed once, deliberately, for the last time.**

### Group E — built, working, and unreachable by a player (1)

**THE RULE 71 SWEEP.** Three defects in a row had one shape: a sim-side system that worked, a gate that was green because it provisioned what the game never does, and no path from a real browser to it. The §5.6 opening card, unspent skill points and §4.1's difficulty ladder were each found by somebody playing rather than by a check. This group is the audit for the shape rather than the instances, and the answer was **several**, so it is a patch of its own rather than something folded into the tree conversion.

The mechanical half is cheap and covers the whole surface: **every `kind` the sim's `uiAction` accepts should have a sender somewhere in `js/`.** Nineteen kinds, one with no sender.

| What | State | Evidence |
|---|---|---|
| **Respec at 1000 gold** (§9.4) | handler at `game.js:4174`, **no sender anywhere in `js/`** | `econ_gate` proves the respec ladder works; nothing can ask for it |


**Two of the three closed on `patch-wire-regions`, and the second one was the whole reason the region layer had never executed.** `worldMapState` was a complete, tested projection of all eight regions with `enterable` flags and a stated lock reason per card — and the file it named in its own header, `js/ui/worldmap.js`, did not exist. `js/worldmap.js` was imported only for `DIFFICULTIES`, and `js/saves.js` only by `worldmap.js`, so the frontier, the unlocks, the parked trees and `partyCanEnter` were all module-reachable and completely dead. **165 commits passed with every gate green**, because `region_test` called `generateTree` and `canEnter` and `park` directly and never asked whether a running game reached them.

`reach_gate` now asserts the whole surface rather than two named functions: **every export of `js/worldmap.js` and `js/saves.js` must have a caller in `js/`.** That check is what would have caught it, and its absence is what let a subsystem sit green and dead. Closing it wired `park`/`unpark` (§11.3 mid-region resume) and `exportBundle`/`importBundle` (§12's save export) as well, because both were equally dead and the gate does not distinguish.

**Reachable, checked, and fine:** shop rerolls (`#shop-reroll`), item upgrades (the shop's buy path upgrades in place), loadout changes (the ◆ button, wherever `canSlot` holds), difficulty (fixed this patch).

**Not a member of this group: save export/import.** There is no export or import in `js/saves.js` — persistence is localStorage only. That is a feature never built, which is a different thing from one built and unreachable, and filing it here would make the group mean two things.

**AND THE GROUP IS NOW GATED.** `tools/reach_gate.mjs` reads every branch of the sim's `uiAction` switch and requires each to have a sender in `js/`. Nineteen kinds; one dead. That is the same arity check `doc_gate` runs on the document — a declared thing with no counterpart — and it exists because the twentieth kind would otherwise ship unreachable exactly the way the first nineteen did.

The three rows here are an **allowlist with reasons**, so the gate is green on the known state and a NEW unreachable action is a red line rather than one more entry in a list nobody reads. It is asserted both ways: a filed row that gains a caller also fails, because a stale exemption keeps a fixed thing filed as broken. Both directions were driven as negative controls before the gate was believed.

**What it does not prove:** that a control is visible, on screen, or clickable. A sender in `js/` means the code can produce the action. Only a browser answers the rest, which is why `difficulty_gate`, `skillscreen_test` and `uiack_test` drive real pages. This is the cheap half, and it catches the case all three known instances actually were — no path at all.

**What the group is waiting on is a decision per row, not code.** Respec wants a home — the shop screen is the obvious one and the §5.5 map-end step is the other. The Shrine wants a card like the boon's. The world map wants a screen. None is hard; all three are design surface rather than wiring, which is why they are listed rather than fixed.

### Group D — genuine open defects (1)

#### D-38 — CLOSED: `select` had no way to say "nothing"

Six of the fourteen primitives never consult `select` — `shield`, `ward`, `form`, `shift`, `heal` and `summon` write the caster, the party or the field and have no target to choose. **59 skills declared `select: 'nearest'` and ignored it.**

Same shape as D-36 and D-37: something declared, nothing reading it, and nobody noticing because the convention was *consistent*. It also made the rule unassertable — with every skill naming a real selector there was no way for a check to say "this one should not have".

`select: 'self'` is the honest answer, and adding it makes the rule checkable **in both directions**:

- a skill whose every step ignores the selector must declare `self`;
- a skill with any step that reads one may **not** declare `self` — that half is the one that catches real damage, since a `self` on a `strike` would make `facing()` aim at nobody.

The discriminator is **derived, not restated** (`PRIMITIVE_SELECTS` reads `skill.select` out of each primitive's source, per §13 rule 12 — safe because the project has no build step, and guarded by an assertion that fails loudly if the split ever comes out all-or-nothing). All 59 existing skills were converted in the same patch: a mixed convention is worse than either convention.

#### D-37 — CLOSED: duplicate skill ids were never asserted, and two shipped

`SKILL_BY_ID` is built with `Object.fromEntries`, which **keeps the last entry and drops the first**. That map resolves every prerequisite, every loadout slot and every fire, so a repeated id does not throw anywhere — it *shadows* a real skill, leaving it unreachable by prereq, by loadout and by fire, while some other tree's node quietly answers to its name.

Nothing checked it. Authoring two third trees at once produced two collisions immediately: `bard_finale` against `bard_ensemble`, and `mage_inclusion` against `mage_crystalblade` — because **a third tree draws on the same vocabulary the first two already spent.** The count of the defect was visible the whole time and nothing read it: `ALL_SKILLS` held 310 while `SKILL_BY_ID` held 308.

It surfaced as two *unrelated-looking* failures in `skill_sweep` — one skill reporting a trigger it does not declare, one crashing on a null trigger — which is exactly why the pair was chosen with non-interacting engines. A single tree would have produced one confusing failure; two produced a pattern.

Now asserted both ways: by name (which two trees collided) and by count (`ALL_SKILLS.length` against unique ids), so a collision that somehow escapes the first check still fails the second. With eleven trees left to author against the same class vocabularies this was a certainty rather than a risk.

#### D-36 — CLOSED: half the MOVEMENT trigger was wired to nothing

`js/triggers.js` has read `p.movingT` for the MOVEMENT trigger's `moving` mode since phase 1:

```js
return t.mode === 'still' ? p.stillT >= t.seconds : (p.movingT || 0) >= t.seconds;
```

**Nothing anywhere ever wrote `p.movingT`.** `stillT` was maintained on the player tick; its mirror was not, so the `moving` branch evaluated `0 >= seconds` for the whole of phases 1–5 and could not fire — in the game or in any test.

It survived because **no authored skill used the mode.** Twenty-eight trees, 280 skills, and every MOVEMENT skill among them declared `still`. The load assertions could not see it: the declaration was always valid, `TRIGGER_PARAMS.MOVEMENT` was satisfied, and the missing half was a *reader*, not a field. `skill_sweep` could not see it either, because a sweep with nothing to sweep is green.

It surfaced the moment `samurai_agility` was authored, because the Gale branch is built on `moving` — four skills failed the sweep in one patch. **A trigger kind is a PAIR of modes, and a mode with no content is a mode with no coverage** — the same shape as §13 rule 41 and D-29's dead consumers, one layer down.

Two fixtures were wrong in the same way and are fixed with it: `skill_sweep` and `rider_gate` both stamped `movingT` (or nothing) and then stood still, so the sim zeroed it on the next tick. A held condition has to be *held* — both now walk the player, alternating direction each tick so it jitters inside the ring of dummies rather than wandering out of it.

#### D-34 — CLOSED: the Assassin's trait out-earned the entire kill economy

Twelve classes finish a run at level 68–70 on ~10,300 materials. The Assassin finished at **124 on 32,074**, and the kill economy was not the cause. Splitting the two `_dropMaterial` call sites apart, with shopping disabled so no item could be blamed:

| | kill path | trait path | kills |
|---|---|---|---|
| Samurai | 9,398 | 0 | 4,695 |
| Priest | 9,533 | 0 | 4,723 |
| **Assassin** | **9,432** | **11,779** | 4,687 |

It killed the same enemies for the same materials as everyone else. `contract` then paid `5 + Greed` **every time a marked target died** — the mark re-arms after `remarkDelay`, so this is a faucet, not a bonus. (`contractsDone` reads 41 at a run's end because it **resets per room**; that counter is one room's worth and reading it as a run total understates the payout by more than an order of magnitude.)

**Two fixes, both answering rules that already existed elsewhere.**

*Trait materials carry no XP.* §4.1 excludes XP from anything that is not the fight, and the drop path already honoured that for the difficulty multiplier — which deliberately drops its extras with `xpValue` 0 so a harder setting pays more gold and exactly the same XP. This site defaulted `xpValue` to `value` and routed straight around it. **That is the same shape as the difficulty back door: an exclusion enforced at one site while another path walks past it**, and it is why the Assassin read as a *level* outlier rather than a wealth one.

*The payout is capped at a room's worth.* `payoutsPerRoom: 3` — only the first three closures in a room pay materials, and the counter resets with the room beside `contractsDone`.

**The cap is on the money, not on the mark, and that is the load-bearing choice.** The mark drives two systems and only one was broken: `contractsDone` also feeds `s.ferocity += contractsDone * ferPerContract`, which is roughly **650 of the Assassin's 688 Damage**. Making the mark itself per-room would have taken that to +15% and gutted the class to fix an economy bug. Contracts keep closing and keep ramping; they stop printing money.

Measured after, full run, shopping on:

| | trait payout | XP-carrying | level | Damage | materials |
|---|---|---|---|---|---|
| before | 11,779 | all of it | **124** | 775 | 31,846 |
| after | **2,062** | **0** | **70** | 802 | 12,385 |

The trait is now **19.8% of the kill economy** and the Assassin ends **+22% wealthier than the Samurai at the same level** — a wealth bonus, which is what a money class should be. Three is a lever: two would make it ~13%, four ~26%.

The compounding loop behind it is recorded in §8.3 rather than here, because it survives this fix.

#### D-35 — OPEN, INSTRUMENTED: the Priest's extra kills are real and attributed

**The attribution hypothesis is dead, and it was mine.** I reported that the Priest's falling damage against rising kills meant a growing share of kills was not attributed to the player. Measured across full runs by classifying every killing blow: **10,176 of 10,205 kills are attributed to the player — 100%, with 29 unowned.** The Samurai's figure is 4,635 of 4,686. There is no attribution defect and no hidden killer.

What is established:

- **With shopping off the Priest is the control.** 4,723 kills, 8,997 materials, level 65 — against the Samurai's 4,695, 8,901 and 65. Its trait drops nothing and its per-kill income is exactly normal (2.20 against the roster's 2.21).
- **Same 28 rooms, same seed, same path.** Not more content.
- **The extra kills are spread proportionally across every node kind** — siege 4,608 vs 2,037 (2.26×), plain combat 3,852 vs 1,634 (2.36×), elite arena 1,310 vs 761 (1.72×). No single objective or mechanism carries it.
- **Cursed and node HP multipliers are 1.00 for both**, so the fights are not differently modified.
- The lower average HP of the enemies it kills (floor 4: 115 vs 166) is an **arithmetic consequence** of killing more chaff against a roughly fixed elite population, not an independent cause.

So: more bodies, everywhere, only once items are in play. **The leading hypothesis is the alive/pool ceiling, and it is not yet confirmed.** A wave has a fixed spawn budget but the field has a cap; a build that clears chaff faster frees slots sooner and converts more of that budget into actual bodies, while a slower build leaves it queued and never fielded. That would produce exactly this shape — proportional across node kinds, absent without items, and invisible in a single room.

**The next measurement is named so nobody re-derives it:** count spawn-queue drops and alive-cap rejections per class over a full run. If the Priest fields more of the same budget, this is not a Priest defect at all and the ruling belongs to the spawn ceiling. **No shop change should be proposed before that number exists.**

#### D-33 — CLOSED: the opening card was visible, on top of nothing, and unclickable

A playtest reported *"starting a map shows X skill was chosen"* — the anti-softlock floor's toast, firing on every run. The card was reaching the screen; **no click could reach the card.**

`.overlay` declares **no z-index**, so it stacks in DOM order. `#screen-map` declares **5**. The four older overlays each declare one — shop 10, treasure 20, sheet 25, levelup 30 — because they open over the map. `#overlay-boon` never did and got away with it: a boon appears in the **arena**, where the map screen is hidden. The §5.6 card appears **on the map**, inherited the same omission, and the map screen painted over it.

Measured with `elementFromPoint` at the card's own centre, on all fourteen classes:

```
visible 1, reachable 0, topmost "screen-map"
```

The panel rendered, was visible, and its cards had `pointer-events: auto`. Every real click fell through to the map, and the floor granted an ability on arena entry.

**Why every check was green.** `skillscreen_test` answered the card with `.click()`, which dispatches straight at the node and **bypasses hit-testing entirely** — the one thing a real pointer cannot do. `offence_test` asserted `p.openingOffer` on the sim, which was correct throughout. And the damage assertion passed because the floor did the work. Three checks, three different reasons to be green, one unplayable choice.

**Fixed** with `#overlay-opening{z-index:35}`, `#overlay-boon{z-index:28}` and `#overlay-skills{z-index:26}` — the opening card highest, because it is the one choice a character cannot start without.

#### The floor is loud now, and that was the more important half

A net that rescues silently hides what it caught. `_floorOpeningAbility` now increments `sim.openingFloored`, pushes a `defect` event rather than a toast, and warns to the console in DEV builds. **`offence_test` asserts the counter is ZERO across all fourteen classes on the normal path** — so the damage assertion can no longer be answered by the net standing in for the mechanism. `skillscreen_test` asserts the same after its browser sweep.

The floor still rescues, because a bricked run is worse than a loud one. It can no longer do it quietly.

**Considered and not shipped: blocking travel until the card is answered.** §5.6 puts the choice at character start, so a map that waits for it is arguably more correct — but it is a design change rather than a fix, and it breaks 30 `pickNode` call sites across 10 fixtures that travel as setup. Raised rather than smuggled in; the z-index was the defect.

#### D-32 — CLOSED: the skill screen, and the host's blind spot that came with it

D-31 closed the opening pick. What remained was everything after it: **a player could not spend a point past level 1, could not see a tree, and could not change a loadout.** `skillPoints` appeared in no UI file; `learnSkill` and `setSlot` still had no sender outside the harness.

**The screen is PULL, and that is the one thing the boon machinery does not do.** A boon is host-pushed and carries its picks *in the event*, so the client renders exactly what it was handed and never needs state it was not given. A tree screen is opened by the player at a moment the host did not choose and must render a whole build — every tier, rank, cost, prerequisite and slot. So it needed one addition and no new machinery: **`skillPoints`, `skillRanks`, `loadout`, `skillSlots` and `canSlot` on `getMeta`**, the per-player private channel that already carried level, stats, weapons and items and is already sent when dirty.

**§5.5 is answered by the host, not re-derived by the screen.** `setLoadout` already refused mid-fight; `meta.canSlot` is that same condition, sent, so the panel greys its slot row without owning a second copy of the rule. Asserted in both directions, because "always refuses" would pass a one-sided check.

#### The playtest that confirmed it, and what the assertion was really measuring

A playtest of the **Mage** after `fix-opening-ability` merged reported no card and nothing to pick. Reproduced in a browser at both commits, the same class, the same steps:

| commit | sim | panel | player sees |
|---|---|---|---|
| `2916a31` — post-`fix-opening-ability` | `openingOffer: 2`, 1 unspent point | **`HIDDEN`, cards 2** | nothing |
| `5413dfa` — post-`skill-ui` | `openingOffer: 2`, 1 unspent point | `shown`, cards 2 | the card |

**The class was never the variable** — the report landed in the window between the two merges, and D-32 is the defect. But three things in that reading are worth keeping.

**The cards were BUILT, into a hidden element.** `{panel: "HIDDEN", cards: 2}`. Any assertion that counted cards, or queried them at all, would have been green while the screen was dark. Visibility is a different question from presence, and only `offsetParent` asks it.

**The sim-side assertion was green throughout.** `offence_test` checks `p.openingOffer` on the sim — true at the broken commit. And its damage assertion was green because the **anti-softlock floor** grants the ability on arena entry: measured at the broken commit, entering the first fight took the player from 1 point / 0 ranks to 0 / 1 with a skill slotted. So "all fourteen deal damage as provisioned" was true, and was measuring the floor rather than the offer. That is the over-provisioned-harness shape one level up: **the safety net was standing in for the mechanic in the one check that could see either.**

**And the browser suite watched one class.** A per-class client defect had exactly one class looking for it. `skillscreen_test` now sweeps all fourteen through the real lobby, asserting the card is *visible*, with the negative control run at the broken commit to prove it fails there.

#### And driving it in a real browser found the defect that testing the sim could not

The screen rendered correctly first time — 2 trees, 20 nodes, 8 slots. **The §5.6 card from D-31 did not appear at all**, in solo, with the sim holding `openingOffer: 2` and the point unspent.

**The host never applies `st` to itself.** A client derives its open panels from `st.pend` — presence is the truth, which is closed defect #4's fix — but the host loop drains events and metas and never reads the state block it just built. So for a host or a solo player the `opening` event was the *only* signal, and it is pushed while the Sim is still being constructed, before the handler is listening. D-31 shipped with the panel working for clients and dead for solo, and the anti-softlock floor hid it: the run was playable, the choice was not offered.

Three fixes, all small: `openingOffer` joins the `pend` row; the host loop does the same presence check the client does, so the two are symmetric; and the picks are **rebuilt client-side from the tree registry** rather than added to the wire, since they are the tier-1 nodes of the character's own trees and both sides derive them from the same static content.

**A third declared-with-no-writer field was deleted on the way.** `st.ld`/`st.ldk` were a stub with a comment correctly describing this exact problem — the loadout being on no channel — and were never filled. The build rides `getMeta` instead, which is the right home: a loadout is private to one player, the meta channel is already per-player, and the snapshot is a broadcast every peer receives.

#### D-31 — CLOSED: the skill system had no client, so every new character arrived unarmed

**Found in playtest, not by the suite**, and that second half is the more important one.

§5.6: *"Characters start with no abilities at all. The first point spent is the character's opening ability, chosen from the tier-1 nodes of their trees."* The point is granted — `initSkillPlayer` ends with `p.skillPoints = 1` — and the sim has accepted `{kind: 'learnSkill'}` since the trigger-core patch. **Nothing ever sent it.** `learnSkill` has exactly two occurrences in the repository: the handler in `js/game.js`, and `tools/offence_test.mjs`. `setSlot` has one: the handler. The entire player-facing half of the skill system was never built, and with weapons removed there was nothing else to fall back on.

Measured, a freshly created character of every class:

| | value |
|---|---|
| level | 1 |
| skill points | **1, unspent** |
| loadout slots | 1 |
| learned ranks | **0** |
| loadout | **empty** |
| damaging actives slotted | **0** |

**Eleven of the fourteen dealt literally zero damage in 30 seconds on map 1.** The three that did not were running entirely on trait damage and none was using a skill: the Blacksmith's `crystal_infusion` contact damage (65), the Wizard's `decree` Calamity on a 7s timer (32), and the Hunter's free beast (36). The playtest report named only the Hunter, which is the honest player-facing reading — the other two do not *function*, they merely register a number.

**Fixed in three parts.** `_offerOpening` presents the tier-1 nodes of the character's own trees at the start of floor 1, through the boon-offer machinery — already presented, already resolved by `uiAction`, already handled on every client, and the same shape of decision. A client panel (`showOpening`) and its `pickOpening` sender, because the missing piece was never the sim. And an **anti-softlock floor** in `_enterArena`: a player who still has an unspent opening point and nothing damaging slotted when the fighting starts gets the first tier-1 node granted, because a panel is a thing a client can miss — dismissed, disconnected, or never rendered by an old build — and the cost of missing it was an unplayable run. The choice is offered first and is still the player's; the floor only catches nobody-answered.

**One gap this exposed and did not close: the Druid has ONE tree**, so its §5.6 "choice" is a single card. Every other class offers two or three. That is content, not a defect, and it is left open deliberately rather than papered over — see the note in Group B.

#### D-30 — CLOSED: every kill a summon made went uncredited, and two crit hooks were dead behind a pet

**Found by `penalty_roll` crashing**, which is the only reason it was found at all.

A minion is an ACTOR (§13 rule 23): its attack runs the same `PRIMITIVES` table a player's skill does, through a **facade** that forwards the owner's identity by reference. The facade is an explicit allowlist, and its own comment says so — *"every owner field a new engine path touches has to arrive here."* It carried `idx`, `stats`, `hookAgg`, `char`, `curses`, `engines`, and getter/setter pairs for `hp`, `damageDealt`, `shield`, `ward`, `healAcc` and `roomVitGain`.

It did not carry any **counter**. `skillDamage` rolls a crit and can kill, and both paths write back onto whatever object dealt the blow:

| field | writer | what happened behind a pet |
|---|---|---|
| `kills`, `lastKillT`, `roomFirstKillT` | `_killEnemy` | `killer.kills++` on an absent field is `NaN`, written to an object discarded when the swing ends — **every summon kill uncredited**, and the `afterKill` / `firstKill` item conditions never true |
| `critCounter` | `rollCrit` | `++p.critCounter` is `NaN`, so `critEveryN` **never fires** through a minion |
| `firstHitUsed` | `rollCrit` | re-armed every swing, so `firstHitCrit` **crit every single bite** |
| `critArmed`, `vitKillGained` | `_killEnemy` | `critAfterKill` and the vitality-on-kill cap read and wrote a throwaway |
| `frenzy` | `_killEnemy` | **the only array in the list** — `killer.frenzy.length` threw, and that is what surfaced the family |

Every scalar failed silently in the direction of a plausible zero. The array is what made noise, and it only made noise because a `killTempo` item happened to roll onto a class fielding a pet.

**Fixed** by forwarding all ten to the owner with accessors, beside the ones already there. Recorded as §13 rule 44 — the general form is that a forwarding facade's allowlist must be re-derived from its callers, not from the fields anyone remembers.

**It moved no balance number.** The DPS harness carries no items, so the crit hooks it disables were never firing there either; the fix is worth having because a real run does carry them.

#### D-29 — CLOSED: two more traits reading a data structure the weapon removal emptied

**Found by the audit D-28 called for**, which is the point of doing the audit rather than declaring the class of defect closed after one example.

`sim.summons` is annotated in `game.js` as *"weapon-era structures; phase 4, untouched"* and is pushed to from exactly one weapon path. Skill-era units live on `p.minions`. **Two traits read the empty array:**

| trait | class | what stopped |
|---|---|---|
| `bonelord` | Necromancer | bone dust — a dying enemy repairs the most-hurt summon — repaired nothing |
| `pack_tactics` | Hunter | Alpha and Marksman modes counted an empty pack, so `packMode` never left 0 |

**This is D-28's shape through a DATA STRUCTURE rather than a function.** The hooks had live callers, the callers ran, the code executed — and read an array that a migration had quietly stopped filling. A grep finds `sim.summons` used in five places and all five look healthy.

Both now read `ownedUnits(sim, p)`, which returns the player's live minions **and** any weapon-era structures they own. The old array is not deleted: if structure recall survives Group B's ruling, these traits should count it.

**Neither reconnection moved a number.** sim_test set diff 12 → 12, zero fixed, zero new — the Necromancer's bone dust repairs summons it only fields through the token loop, and the Hunter has no tree to field beasts with at all. That is the honest reading: **both were dead, both are now live, and neither has content standing on it yet** — which is precisely why they could stay dead. The next patch to build either class inherits a working trait instead of a silent one.

#### D-28 — CLOSED: two trait hooks orphaned by the weapon removal, taking four traits with them

**Found by gating a write path before authoring its trees**, which is the sequence §5.7 condition 3 exists to force. The `doll` rider designated its target correctly and the engine read zero, and the reason was not the rider.

`tohHitDamage` and `tohOnHit` were called from `_fireWeapon` and nothing else — and `_fireWeapon` has not run since weapons were removed. **Exactly the orphaning that hit `tohOnFire`, on the two sibling hooks, and nobody went back for them.** What went dead with them:

| trait | class | what stopped |
|---|---|---|
| `voodoo_link` | Witch Doctor | **the mirror never fired** — the entire class engine |
| `three_stances` | **Samurai** | Precision's crit and bleed, Flow's stacks, Iron's bank payout — three of three stances, on a class shipped as BUILT |
| `blood_dance` | Savage | Heat and leech |
| `karma` | Monk | the spirit echo, and the karma release |

plus the singularity **vulnerability**, which is a property of the enemy rather than of a trait and so applies to every source including allies — the Mage's burst debuff was doing nothing to anyone's skills.

Reconnected in `skillDamage` in the weapon path's exact order: `tohHitDamage` adjusts the number before mitigation, `tohOnHit` observes after the hit resolved and **before** any dead-enemy bail, because a killing blow is still a hit. The mirror's own follow-up goes through `damageEnemy` rather than `skillDamage`, so the bounce cannot re-enter.

**It cost the Mage a retune, which is the honest sign the fix did something.** With the vulnerability live, the Mage went from +27% to **+42% — out of band** at a full crystal pool; its crystal ramp was trimmed ~40% to pay for a trait that had been silently switched off. No other built class moved: the Samurai's stances need a stance swap and an enemy that dies, neither of which the DPS fixture does.

**The general form is §13 rule 38.** When a subsystem is retired, its hooks do not announce that they have stopped being called.

#### D-27 — CLOSED: a melee class could not damage a barricade, and the gate said the level was fine

**Found by registering a class.** `nest (1p)` went red the moment the Wizard's trees moved which class `SELECTABLE[0]` returns. The red was not about the Wizard.

`game.js` has stated the rule since patch 9 — *"every splash, nova and blast chews barricades as well as bodies"* — and enforced it on the weapon paths only: melee arcs called `_sweepWalls`, blasts routed through `_areaDamageEnemies`, and a straight shot damaged the wall that absorbed it. **Composed primitives inherited none of it**, and weapons are gone. So `strike`, `cone` and `line` swept straight through a Nest Purge barricade.

| Primitive | Reached a wall before? | How |
|---|---|---|
| `bolt` | yes | the friendly-projectile tick already damaged the wall that stopped it |
| `hazard` | yes | the zone tick calls `_areaDamageEnemies`, which chews walls |
| `strike`, `cone`, `line` | **no** | nothing |
| `drain` | no, **and deliberately** | single-target on a living thing, paying the caster back out of what it took; there is nothing to drain from a barricade |

Measured across the five built classes, solo, on the same seed and the same 6-minute budget the gate used:

| | before | after the fix | 20-minute clear time |
|---|---|---|---|
| Druid | cleared 334 s | cleared 176 s | — |
| Necromancer | cleared 303 s | cleared 303 s | — |
| Wizard | **3/3 nests alive**, 21 walls left | cleared 284 s | — |
| Priest | **3/3 alive**, 23 walls left | 1/3 alive, 5 walls left | cleared **396 s** |
| Samurai | **3/3 alive, 24 → 22 walls in six minutes** | 1/3 alive, 11 walls left | cleared **513 s** |

Two fixes, and the second is a ruling rather than a repair:

1. **`strike`, `cone` and `line` chew barricades**, via the same `_sweepWalls`/`_areaDamageWalls` the weapon paths used. `line` damages the wall at its clipped end, which is the wall it stopped on.
2. **A barricade within reach is struck regardless of which way the swing aimed.** Restoring the arc test verbatim would have restored the mechanism and left the capability removed, because a composed skill's facing comes from its own selector and points at an *enemy* — see §13 rule 31. With facing respected the Samurai went 24 → 22 barricades; with the ruling, 24 → 11 and the level clears.

**Why it survived for a whole era.** The gate that should have caught it asserted "every objective level is completable, solo and 4p" using a *positional* fixture class, and the two classes that headed `SELECTABLE` both had `bolt` or `hazard`. That is §13 rule 28 a third time. Both halves are now closed: the solo objective fixture is a **named** class chosen for being the hardest (`toh_samurai` — the only built class with neither a projectile nor a ground hazard), the nest budget is 12 minutes against a measured 513 s worst case, and a separate check proves **every built class breaks a barricade** in a staged fight at the wall — wizard 70 s · necromancer 35 s · druid 12 s · samurai 19 s · priest 23 s, against a 150 s ceiling.

#### D-26 — CLOSED: thirty declared riders, eight of which had never landed

`tools/rider_gate.mjs` exists because rule 25's defect was found by luck — an item gate measuring `knockbackBoost` noticed there was no live knockback to scale. The gate is the process instead: every rider on every skill, staged and asserted by effect, with coverage as part of the assertion so a rider it cannot measure fails by name rather than being skipped.

**Three separate places dropped a declared rider, all the same shape.** A value plumbed to a consumer that ignored it, validated by a table that only checked the declaration:

| Where | Riders lost | Skills |
|---|---|---|
| `PRIMITIVES.cone` never called `applyImpactRiders` | knockback, weakenDamage | Bone Nova, Banshee's Wail, Dread Howl |
| `PRIMITIVES.line` never called `applyImpactRiders` | knockback, stun | Wrecking Ball, Stampede |
| the zone tick read `z.dps` and ignored `z.slowMult` | slow | Blight, Gravechill, Bramble |

`PRIMITIVES.hazard` had always passed `slowMult`/`slowDur` into `addZone`; nothing on the other end read them. Eight skills across three classes, every one of them authored correctly and doing less than it said.

**All thirty riders now land** — asserted per skill, per rider, in the situation that skill's trigger requires.



#### D-25 — CLOSED: 44 of 44 item hooks live

`tools/item_gate.mjs` was written before the phase-4 item pool, on the principle that an item granting a modifier nothing reads is Damage with a price tag. Its first run says **28 of 44 hook kinds in the catalog are connected to anything**, and the other 16 are sold across 22 items:

`burnOnHit` · `chillOnHit` · `chainOnHit` · `critHeal` · `critAfterKill` · `critEveryN` · `critVsChilled` · `critVsBurning` · `critVsFullHp` · `firstHitCrit` · `eliteBossDamage` · `extraPierce` · `extraProjectiles` · `knockbackBoost` · `nextAttackAfterDodge` · `summonBoost`

**One cause, not sixteen.** Every one of them is read in exactly one place, and that place is `_fireWeapon`, `_hitEnemy` or `_summonStats` — the weapon era. Skills reach damage through `compose → skillDamage → damageEnemy` and never touch any of them. This is D-23's defect with a price attached: the damage path moved from weapons to skills, and the hooks that hung off the old path stayed where they were. Crit is the sharpest case, because crit is only *decided* in `_fireWeapon`: six item hooks grant it and no skill in the game can crit.

**The fix is the phase-4 modifier plumbing, not a repair.** §9.2's four tiers need exactly these mechanisms on the skill path — `extraPierce` is the pierce §5.9 names as the answer to escorted targets, `extraProjectiles` is the magnitude tier's projectile count, and `burnOnHit`/`chillOnHit`/`chainOnHit` are the rider tier's "adds an effect the skill did not have". Reconnecting them is building the tier, and the gate is what says when it is done.

**NINE ARE RECONNECTED. `item_gate` reports 37 of 44 live**, up from 28. Every read site is recorded in §9.2's table above; the shape is that `skillDamage()` is the modifier path for the same reason it is Damage's.

**The last seven were one question, not seven**, and it is now answered. `critAfterKill`, `critEveryN`, `critVsChilled`, `critVsBurning`, `critVsFullHp` and `firstHitCrit` grant crit; `critHeal` consumes it; crit did not exist. §9.2 records the ruling — a roll inside `skillDamage()`, chance from Dodge plus items, multiplier from `CONFIG.CRIT_MULT_BASE` plus items — and with it wired **`item_gate` reports 44 of 44**. Two aggregate fields, `critChance` and `critMult`, exist ahead of any item that grants them and carry probes anyway: rule 24 says a declared capability is worth less than nothing until something measures it, and phase 4 is about to price items against those sites.

*Worth stating because the arithmetic misleads:* sixteen minus six crit-granting hooks is ten, but `critHeal` fires only on a crit, so the reconnectable set was nine and the residual was seven. A hook can be blocked by a mechanic without being named after it.

**Five of the twenty-one verdicts the gate has issued were the gate's own fault**, and every one was §13 rule 20 — the fixture must arrive in the state a player would arrive in.

- `killExplode` and `onHurtRetaliate` are read in live code and came back DEAD because `_areaDamageEnemies` queries the spatial grid, the grid is rebuilt every tick, and a probe that spawned a target and fired a blast in the same instant blasted an empty index. One frame of settling fixed both.
- `extraPierce` and `extraProjectiles` were staged on a Samurai. **Only the Necromancer has `bolt` skills**, so the probes measured projectile items in a class with no projectile.
- `extraProjectiles` then still read DEAD against a single pinned dummy: a fan across a target list has nowhere to fan when there is one target. The claim is "hits more things" and the observable had to contain more things.
- `knockbackBoost` took three passes. Slotting a knockback skill was necessary and not sufficient — `necro_bone_nova` is `PROXIMITY radius 140 count 4` and does not fire until **four** enemies are inside 140 units, so the probe had to stage the trigger's condition and not merely the loadout. The 58 units of drift it had been reading was collision separation from the player's own body.

The third pass is what found rule 25: with the trigger finally satisfied, the knockback still did not scale, because `cone` and `line` declared impact riders in `RIDER_TABLE` and applied none.


#### D-24 — CLOSED: §2.4 wins, and an Elite node is now fewer and fatter

**The ruling: §2.4 is the definition of an Elite node.** An Elite node that fields more enemies at the same health is a Horde node with a bigger number, and the two would ask the same build question — which wastes 2 of every 10 nodes and the route decision they exist to create.

Three things were wrong and all three are fixed. `this.nodeType` was read twice and assigned nowhere, so every fight computed `'horde'`. `regionFightMods()` — the only consumer of `nodeModifiers()` — appeared exactly once in the codebase, its own definition, and had no callers. And `waveConfig()` raised an Elite node's spawn *rates*, pulling against the modifiers rather than agreeing with them; that bump is deleted, along with the elite injections, which are now siege-only. **§2.4 is the single definition; nothing multiplies against it.**

Measured against a Horde room from the same seed, over 60 s:

| axis | §2.4 asks | measured |
|---|---:|---:|
| count | ×0.55 | **×0.53** |
| HP | ×2.4 | **×2.60** |
| damage | ×1.35 | **×1.38** |
| gold | ×1.35 | **×1.23** |

**Asserted by effect, not by wiring.** `sim_test` counts what actually spawned; a version that resolved the modifiers, stored them on the sim and never applied them would pass any check reading `sim.fightMods` and fails this one. The direction of each axis is absolute — a count ratio above 1 fails outright, with the message naming why: an Elite node that is Horde with a bigger number asks the same build question.

*Wired along with it:* `difficultyOf()` was the other half of the orphan and had never been applied either. At the default setting every multiplier is 1.0, so nothing changed on the day — and "a non-default setting will do something" was a prediction, not a measurement. It has since been measured: `tools/difficulty_gate.mjs` fights the same room on all four settings and finds every axis moving in the declared direction, after two further defects that only a measurement could have found (a gold multiplier rounding to identity against an integer of 1, and gold dragging XP with it). See §4.1.

#### D-23 — CLOSED: three stats sold and doing nothing

Damage, Summons and Elemental Damage now have the jobs §9.5 gives them — a multiplier on all composed damage, minion damage and HP, and status potency — and `tools/stat_gate.mjs` reports **10 live of 10**. Every stat the game sells moves something a player can observe.

The fix was not a redesign. Each of the three was alive in the weapon era and left behind when the damage path moved to skills, so each was reconnected to the modern equivalent of the site it used to read. The one that took a second attempt was the *gate*, not the game: Summons's probe never ticked, so `summonSlots` was still 0, every spawn was refused, and the probe measured the player's own damage — which Summons correctly does not scale. A working stat read as dead. The probe now benches the player's loadout so every point of damage is the minion's, and returns a broken verdict rather than a dead one when no minion reaches the field.

#### What each stat is actually read by

`live` = moved its probe. Dead paths are listed because they are what a search finds, and what would otherwise be mistaken for the stat working.

| stat | verdict | live readers | dead readers (what a grep finds) |
|---|---|---|---|
| **vitality** | live | max HP everywhere; room-start restore; `hpAbove`/`hpBelow` conditions; objective % -max true damage | — |
| **ferocity** | **DEAD** | none reachable | `weapons.js` weaponStats; `_fireWeapon`; `_tickNova` (`nova_core`, archived); `_summonStats` (`overseer`, archived); Samurai stance-1 bleed (stance never held) |
| **tempo** | live (movement only) | move speed (`game.js:1509`); Wizard decree tick | **skill cooldowns do not read it** — `skillCd = cooldown/1000`, no Speed term. Every attack-speed site is weapon-era |
| **grit** | live | mitigation; knockback resist; **bridges to skills** as `p.engines.armor` for `scaleWith: 'armor'`; Quill reflect | — |
| **reflex** | live | dodge roll in `hurtPlayer` | — |
| **recovery** | live | `_heal()` — every healing source | Priest shield scaling (no tree yet) |
| **ingenuity** | **DEAD** | none | `_summonStats` only — weapon-era structures. **Skill-era minions do not read it**, so the class that just gained summons still ignores the summon stat |
| **attunement** | **DEAD** | none | `_attuned()` × 20 callers, all in `game.js`/`traits-toh.js`, none in the skill path; `_applySlow` applies it, `applySlow` (the skill one) does not |
| **greed** | live | tithe on fight clear (`_clearRewards`); rarity bias in `_rollRarity` | Assassin contract payout (no tree yet) |
| **reach** | live | pickup magnetism (`game.js:2832`); ToH trait radii | weapon range; `standard_high` (archived) |

Two of the live ones are only *partly* live and should be settled in §9.5 as well: **Speed** claims "attack + move speed" and reaches only movement, and **Greed**'s two channels both work while its declared "+1% Damage per bonus Defense" interaction feeds a dead stat.

### The browser suite is counted separately, and it is not clean

`tools/browser_test.mjs` reports **13 failures, none of them in the count above**, because this section has only ever tallied `sim_test`. They share one cause: the browser fixtures still click `.char-card[data-char="bulwark"]` and `"facet"` — **retired classic ids** left behind by §3.3. Every one is a `querySelector(...).click()` on null, which then fails that whole page's test. Fixture cleanup, not a game defect. Measured across the summoning patch the set went **15 → 13** with no additions.

### Fixed, kept for the record

| # | was | now |
|---|---|---|
| 8 | Client→host input had no delivery guarantee | Ack with resend-until-acked; **the wild `client ready` failure is NOT explained by it** — still open above |
| 9 | Room registration failing ~1 run in 3–4 | **A negative result, not a fix** — see below |
| 10 | Suite gated co-op behind tests for removed weapons | Skipped, named, counted; co-op reaches its phase every run |
| 11 | Only 2 of 47 characters could deal damage | Classic roster retired per §3.3; selection gated on having a tree |
| 13 | Skills converged on "whatever is nearest" | `select` is a required field on every active (§5.3) |
| 14 | `tohOnFire` orphaned on a dead `_tickWeapons` | Called from `fireSkill` |
| 15 | `hitbox` honoured by trait *name* (`immovable`, retired) | Read by presence |
| 16 | Art style anchor hardcoded a retired character | `STYLE_ANCHOR_ID`, named and live |

### External dependencies

**Regions 3–8 are blocked on art, not code.** Every system a region needs is generic across all eight already: `REGION_BY_INDEX`, `nodeModifiers()`, node-tree generation, floor composition, difficulty scaling and the objective set all run off `js/regions.js` with no per-region branches. A region costs one entry in `js/content/regions-enemies.js` — six enemies and a two-phase boss — and no engine code at all.

What it also costs is **36 enemy sprites, 6 boss sprites and 6 tilesets**, and those need `PIXELLAB_API_KEY`. The key has been **absent from the working environment for every recent session**, so no art can be generated here at all. `assets/assets.json` carries 312 entries against 16 sprite files and 1 tile directory on disk.

**The network half of this block is no longer true and the note is corrected rather than left standing.** `api.pixellab.ai` is reachable through the session proxy — `GET /v1/balance` answers `401 Invalid API token` and `GET /v1/openapi.json` answers `200`, which is the API refusing a request rather than the gateway refusing a host. Only `www.pixellab.ai` is still blocked, so the *pricing page* cannot be read from here even though the *meter* can: every response carries `usage` and `/balance` returns the account's balance in its own unit. The blocker is the key alone.

**What a region's art costs, from the code rather than from an estimate.** `gen_unit.mjs` generates one base view and chain-rotates it seven times: **8 API calls per unit**, strictly serial, one process per sprite id. Six enemies and a boss is **56 calls**, ~25–40 minutes at the tool's own 25–40s-per-call figure; the six unbuilt regions are 336. That is the per-round figure, not the cost — §6 of `ART-GENERATION.md` rejects a batch as a unit, so the budget is 56 × rounds-to-approval. **The first spend should not be a region.** The shipped roster was entirely hand-supplied — the Druid anchor and all thirteen batch-1 characters arrived as files — so `gen_unit.mjs` has never produced a committed asset, and `STYLE_ANCHOR.md` records that its clause was written *from* the Druid and never round-tripped *against* him. Eight generations answer that; fifty-six assume it.

Recorded here so it is not rediscovered as a code problem three regions into the phase. **The correct scoping question for regions 3–8 is not "how long does the content take" but "when does the key come back"** — and until it does, region work is authoring enemy stat blocks and telegraph timings against placeholder art.

Note also that `js/regions.js` declares **2 regions, not 8**. §3.2 names all eight; the table has the two that are built. `telegraph_test` now iterates that table rather than the populations that happen to exist, so region 3 fails by name the moment it is declared without a population — which is the guard that stops one shipping unchecked.

### Recorded negatives

**#9 — room registration.** Failed roughly 1 co-op run in 3–4. Now 8/8 full runs and 20/20 direct trials at 3–8 ms with zero `regFailures`. **It stopped reproducing and nobody knows why.** A healthy measurement of the component a defect *names* is evidence the name was wrong, not that anything was repaired. Closing conditions are recorded; the entry stays open.

---

## 16. Implementation Status

| System | Status |
|---|---|
| Trigger system, 11 kinds | Built, gated, measured — `ON_TOKEN` added with summoning; `MOVEMENT`'s `moving` half was dead until D-36 |
| Selectors, 7 rules | Built, required field, no default — `self` is the seventh and the honest answer for a step that picks nothing (§5.7) |
| Composed-action schema | Built, **14 primitives, 13 impact riders**, zero bespoke handlers across **420 skills** — scanned, with a negative control |
| `scaleWith` engine hook | Built across **14 engines**, and the per-point value is **derived, not authored** — `js/enginescale.js` publishes each engine's max and intended contribution; content declares the engine and an optional dimensionless `scaleWeight` (§5.8). `scalePer` rejected at load |
| Damage triangle | Built, all damage routed |
| Telegraphs | Built, 9 telegraphing types, density floor enforced over the REGION TABLE so an undeclared population fails by name |
| Footing | Built, three-way measured, decision live |
| Skill points, ranks, loadout | Built, rank-1 passive rule enforced |
| Node trees, node types | Built, runtime behaviour for Shrine/Cursed/Elite |
| World map | Rules built, **no DOM** |
| Difficulty | **Built and measured** — `difficulty_gate.mjs`: 4 axes move in a real fight, XP per kill flat within 10% |
| Saves, frontier rule | Built, file round-trip verified |
| Netcode state migration | Built, lobby heartbeat at 3 Hz, drops classified |
| Determinism | Built, negative control, byte-identical same-seed runs |
| Offence gate | Built — `offence_test.mjs` never kills on the player's behalf |
| Stat gate | Built — `stat_gate.mjs` proves each CHANNEL by effect; **11 of 11 across 10 stats**, Dodge measured on both defence and crit |
| Item gate | Built **before** the phase-4 pool — `item_gate.mjs`, three layers: coverage, effect, grant. **48 of 48 hook kinds live across 173 items** (D-25 closed) |
| Rider gate | Built — `rider_gate.mjs`: every declared rider on every skill, asserted by effect, across **13 impact / 2 shape / 4 projectile** riders. Riders content has not taken up yet are probed on a synthetic host, and one whose write path belongs to a TRAIT puts that trait in the chair. `mend` was proven here before the Druid's Restoration was authored against it |
| Trait gate | Built **after** D-28, which is the wrong order and is why it exists — `trait_gate.mjs`: every trait on the roster reached by the live path and moving its own observable, against a control with the trait key switched off. **14 of 14** |
| Engine gate | Built **before** phase 5 — `engine_gate.mjs`: every key in `p.engines` filled by play, read by a skill, and claimed by content. **14 of 14** — `footing`, `armor`, `pack`, `shift`, `marks`, `rhythm`, `crystal`, `doll`, `drench`, `killbox`, `spread`, `chi`, `cascade`, `form`. Also asserts, by effect: Defense's anti-synergy with crystallize, the killbox inert-then-consumed pair, the Hunter's trigger origin moving to the beast and refusing to fall back when none is alive, both directions of the Chi loop with its step at zero, the cascade's variety-in / repeat-breaks pair with its asymptotic floor asserted three ways, that no non-Savage can reach the cooldown exemption, the form's enter/replace/binary/expire/gate properties, and the engine-tick registry including the negative case (§8.3) |
| Difficulty gate | Built — `difficulty_gate.mjs` fights one room per setting; four axes move, XP per kill flat |
| Secret gate | Built — `secret_gate.mjs`: no credential in the tree, the index, or the ignore rules. Asserts the key's literal bytes appear in no tracked file and no staged change, that no tracked file assigns a value to a credential-shaped name (documented placeholders pass), and that `.gitignore` still covers the credential-file shapes — the half an ignore rule cannot do, since it has no effect on a file that is already tracked. `--history` scans every commit; **clean across 250**. Three failure directions driven as negative controls |
| Sprite id coverage | Fixed — the gate said "12 enemies, 4 bosses" while 14 region units had no `spriteId` at all (§13 rule 73). Now reads `ALL_ENEMY_DEFS` / the new `ALL_BOSS_DEFS`, **24 enemy defs and 6 bosses**, and asks the same property a second time from `REGIONS` — an authority outside the sprite plumbing. Proven distinct by negative control: removing one region unit from the manifest leaves the table check GREEN and fails only the region check. That second check also caught `js/regions.js` naming six `ca_*` enemies no file defines |
| Penalty roll | Measured — `penalty_roll.mjs`: **13.7% mean / 35.3% worst** against a real item pool (20.1% / 50.2% with no items, which is the measurement's own bias); weighting NOT added, re-measure as phase 5 widens what a build can ignore (§9.5) |
| Build-shape sweep | Measured — `shape_by_node.mjs`: region-weighted deep/wide 1.16; objective nodes favour breadth 0/6 (§4.2) |
| Node types | Horde, Elite and Objective all live and measured; difficulty wired (D-24) |
| Roster | **One roster.** Classic 33 archived; selectability derived from trees |
| Regions built | **8 of 8 playable** — 48 enemies, 8 two-phase bosses (§3.7). All eight run at horde pace, each at a measured fodder rate (§2.6) |
| Region tilesets, hazards | **Tilesets: 7 of 8** wear a biome (Great Britain has no tile art and draws the flat fill). **Hazards: all eight built 17 Nov 2026** (ruling R-20, `js/hazards.js`, `hazard_gate`) — `undergrowth` (×0.7 speed), `bloodmire` (burn), `fae_ring` (×0.45 and a light burn), `quicksand` (×0.5), `rot_pool` (×0.85 and burn), `black_ice` (you cannot stop), `riptide` (a current), `bushfire` (a burning front that sweeps the room). Code-drawn; player-only; plain fights only |
| Class band | **Held 15 Nov 2026** — the Necromancer (×6.8 the roster median) and the Savage (×2.5–4, growing with the clock) are retuned onto the roster's scale (R-10, R-11). On the dummy ring every class is within ×0.68–1.91 of the median at every anchor from region 2 on (Necromancer ×1.09–1.28, Savage ×1.05–1.35); the roster median did not move at any anchor and median boss time-to-kill is unchanged (44 / 53 / 77 / 145 s for regions 2, 5, 7, 8), so the world axis stands. `class_band_gate` holds the band, that no one skill is worth a loadout, that no class's output grows with the clock, and one rank model. **Not yet done:** Priest, Witch Doctor and Mage kill bosses ×1.5–2.2 slower than the median (their engines count enemies and a boss is one); Samurai and Druid run ×1.5–1.9 on the ring |
| Regions 4–8 | **Built 14 Nov 2026** — horde rosters, five bosses with signature blocks (regions 1–3's three followed on 17 Nov, R-18), five curses each read at one site, all gated (`roster_weight_gate`, `boss_gate`, `curse_gate`). **Drawn 15 Nov 2026** — every enemy and boss in all eight regions, plus the borrowed nest, its brood and the ward pylon, is a code-drawn glyph rather than a polygon (`js/glyphs.js`, `glyph_gate`). **Nests built 17 Nov 2026** (R-21) — each region's Nest Purge besieges its own keep, which births the region's own commonest creature; drawn as one code-drawn mound glyph in the region's colour, each with its own sprite id and art prompt. **Not yet done:** painted sprites (the glyphs are the fallback; silhouette notes and prompts are written — `docs/silhouettes.json`, `docs/prompts.json`) |
| Level curve | **Held and gated** — 1.5 levels a fight in every region, level 77 at the end (§4.2). `MAP_XP_MULT` is measured; `level_curve_gate.mjs` plays all 48 fights. Before 14 Nov the curve was asserted on one map and overshot the anchors by two regions |
| World axis | **Re-measured 14 Nov 2026** against real characters at the paid anchors, all fourteen classes: ×20.92 by region 8, where it read ×7.36 (§4.3) |
| Test characters | `tools/lib/build_char.mjs` — levels through `_grantLevel`, skill points through `spendSkillPoint`, and the banked stat cards actually spent, by a stated policy. Every earlier harness assigned `p.level` and measured a character with no stat cards; two sent `levelUp` for an action spelled `levelup` |
| Classes 3–14 | **COMPLETE — 14 of 14 built** (42 trees, 420 skills, 14 selectable). Every class is at the ruled three; all fourteen third trees branch. Phase 5's class work is done. **Outstanding: the original 28 chains are not yet converted to the branching spec** (§8.1) |
| Summoning | **Built, conformant, balanced** — 8 divergence rows closed, balance pass run at two anchors, no cap needed |
| `ON_TOKEN` trigger | **Built and conformant** — every kill drops, 30 s, per-player render, Raise Skeleton throws at it |
| Stats | **All ten live** — §9.5 records intent; Damage, Summons and Elemental Damage given their jobs |
| Modifier tiers | **Magnitude and rider wired** — 16 hooks reconnected to the skill path, read sites recorded in §9.2 |
| Crit | **Built and ruled** — a roll in `skillDamage()`; chance from Dodge + items, multiplier from `CONFIG.CRIT_MULT_BASE` + items, on a dedicated seeded stream |
| Economy | **Built** — 27 new items across four tiers, rolled penalties, upgrades, respec, late weighting. `econ_gate` green |
| Per-tree DPS gate | Built — `tree_dps.mjs`: one tree at a time at level 60 with slots **pinned to that tree**, banded against the **class's own median** rather than a roster median. Exists because `measureDps` runs at level 12 with three slots, which a class's two older trees fill first — **no third tree's actives had ever been measured, on any of the fourteen** (§8.1.2). Also asserts, per class, that every engine its trees READ can actually be SUPPLIED by that class (§13 rule 65) |
| Immortal / mortal fixture pairing | Built — `tree_dps --mortal`. The default ring is immortal so a tree measures output rather than kill speed; that makes every accumulating effect meaningless, because `applyPlague` adds to `plagueDps` while only refreshing the clock. The mortal ring removes the accumulation and adds its own distortion (overkill is not counted). **Neither is a tuning target alone: out of band under both is real, out of band under one is the instrument** (§13 rule 66) |
| Skill screen | Built and **driven in a browser** — `skillscreen_test.mjs`: the §5.6 card for all 14 classes, the branching graph asserted by GEOMETRY (edges, lanes, forked columns) rather than by card count, §5.5's map-end spend step opening above the shop, the ◆ unspent-points badge measured on the corner rail, and the panel **staying scrolled** through 1.5 s of meta updates with the deepest node clickable there (§13 rule 69) |
| Econ gate | Built — `econ_gate.mjs`: cooldown ban, zero-stat rule, stream isolation, respec ladder, reroll escalation and weighting, all by effect |

---

## 17. Notes for Future Work

**`bloodmire` and Footing.** The Region 2 curse damages players for standing still, aimed at Footing. It was authored while instant-drop was still live, so it punished a stance over-rewarded for unrelated reasons. Re-check that it is a real counter and not a Samurai-specific tax.

**Pending-pick and results screens are partial fixes.** Presence rides state so a lost close cannot softlock a panel open, but an offer's contents still ride the open event — a lost open is a missed level-up pick. Similarly `st.over` stops a client stranding in a dead world but the results payload still rides `end`. Both are noted in code where the next reader hits them.

**Summons are the largest untested area of the composed-action schema.** They were the largest bespoke category in the source project, and the "420 skills are data" claim is unverified against them. §8.5 now specifies both classes' mechanics; the patch that builds them should treat the schema question as its primary finding, not a side effect — if summons need bespoke handlers, that is worth knowing before the remaining classes are authored.

**Every class engine in §8.3 is implemented and gated — 14 of 14.** Footing, Marrow's `armor`, the Druid's `pack`, the Wizard's `shift`, the Priest's `marks`, the Bard's `rhythm`, the Mage's `crystal`, the Witch Doctor's `doll`, the Sundian's `drench`, the Assassin's `killbox`, the Hunter's `spread`, the Monk's `chi`, the Savage's `cascade` and the Blacksmith's `form`. None remains as design only.

**The archived classic roster is design reference, not data.** Its traits are engine hooks keyed to values that no longer exist.
