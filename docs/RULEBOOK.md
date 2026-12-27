# 1956: THE HUNGARIAN REVOLUTION
### Official Tabletop Rulebook & Field Manual (v3.1 — Streamlined)

> **Players:** 1 (Solo) · **Playing Time:** 30–40 Minutes · **Scale:** 13 Days (October 23 – November 4, 1956)
> **System:** Card-Driven Urban Siege & Asymmetric Resistance

---

## Historical Premise: The Tragic Legacy Engine

On October 23, 1956, 200,000 Hungarian students, workers, and citizens marched through Budapest demanding freedom, free elections, and the withdrawal of Soviet troops. Within days, the communist regime collapsed—until Moscow reversed course and launched **Operation Whirlwind** on November 4, sending armored divisions across the Danube to crush the uprising.

**You cannot defeat the Soviet Union militarily.** Instead, **1956: The Hungarian Revolution** models the strategic dilemma faced by Imre Nagy's government and the street fighters (*Pesti srácok*): survive until the end of **November 4** while maximizing **Legacy / Resonance**—building political legitimacy, keeping Free Radio Kossuth broadcasting to the world, and holding iconic strongholds when the tanks roll in.

---

## 1.0 Components & Piece Inventory

| Component | Quantity | Description |
| :--- | :---: | :--- |
| **Game Board** | 1 | Dual-sector map: **Budapest Tactical Sector** (left), **Hungary Strategic Sector** (right), 13-day **Turn Track**, **Kremlin Alarm** (`0–10`), **Legacy** (`0–20`), and **Supply** (`0–5`) tracks. |
| **Revolutionary Cubes** *(Finite Pool)* | **21** | **17** Turquoise *(Revolutionary Rebels, Power 1)* and **4** Light Green *(Reformist Army, Power 2)*. **Never exceed the physical pool.** |
| **Enemy Discs** | **24** | **12** Purple *(ÁVH Secret Police, Power 1 — includes 2 Hub Blockades)* and **12** Red *(Soviet Armor, Power 2 — includes 4 Hungary Track Columns)*. |
| **Track Markers** | 4 | Natural wood cubes for Turn, Kremlin Alarm, Legacy, and Supply. |
| **Fortification & Pin Markers** | ~12 | Cardstock Fortification chits (`max 3` per stronghold) and `PINNED` sniper markers. |
| **Hidden Alarm Chits** *(Optional)* | 3 | Face-down chits numbered **`7`**, **`8`**, and **`9`** (for historical uncertainty). |
| **Revolutionary Deck** | 20 | **8 Early** (`R01–R08`), **6 Mid** (`R09–R14`), and **6 Late** (`R15–R20`). |
| **Soviet / ÁVH AI Decks** | 12 | **6 Phase 1** (*Garrison & ÁVH*, `S01–S06`) and **6 Phase 2** (*Operation Whirlwind*, `W01–W06`). |
| **Morning Headlines** | 13 | Date-anchored historical events for **Oct 23 (`Day 1`)** through **Nov 4 (`Day 13`)**. |
| **Six-Sided Die (`1d6`)** | 1 | Used for Revolutionary Assaults and Soviet/ÁVH Attacks. |

> **Finite Cube Pool & Stacking Limit:** Your 21 Revolutionary cubes (`17` Rebels + `4` Army) are a hard physical limit. **No Budapest stronghold may hold more than 4 Revolutionary cubes** at any time.

---

## 2.0 Board Anatomy & Setup (October 23, 1956)

### 2.1 Initial Board Setup

Place pieces on the board before Day 1 begins (`8` Rebels on board, `9` in pool; `4` Army locked). The three Danube bridges (*Margaret*, *Chain*, and *Southern Bridges*) act as **normal tactical connection lines** between Buda and Pest.

