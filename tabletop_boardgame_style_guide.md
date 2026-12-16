# Tactile Web Tabletop Boardgame Style & Architecture Guide

**Origin Reference:** *1793: Year II — Patriots & Traitors*  
**Purpose:** A transferable blueprint for transforming browser-based strategy/card-driven games from "SaaS dashboards" into tactile, physical-feeling digital boardgames—without requiring a 3D engine like Unity, Godot, or Three.js.

---

## 1. Core Design Philosophy: "Tabletop, Not Dashboard"

Web prototypes often break boardgame immersion because they inherit web-app defaults. Replace these five anti-patterns with physical tabletop equivalents:

| Web-App Anti-Pattern | Why It Breaks Immersion | Tabletop Replacement |
| :--- | :--- | :--- |
| **Full `innerHTML` / DOM wipes** | Destroys elements every click; pieces vanish and reappear instead of moving. | **Persistent spatial anchors + event choreography** so pieces arc across the table. |
| **Uniform CSS grid cards & text pills** | Looks like an admin dashboard (`JAC 2`, `FEU 1` badges in boxes). | **Illustrated map boards** with translucent region plaques and **2.5D wooden cubes**. |
| **Synchronous bot / upkeep resolution** | Turns resolve in `0ms`, forcing players to read a text log to understand what happened. | **Atomic `TabletopEvent` queue** with readable opponent card flips, staggered drops, and foley audio. |
| **Accordion / inline form buttons** | Clicking a card to open a list of text buttons feels like filling out a form. | **Fanned hand + dual interaction**: click-to-lift action tray *or* pointer drag-and-drop onto board targets. |
| **Multi-screen scrolling page** | A real boardgame sits completely in front of you on one table. | **Single-screen `1440×900` viewport budget** (`overflow` avoided on desktop; log tucked into a slide-over folio drawer). |

---

## 2. Visual Design System & Material Palette

### A. Layered Depth Hierarchy
Think in four physical z-planes, each with distinct lighting and edge thickness:
1. **Table Surface (Base Canvas):** Dark walnut/mahogany wood with a warm **candlelight radial vignette** centered on the play area (`rgba(212, 160, 86, 0.14)` fading into deep shadow `rgba(12, 7, 4, 0.78)`) plus subtle directional wood grain stripes.
2. **Mounted Cardboard Boards:** Warm aged parchment surfaces framed with a **multi-layered bottom bevel** (`0 2px 0 #5b452a, 0 5px 0 #3f2e1b`) and deep table drop shadow (`0 14px 28px rgba(0,0,0,0.55)`).
3. **Translucent Board Plaques:** `rgba(251, 245, 230, 0.89)` + `backdrop-blur-[1px]` so illustrated map streets, rivers, and topography remain subtly visible behind districts while text and pieces stay razor-sharp.
4. **Elevated Pieces, Cards & Folios:** Hand cards, dragged ghosts, staged center cards, and broadsheet modals cast deeper shadows as they lift off the table.

### B. Color Tokens & Typography (`src/index.css` / `index.html`)
Pair an **engraved display serif** (`Cinzel`, weights `600/700/800`) for headers, card titles, VP badges, and map labels with a **classic book serif** (`Crimson Pro`, regular & italic) for flavor quotes, rules, and chronicle prose.

```css
:root {
  --table-walnut: #23160f;
  --table-walnut-light: #362216;
  --parchment: #f3ead3;
  --parchment-card: #fbf6e8;
  --parchment-aged: #e4d4b3;
  --ink: #1e1813;
  --ink-muted: #584b3c;
  --brass: #c49a3a;
  --brass-dark: #7e5d19;
  --border-aged: #b9a27b;

  /* Muted historical faction pigments (each paired with a darker edge shade for 2.5D bevels) */
  --faction-crimson: #9e2a2b;      /* dark: #691819 */
  --faction-navy: #1d3557;         /* dark: #102036 */
  --faction-ochre: #b58300;        /* dark: #7a5700 */
  --faction-emerald: #2d6a4f;      /* dark: #1b4332 */
}
```

### C. Pressable Tactile Controls & Candlelight Highlights
Buttons should feel like stamped brass plates, wax seals, or heavy cardstock—never flat web buttons:
- **Bottom lip + top specular highlight:** `box-shadow: 0 2px 0 <dark-edge>, 0 3px 6px rgba(0,0,0,0.35), inset 0 1px 0 rgba(255,255,255,0.45)`.
- **Physical press:** `hover` lifts `-1px`; `active` depresses `+1px` and collapses the bottom lip shadow to `1px`.
- **Targetable glow (`target-glow`):** Warm amber candlelight pulse (`rgba(212, 155, 53, 0.75)` ↔ `rgba(245, 195, 85, 0.75)`) instead of harsh neon borders.

