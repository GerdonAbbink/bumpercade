# BumperCade

Neon bumper cart arena. Ram, wreck, one more round.

You against four bots. Ram carts into the red walls, or out of the closing ring. Last cart standing wins.

## Play

Open `index.html` in a browser, or run `npm start` and open the address it prints. No build step.

| | Drive | Ram | Look around |
|---|---|---|---|
| Phone, sideways | Left thumb | Ram button | Drag on the right |
| Computer | WASD | Click or Space | Mouse or arrow keys |

## Maps

- **Fairground:** dry floor. The one to learn on.
- **Ice Rink:** everything drifts. Dry mats grip, snow stops you, and the ice behind the ice machine is extra slippery.
- **Car Wash:** wet floor in front of the red walls. Ram over it and you slide straight on, whatever way you turn.

## Files

- `cart-maps.js`: the maps and their floors: walls, red walls, grip, the ice machine, the sprinklers. Only data and small sums.
- `cart-sim.js`: the rules. No drawing, fixed 60 steps a second, same input gives the same result.
- `cart-look.js`: how a cart leans in corners. Only a look, the rules never read it.
- `map-look.js`: how the maps are drawn.
- `index.html`: carts, camera, sound, menus and controls.
- `lib/`: Three.js r128 (MIT) and the Chakra Petch font (OFL).
- `tests/`: run with `npm test`. Bots play whole matches in there, to catch a change that breaks the balance.