| Location | Side / Track | Initial Control | Starting Units | Special Traits |
| :--- | :--- | :--- | :--- | :--- |
| **Buda Castle / Bem Sq.** | Buda | Revolutionary | `2` Rebels | Starting march hub |
| **Széna Square** | Buda | Revolutionary | `1` Rebel | Anti-Tank (`+1` vs Armor); West Lifeline entry |
| **Móricz Zsigmond Circus** | Buda | Revolutionary | `1` Rebel | Guards southern approaches |
| **Parliament (Kossuth Sq.)** | Pest | Revolutionary | `1` Rebel | **Vital** (loss = instant defeat); needed for Reforms |
| **Csepel Island** | Pest | Revolutionary | `2` Rebels | Supply origin; Workers tag mobilizes `2x` here |
| **Corvin / Kilian Barracks** | Pest | Neutral | `1` Rebel | Anti-Tank (`+1` vs Armor); Maléter flips via `R04` |
| **Radio Building** | Pest | ÁVH | `2` ÁVH | Generates `+1 Legacy` at Twilight when held |
| **Köztársaság Sq. (Party HQ)** | Pest | ÁVH | `2` ÁVH | Urban ÁVH stronghold |
| **Hungary Tracks (`NE`, `E`, `W`, `S`)** | Country | NE, W, S Held; E Unheld | Columns on space `0` (*Záhony*, *Szolnok*, *Austrian Border*, *Pécs*) | Győr (`W`) & Miskolc (`NE`) supply Budapest |

### 2.2 Markers & Decks Setup
1. **Tracks:** Set **Turn Marker** to `Day 1 (Oct 23)`, **Kremlin Alarm** to **`1`**, **Legacy** to **`0`**, and **Supply** to **`2`** *(maximum `5`)*. Keep **Reformist Army** marked *Locked* until `R04` is played.
2. **Hidden Invasion Threshold:** Shuffle the **`7`**, **`8`**, and **`9`** chits face-down, draw one blindly, and place it face-down on the Kremlin Alarm track (`9` is standard without hidden variance).
3. **Revolutionary Deck:** Shuffle only the **8 Early cards (`R01–R08`)** as the starting Draw Deck. Set **Mid (`R09–R14`)** and **Late (`R15–R20`)** aside.
4. **Soviet AI Deck:** Shuffle the **6 Phase 1 cards (`S01–S06`)**. Set Phase 2 (`W01–W06`) aside.

---

## 3.0 Card Anatomy

### 3.1 Revolutionary Player Cards
- **Ops Value (`1–3`):** Action Points spent on the Revolutionary Action Menu (Section 5.0).
- **Faction Tag:** *Students*, *Street Fighters*, *Workers*, *Army*, or *Friction*. Faction tags represent who is leading the impulse and grant special Ops bonuses or discounts (Section 5.0).
- **Event Text & Star (`*`):** Historical effect when played as an Event. One-Time cards are **removed from the game** after their Event resolves.
- **Kremlin Alarm Icon (`+1`, `+2`, `-1`):** Adjusts Kremlin Alarm immediately when played as an **Event**.
- **Friction / Crisis Cards (`!`):** (`R07`, `R08`, `R13`, `R14`, `R19`, `R20`). If played for **Ops**, their negative Event fires first! To avoid the penalty, discard them via **Emergency Reserve** and pay **`1 Supply`**.

### 3.2 Soviet / ÁVH AI Cards
- **Strength (`0–4`):** Combat modifier or pressure intensity.
- **Minimum Alarm (`min_alarm`):** In Phase 1, `S02` and `S05` require `Kremlin Alarm >= 3`. If Alarm is `0–2`, they stand down with no attack.
- **Target Priority:** Deterministic tiebreaker list.

---

## 4.0 Sequence of Play (The Daily Loop)

### 4.1 Step 1: Dawn & Supply
1. **Advance Day & Reset Daily Flags:** Advance Turn Marker 1 day. Clear all `PINNED` markers, *Radio Jammed*, *Buda–Pest Severed*, and the `1/day` Political Reform limit.
2. **Inject Card Waves:**
   - **Day 4 (Oct 26):** Shuffle **Mid-wave (`R09–R14`)** into the Revolutionary Draw Deck.
   - **Day 8 (Oct 30):** Shuffle **Late-wave (`R15–R20`)** into the Revolutionary Draw Deck.
   - **Day 12 (Nov 3):** Insert **`W06 Kádár's Counter-Government`** at the bottom of the Phase 2 Soviet AI Draw Deck *(if still unplayed on Day 13 Dawn, move it to the top)*.