---

## 3. Physicalizing Boardgame Components

### A. 2.5D Wooden Cubes & Consolidation Blocks (`src/components/WoodenCube.tsx`)
Render individual physical pieces rather than plain numeric counters:
- **Bevel & Shadow Recipe:**
  ```tsx
  style={{
    width: size,
    height: size,
    backgroundColor: fac.color,
    borderRadius: 2.5,
    border: '1px solid rgba(0,0,0,0.32)',
    boxShadow: `inset 1px 1px 0 rgba(255,255,255,0.35), 0 2px 0 ${fac.darkColor}, 1px 2px 3px rgba(0,0,0,0.42)`,
    transform: `rotate(${rotation}deg)`,
  }}
  ```
- **Deterministic Jitter:** Rotate each cube slightly (`-6°` to `+6°`) using a pure hash of its index and faction char code so clusters look hand-placed without shimmering on re-renders.
- **Automatic 5-Unit Blocks:** Whenever a faction has `>= 5` pieces in one space, condense groups of 5 into a slightly larger stamped `5`-block (`size + 7`) plus single cubes and a crisp numeric total alongside, keeping crowded regions readable.

### B. Aspect-Locked Illustrated Maps + Interactive SVG Overlays
Never squash or heavily crop illustrated cartography to force it into an arbitrary grid column:
1. **Lock Native Artwork Aspect Ratios:**
   - Landscape maps (`3:2`, e.g., `760×507`): render in an exact `aspect-[3/2]` container so ornate double borders and corner compass roses remain 100% intact.
   - Portrait maps (`3:4`, e.g., `450×600`): rather than stretching or cropping top/bottom edges inside a wide column, keep the map in an `aspect-[3/4]` frame and pair it **side-by-side inside the same mounted board** with a slim **Threat / Legend Ledger** (e.g., track pips + scoring reminders).
2. **Coordinate-Aligned Overlays:**
   - Position region plaques in percentages (`leftPct = (svgX / mapWidth) * 100`, `topPct = (svgY / mapHeight) * 100` with `translate(-50%, -50%)`) so placements scale cleanly across viewports.
   - Render marching tracks and tokens in an aligned `<svg viewBox="0 0 W H" preserveAspectRatio="none">` layer above the `<img>`:
     - Give track polylines a **soft parchment halo** (`stroke="rgba(251, 245, 230, 0.85)"` underneath the colored dashed path) and text labels `paintOrder="stroke"` so they read crisply over busy engraved terrain.
     - Animate moving tokens with Framer Motion springs (`animate={{ x: pt.x, y: pt.y }}`, `transition={{ type: 'spring', stiffness: 220, damping: 22 }}`).

### C. Layered Decks, Fanned Hand & Dual Card Interaction
- **Deck Stack Thickness (`TabletopDock.tsx`):** Render `1..4` stacked card-back layers offset by `(-i*2px, -i*2px)` proportional to `deck.length`, plus a brass pill badge showing remaining card count. Display the top discard card slightly rotated (`-3deg`) in an adjacent dashed tray.
- **Fanned Arc Math (`CardHand.tsx`):**
  ```ts
  const mid = (total - 1) / 2;
  const offset = idx - mid;
  const angle = total > 1 ? offset * 3.2 : 0;
  const arcLift = Math.abs(offset) * 4;
  // transform: isSelected ? 'translateY(-16px) rotate(0deg) scale(1.04)' : `translateY(${arcLift}px) rotate(${angle}deg)`
  ```
- **Reserve Header Clearance:** Keep `pt-6` above the fanned hand so lifting a selected card and popping its action buttons above it never overlaps the hand instruction label.
- **Dual Input (Click + Pointer Drag-and-Drop):**
  - *Click:* Lifts the card and opens a 3-button command bar right above it (great for accessibility and quick play).
  - *Pointer Drag:* Uses `setPointerCapture` + a `10px` movement threshold (`hasDragged`) to lift a tilted floating ghost (`rotate(4deg) scale(1.06)`). Hit-test drop targets cleanly across SVG/DOM boundaries with `document.elementsFromPoint(x, y)` scanning for `data-drop-zone="..."` attributes (`location:<id>`, `treasury`, `event-mat`).

