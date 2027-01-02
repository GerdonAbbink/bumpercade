# BumperCade

Neon bumper cart arena. Ram, wreck, one more round.

You against four bots. Ram carts hard into the red walls (a soft touch only bounces), out of the closing ring, or jump and land on them. Last cart standing wins.

## Play

**Play:** https://bumpercade.nl/

That is the game. GitHub Pages is the only host for the game files. Multiplayer talks to the API Worker at https://bumpercade.gerdon262.workers.dev. That Worker does not serve the page.

Open `index.html` in a browser, or run `npm start` and open the address it prints. No build step. GitHub Pages serves the files from `main` (Settings, Pages, branch `main`, folder `/`). `.nojekyll` keeps Pages from running Jekyll.

| | Drive | Ram | Look around |
|---|---|---|---|
| Phone, sideways | Left thumb | Ram button | Drag on the right |
| Computer | WASD | Click or Space | Mouse or arrow keys |

You always have 3 ram charges. Fire them right after each other, or save them. An empty charge fills again in 2 seconds, one at a time. Press Ram during a ram and the next one follows as soon as it is done. When a charge fills, the Ram button flashes for a moment: press Ram on that beat and the ram is 20% stronger.

## Modes

- **Last standing:** 3 lives, the ring closes, last cart wins. Outside the ring you have 3 seconds to get back.
- **Free-for-all:** 3 minutes, endless lives, most wrecks wins. The ring closes in the last 30 seconds.
- **Teams:** the same, 3 against 3. Ramming a teammate pushes, but does not spin. Pick your team, blue or pink, before the match: you have 10 seconds, or less when everybody has picked. Then it counts down from 3. No pick gives you a random team. When everybody has picked, it starts after 3 seconds. Once the match runs, teams are fixed. Bots fill the empty seats.
- **Crown:** hold the crown for 45 seconds. Get rammed and it falls, for anyone to take. After 3 minutes the longest holder wins.
- **Tag Bomb:** one cart has a ticking bomb and drives a bit faster. Ram someone to pass it. When it goes off, or the cart that has it gets wrecked, that cart loses one of its 3 lives. Any other wreck costs nothing. Last cart wins.
- **Infected:** one minute, one green hunter. Every cart that gets wrecked becomes a hunter too. Stay clean until the end, or be the last clean one, and you win. The first hunter wins too if only one is left clean.
- **Gold Rush:** two minutes, endless lives. Coins lie on the floor, and you start with 5. Get rammed and you drop 10% of yours (at least 2), get wrecked and you drop 30% (at least 3). Anyone can pick them up. The gold light is on the richest cart. Most coins wins.
- **Capture the Flag:** 3 against 3. Drive into the flag of the other team to take it, and bring it to the ring around your own base. First team with 3 flags wins, or the team with the most after 3 minutes; with the same number, wrecks decide. With a flag you drive a bit slower. Get rammed and it falls. Touch your own fallen flag and it is back home; after 12 seconds it goes home by itself. You score also when your own flag is gone. You come back on your own half, and there is no ring. A flag pays 300 style, saving your own 50.
- **Bumper Ball:** 3 against 3, one huge ball, two goals, in a stadium of its own. Ram the ball into the goal of the other team, or ram the keeper out of the way: the back of each goal is red. First team with 3 goals wins, or the team with the most after 3 minutes. With the same score there is one minute of extra time and the next goal wins; after that, wrecks decide. After a goal everybody goes back for a kick-off. A goal pays 300 style, stopping a shot at your own goal 100. The ring under the ball has the color of who touched it last. No ring that closes, no wreck cam.
- **Paint:** 3 against 3, on maps of its own. Your cart paints the floor in the color of your team wherever it drives, and new paint goes over old paint. A ram throws a splash of your color around the other cart, a wreck a big one. After 3 minutes the team with most of the floor wins; with the same paint, wrecks decide. The bar on top shows who has how much. No ring, endless lives: get wrecked and you come back on your own side after 3 seconds. Every 10 new squares pay 5 style, up to 300 in a match. No wreck cam here.
- **Race:** drive laps around a race track, through the lit gates in order. The floor arrows show the way. No ring and no lives: get wrecked and you come back at your last gate. A ram is also a jump forward, and carts that are behind drive a little faster. **Slipstream:** stay close behind somebody for a second and you shoot forward, so steer out and go past. First to finish wins. Then the others have 30 seconds: who is not over the line by then is wrecked and counts as not finished. No wreck cam here.