3. **Collect Supply & Rebels** *(Supply is capped at **`5`**)*:
   - **West Track (Győr):** Gain **`+1 Supply`** if Győr is controlled, unblocked, and Soviet column `position < 1`.
   - **Csepel Workers' Council (`R05`):** Gain **`+1 Supply`** if `R05` is active and *Csepel Island* is controlled.
   - **Miskolc Workers' Train (Phase 1, Even Days 2/4/6/8):** If *Miskolc* is controlled, unblocked, and Soviet column `position < 2`, place **`+1` Rebel cube** on *Csepel Island* (respecting the 4-cube cap & pool).
4. **Refill Hand:**
   - **Phase 1 (Oct 23–31):** **5 cards**
   - **Phase 2 (Nov 1–4):** **4 cards** (**3 cards** on Nov 4 if `W06` fired)
   - *(Add `+1` card if `R12` granted a next-Dawn bonus.)*

### 4.2 Step 2: Morning Headline
Reveal and resolve the date's Headline:

| Day | Date | Headline | Tactical Effect |
| :---: | :--- | :--- | :--- |
| **1** | Oct 23 | **Students Gather at Bem Statue** | `+1` Rebel at *Parliament*; `+1` ÁVH at *Radio Building*. |
| **2** | Oct 24 | **Imre Nagy Named Prime Minister** | `+1` Rebel at *Corvin/Kilian*; `+1` Soviet Armor at *Köztársaság Sq.* |
| **3** | Oct 25 | **Bloody Thursday at Kossuth Sq.** | Kremlin Alarm **`+1`**; `+1` ÁVH at *Köztársaság Sq.* |
| **4** | Oct 26 | **General Strike Spreads Nationwide** | Mid wave enters deck; `+1` Rebel at *Csepel Island*; **`+1` Supply** (max 5). |
| **5** | Oct 27 | **National Unity Cabinet Formed** | **`+1` Legacy** if *Parliament* held; `+1` Rebel at *Széna Sq.* (if held). |
| **6** | Oct 28 | **Ceasefire & Dissolution of ÁVH** | Remove `1` ÁVH unit from Budapest; Kremlin Alarm **`+1`**. |
| **7** | Oct 29 | **Soviet Armor Pulls Back** | Remove `1` Soviet Armor unit from Budapest (to Tököl). |
| **8** | Oct 30 | **Battle for Köztársaság Square** | Late wave enters deck; **`+1` Legacy** if *Radio Building* held. |
| **9** | Oct 31 | **Moscow Votes for Intervention** | Kremlin Alarm **`+1`**. Phase 2 begins tonight if not yet active. |
| **10** | Nov 1 | **Neutrality Proclaimed at the UN** | **`+1` Legacy** if *Parliament* held; Northeast Track advances `1` space. |
| **11** | Nov 2 | **Armored Ring Tightens** | East Track advances `1` space; **`+1` Supply** (max 5) if West Track (*Győr*) is open. |
| **12** | Nov 3 | **Parley at Tököl Airfield** | Insert `W06` into Phase 2 deck. If Soviet column is at *Tököl Airfield*, **Pál Maléter is arrested** (Army drops to Power `1`); South Track advances `1`. |
| **13** | Nov 4 | **Operation Whirlwind Unleashed** | `+1` Soviet Armor at *Parliament*; `+1` Soviet Armor at *Corvin/Kilian*. |

### 4.3 Step 3: Action Impulses
Play **3 Impulses/day** in Phase 1, or **4 Impulses/day** in Phase 2:
1. **Player Impulse:** Play 1 card from your hand using one of the **3 Impulse Actions** — **Ops**, **Event**, or **Emergency Reserve** *(detailed with examples in Section 5.0)*. If your hand is empty, **Pass** to gain `+1 Supply` (max `5`).
2. **Soviet AI Impulse:** Flip top card of active Soviet AI Deck and resolve it (Section 7.0).