### D. Ceremony & Tactile Trackers
- **Sliding Round Pawn (`TabletopHeader.tsx`):** Use Framer Motion `layoutId="round-pawn"` across a compact 12-month calendar track, with miniature gavel/scale icons marking special legislative rounds.
- **Recessed Holding Trays:** For prison/score/sacrifice tracks (e.g., *Conciergerie 12-Slot Guillotine*), render physical recessed slots (`shadow-inner`, darker recessed background) that fill with actual faction cubes.
- **State-Reactive Portraits:** Use portrait medallions on the board that reflect game state (e.g., King portrait turning `grayscale` with a crimson `✕` stamp upon execution).
- **Slamming Wax Seal Verdict (`ConventionModal.tsx`):** Present major votes with two side-by-side faction trays, interactive coin lobbying, and an animated verdict seal (`initial={{ scale: 2.3, rotate: -18, opacity: 0 }}` → `scale: 1, rotate: -6`) paired with a gavel sound.

---

## 4. Event-Driven Choreography Architecture

The single biggest upgrade to tabletop feel is separating **Rules Resolution** from **Visual Playback**.

### A. Single-Source-of-Truth Pure Reducer + Planners (`src/engine/gameEngine.ts`)
1. Define a discriminated union `TabletopEvent` covering every visible tabletop mutation (`CARD_PLAY_START`, `CARD_DISCARD`, `DRAW_CARD`, `ADD_CUBES`, `REMOVE_CUBE`, `ARREST_CUBE`, `CHANGE_CURRENCY`, `MOVE_COALITION`, `BANNER_CALLOUT`, `LOG`, `GAME_OVER`, etc.).
2. Implement one pure reducer `applyEvent(state, event): GameState`.
   - **Critical rule:** Keep `applyEvent` 100% pure (never mutate global counters for IDs—derive log IDs deterministically from `state.round` and `state.log.length`).
3. Action planners simulate on a working state and return `{ finalState, events }`.
4. **Unit-Test Replay Invariant:** Verify in Vitest that `events.reduce(applyEvent, startState)` deeply equals `finalState` across all actions, bot turns, and end-of-round phases so logical and visual state can never drift.

### B. Anchor Registry & Sequential FX Layer (`useAnchorRegistry.tsx`, `useChoreographer.ts`, `TabletopFXLayer.tsx`)
1. Register DOM and SVG elements by stable IDs (`loc:convention`, `front:rhine`, `deck`, `discard`, `treasury`, `hand-card:<id>`, `supply:<faction>`, `leader:<id>`, `table-center`).
2. `useChoreographer` locks player inputs (`isAnimating = true`) and steps through `TabletopEvent[]` sequentially, committing each event to `visualState` **right as its animation lands**:
   - **3D Card Staging:** Fly card from `fromAnchor` to `table-center`; for opponent/bot cards, start face-down (`rotateY(180deg)`) using `perspective-1000` / `preserve-3d` / `backface-hidden`, flip to face-up (`0deg`), and pause for readability.
   - **Staggered Cube Drops:** Spawn flying 2.5D cubes along a parabolic arc (`midY = min(from.y, to.y) - 42`), staggered `135ms` apart, playing a pitched `woodClack()` and incrementing the destination count upon arrival.
   - **High-Arc Captures/Transfers:** Decrement origin immediately on lift-off, fly the piece in a higher arc (`-95px`), play `arrestThud()` on arrival, then increment the destination + spawn a floating pop (`ARRESTED!`).

### C. Recommended Pacing (`1x` Tabletop vs `2x` Brisk)
Always expose a prominent `1x / 2x` speed toggle in the header:

| Step | `1x` Base Timing | Purpose |
| :--- | :--- | :--- |
| Bot card flip & read pause | `220ms` flip + `680ms` hold | Player sees *what* the rival drew before pieces move. |
| Single cube arc flight | `330ms` (`135ms` stagger) | Feels like placing wooden cubes one by one by hand. |
| Arrest / capture arc | `520ms` + `260ms` settle | Emphasizes dramatic cross-board steals/captures. |
| Track / front advance | `500ms` spring + callout | Gives weight to threat escalation. |
| Card discard slide | `240ms` | Cleanly clears the center staging mat. |

---

## 5. Procedural Web Audio Foley (`src/audio/soundEngine.ts`)

