# Changelog — v1 (Non-Streamlined) -> v2 (Streamlined + Patched)

This update package is designed to be applied directly over the previous non-streamlined implementation of **1956: The Hungarian Revolution**.

## 1. Unit Streamlining (4 Revolutionary Types -> 2 Unit Types)
- **Removed** separate board unit pools for `students` (5), `street_fighters` (7), and `workers` (5).
- **Added** unified **`militia`** unit pool (`17` cubes, Power `1`).
- **Retained** **`army`** unit pool (`4` cubes, Power `2`, locked until `R04`, nerfed to Power `1` if Pal Maleter is arrested).
- **Retained** total finite pool (`21` cubes) and per-stronghold stacking cap (`max 4` Revolutionary cubes per node).
- **Retained** all 4 **Card Faction Tags** (`Students`, `Street Fighters`, `Workers`, `Army`) on cards for Ops bonuses/discounts.
- **Updated** initial setup, card text (`R01`, `R05`, `R11`), Morning Headlines (Days `1`, `2`, `4`, `5`), and the Miskolc Workers' Train Dawn bonus to spawn `militia` instead of civilian sub-types.
- **Physical Tabletop Color/Shape Alignment (Optional UI Theme):**
  - Cubes = Revolutionaries (`Turquoise` Militia, `Light Green` Army)
  - Discs = Enemies (`Purple` AVH, `Red` Soviet Armor)
  - Natural Cubes = Track Markers (Turn, Alarm, Legacy, Supply)

## 2. Five Engine & Rules Bug Fixes
1. **Hidden Kremlin Alarm Chits (`8/9/10` -> `7/8/9`):**
   - Prevents collision with the instant-defeat rule (`Alarm == 10` before Day 9 / Oct 31).
2. **`W06 Kadar's Counter-Government` Timing:**
   - Previously placed at the bottom of the 6-card Phase 2 deck, causing it to fire on Day 11 (Nov 2) during a 16-impulse Phase 2.
   - **Fix:** Hold `W06` out of the Phase 2 deck until **Day 12 (Nov 3) Dawn**, then insert it at the bottom of the Phase 2 draw pile (or force-trigger on Day 13 Dawn if not yet drawn).
3. **Clear Fortifications on Stronghold Flip:**
   - When a Budapest stronghold flips from Revolutionary to Soviet or AVH control, immediately reset its `fortifications` count to `0`.
4. **Supply Cap (`Max 5`):**
   - Clamped `supply` to `[0, 5]` so players cannot infinitely bank Supply in Phase 1 and ignore Phase 2 isolation/lifelines.
5. **Day 13 (Nov 4) Headline Fallback:**
   - *Operation Whirlwind Unleashed* shifts *Margaret Bridge* 1 step toward Soviet (`barricaded -> open -> soviet`).
   - **Fix:** If *Margaret Bridge* is already `soviet`, place `+1` Soviet Armor in **Parliament** instead.

## 3. Data & Asset Notes
- `data/game_config.json`, `data/map.json`, and `data/cards.json` are drop-in replacements for v1.
- `assets/map_v2.png` is included for reference, though its baked-in bottom-right text still reflects the pre-streamline pool (`5/7/5/4`) and `[8/9/10]` chits. Always render the live HUD and tooltips from `data/game_config.json`.
