# Antigravity Migration Guide & Patch Prompt

Drop this folder into your workspace and paste the prompt below into Antigravity to apply the v2 update cleanly over your existing implementation.

---

## Copy-Paste Prompt for Antigravity

> Apply the v2 update package located in `1956_revolution_update_v2/` over our current implementation of **1956: The Hungarian Revolution**. Read `CHANGELOG_v2.md`, `docs/RULEBOOK.md`, and all three updated JSON files in `data/` before making code changes.
>
> Perform the following exact refactors and bug fixes:
>
> 1. **Replace Data Files:** Replace our existing `cards.json`, `map.json`, and `game_config.json` with the v2 versions from `data/`.
> 2. **Streamline Revolutionary Unit State (4 -> 2 types):**
>    - Refactor node unit counts, pool tracking, initial setup, move/mobilize modals, and combat strength calculations to use only two Revolutionary unit types: `militia` (pool: 17, power: 1) and `army` (pool: 4, power: 2, drops to 1 if `maleter_arrested` is true).
>    - Keep the 4-cube per-stronghold stacking cap (`militia + army <= 4`) and total finite pool (`21`).
>    - **Keep all 4 Card Faction Tags** (`Students`, `Street Fighters`, `Workers`, `Army`) on cards and preserve all their Ops action bonuses/discounts (e.g., Students 1-Op Political Reform, Street Fighters barricaded bridge crossing & 1-Op/+2 ambush in Corvin/Szena, Workers 2x Mobilize in Csepel & +1 Supply on hub clear, Army +1 combat and ability to mobilize Army cubes once `R04` is played).
>    - Update Mobilize logic: non-Army cards place `1` `militia` (or `2` `militia` in Csepel for `Workers`); `Army` cards (after `R04`) place `1` `army` (or fall back to `1` `militia` if Army is locked or pool is empty).
>    - Update all card handlers (`R01`, `R05`, `R11`), Morning Headlines (Days 1, 2, 4, 5), and the Miskolc Dawn train bonus to spawn `militia`. Keep `R04` spawning `1` `army`.
> 3. **Fix Hidden Kremlin Alarm Chits:** Update the random/hidden Phase 2 trigger threshold pool from `[8, 9, 10]` to `[7, 8, 9]` so it never conflicts with the `Alarm == 10` before Day 9 instant-defeat condition.
> 4. **Fix `W06 Kadar's Counter-Government` Timing:** Exclude `W06` from the Phase 2 Soviet AI deck on Days 10–11. At **Day 12 (Nov 3) Dawn**, insert `W06` at the bottom of the active Phase 2 draw pile (and if somehow still unplayed at Day 13 Dawn, place it on top so it fires on Nov 4).
> 5. **Clear Fortifications on Stronghold Flip:** In the combat/control-flip handler, whenever a stronghold flips from Revolutionary to Soviet or AVH control, immediately set `fortifications = 0`.
> 6. **Enforce Supply Cap (`Max 5`):** Clamp all Supply gains throughout the engine (Dawn, Headlines, Reserve, Workers hub clear, etc.) to `Math.min(5, supply + delta)` (or equivalent).
> 7. **Day 13 Headline Fallback:** In the Day 13 (*Operation Whirlwind Unleashed*) Headline handler, if `margaret_bridge` is already `soviet`, spawn `+1` Soviet Armor at `parliament`.
> 8. **UI & HUD Cleanup:** Update the unit legend, reserve pool counter, and node piece badges to display only `Militia (17)` and `Army (4)` (plus `AVH` and `Soviet Armor`), and display `Supply (X / 5)`. Keep the card faction badges intact.
> 9. **Verification:** Run/update unit tests or a quick automated simulation check verifying: (a) initial board has 8 Militia + 0 Army, (b) Supply never exceeds 5, (c) flipping a fortified node clears fortifications, (d) `W06` does not appear before Day 12, and (e) hidden alarm threshold is in `{7, 8, 9}`.