### 4.4 Step 4: Twilight (Radio Broadcast & Encirclement Upkeep)
- **Radio Building Check:** If *Radio Building* is held and not jammed: gain **`+1 Legacy`**. In Phase 2 (unless `R14` fired), discard `1` Soviet AI card from the deck (not `W06` if another card is available).
- **Encirclement Upkeep *(Phase 2 only)*:** Pay **`2 Supply`** (`paid = min(Supply, 2)`). If Supply cannot cover the full `2` points, remove **`1` Revolutionary cube** (Rebel or Army) from any Budapest stronghold for each point of shortfall (handling control flips or defeat if Parliament/all strongholds fall).

### 4.5 Step 5: Night Check & Phase 2 Transition
1. Check **Immediate Defeat** conditions (Section 8.1).
2. **Phase 2 Transition:** At the end of **Oct 31 (`Day 9`)** OR if **Kremlin Alarm >= threshold** (`9`, or hidden `7/8/9` chit):
   - Set **Phase = 2** (`4 Impulses/day`, hand size `4`).
   - Shuffle any remaining Mid/Late Revolutionary cards into your Draw Deck.
   - Replace the Soviet AI Deck with **Phase 2 (`W01–W05` shuffled; keep `W06` set aside until Day 12 Dawn)**.
   - Advance **Northeast** and **East** Soviet columns to at least space `1` (*Debrecen* and *Kecskemét*).
3. After **Day 13 (`Nov 4`)**, proceed to **Final Legacy Scoring** (Section 8.2).

---

## 5.0 Playing a Card: The 3 Impulse Actions

During each **Player Impulse**, choose **1 card** from your hand and play it using one of the **3 actions** below: **Ops**, **Event**, or **Emergency Reserve**.

### 5.1 Action 1: Play for Ops (Operations)

- Discard the card to receive **Action Points (Ops)** equal to its printed **Ops Value (`1–3`)**.
- Spend those Ops on one or more actions from the **Revolutionary Action Menu** below in any order (you may repeat actions; unspent Ops are lost at the end of the impulse).
- The card's **Faction Tag** (*Students*, *Street Fighters*, *Workers*, or *Army*) applies its discount or bonus for the entire impulse.
- Playing a card for Ops **ignores its Kremlin Alarm icon**.
- **Friction Warning (`!`):** If you play a **Friction card** (`R07`, `R08`, `R13`, `R14`, `R19`, `R20`) for Ops, its negative Event triggers immediately *before* you spend its Ops (and `*` One-Time Friction cards are removed from the game).

| Action | Base Cost | Rules & Limits | Faction Tag Bonus |
| :--- | :---: | :--- | :--- |
| **Mobilize** | **1 Op** | Place **1 Rebel cube** in any Revolutionary stronghold (`max 4` cubes/node, subject to pool), OR clear an ÁVH blockade on a Hungary Regional Hub. | **Workers:** Place **2 Rebels** in *Csepel Island*, or gain `+1 Supply` (max 5) when clearing a Hub. **Army** *(if unlocked)*: Place **1 Army cube** instead of a Rebel. |
| **Move / Reinforce** | **1 Op** | Move **up to 2 cubes** from an unpinned node to an adjacent node (`max 4` at destination). Cross-Danube (`Buda <-> Pest`) movement is blocked if `R20` is active. | **Street Fighters:** Move **up to 3 cubes**. |
| **Fortify** | **1 Op** | Add **`+1` Fortification** (`max 3`) to a Revolutionary stronghold. | — |
| **Assault / Ambush** | **2 Ops** | Attack an enemy-occupied node (Section 6.1). Requires local unpinned cubes OR adjacent connected unpinned Revolutionary stronghold. | **Street Fighters:** Costs **1 Op** and gains **`+2` combat** in *Corvin/Kilian* or *Széna Square*. **Army** *(if unlocked)*: **`+1` combat**. |
| **Political Reform** | **2 Ops** | Requires **Parliament** held & unpinned. Gain **`+2 Legacy`**, **Kremlin Alarm `+1`**. Limit: `1/day`, `3/campaign`. | **Students:** Costs **1 Op**. |
| **Sabotage Railways** | **1 Op** | Push a Soviet column **back 1 space** on any Hungary track (`position > 0`). | **Workers:** Also clears an ÁVH blockade on that track. |

