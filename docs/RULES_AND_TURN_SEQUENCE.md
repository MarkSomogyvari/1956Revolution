# Rules & Turn Sequence

## 1. Card Anatomy
### Revolutionary Player Cards
* **Ops Value (1–3):** Action Points for the Action Menu.
* **Faction Tag:** *Students*, *Street Fighters*, *Workers*, or *Army*. Matching faction actions grant a +1 bonus or cost reduction.
* **Event Text:** Historical effect. Marked `★` if removed from game after firing.
* **Kremlin Alarm Icon (0–2):** Alarm increase when played as Event.
* **Friction / Crisis Cards (`⚠`):** ~30% of the deck. Can be played for Ops, **but their negative Event triggers anyway** unless suppressed.

### Soviet / ÁVH AI Cards
* **Two Decks:** *Phase 1: Garrison & ÁVH* (6 cards) and *Phase 2: Operation Whirlwind* (6 cards).
* **Fields:** `strength` (1–4), `activation_type`, `target_priority` (2-step deterministic tiebreaker), and `special_trigger`.

## 2. Daily Turn Sequence (1 Round = 1 Day)
1. **Dawn & Supply Phase**
   * Advance Turn Marker 1 day (Oct 23 → Nov 4).
   * Collect resources from controlled Hungary Regional Hubs.
   * Refill Player Hand to **5 cards** (drops to **4** in Phase 2; **3** on Nov 4 if *Kádár's Counter-Government* fires).
2. **Morning Headline**
   * Reveal 1 date-anchored Historical Headline event.
3. **Action Impulses (3 Impulses in Phase 1 / 4 Impulses in Phase 2)**
   * **Player Impulse:** Play 1 card for **Ops**, **Event**, or **Emergency Reserve** (discard for 1 Op + remove 1 Friction marker).
   * **Soviet AI Impulse:** Flip top card of active Soviet AI Deck and resolve `target_priority`.
     * *Phase 1 Rule:* While Kremlin Alarm is `0–2` (Normal), ignore Soviet Armor instructions; only ÁVH units attack.
4. **Twilight & Attrition Phase**
   * **Bridge Isolation Check:** Any Budapest stronghold cut off from both *Csepel Island* and *West Track (Győr)* loses 1 Supply/Morale.
   * **Radio Check:** If *Radio Building* is Revolutionary-controlled, gain **+1 Legacy** (and in Phase 2, discard 1 Soviet AI card unless *Suez Crisis* is active).
5. **Night / Victory Check**
   * Check immediate defeat conditions.
   * **Phase Transition:** At the end of **Oct 31** (or earlier if Kremlin Alarm ≥ 9), swap to *Phase 2: Operation Whirlwind* deck and place Soviet divisions on Eastern borders.
   * **End of Nov 4:** Tally final Legacy Score.

## 3. Action Menu (Spending Ops)
* **Mobilize (1 Op):** Place 1 Militia/Fighter in a controlled stronghold or Regional Hub (*Workers* tag: place 2 in *Csepel* or *Miskolc*).
* **Move / Reinforce (1 Op):** Move up to 2 units between adjacent spaces or across an **Open** bridge (*Street Fighters* tag: ignore 1 enemy ZOC).
* **Barricade (1 Op):** Flip a Danube Bridge to **Barricaded** or add +1 Fortification to a Budapest stronghold.
* **Assault / Ambush (1–2 Ops):** Attack an ÁVH garrison or Soviet column (*Street Fighters* get Molotov Ambush bonus in *Corvin/Kilian* and *Széna Sq.*).
* **Political Reform (2 Ops):** Requires *Parliament*. Gain **+2 Legacy**, increase **Kremlin Alarm +1** (*Students* tag: costs 1 Op).
* **Sabotage Railways (1 Op):** Push a Soviet column **back 1 space** on a Hungary Country Track.