Audio contributes disproportionately to physical tactility and requires **zero external `.mp3`/`.wav` assets** when synthesized with the Web Audio API:
- **Lazy Unlock & Mute Toggle:** Lazily construct/resume `AudioContext` on the first user gesture and provide a persistent header mute button.
- **Core Foley Palette:**

| Sound | Synthesis Recipe | When to Trigger |
| :--- | :--- | :--- |
| **Wood Clack** | `triangle` oscillator `340Hz → 115Hz` over `55ms` with `0.92–1.08` random pitch jitter | Every wooden cube drop (preventing robotic repetition across multi-cube drops). |
| **Card Slide** | Short (`90ms`) exponentially decaying white noise through a `bandpass` filter (`1800Hz`, `Q 1.4`) | Hovering, selecting, drawing, or discarding cards. |
| **Card Flip** | `cardSlide()` + crisp `sine` snap `520Hz → 210Hz` over `45ms` | Staging and flipping cards face-up. |
| **Coin Clink** | Dual high `sine` partials (`1560Hz`, `2340Hz` staggered `30ms`) | Gaining or spending currency/tokens. |
| **Arrest / Capture Thud** | Low `sine` thud (`140Hz → 42Hz`) + subtle `triangle` chime (`880Hz → 620Hz`) | Rival piece captured/moved to prison. |
| **Distant Drum** | Double low `sine` pulse (`110Hz → 38Hz`, `88Hz → 38Hz` at `0ms` & `110ms`) | Enemy army / threat track advancing. |
| **Gavel & Wax Stamp** | Two heavy `triangle` knocks (`220Hz → 60Hz`, `180Hz → 60Hz` at `0ms` & `160ms`) | Enacting/rejecting laws or starting a new game. |
| **End-Game Triad** | 4-note `triangle` arpeggio (major triad for win, descending minor for defeat) | Victory or defeat screen. |

---

## 6. AI Art Direction & Transferable Prompt Templates

Consistency across boards, portraits, and cards comes from locking a **single historical medium** across every prompt and strictly banning AI-rendered text.

### A. Shared Style Anchors
- **Medium:** Copperplate engraving with fine sepia ink crosshatching and muted gouache/watercolor washes on aged warm cream parchment.
- **Hard Negative Constraint:** Always specify *"Strictly NO text, NO words, NO letters, NO labels, NO numbers, NO ornate outer card borders"*—let crisp HTML/SVG typography handle all labels and borders.

### B. Map Background Prompt Formula
- **City / Tactical Map (`3:2` landscape):**
  > *"Antique [YEAR] illustrated cartographic map of [CITY] for a tabletop boardgame background. Pale warm cream-parchment ground, delicate fine sepia-ink street networks, subtle outer city wall, muted slate-blue river curving through the middle, understated marginal architectural vignettes, ornate double cartographic border and letter-free compass rose in bottom-right. Keep map lightly toned and uncluttered so translucent cards placed on top remain readable. Strictly NO text, NO street names, NO numbers."*
- **Regional / Campaign Map (`3:4` portrait):**
  > *"Portrait antique [YEAR] hand-tinted copperplate map of [COUNTRY/REGION] centered in a double-ruled border with generous sea margin. Warm cream-parchment landmass with subtle engraved rivers and mountain hachures, pale blue-grey seas with wave hatching, unlabelled decorative compass rose in a corner. Keep landmass clean and lightly toned for boardgame overlays. Strictly NO text, NO city names, NO numbers."*

### C. Card Portrait & Vignette Prompt Formula
- **Character Bust (`4:3`):**
  > *"4:3 [ERA] neoclassical bust portrait of [HISTORICAL FIGURE], fine sepia copperplate crosshatching with muted watercolor washes on warm cream parchment, subtle [FACTION COLOR] accents. Head and shoulders centered in the upper-middle of the frame so it crops cleanly to a face-focused card window. Strictly NO text, NO words, NO borders."*
- **Iconic Event Vignette (`4:3`):**
  > *"4:3 historical vignette illustration of [SCENE], [ERA] copperplate engraving with muted sepia and period watercolor washes on aged cream parchment, framed cleanly in the center. Strictly NO text, NO words, NO ornate card borders."*
- **Cropping Rule in UI (`CardVisual.tsx`):** Use `object-cover` with `objectPosition: '50% 20%'` for character portraits (never default `center`, which slices foreheads in short card windows) and `'50% 50%'` for wide scenes.
- **Asset Budget Tip:** If image generation quota is finite, prioritize **(1) the 2 board backgrounds**, **(2) unique leader portraits**, and **(3) 6–8 key historical figures/archetypes** that can be shared cleanly across thematic cards (save lightweight `.jpg` files in `public/art/`).

