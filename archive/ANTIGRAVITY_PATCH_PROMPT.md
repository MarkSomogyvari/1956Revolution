# Antigravity Migration Guide & Patch Prompt (v3.0)

Extract this folder into your workspace (and save the v3 board image into `assets/map_v3.png` if replacing the background map), then paste the prompt below into Antigravity.

---

## Copy-Paste Prompt for Antigravity

> Apply the **v3.0 update package** located in `1956_revolution_update_v3/` over our current implementation of **1956: The Hungarian Revolution**. Read `CHANGELOG_v3.md`, `docs/RULEBOOK.md`, and all three updated JSON files in `data/` before making code changes.
>
> Perform the following exact refactors and bug fixes:
>
> 1. **Replace Data Files:** Replace our existing `cards.json`, `map.json`, and `game_config.json` with the v3 versions from `data/`.
> 2. **Remove Bridge States & Twilight Bridge Isolation Completely:**
>    - Delete all bridge state tracking (`open / barricaded / soviet`), bridge UI overlays/badges, and bridge-flipping actions.
>    - Use the direct node-to-node `neighbors` graph in `data/map.json` (Danube crossings are now normal edges between `szena_square <-> parliament`, `buda_castle <-> radio_building`, and `moricz_zsigmond <-> corvin_kilian / csepel_island`).
>    - Remove the Twilight **Bridge Isolation Check** and supply-tracing graph logic completely. Twilight now only runs the **Radio Building Check** (`+1 Legacy`; in Phase 2, discard 1 Soviet AI card unless `R14` is active).
>    - Rename the **Barricade** action to **Fortify** (`1 Op`: `+1` Fortification on a Revolutionary stronghold, `max 3`).
>    - Update **Street Fighters** Move bonus: allows moving up to **`3` cubes** (instead of `2`).
>    - Update card & headline handlers:
>      - `R09`: Remove 2 Soviet Armor from Budapest + 1 free **Fortify** on a Revolutionary stronghold.
>      - `R16`: Add `+1` Fortification (`max 3`) to up to 2 different Budapest strongholds.
>      - `R20`: Discard 1 random card; prevent Move actions where `origin.side !== destination.side` (`Buda` vs `Pest`) for the rest of the day.
>      - `W04` (*Bridgehead Push*): Target first Revolutionary-controlled Buda stronghold (`szena_square -> buda_castle -> moricz_zsigmond`; fallback `parliament`), place `1` Soviet Armor there, and immediately resolve a Strength-3 Soviet Attack.
>      - **Day 13 Headline**: Place `+1` Soviet Armor at `parliament` and `+1` Soviet Armor at `corvin_kilian`.
> 3. **Streamline Revolutionary Unit State (4 -> 2 types):**
>    - Refactor node unit counts, pool tracking, initial setup, move/mobilize modals, and combat strength calculations to use only `militia` (pool: `17`, power: `1`) and `army` (pool: `4`, power: `2`, drops to `1` if `maleter_arrested`).
>    - Keep the 4-cube per-stronghold stacking cap (`militia + army <= 4`) and `21` total pool.
>    - **Keep all 4 Card Faction Tags** (`Students`, `Street Fighters`, `Workers`, `Army`) and their Ops bonuses/discounts.
>    - Update Mobilize, card handlers (`R01`, `R05`, `R11`), Morning Headlines (Days `1, 2, 4, 5`), and Miskolc Dawn train bonus to spawn `militia`. Keep `R04` spawning `1` `army`.
> 4. **Apply Core Engine Bug Fixes:**
>    - **Hidden Kremlin Alarm Chits:** Use `[7, 8, 9]` instead of `[8, 9, 10]`.
>    - **`W06 Kadar's Counter-Government` Timing:** Hold `W06` out of Phase 2 deck on Days 10–11; insert at bottom of Phase 2 draw pile on **Day 12 Dawn** (move to top on Day 13 Dawn if still unplayed).
>    - **Clear Fortifications on Flip:** Reset `fortifications = 0` whenever a stronghold flips from Revolutionary to Soviet/AVH control.
>    - **Supply Cap (`Max 5`):** Clamp all Supply gains to `Math.min(5, supply + delta)`.
> 5. **UI & HUD Cleanup:**
>    - Update the unit legend and reserve counters to `Militia (17)` and `Army (4)` (plus `AVH` and `Soviet Armor`), and display `Supply (X / 5)`.
>    - Remove any bridge status indicators/selectors from the map overlay and action modals.
> 6. **Verification:** Run/update automated tests or a quick simulation check verifying: (a) initial board has 8 Militia + 0 Army, (b) Supply never exceeds 5, (c) flipping a fortified node clears fortifications, (d) `W06` does not appear before Day 12, (e) hidden alarm threshold is in `{7, 8, 9}`, and (f) Danube nodes are directly adjacent with no bridge state checks or Twilight isolation attrition.
