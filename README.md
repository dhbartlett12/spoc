# Security, Prosperity, Order, and Continuity

SPOC is a browser strategy game. Found a city, research technologies, and keep a realm together. Early turns include scouting, ruins, villages, and barbarian camps. The top bar shows gold and the net gold per turn. The interface follows a Civilization V style layout: a framed top bar, advisor icons, a unit panel, and a minimap with Next Turn. Menus cover new game, load, options, and credits.

Menu, ancient, and medieval music is in `public/music/`. Credits are in `public/music/credits.json` and `public/music/CREDITS.md`. Fonts are Fraunces and Source Sans 3, both under the SIL Open Font License.

## Play

```bash
npm install
npm run dev
```

Open the printed local URL. The dev server uses port **4179**.

To build the static site:

```bash
npm run build
npm run preview
```

The build is written to `dist/`. Serve that folder with any static host.

Typecheck the source, including a clean checkout:

```bash
npm test
```

A headless full-game check on the Normal map:

```bash
npm run playtest -- 300 normal
```

A human playthrough with auto-manage off, from the main menu to the end screen:

```bash
npm run build
node scripts/playthrough.mjs
```

Cities are drawn as raised settlements. They grow with size and change with the era and the people's building tradition. Founding plays a short rise, a banner, and a drum-and-horn call unless sound is muted.

Terrain is painted as one blended ground, with no hex outlines unless the Grid button or G is on. Rivers follow hex edges. Fresh-water rivers are thin streams along hex edges: they give fresh water and +1 gold, and ships cannot travel on them. Navigable rivers are wide deep-blue channels through a chain of tiles from inland high ground to the coast. Ships and embarked units can sail them, cities on or next to one are river ports that can build ships and earn +25% trade route gold, and land units that enter or leave one use all remaining movement unless a road crosses. A land unit attacking across a river or into or out of a navigable river attacks at -20%. Autosave stores a packed Normal map so it fits in the browser.

## Controls

- Left click selects a unit, city, tile, camp, or ruin. Left click again cycles a stack.
- Right click moves the selected unit or attacks an enemy on that tile.
- Enter moves to the next unit or city that needs orders. When nothing needs orders, Enter ends the turn.
- F fortifies the selected unit.
- S sleeps the selected unit.
- Space skips the selected unit.
- E sends the selected scout to explore. It heads for the nearest known ruin or village, then the fog.
- A automates the selected Worker.
- B founds a city with the selected Settler.
- G toggles the hex grid.
- T opens research. Esc opens the menu. Drag pans. The wheel zooms. Click or drag the minimap to pan.
- Greyed controls say what they require.

## Victory

- Domination: hold every original capital.
- Science: finish the Continuity Thesis and the Continuity Engine. The Engine needs the modern age.
- Score: the game ends after turn 300. The score counts years sovereign, people, and identity. A purpose held for 20 turns also ends the game on score.
- Defeat: your starting people are gone, by destruction or by full assimilation.

## Credits

Original art, interface icons, map sprites, city drawings, unit figures, and interface sounds were made for SPOC. Fonts are Fraunces and Source Sans 3, both under the SIL Open Font License. Music is public domain or CC0. Track titles, performers, sources, and license notes are in `public/music/CREDITS.md` and `public/music/credits.json`.

## How a turn feels

Pick a tribe. Every people starts in its own folk rite. Catholic, Orthodox, Hindu, Confucian, and Islamic practice are adopted later from the Faiths screen. The **Start Game** button stays on screen while you scroll the list. You begin with a settler and a warrior among related neighbors. Found a city on fresh water. Drag the map to pan and scroll to zoom. Left click selects a unit, city, or tile. Right click moves or attacks with the selected unit. Enter moves to the next thing that needs orders, or ends the turn.

**Enter** or **Next Turn** does not skip work. The button names the next decision: a unit, research, city production, an incorporation, a faction, an institution, a creed, or a crisis. The line under the top bar is the plain status. For the first 30 turns the advisor names the next action in one sentence.

Contact happens when a unit or border comes within four tiles of another realm, when a scout or coastal watch sees them, or when a trade route joins two cities. Every people starts with a scout for that reason.

The top bar is the argument of the game:

- **Science, gold, culture, faith, inflation** — the familiar yields.
- **True / seen, cohesion, unrest** — Order. True legitimacy is the law's merit. Consent is what factions and institutions believe. There is no happiness number.
- **Host** — soldiers in the field against the cap your society can actually support.

Open **Order** for vice, the muster, the four tests of a law, and factions. Open **Institutions** for the church and the universities. Open **Faiths** for the realm's majority and minorities. Hinduism, Catholic and Orthodox Christianity, and the Confucian state tradition are not the same slot. Open the **Ledger** for tax, coin, and bonds. Open **Creeds** when culture is ready. Losing the seal continues the nation under a successor.

## Saves

The Save / load screen has exactly ten slots, plus an autosave written at the end of every turn. Each occupied slot shows its number, the civ or state name, the turn, the era, and the time it was written. Saving over an occupied slot asks first. Delete clears one slot and leaves the others alone. Everything stays in this browser's local storage (`spoc-save-slot-1` through `spoc-save-slot-10`, and `spoc-save-autosave`). No account is required.

Save format **2** is the current game object (`version` on the save). Format 1 was a single key, `spoc-save-v1`. Loading any older record runs `migrateGame`: missing fields are filled with defaults (consent starts from the old legitimacy number, a missing regime becomes the founding crown, a missing church or university is restored), and the previous bytes are not deleted. If a browser refuses a write, the slot that was already there is left as it was.

## Design

See [DESIGN.md](DESIGN.md) for the trade-offs: vice, factions, creeds, the manpower cap, feudal armies, and how debasement feeds unrest.

First contact with another nation adds a small "Met <nation>" badge on the right edge. Left-click it to open Diplomacy on that nation. Right-click it or click its x to dismiss it. It does not block the map or Enter.