---

## 7. Single-Screen Desktop Layout Budget (`1440×900`) & QA Checklist

### A. Vertical Space Allocation
Target `<= 900px` total page height on desktop so the player never scrolls mid-turn:
1. **Top Status & Calendar Bar:** `~70–78px` (Title/Faction, sliding 12-step round track, 3 compact tracker pills, Speed/Audio/Chronicle/Rules/New controls, slim active-laws strip).
2. **Faction Standings Bar:** `~44–48px` (4 horizontal placards with wooden cube icon, totals, currency, VP badge, and pulsing `ACTING` state during rival turns).
3. **Dual Mounted Boards:** `~430px` total (`h-[388px] lg` / `h-[400px] xl` map canvas + header).
4. **Bottom Tabletop Command Strip:** `~225–240px` (Left: Deck & Discard; Center: `pt-6` clearance + fanned hand cards `min-h-[156px]`; Right: Treasury drop zone, Defend button, and Portrait Leader medallions).
5. **Responsive Narrow Viewports (`< lg`):** Switch between boards with two brass/parchment tabs (`Plan de Paris` / `France & Coalition`) and hide the verbose calendar strip.
6. **Secondary Info in Drawers:** Keep the action log inside a slide-over drawer (*Le Moniteur*) with a pulsing unread dot on the header button instead of sacrificing permanent column width.

### B. Visual & Functional QA Checklist
Before shipping a tabletop build, verify in a live browser at `1440×900`:
- [ ] `document.documentElement.scrollHeight <= 900` (zero vertical scrolling on standard desktop).
- [ ] Zero overlapping map plaques, track nodes, or clipped border badges (`PARIS` star / compass rose unobstructed).
- [ ] Zero truncated district or leader names (`...`) next to faction badges.
- [ ] Selected card action buttons clear the `"Your Hand"` instruction line above them.
- [ ] Every visible `<img>` loads with `HTTP 200` and `naturalWidth > 0`, and zero console/page errors appear.
- [ ] Replay invariant unit test passes (`events.reduce(applyEvent, state) === finalState`).

---

## 8. Recommended Tech Stack & Directory Blueprint

- **Core Stack:** Vite + React + TypeScript + Tailwind CSS v4 + Framer Motion + Lucide Icons + Vitest.
- **Directory Layout:**

```text
public/art/                  # Map backgrounds (paris_board_bg.jpg, france_board_bg.jpg)
  cards/                     # Portraits & event vignettes (.jpg)
src/
  types/game.ts              # GameState, Card, Law, LocationId, TabletopEvent union
  data/                      # Static board coordinates, factions, leaders, deck, laws
  engine/
    scoring.ts               # Pure majority, VP, and sudden-death evaluators
    gameEngine.ts            # createInitialState, applyEvent, pure action planners
    __tests__/               # Vitest rules & event-replay invariant suite
  audio/
    soundEngine.ts           # Procedural Web Audio foley synthesizer
  hooks/
    useAnchorRegistry.tsx    # DOM/SVG element center coordinate registry
    useChoreographer.ts      # Sequential TabletopEvent player & FX state
  components/
    WoodenCube.tsx           # 2.5D cubes, 5-blocks, and deterministic clusters
    ParisMapBoard.tsx        # 3:2 illustrated map + translucent district plaques
    FranceMapBoard.tsx       # 3:4 illustrated map + SVG tracks + side threat ledger
    CardVisual.tsx           # Card front (with 50%_20% art window) & cockade card back
    CardHand.tsx             # Fanned arc + click tray + pointer drag-and-drop
    TabletopDock.tsx         # Layered Deck, Discard, Treasury drop zone, Leader portraits
    TabletopHeader.tsx       # Sliding round pawn, trackers, 1x/2x, mute, drawer toggle
    TabletopFXLayer.tsx      # Fixed overlay: flying cubes/coins, 3D staged card, callouts
    StandingsBar.tsx         # 4 faction placards with active bot highlight
    ConventionModal.tsx      # Vote trays, lobbying, animated wax seal verdict
    ChronicleDrawer.tsx      # Slide-over broadsheet log drawer
    SetupModal.tsx / HelpModal.tsx / GameOverModal.tsx
```
