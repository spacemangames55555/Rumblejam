# Roadmap — from here to a professional release

Written 15 December 2026, in answer to the owner's question: *how much more
work to make Rumblejam an auto-shooter with WoW / Diablo 2–style characters,
exploring a real-world map whose zones are themed on their own geography and
lore — and what else would make it look professional?*

**Art is out of scope here.** The code-drawn monsters, effects and ground are
placeholders until the art pass at the end (see `docs/HANDOFF.md` §3.1 and
`docs/prompts.json`). Everything below is the game around them.

**Sizes** are in focused work sessions of the kind this project has had so far
(one session ≈ one solid day of building, measuring and gating): **S** under
one, **M** one to two, **L** three to five.

---

## Where the game stands

Built and gated: 14 classes with skill trees; 8 real-world regions with themed
rosters, bosses with signature mechanics, nests, ground hazards and curses; a
world map with per-character frontiers; co-op over WebRTC; saves that keep the
character's level, skills and gear (#162); the end-of-room sequence (#163);
balance passes R-1 … R-24, all held by a 60-gate automated test suite.

---

## 1. The five things the owner named

| # | What | Today | Size |
|---|---|---|---|
| 1.1 | **Skill tree UI overhaul** | A list of nodes per tree and a slot row. No visual tree, no prerequisite lines, numbers buried in text. | **L** (3–5) |
| 1.2 | **Player stats in the trader and the reliquary** | Not shown; stats live on the separate character sheet. | **S** |
| 1.3 | **Bosses and enemies themed on each area's real myth and lore** | Done for all 8 regions (48 monsters, 8 bosses, 8 nests). What remains is depth, below. | **M** for the depth |
| 1.4 | **Clear UI for restarting and replaying zones** | Cleared regions replay from the world map; a parked region resumes. No explicit "Continue / Restart region / Replay", no confirmation. | **S–M** |
| 1.5 | **Auto-saved progress, obvious at character select** | Saving is done (#162). The lobby still shows only the class's base stats. | **S–M** |

### 1.1 Skill tree UI — what "user friendly" should mean
- A **visual tree** per tree: tiers as rows, prerequisite lines, locked/available/learned states at a glance.
- **Hover/tap a node**: what it does in plain words, its numbers at the current rank and the next one, cooldown, trigger, damage type.
- **Learn and slot in one place**; drag a skill onto a slot; the eight slots always visible with their unlock levels.
- **A "what changed" preview** before spending a point.
- Respec / refund clarity (cost, what is lost).
- Works with mouse, touch and (later) controller.

### 1.2 Stats beside every purchase
- A compact stat panel in the trader and the reliquary (the same component as the sheet).
- **Before → after** on hover: "+12% Damage (48% → 60%)", red for losses.

### 1.3 Theme depth (the content is there; this is the layer above it)
- A **bestiary / codex**: each monster and boss with its real-world source, region, and a line of lore — the theme becomes something a player reads, not only fights.
- **Named champion variants** per region (today elites are stat-boosted ordinary units).
- Region intro cards on first entry (place, myth, what is new here).

### 1.4 Restart / replay
- Region panel on the world map: **Continue (map 3 of 5)** · **Restart region** · **Replay (cleared)**, each saying what it costs or keeps.
- The results screen: **Retry region** / **Back to the world map** / **Character select**, consistently worded.

### 1.5 Character select
- A **character list**: class, level, region reached, last played, play time.
- New / delete / rename; more than one character per class.
- The world map header already shows level, ranks and gear (#162); the lobby should show the same before you pick.

**Section 1 total: about 6–10 sessions.**

---

## 2. What else a professional release needs (excluding art)

### Must-have
| What | Why | Size |
|---|---|---|
| **Pause menu** (resume / settings / abandon) | Solo players need a real pause; today only the character sheet pauses a solo game, and Esc does nothing | S |
| **Settings, complete** | Music volume, key rebinding, colour-blind palettes for damage domains, text size, damage numbers on/off, fullscreen | M |
| **First-run tutorial** | Region 1 map 1 already teaches pacing; it needs prompts: move, auto-fire, read a wind-up, pick a card, spend a point | M |
| **Damage numbers, boss health bar with phases, buff/debuff icons** | The core readability of an ARPG/auto-shooter | M |
| **Item tooltips with comparisons** everywhere items appear | Ties to 1.2 | S |
| **Run summary screen** | Kills, damage by skill, time, loot, level gained — the "one more run" hook | S–M |
| **Music and sound coverage** | One track per region, boss music, UI sounds, mixing. Needs audio assets (like art) | M + assets |
| **Survival balance pass from playtests** | The open question after R-23: attrition from specials and projectiles | M, recurring |
| **Port `browser_test`** | The one red gate; a full browser regression suite before release | M |
| **Deployment** | A stable public build (GitHub Pages or itch.io), versioning, patch notes | S |

### Should-have
| What | Size |
|---|---|
| Controller support (Gamepad API) | M |
| Co-op polish: reconnect, invite links, guests' builds saved on their own device | L |
| Codex / bestiary (see 1.3), achievements, unlock tracking | M |
| Minimap and off-screen threat indicators | S |
| Mobile/touch layout pass | M |
| Performance pass on low-end machines (large hordes, many effects) | M |

### Nice-to-have
| What | Size |
|---|---|
| Cloud saves (today: browser storage + export/import) | L |
| Localisation | M + translation |
| Daily seeds / leaderboards (needs server-side validation; GDD §11.6 rules it out as built) | L |
| Accessibility beyond settings: reduced flashing, one-hand mode | M |

**Section 2 total: about 20–30 sessions** for must- and should-have.

---

## 3. Suggested order

1. **Quick wins that change how it feels to play now:** stats in the trader and reliquary (1.2), character select progress (1.5), restart/replay UI (1.4), pause menu.
2. **Skill tree UI overhaul** (1.1) — the largest single item and the one players touch every room.
3. **Readability layer:** damage numbers, boss bar, buffs, tooltips, run summary.
4. **Settings, tutorial, music**.
5. **Balance from playtests**, then **codex and theme depth**.
6. **Controller, co-op polish, performance, port `browser_test`, deploy.**
7. **Art pass** (Grokbot / artists) and audio assets — last, as planned.

**Rough total, excluding art and audio assets: 26–40 focused sessions** — on
the order of one to two months of steady work.