All modes work against bots and online. Online there are always 8 carts: Teams, Capture the Flag and Bumper Ball are 4 against 4. Only Paint has 10, 5 against 5, also alone against bots. Online, Tag Bomb gives 2 lives instead of 3.

Play starts your last mode at once. Tap the line under it to change mode, map and bots.

## Maps

Many maps: arenas, and race tracks that only Race uses, the Stadium for Bumper Ball, and three big maps for Paint. Every map has its own shape.

- **Paint Yard, Sky Fair, Canal Works:** only for Paint, each with a low and a high floor. Paint on a high floor counts like any other, and every drop from it is a landing. Paint Yard has two long high lanes along its walls, Sky Fair a big deck in the middle with four ramps, and Canal Works a high bank for each team with two bridges over the dry canal between them, which you can also drive under. Lock gates at the foot of its four ramps change every 30 seconds: two shut, two open, so each bank always has one ramp open and the bridges never shut. A bell rings 3 seconds before.
- **Fairground:** a round ring of sawdust under the edge of a circus tent, with a merry-go-round in the middle and the fair around it. Dry floor, and two loose ramps to jump over other carts. The one to learn on.
- **Ice Rink:** a long hockey rink with two goals, in a full arena. Everything drifts. Dry mats grip, snow stops you, and the ice behind the ice machine is extra slippery.
- **Car Wash:** a yard with four wash tunnels: Soap, Rinse, Wax and Dry, with soapy floor in front of the red wall at each. Ram over it and you slide straight on, whatever way you turn.
- **Broken Pier:** two halves of a pier that slid apart, with a dock at each end. Ram up a ramp and you fly over the gap. Without a ram you fall in the sea and lose a life. There is a slow way around at both ends, and low decks where a fall is only a landing. The ring closes on one half; a red circle on the floor shows which one.
- **Pixel Arcade:** a circle drawn in big pixels, with steps for walls, inside an old game. Ram a cart into a block and the block bursts. Blocks come back every 45 seconds.

Each arena except Fairground has one extra idea, on by default. A race has none. Only style and looks, never a stronger cart. In a tour, each round uses the idea of its map.

- **Ice Rink, hockey puck:** a puck lies near the middle. Hit it and it slides; a fast puck spins a cart. The wreck goes to whoever hit the puck last.
- **Car Wash, full wash:** drive through all four bays in one life for 200 style and a foam burst.
- **Pixel Arcade, pixel combo:** break blocks one after another within 4 seconds. Each next block pays 25 more, up to 150.
- **Broken Pier, gull grab:** now and then a gull drops a fish on a dock. Take it for 100 style.

Race tracks: a road that goes around, only for Race. The arrows on the road speed you up.

- **Toy Town:** toy bricks on the carpet of a play room, with a hop, a puddle and a toy train around it.
- **Canyon Jump:** a road high on the rocks with three gaps. Take the arrows and the ramp and you fly over; too slow and you fall in, and start again from your last gate.
- **Frost Pass:** a mountain road at night. The bends are frozen, the straights are not.

## Power-ups

Drive over one and it starts, there is no extra button. It is back after 20 seconds. Get wrecked and you lose what you have. In a race every pad is a mystery box with a `?`: you only see what you got after you take it, and that roll is the same on every screen. In front you get a shield or oil more often, at the back a speed boost, overcharge or boxing glove (it punches once). Is the next cart too far away to punch, then you get no glove but more often a **turbo**: two rockets on your cart, very fast for 3.5 seconds, and they fall off when they are empty. The cart drives itself along the track that long, you do not have to touch anything. Everybody but the first can get turbo, and the further back you are the more often. The cart you punch spins, so that you get past. Shockwave and golden ram are not in the race.

