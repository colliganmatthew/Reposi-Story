# Colligan Isle

A small top-down RPG about Matthew Colligan's career. Explore an island town, chat with villagers who tell you about his work, and step inside buildings to read each chapter: About, Experience, Skills, Projects, Qualifications, Speaking, GitHub and Contact.

It runs on its own as a web app, and it can be embedded in another React app as a component (it's embedded in Matthew's portfolio site).

## Play

- **Move:** WASD or the arrow keys (on phones, the on-screen d-pad)
- **Talk / go inside:** E, Space or Enter (on phones, the A button)
- **Leave a building / close a conversation:** Esc

## Run it

```bash
npm install
npm run dev        # http://localhost:5173
npm test           # unit tests (map reachability, villager routines, pathfinding, content)
npm run build      # static site in dist/ — host it anywhere
```

`vite.config.ts` uses a relative `base`, so the built `dist/` folder works from any path (e.g. GitHub Pages or a sub-folder).

## Embed it

```tsx
import { IslandGame } from "colligan-isle";

<div style={{ height: 600 }}>
  <IslandGame
    // Optional: your own text for the buildings and villagers (defaults to Matthew's)
    content={myContent}
    // Optional: adds an "Open the full page" button inside buildings
    onOpenFull={(building) => openPage(building)}
  />
</div>
```

The game fills its parent element, so give the parent a height. All styles are scoped under `.island`.

## How it's built

| File | What it does |
| --- | --- |
| `src/world.ts` | The island map, buildings, decorations, work spots and villagers |
| `src/jobs.ts` | Villager routines (walk, work, carry), written as generators |
| `src/pathfinding.ts` | A* over a walkable grid, with path straightening |
| `src/engine.ts` | Movement, collision, routines, arrows, effects and canvas drawing |
| `src/IslandGame.tsx` | The React component: input, conversations, interiors, touch controls |
| `src/content/` | What the villagers say (`dialogue.ts`) and what's inside the buildings (`interiors.json`) |

Every villager's work animation only plays where it makes sense: the archer walks the island, then shoots at the range's targets; the woodcutter fells a tree (which regrows) and carries the logs to the woodpile; the miner swings at a gold rock and carries the gold to the castle store; the builder makes repairs around town; the monk heals whoever is nearby.

### Content

`src/content/interiors.json` is generated from the portfolio site's data so both always agree. In the portfolio repository, run `npm run island:sync` after changing site content. If this package is used on its own, edit the JSON directly.

## Credits

Art: [Tiny Swords](https://pixelfrog-assets.itch.io/tiny-swords) (free pack) by Pixel Frog.