> **Example Play — Playing for Ops:**
> Kremlin Alarm is at `6` (close to the hidden Phase 2 threshold). *Corvin/Kilian* holds `1` Rebel cube and `1` Soviet Armor disc (`0` Fortifications); adjacent *Csepel Island* holds `3` Rebel cubes (Revolutionary, unpinned). You play **`R02 Toppling the Stalin Statue`** (`2 Ops`, *Street Fighters*, `Alarm +1`) for **Ops**, discarding it and **ignoring** its `+1 Alarm` icon:
> **Op 1 (`1 Op` — Move / Reinforce):** Move `2` Rebel cubes from *Csepel Island* into *Corvin/Kilian* (*Street Fighters* lets you move up to `3`, but you leave `1` behind so *Csepel Island* stays controlled; *Corvin/Kilian* now has `3` Rebels, within the `4`-cube cap).
> **Op 2 (`1 Op` — Assault / Ambush):** Because the *Street Fighters* tag reduces Assault in *Corvin/Kilian* from `2 Ops` to `1 Op` and grants `+2` combat, you attack the Soviet Armor: `1d6 + 3` (local Rebels) `+ 1` (adjacent support from *Csepel Island*) `+ 1` (*Corvin/Kilian* Anti-Tank vs. Armor) `+ 2` (*Street Fighters* Ambush) = **`1d6 + 7`** vs. Target Defense `4 + 2` (Soviet Armor) = **`6`**. Even rolling a `1` yields `8 >= 6`, destroying the Soviet Armor and securing *Corvin/Kilian*.

### 5.2 Action 2: Play for Event (Historical Effect)

- Resolve the card's printed **Event Text** in full (you do **not** gain Ops from the card).
- Immediately adjust **Kremlin Alarm** by the card's printed Alarm icon (`+1`, `+2`, or `-1`).
- Check any printed prerequisite before playing (e.g., `R10` and `R15` require controlling *Parliament*; `R18` requires **Nov 4** and holding *Parliament* or *Radio Building*).
- **One-Time Star (`*`):** If the card bears a star (`*`), **remove it from the game permanently** after resolving. Otherwise, place it in the Revolutionary Discard Pile. *(You never voluntarily play a Friction card solely for its Event.)*

> **Example Play — Playing for Event:**
> On Day 2 (Oct 24), *Corvin/Kilian* is still Neutral with `1` Rebel, and Kremlin Alarm is at `1`. You play **`R04 Pál Maléter Switches Sides`** (`3 Ops`, *Army*, `Alarm +1`, `*` One-Time) for its **Event** instead of taking `3 Ops`:
> *Corvin/Kilian* immediately flips to Revolutionary control, you place **`1` Reformist Army cube** (Power `2`) there, and the **Reformist Army** pool unlocks (future *Army* cards can now mobilize the remaining `3` Army cubes and gain `+1` combat). You advance **Kremlin Alarm** from `1` to `2` (`+1`), and because `R04` is a `*` One-Time card, you **remove it from the game**.

### 5.3 Action 3: Play for Emergency Reserve (Logistics & Crisis Control)

- Discard the card (never removed from the game, even if marked `*`) to gain **`1 Op`** (usable on any `1-Op` action from the Action Menu) plus crisis/logistics support:
  - **Non-Friction Card:** Automatically clear **`1` active board debuff** in priority order: (1) remove a `PINNED` marker from a stronghold (`R08`), else (2) clear *Buda–Pest Severed* (`R20`), else (3) clear *Radio Jammed*. If **no debuff is active**, gain **`+1 Supply`** (capped at `5`).
  - **Friction Card (`!`):** Spend **`1 Supply`** to **suppress its negative Event** completely while still gaining **`1 Op`** (and clearing `1` active debuff if one is present; you do *not* gain `+1 Supply`). If you have **`0 Supply`**, the Friction Event still triggers before your `1 Op`.

