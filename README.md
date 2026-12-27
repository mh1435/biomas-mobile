# BIOMAS • Pulse

Play the standalone BIOMAS-Pulse.html in Chrome, or serve this project using `python3 -m http.server 3000 --directory www`. Open http://localhost:3000 in Chrome. The service worker caches the game on localhost or HTTPS. Use landscape orientation on Android.

## First run

Choose START RUN / PULSE to generate the expanded rooms. Saved runs from the earlier versions stay on their original map under CONTINUE / CLASSIC or CONTINUE / DEPTHS. Starting a new run replaces the previous run. Saves are local to the browser and site.

- A and D or arrow keys move. Space or W jumps. Jump again in the air. Hold the jump key to get full height. Down and jump drops through a grate or dives from midair. Shift or K rolls. With mutant legs or claws, push toward a wall and hold Up to climb.
- J and L use the left and right arm. On touchscreens use the two claw buttons. Start by using two quick right-arm punches on the lab guard.
- Alternate J and L on confirmed hits to trigger a pulse on the third strike. Each hit has a 0.9 second window for the next one. Roll as an enemy hits to prime a counter. Strike within 1.5 seconds to deal 1.6 times the normal damage and fill the breach bar.
- Fill the gold breach bar, get within 72 pixels and press E or tap the red rip button during the 1.4 second stun. Time freezes while you choose. Press 1 for the arm, 2 for the legs or 3 for the torso. J and L choose the receiving arm. E confirms. Tap a card and RIP + EQUIP on mobile. P cancels.
- I, Tab, INV or a bottom socket opens the inventory. Use arrows to browse equipped and stored parts. E stores a graft or equips the highlighted item. Select J or L before equipping an arm. Stored parts retain their remaining durability. Each graft shows its donor, move, bonus, drawbacks, rot, and possible pairing.
- In the inventory press C or tap GUIDE to browse all 18 entries in the Graft Index. Use arrows or tap an item. Cycle available donors with E, J, L or the donor buttons. Press I or C to return to the same slot. A cyan diamond means equipped. Gold means in storage.
- Every successful rip grants a matching arm, leg or torso sample. In a new Pulse run, climb to a pink heart and use E to open it. Pick a category with 1, 2 or 3 and confirm with E to keep the graft and buy a trait for this run. Each pair of hearts accepts one sample. Once cyan, either end can take you to the other with E. Tap the interaction button on mobile. Open Inventory then V or GENES to inspect your traits and samples. If a trait category has all three upgrades, another sample at a fresh heart gives 15 HP and 12 biomass.
- In play, 1, 2 and 3 grow a blade, tentacle and shield. Each costs 12 biomass or 8 HP. Hold Down to target the right arm. Q destroys the weakest worn graft for 4 HP and vents 28% over-mutation. Use E by a green splice altar to heal and repair your body.
- The 16 sectors include the Drowned Ossuary, Solar Crucible, Vesicle Hive and Lunar Observatory. Some shafts climb 15 platforms. Orange-striped bridges give way underfoot and reset after a short wait. Clear horizontal beams by jumping and avoid the floor when its power contacts are live.
- The upper right minimap follows your character. The strip underneath shows progress across the entire room. The cyan diamond is your position. The gold arrow, distance and highlighted door lead toward the next sector or your chosen destination.
- Press V or tap the minimap. Space toggles between sector and room. E opens the facility overview. Use the arrows and Space to examine a sector. Tap a room to pin or unpin it. With a keyboard, use the arrows and press Q inside the map. The gold route updates as you move. J and L zoom the sector map. Drag to pan. V or P closes the map.
- Gold lifts and cyan launch pads lead to high routes. Watch the orange warning before a laser, spike rack or press activates. A green pickup restores 6 HP and adds 8 biomass. Sector gates use keys from rips or elite kills.
- P or Escape pauses. M toggles sound. H changes resolution. R starts over.

## Pixel art

The art folder contains the full transparent inventory sheets. Each row has six entries. items.json lists them in reading order. items.png uses native 64 × 64 frames and items128.png is doubled on the pixel grid. The game bakes portraits and menus at launch or on first use and draws them without smoothing.

## Android project

The art atlas, source and all local game assets are in www. This package includes Capacitor 6 configuration and an Android setup hook. With Node 20, Android SDK and JDK 17 installed, run `npm install`, `npx cap add android` and `npm run cap:sync`. Run `./gradlew assembleDebug` inside the generated android directory to build the debug APK.
