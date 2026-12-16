# Dual-Board Map Specification

## 1. Main Board: Budapest (Point-to-Point Urban Map)
Split vertically by the **Danube River** into **Buda (West)** and **Pest (East)**.

| Location | Side | Phase 1 Role (The Uprising) | Phase 2 Role (The Siege) |
| :--- | :--- | :--- | :--- |
| **Parliament (Kossuth Sq)** | Pest | Government seat; required to pass *16 Points* reforms. | Must be held to prevent immediate political collapse; generates daily Legacy. |
| **Radio Building** | Pest | First flashpoint (Oct 23); heavily guarded by ÁVH. | Controls **International Attention**; broadcasting slows Soviet aggression. |
| **Corvin Passage & Kilian Barracks** | Pest | Barracks starts neutral/army; flipping brings **Pál Maléter**. | Anti-tank kill-zone; narrow streets give *Street Fighters* a combat bonus against armor. |
| **Köztársaság Square (Party HQ)** | Pest | ÁVH stronghold that spawns enemy patrols. | Clearing stops ÁVH raids, but triggers high-risk *Lynchings* event (Alarm spike). |
| **Csepel Island** | Pest (South) | Industrial hub; Workers' Councils generate Supply & Militia. | Hardest stronghold to crack; historically held out past Nov 4. |
| **Széna Square** | Buda (North) | Controls western transit; receives aid from Győr. | Primary western barricade; guards Margaret Bridge approach. |
| **Móricz Zsigmond Circus** | Buda (South) | Key southern intersection. | Blocks Soviet flanking maneuvers aimed at Buda's rear and southern bridges. |
| **Buda Castle / Bem Square** | Buda (Center) | Starting point of Oct 23 student march. | Elevated defensive fallback point overlooking the river. |

## 2. The Danube Bridges (Connector Nodes)
Three bridge nodes link Buda and Pest. Each bridge has three states: **Open**, **Barricaded**, or **Soviet-Controlled**.
* **Margaret Bridge (North):** *Széna Square* ↔ *Parliament*
* **Chain Bridge (Center):** *Buda Castle* ↔ *Radio Building*
* **Southern Bridges (Petőfi / Szabadság):** *Móricz Zsigmond Circus* ↔ *Corvin/Kilian* & *Csepel Island*

**Bridge Trade-off:** Barricading a bridge blocks Soviet armored columns from crossing for 1 turn, **but** severs Revolutionary supply and reinforcement lines between Buda and Pest.

## 3. Secondary Board: Hungary (4 Radial Tracks)
Four converging tracks, each with 3 spaces (*Border* → *Regional Hub* → *Budapest Outskirts*):
1. **Northeast Track:** *Záhony Border* → *Debrecen* → *Miskolc* (Main Soviet invasion highway; Miskolc supplies Militia/Morale in Phase 1).
2. **East / Plains Track:** *Szolnok* → *Kecskemét* → *Tököl Airfield* (High-speed tank corridor; Tököl is the Soviet staging ground and Maléter trap).
3. **West Track:** *Austrian Border* → *Győr* → *Komárom* (Strategic lifeline; Győr supplies Food/Supply and International Attention).
4. **South Track:** *Pécs* → *Székesfehérvár* (Secondary industrial/mining support; southern Soviet pincer).

## 4. Board-to-Board Mechanical Linkages
* **Phase 1 (Supply Pipeline):** Controlled Regional Hubs send resources to their paired Budapest entry hub at Dawn (*Győr* → *Széna Sq.*, *Miskolc* → *Pest*, etc.).
* **Phase 2 (Spawn Engine):** When a Soviet column reaches a track's **Outskirts** space, it unlocks a live Soviet Entry Point on the Budapest board:
  * *Northeast Outskirts* → Spawns adjacent to **Parliament** & **Köztársaság Sq.**
  * *East Outskirts* → Assaults **Corvin/Kilian** & **Csepel Island**.
  * *South Outskirts* → Hits **Móricz Zsigmond Circus**.
  * *West Track Cut* → Drops **International Attention** and spawns Soviets behind **Széna Square**.
