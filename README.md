# Security, Prosperity, Order, and Continuity

SPOC is a browser strategy game about founding a realm and then failing, slowly, to keep it easy. It plays in a desktop browser with no install. The static build is a pile of files.

## Play

The current build is playable at **https://dhbartlett12.github.io/spoc/** (GitHub Pages, served from `docs/`).

To run it locally:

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

A headless 55-turn simulation of the AI (useful after balance changes):

```bash
npm run sim
```

## How a turn feels

Pick a tribe, not a finished empire. Norse, Iberians, Lombards, and the other spheres (including the Sahel, the Horn, the Swahili coast, and Bantu central and southern Africa) each start among related neighbors. You have a settler and a warrior. Found a city on fresh water. Right-drag the map to pan, scroll to zoom, click a unit and then a destination.

**Enter** or **End turn** does not skip work. The button names the next decision: a unit, research, city production, an incorporation, a faction, an institution, a creed, or a crisis. The line under the top bar says what the choice costs.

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
