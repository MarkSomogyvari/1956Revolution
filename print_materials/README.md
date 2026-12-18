# Print & Play Materials — 1956: The Hungarian Revolution (v3.1)

This folder contains the print-ready PDFs, downloaded historical photographs, source HTML sheets, and attributions for the physical tabletop version of **1956: The Hungarian Revolution**.

## Files in This Folder

| File | Paper Size | Contents |
| :--- | :--- | :--- |
| `01_Board_A3_Landscape.pdf` | **A3 Landscape** (`420 × 297 mm`) | Full **v3.1 game board** ([assets/map_v3.jpeg](../assets/map_v3.jpeg)) with direct Danube adjacency, `Hidden Alarm Chit Space: [7 / 8 / 9]`, `17 Rebels, 4 Army • Max 4 per node`, `Supply Cap 5`, Hungary city labels & Outskirts `BREACH` badges, stronghold trait ribbons, and Phase 2 `-2 Supply/night` upkeep reminder. |
| `02_Rulebook_A4.pdf` | **A4 Portrait** (`210 × 297 mm`) | Complete official **v3.1** rulebook & field manual using **Rebels** terminology, including Section 4.4 Phase 2 Encirclement Upkeep, `Fortify`, direct Danube crossings, and back-cover Combat & Twilight Player Aid. |
| `03_Cards_Cutout_A4.pdf` | **A4 Portrait** (`210 × 297 mm`) | All **20 Revolutionary cards (`R01–R20`)** + **12 Soviet/ÁVH AI cards (`S01–S06`, `W01–W06`)** + reference & spare slots in a **3×3 poker-size (`63 × 88 mm`)** grid with corner cut marks and matching duplex card back sheets. |
| `04_Day_Start_Event_Cards_A4.pdf` | **A4 Portrait** (`210 × 297 mm`) | All **13 Day-Start Event / Morning Headline cards (`Oct 23 – Nov 4`)** laid out **4 per A4 page (`92 × 132 mm`, `2×2` grid)** with authentic 1956 Budapest archival photographs, plus 3 tabletop cutout/reference cards (Hidden Alarm Chits `7/8/9`, Fortification/Pin/ÁVH Hub chits, Turn & Combat/Upkeep aids) and a matching duplex back sheet. |
| `historical_photos/` | JPEG (`day01.jpg–day13.jpg`) | Authentic 1956 Hungarian Revolution archival photographs downloaded from Wikimedia Commons (Fortepan, Anefo, ETH-Bibliothek). |
| `PHOTO_CREDITS.md` | Markdown | Full archival attribution, Wikimedia Commons URLs, and licenses for all 13 Day-Start Event photos. |

## Printing & Assembly Tips

- **Scale:** Always print at **Actual Size (100%)** in your PDF viewer/printer dialog. Do **not** use "Fit to Page" or "Shrink to Printable Area" for `03_Cards_Cutout_A4.pdf` or `04_Day_Start_Event_Cards_A4.pdf`, so the `63 × 88 mm` cards fit standard poker sleeves (`63.5 × 88 mm`).
- **Board (`01_Board_A3_Landscape.pdf`):** Print on **A3 matte cardstock (200–250 gsm)** or mount onto chipboard.
- **Game Cards & Day-Start Cards:** Print on **300 gsm satin/matte cardstock**, or print fronts on heavy paper and place in sleeves with `03` Sheet 4 / Sheet 7 or `04` Sheet 5 printed as duplex backs (flip on **Long Edge**).
- **Physical Cubes / Tokens:** You will need **17 Turquoise cubes** (Rebels), **4 Light Green cubes** (Reformist Army), **12 Purple discs** (ÁVH), **12 Red discs** (Soviet Armor), 4 track cubes, and **1 six-sided die (`1d6`)** — printable chits for Hidden Alarm thresholds (`7/8/9`), Fortifications, Pins, and ÁVH Hub blockades are included on Sheet 4 of `04_Day_Start_Event_Cards_A4.pdf`.

## Regenerating the PDFs

From the repository root:

```bash
node scripts/buildPrintMaterials.mjs
```