- **Speed boost:** 30% faster for 8 seconds, and every tight corner tilts.
- **Overcharge:** your ram charges fill twice as fast for 10 seconds.
- **Shield:** blocks one ram.
- **Heavy bumper:** 8 seconds. You push harder and hardly move when hit, but turn slower.
- **Oil drop:** for 3 seconds you leave slippery oil behind you. It is as slippery as fresh ice, and a cart that drove through it keeps slipping a little until it has worn off.

Under the gold light near the middle lies a gold one: four times a match at most, and each time it is another kind than the last. You can set that to Off, 2, 4 or 6: alone in Customize, online by the host in the room, on a TV by the first phone. Everybody sees who has it. Wreck that cart for the Kingslayer bonus. Bumper Ball has no gold one.

- **Boxing glove:** 10 seconds. It sits on a spring on your nose and punches the first enemy straight ahead of you, again and again. A shield stops one punch.
- **Shockwave:** your next ram, within 20 seconds, sends out a ring. Every enemy near you spins and flies away.
- **Golden ram:** your next 3 wrecks pay three times the style.

Paint has two more, only on its own maps, one of each for both sides. They only paint, they do not make you stronger:

- **Roller:** for 8 seconds a paint roller hangs behind your cart and your line is twice as wide.
- **Paint bomb:** goes off when you take it, one big splash of your color around you. It is back after 30 seconds.

On maps with a middle (the merry-go-round, the ice post, the wash brushes, the arcade block), 20 bumps of that middle pop a random power-up beside it. Anyone can take it. Then the count starts again. The count shows only in a match, not on the main menu.

## Style

You earn style by ramming. A ram that lands pays 25, a wreck 150 to 200. Bump somebody out of a jump and you get 25 extra, also when they do not spin. A spinning cart that hits another cart spins that cart too: Chain bump, and the style goes to whoever started the spin. Two carts that ram head-on clash: a spark ring knocks carts around them. Air time pays when you land on your wheels: about 20 for a good jump, more if you stay up longer. Every wreck in the same life pays more than the last one, up to x3; get wrecked and you start again. Tricks pay extra: Bounty, Air mail (land on somebody, that wrecks the cart at once), Kingslayer, Pinball, Slip and slide, Sidewinder, Chain bump, Two for one, Double wreck, Revenge, Photo finish. A win pays 1,000. At the end of the match it goes to your bank, saved on your device.

## Bet on the winner

Out for good, and the others still drive? The match plays on. You have 10 seconds to say who will win, by tapping a name or pressing its number. You then watch that cart. Right pays 250 style, wrong costs nothing. You bet once per match, in the modes with lives. Against bots, See result (Enter) goes to the end at once.

While you are out, the arrows left and right of that panel (or A and D, or the arrow keys) go to another cart that is still in. This works before and after a bet, and does not change it.

## Wreck cam

When a match ends, the last wreck comes back in slow motion. If you press See result, you see your own. Tap, click or press Space to skip it.

## Faces

Show a face over your cart: laugh, angry, cool, sad, shocked or in love. On a computer press 1 to 6, on a phone tap the face next to the Ram button and pick one. Other players online see it too, also while you wait to come back after a wreck. Not when you are out for good.

## Names

Every other cart has its name above it, in its own color: players online and bots. Your own cart has none, and neither has the cart you watch when you are out.

## Bounty

Wreck two or more in one life and have the longest chain of all, and you wear the pink crown. Whoever wrecks you gets 300 extra, times their own chain. With the same chain, the first one keeps the crown.

## Garage

