# BumperCade

Neon bumper cart arena. Ram, wreck, one more round.

You against four bots. Ram carts into the red walls, or out of the closing ring. Last cart standing wins.

## Play

Open `index.html` in a browser, or run `npm start` and open the address it prints. No build step.

| | Drive | Ram | Look around |
|---|---|---|---|
| Phone, sideways | Left thumb | Ram button | Drag on the right |
| Computer | WASD | Click or Space | Mouse or arrow keys |

## Files

- `cart-sim.js`: the rules. No drawing, fixed 60 steps a second, same input gives the same result.
- `cart-look.js`: how a cart leans in corners. Only a look, the rules never read it.
- `index.html`: drawing, sound, menus and controls.
- `server/`: connects players by room code, on Cloudflare. It runs no match. `wrangler.toml` says how it is set up.
- `.assetsignore`: which files go on the web. Only the game, nothing else from this repo.
- `lib/`: Three.js r128 (MIT) and the Chakra Petch font (OFL).
- `tests/`: run with `npm test`. Bots play whole matches in there, to catch a change that breaks the balance.
