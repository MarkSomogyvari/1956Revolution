# Changelog — v3.0 (Streamlined Units + No Bridge States + Patched)

This update package can be applied directly over **v1 (non-streamlined)** or **v2 (streamlined)** implementations of **1956: The Hungarian Revolution**.

## 1. Cut Bridge States & Twilight Bridge Isolation Completely (New in v3)
- **Removed** the `bridges` state machine (`Open / Barricaded / Soviet`), bridge status tiles, and bridge nodes from the tactical graph.
- **Direct Danube Adjacency:** Strongholds across the Danube now connect directly as normal tactical routes:
  - `szena_square` <-> `parliament` *(Margaret Bridge)*
  - `buda_castle` <-> `radio_building` *(Chain Bridge)*
  - `moricz_zsigmond` <-> `corvin_kilian` and `moricz_zsigmond` <-> `csepel_island` *(Southern Bridges)*
- **Removed Twilight Bridge Isolation Check:** Twilight & Attrition now consists solely of the **Radio Building Check** (`+1 Legacy`; in Phase 2, discard 1 Soviet AI card unless `R14 Suez Crisis` fired).
- **Action Menu Updates:**
  - Renamed **Barricade** -> **Fortify** (`1 Op`: add `+1` Fortification to a Revolutionary stronghold, `max 3`).
  - Updated **Street Fighters** Move bonus: Move up to **`3` cubes** (instead of `2`).
- **Card & Headline Updates:**
  - **`R09 Soviet Tactical Pullback`:** Remove 2 Soviet Armor from Budapest; gain 1 free **Fortify** action on any Revolutionary stronghold.
  - **`R16 Barricade the Danube`:** Add `+1` Fortification (`max 3`) to up to **2 different Budapest strongholds**.
  - **`R20 Severed Communications`:** Discard 1 random card from hand. Units cannot move across the Danube (`Buda` <-> `Pest`) this day.
  - **`W04 Bridgehead Push` (Phase 2 AI):** Place `1` Soviet Armor in the first Revolutionary-controlled **Buda** stronghold (priority: `szena_square -> buda_castle -> moricz_zsigmond`; fallback: `parliament`) and immediately resolve a Strength-3 Soviet Attack there.
  - **Day 13 Headline (*Operation Whirlwind Unleashed*):** Place `+1` Soviet Armor at **Parliament** and `+1` Soviet Armor at **Corvin/Kilian**.

## 2. Streamlined Revolutionary Units (v2, Retained in v3)
- **2 Revolutionary Unit Types:** `militia` (`17` cubes, Power `1`, Turquoise) and `army` (`4` cubes, Power `2` or `1` if Maleter arrested, Light Green).
- **2 Enemy Unit Types:** `avh` (`12` discs, Power `1`, Purple) and `soviet_armor` (`12` discs, Power `2`, Red).
- **Total Pool & Stacking:** `21` Revolutionary cubes max; `max 4` Revolutionary cubes per node.
- **Retained all 4 Card Faction Tags** (`Students`, `Street Fighters`, `Workers`, `Army`) for Ops bonuses/discounts.

## 3. Core Engine & Rules Fixes (v2, Retained in v3)
1. **Hidden Kremlin Alarm Chits:** `[7, 8, 9]` (never collides with `Alarm == 10` before Day 9 instant defeat).
2. **`W06 Kadar's Counter-Government` Timing:** Held out of Phase 2 deck on Days 10–11; inserted at bottom of draw pile on **Day 12 (Nov 3) Dawn** (moved to top on Day 13 Dawn if still unplayed).
3. **Clear Fortifications on Stronghold Flip:** Reset `fortifications = 0` whenever a node flips from Revolutionary to Soviet/AVH.
4. **Supply Cap (`Max 5`):** Clamp all Supply gains to `[0, 5]`.