Spend your style on looks: skins (each with its own cart), colors, drivers and their color, ram trails, how you come in, your wreck, horns, and a thing that hangs on your antenna. The pole is bent like a sugar cane and follows the cart like a trailer; the sparks on top of it are on every cart, always. Tap something to see it on your cart before you buy. Your wreck is what everyone sees when you go down. Each cart plays its own wreck, also online. Bots use Pop unless their look has another wreck. A horn shows the wreck it plays for: you ram a cart into the red wall, and there it goes. In a match everybody hears your horn when you wreck somebody, and when you win. Every driver fits in every cart, the pixel cart too; the pixel driver comes with the pixel cart. Looks never make a cart faster, and other players online see yours. You always see yourself in your own color. In a room the Garage button is at the top; when a match starts, the Garage closes by itself. Wear the whole pixel set (cart, trail, spawn, explosion, 8-bit horn) and your sounds turn 8-bit.

On a test address or your own computer you start with 3,000,000 test style, to try everything. That never counts in the real game.

## Badges

Ten badges for what you do in the game. They are only to look at: no style, and never a stronger cart. Home, Profile, tab Badges: what you earned glows, the rest is grey with the goal and how far you are. Earn one and the end of the match says so. They count against bots and online, at the moment your style is paid, so a match you leave early does not count. A badge never goes away. Signed in, your badges are on every device; how far you are with the others stays on the device.

## On your phone as an app

The home page shows an Install button on Android (Chrome, Edge, Samsung Internet), and on an iPhone how to add the game to the home screen. Close it once and it stays away on that device. Playing against bots also works without internet, once the game has been open with internet.

## Account

Home, Profile, tab You, Sign in with Google: your style, what you bought and what you wear are then the same on every device. It is optional, and what you earned before goes along, up to 250,000 style per account (things you bought count for their price). Your nickname goes along too. Settings like sound stay with the device. The bank is not shared with BeamCade, only the sign in is.

Test addresses save in a place of their own, so test style never gets in your real bank.

Two things have to be right in the Firebase project `beamcade-valtrix`: the rules in `server/bumper.rules` are published (again after each change of that file), and `bumpercade.nl`, `gerdonabbink.github.io` and `gerdon262.workers.dev` are authorized domains. For the iPhone home screen app, `https://bumpercade.nl`, `https://gerdonabbink.github.io` and `https://bumpercade.gerdon262.workers.dev` also have to be authorized JavaScript origins of the Google sign-in client.

The style bank is locked. With `server/bumper.rules` the game can only spend, never add. Style is added by the Worker alone (`/pay` and `/daily`, limits in `server/bank.js`): at most 300,000 match style a day for one account. What is over that waits on your device and goes in the next day. What you earn without internet waits too. A match runs on the player's own device, so the Worker can not see if it was real: the limits are what stops a cheater. Without an account the bank is only on your device and is not locked.

A new thing in the Garage, or a new price: change it in `cart-looks.js` and in `server/bumper.rules`, and publish the rules, or nobody can buy it. A cheaper price: publish first, then merge. The rules take up to twice the price, so pages that still have the old price can buy too.

Owner steps, in this order:

1. Firebase console, project `beamcade-valtrix`: Project settings, Service accounts, Generate new private key. Keep the JSON off the repo.
2. In the Worker folder: `npx wrangler secret put FIREBASE_SERVICE_ACCOUNT` and paste that JSON. Name must be exactly `FIREBASE_SERVICE_ACCOUNT`.
3. Give that service account the Cloud Datastore User role (or Firebase Admin) on `beamcade-valtrix`.
4. Publish `server/bumper.rules` in the Firestore rules editor. Do this after the secret is live, or friend-add cannot read nicknames.
5. When `/health` shows `"pay": true` and this version is live, publish `server/bumper.rules` again: that closes the lock.
6. One-off nickname cleanup in Firebase console, project `beamcade-valtrix`, Firestore: open `bumperNames` (and `bumperTryNames` on test). Delete any document whose `name` is not 4 to 10 letters or digits (example: a 2-character name). Then open `bumper/<uid>` for that player and clear `look.nick` if it is still the old name. The game also tries to drop an invalid name it owns after the new rules are published.