> **Example Play — Playing for Emergency Reserve:**
> **Suppressing a Friction Card:** On Day 6, you draw **`R14 The Suez Crisis`** (`2 Ops`, *Friction*, `Alarm +2`). Playing it for Ops would spike Kremlin Alarm `+2` and permanently disable *Radio Building*'s Phase 2 AI-discard ability. Instead, you play `R14` as **Emergency Reserve**: you pay **`1 Supply`** to cancel the Event, discard `R14`, and spend the **`1 Op`** to **Fortify** *Parliament* (`+1 Fortification`).
> **Generating Supply / Clearing a Debuff:** On Day 11 (Phase 2), *Győr* is blocked and you have only `1 Supply` heading into Twilight's `-2 Supply` Encirclement Upkeep. With no active debuffs on the board, you play **`R11 Transdanubian National Council`** (`2 Ops`) as **Emergency Reserve** — gaining **`+1 Supply`** (reaching `2 Supply` to cover upkeep without losing cubes) plus **`1 Op`** to **Fortify** *Corvin/Kilian*.

---

## 6.0 Combat & Outskirts Breaches

### 6.1 Revolutionary Assault Formula
`Total Attack = 1d6 + Local Rev Strength + Local Fortifications + Support (+1) + Modifiers`
- **Local Rev Strength:** `1` per Rebel cube; `2` per Army cube (`1` if Pál Maléter was arrested).
- **Target Defense:** `4 + Enemy Strength` (`1` per ÁVH, `2` per Soviet Armor).
- **Hit (`Total Attack >= Target Defense`):** Remove `1` Enemy unit (ÁVH first; `2` units on `Target Defense + 3`). If cleared, flip control to Revolutionary (advance `1` supporting cube if empty).
- **Miss:** On a natural `1` or `2`, lose `1` local Revolutionary cube (if any).

### 6.2 Soviet / ÁVH Attack Formula
`Enemy Attack = 1d6 + Card Strength + Soviet Tanks in Space (max +2)`
`Revolutionary Defense = 3 + Local Rev Strength + Local Fortifications`
- **Hit (`Enemy Attack >= Revolutionary Defense`):**
  - If Fortifications > 0: remove `1` Fortification *(on `Defense + 4`, remove `1` Fortification AND `1` Revolutionary cube)*.
  - If Fortifications == 0: remove `1` Revolutionary cube.
  - **Control Flip:** If `0` Revolutionary cubes remain, the stronghold flips to Soviet/ÁVH control and **all Fortifications there are immediately removed**.

### 6.3 Outskirts Breach Spillover (Phase 2)
When `W01` or `W02` advances a Hungary track already at its Outskirts space, find the first non-Soviet stronghold along its path (fallback: *Parliament*), place `1` Soviet Armor there, and resolve a Strength-3 Soviet Attack:
- **Northeast:** `Köztársaság Sq. -> Parliament`
- **East:** `Corvin/Kilian -> Radio Building -> Parliament`
- **West:** `Széna Square -> Parliament`
- **South:** `Móricz Circus -> Buda Castle -> Parliament`

---

## 7.0 Soviet / ÁVH AI Card Reference
*(See `data/cards.json` for full machine-readable priorities.)*
- **Phase 1 (`S01–S06`):** `S02` and `S05` stand down if `Alarm < 3`.
- **Phase 2 (`W01–W06`):** `W01–W05` form the initial Phase 2 deck. **`W06` (*Kádár's Counter-Government*)** is held aside until **Day 12 (Nov 3) Dawn**, then placed at the bottom of the deck (or top on Day 13 Dawn if unplayed).

---

## 8.0 Winning, Losing & Final Legacy Scoring

### 8.1 Immediate Defeat
1. **Parliament Falls** to Soviet or ÁVH control.
2. **Total Collapse:** `0` Budapest strongholds remain Revolutionary-controlled.
3. **Premature Suppression:** **Kremlin Alarm reaches `10`** before Oct 31 (`Day < 9`).

### 8.2 End-of-Campaign Scoring (End of Nov 4)
Add **Stronghold Defiance Bonuses** to your Legacy track:
- **Corvin/Kilian:** `+2` | **Széna Square:** `+2` | **Csepel Island:** `+2` | **Radio Building:** `+1` | **Győr Open:** `+1`

| Total Legacy | Historical Rating |
| :---: | :--- |
| **0 – 3** | *Silent Suppression* |
| **4 – 7** | *Flickering Flame* |
| **8 – 12** | *Defiant Memory* |
| **13 – 17** | *Historic Democratic Breakthrough* |
| **18+** | *Immortal Beacon of 1956* |