## Music and sound

One funky fairground tune, played live by the game. No sound files, nothing taken from elsewhere. The band follows the fight: a chain brings in claps and then the whole band, getting wrecked muffles it, the closing ring makes it faster and higher, and with two carts left only drums and bass stay. Hits play in the chord of that moment. Each map has its own instruments. Music and effects have their own slider in Settings.

## Online

A nickname is 4 to 10 letters or digits. The game offers a default like `Bumper` plus 4 digits. Online play needs a valid nickname: as a guest you pick one, or you sign in with Google and pick one. Nobody else can have the same signed-in nickname. You find it in Profile. An old name that is too short or has other signs is cleared, and you pick a new one before you play online.

The Multiplayer page: host a private or public room, join with a 6 character code, pick a public lobby, or Quick Play. Old 4 character codes no longer open a room. The match runs in the host's game, up to 8 people (10 in Paint), and bots take the empty seats. The host picks the mode, the map and the bots. Whoever comes in halfway takes over a bot.

**TV mode** is on the main menu only on a desktop-size landscape screen (and on a smart TV browser). The TV is not a player: it hosts the room and shows the match. The room code is big until the first phone joins, then it sits small in the bottom right. Up to 8 phones (12 in Paint) join with that code. The first phone picks bots, map, mode and laps, and starts. If that phone leaves, the next one picks. The TV looks down on the arena, shows names, and in Race follows the pack. Bottom left is a minimap in Paint (the painted floor) and in Race (the track, with the names of the carts). Two wrecks within 3 seconds get a short slow-mo cut. Race has no slow-mo. **Back** in the top left, or Esc, goes back to the main menu and closes the room; in a match the button shows when you move the mouse, and with phones in the room you press twice. A TV room holds the TV plus 8 phones, or 12 in Paint. Who has no cart in a match gets one first in the next.

Friends: sign in, pick a nickname, and open Multiplayer, Friends. Add somebody by nickname; the other one has to accept. You then see who is online, and that updates within a few seconds. A friend in a public match has a Join button; a friend in a private room shows as In private match, and the code of that room is never sent. In a room you can invite a friend: they get a toast with Join, also during a match. A friend request also shows as a toast, with Accept. A number on the Multiplayer button means that somebody asks to be your friend. This also needs the newest `server/bumper.rules`.

The host of a room can remove a player (two taps). That player can not come back in as long as the room is open. In open rooms, that start by themselves, nobody can.

The host can pick extra rules for the room, one or more: double knockback, tiny carts, all ice, one life. Everybody in the room sees which ones are on. Open rooms that start by themselves have none.

To test with lag, alone: put `?lag=100` behind the address (50, 100, 150 or 200) and press Play. Such a match pays no style.

Online needs the API Worker. On GitHub Pages the game calls `https://bumpercade.gerdon262.workers.dev`. On your own computer: `npm start` for the game, and `npm run online` for the API. A push to `main` puts the Worker on Cloudflare. The Worker is API only.

## Files

- `cart-maps.js`: the maps and their floors: the outline with its red walls, grip, the ice machine, the sprinklers. Only data and small sums.
- `cart-sim.js`: the rules. No drawing, fixed 60 steps a second, same input gives the same result.
- `cart-height.js`: ramps, jumps, pits, landing, and how bots cross a gap.
- `cart-fun.js`: the map ideas. `cart-fun-look.js`: how they look.
- `cart-power.js`: the power-ups. `cart-power-look.js`: how they are drawn.
- `cart-rules.js`: the bounty, and the extra rules of a room. `cart-bounty-look.js`: the pink crown.
- `cart-teams.js`: picking a team in the 10 seconds before the countdown.
- `cart-modes.js`: the list of modes, and the rules of Crown, Tag Bomb, Infected, Gold Rush, Capture the Flag and Bumper Ball. `cart-mode-look.js`: the crown, the bomb, the coins, the flags, the big ball, the arrow, and their words on the screen.
- `cart-style.js`: what you earn by ramming, and the tricks. The host counts it in online matches.
- `cart-look.js`: how a cart leans in corners. Only a look, the rules never read it.
- `cart-looks.js`: the list of looks, prices, what you own, and who gets which color. No drawing.
- `cart-badges.js`: the badges, what each one needs, and how far you are. `server/badges.js`: saves them for an account, in `bumperBadges`. The game can not write there itself, so no rules are needed.
- `cart-account.js`: signing in, and how your style from two devices is added up. `server/bumper.rules`: who may read and write it.
- `cart-model.js`: the shapes of the carts (solid low-poly bumper car, hot rod, rubber duck, coach, teacup, saucer, cloud), each made once for all carts. `cart-drivers.js`: the racer, robot, cat and cube driver. `cart-sparks.js`: the sparks at the top of the pole. `cart-body.js`: how a cart is put together, and the cart of cubes. `cart-skins.js`: what the skins look like. `cart-fx.js`: sparks, cubes, spawn, death, kill and trail effects. `cart-garage.js`: the Garage page.
- `map-look.js`: the parts every map is drawn with: floor, walls, ramps, light. `map-scenes.js`: what stands on and around each map.
- `cart-music.js`: the tune, who plays when, and the band that plays it. `cart-sfx.js`: the hits and the horns, in key with the band.
- `index.html`: camera, menus and controls, and switching the sound on.
- `cart-net.js`: online rules. The host sends the truth, a guest plays it forward to hide the lag. Also the fake lag practice.
- `cart-emotes.js`: the faces over the carts, their buttons, and how often you may show one.
- `cart-bet.js`: the bet on the winner, its panel, and which cart you watch. It runs on your own screen only.
- `cart-wreck.js`: the wreck cam: what it remembers, how slow it shows it, and where the camera stands.
- `cart-screen.js`: full screen, phone sideways, and the silent clip that keeps iPhone sound on. `manifest.webmanifest` and `icon-*.png` are for the home screen app.
- `cart-tv.js`: TV mode, desktop check, the best camera angle for each map (`ANGLE`; a new map needs one), race pack camera, double wreck.
- `cart-minimap.js`: the minimap in TV mode: the paint in Paint, the track with names in Race.
- `cart-parade.js`: the carts behind the menu: they cross, ram each other and sometimes bump your cart. On a race track a pack flies by in the direction of the race. Only for the eye.
- `cart-names.js`: the names over the carts.
- `cart-install.js`: the card with the Install button, or the steps for an iPhone. `sw.js`: keeps the files of the game, to play without internet. With internet you always get the newest.
- `cart-friends.js`: the friends list, what your friends may see of you, room invites, and the toasts for those.
- `cart-room.js`: the link between players. `cart-lobby.js`: which public rooms to show, and your record. `cart-online.js`: the Multiplayer page.
- `server/`: API only. `bank.js`: how much style one player can get. Connects players by room code, on Cloudflare. It runs no match and does not serve the game files. `wrangler.toml` says how it is set up. `FIREBASE_SERVICE_ACCOUNT` is the Worker secret for bank writes and nickname lookup.
- `.assetsignore`: leftover list of game files. GitHub Pages serves the repo; the Worker does not.
- `lib/`: Three.js r128 (MIT) and the Chakra Petch font (OFL).
- `tests/`: run with `npm test`. Bots play whole matches in there, to catch a change that breaks the balance.

## Activity

https://bumpercade.nl/activity.html shows how much the game is played: who is here now, players, matches and play time per day, modes, maps and hours. Only one Google account can see it: the first that signs in there and presses **Make this page mine**. It is live: a new look every 5 seconds. The game tells the Worker when it opens, each minute, and when a match starts or ends (`cart-activity.js`, `server/activity.js`). Only sums per day are kept, no names, accounts or addresses. Test addresses do not count, and a button on the page leaves out your own browser.
