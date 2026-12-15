# Knee Down: the prompt

> One prompt, one game. This is the prompt exactly as it was sent to Claude Code (model: Claude Fable 5.2).
> The game in this repository is what came back, plus the follow-ups listed at the end.

````text
Build "Knee Down": a pixel-art motorcycle road-racing game that runs in the browser as one self-contained HTML file. No libraries and no image assets: raw WebGL2 for the world, Canvas 2D for the dashboard, everything drawn by code. Google Fonts are the only external resource (a pixel display face for the title, a monospace face for hints). This should feel like a polished indie game demo, not a tech test, so spend your effort on how it looks and how it feels to lean the bike through a corner.

The headline theme is an unofficial tribute to the Isle of Man TT on the Snaefell Mountain Course. The game has three switchable themes that share every system and differ only in data. You may research the real course online (maps, onboard laps, photographs) for layout, landmarks and colour, but ship nothing downloaded. Do not use the official TT logo or any real rider, team or sponsor name: invent them. Real place names are fine.

LOOK
- Render at a low internal resolution (about 340 px tall) and upscale with nearest-neighbour so pixels stay crisp. Limited palette, ordered 4x4 Bayer dithering between tones, no anti-aliasing, no smooth gradients.
- Every theme has its own palette, sun angle, haze colours and weather, defined in one data table.

THEMES
- A theme is one record: palette, sky and weather, terrain recipe, road spline, trackside prop set, race format, units. Adding a fourth theme must be a data change, not new systems.
- Switch with T or from the title card. The world regenerates in web workers behind a progress bar, the screen changes with a dithered wipe, and the choice is remembered in localStorage. Switching many times must not leak memory or GL objects.
- Build and polish Mountain Course first; the other two reuse it.

THEME 1: MOUNTAIN COURSE (default)
- An island in the Irish Sea on an evening in early June: low gold sun, long shadows, green fields, yellow gorse, purple heather on the high moor, grey stone, whitewashed cottages, a cap of mist on the mountain.
- The road: the real 60.72 km clockwise lap condensed to about 13 km, keeping the outline of the real course and its signature sections in the real order. Start at the grandstand on Glencrutchery Road in Douglas; the steep plunge down Bray Hill between houses; the right turn at Quarter Bridge; Braddan Bridge; village streets through Union Mills and Crosby; right at Ballacraine; fast wooded glens; Kirk Michael's narrow street; the hump of Ballaugh Bridge, where the bike leaves the ground; the flat-out Sulby Straight; Parliament Square in Ramsey; Ramsey Hairpin; the uphill Gooseneck where the trees end; the open mountain road past the Bungalow with its tramway crossing and a parked tramcar; the highest point at Hailwood's Height; Windy Corner; Kate's Cottage; the right-hander at the Creg-ny-Baa inn; Signpost Corner; the slow dip of Governor's Bridge; back to the grandstand.
- A public road, not a circuit: no run-off. Dry-stone walls, hedges and earth banks, kerbs painted black and white, padding on lamp posts and wall ends, numbered milestone markers, pubs, a church, a red telephone box, spectators sitting on walls and hedges, marshals in orange with flags, red flags with the three-legged Manx emblem, a grandstand with pit lane and a hand-operated scoreboard, a camera helicopter following the leader.
- Format: a time trial. Riders leave the line one at a time, ten seconds apart; you are number 6 of 12. Two laps. The result is decided on time, so catching the rider ahead on the road means you have gained ten seconds on them. Speeds in mph; each lap is also shown as an average speed. A quiet caption names each landmark as you pass it.

THEME 2: COAST PASS
- A coastal mountain pass at first light, just after rain: rose and apricot sunrise, teal shadows, slate-blue tarmac with wet patches that mirror the sky, mist in the valleys.
- A purpose-built 7 km circuit: seafront straight, causeway across a lake, forest sweepers, stacked hairpins to a rocky summit, a long descent. Red-and-white kerbs, gravel traps, guardrails, chevron boards, a start gantry with lights.
- Format: standing start under five red lights, eight riders on a grid, three laps, first across the line wins. Slipstream gives a visible, audible tow. Speeds in km/h.

THEME 3: RED MESA
- Desert canyon country at high noon: terracotta rock, ochre dust, bleached sky, turquoise shade, heat shimmer on the road, dust devils.
- A 9 km loop of very long straights, a few blind crests and one tight canyon section. Cattle grids, telegraph poles, a lone diner, wind-blown sand across the tarmac that makes the bike slide.
- Format: top-speed run. Solo against your own ghost, three laps, with speed traps on the straights. Speeds in km/h.

WORLD
- Generate the active theme's height field at load (use web workers and show a progress bar), then ray-march it per pixel in a fragment shader so any camera angle works.
- Cut and bank the road into the land so it never floats or clips, and bake distance from the centre line and position along the lap into a texture so the shader can paint tarmac, a darker rubbered line, edge and centre markings, kerbs and verges. Lines must stay clean at grazing angles and far away, with no shimmer.
- Trackside objects are low-poly flat-shaded meshes placed along the spline from the theme's prop set. Water with depth bands, shore foam and a glitter path under the sun where the theme has water. Clouds or mist in stepped tones casting ground shadows. Sky gradient with a large sun disc.

MOTORCYCLE
- An original sport bike: sharp nose fairing with twin headlights, tinted screen, sculpted tank, underslung exhaust, single-sided swingarm, wheels that really spin, a fork that dives under braking. Low-poly mesh, flat-shaded in three tones, with a one-pixel dark outline.
- A rider who moves: tucks behind the screen on straights, sits up under braking, hangs off with a knee out in corners, looks into the turn. Twelve liveries with race numbers, yours in red and white.
- Effects: brake light glow, exhaust flame pop on the overrun, tyre smoke and skid marks that stay on the road, sparks when the knee slider or footpeg touches down, both wheels in the air over crests and a compressed landing, spray on wet patches, dust on sand and gravel, the bike's shadow on the road, wind streaks at top speed.

CAMERAS AND CONTROLS
- Three views cycled with Space, blending smoothly over about a second: helicopter (top-down, north up), chase, and helmet view over the handlebars, where the horizon tilts with the lean.
- Mouse steers. In the helicopter view the bike heads toward the cursor; in chase and helmet views the cursor's horizontal offset from centre sets lean angle. The bike holds a brisk pace on its own. Hold left: full throttle. Right button or S: brake. Both together: the rear steps out into a controlled slide for hairpins, so left and right buttons must work together. A and D or the arrow keys also lean. R: back to the road. T: next theme.
- Arcade handling with weight: lean builds and releases with momentum, the bike runs wide if you enter too fast, the front lifts when you open the throttle hard out of a slow corner. You cannot be eliminated: verges scrub speed, a wall or barrier causes a low-side slide with sparks, the rider gets up and is back on the road within two seconds, and the clock keeps running. Until the player first moves the mouse, the bike rides the racing line by itself. Add touch controls with on-screen buttons.

RIVALS AND TIMING
- AI riders who brake, lean and make small mistakes, follow the racing line, and avoid each other and you. They obey the theme's format: spaced out on the road in the time trial, a pack in the circuit race, a single ghost in the speed run.
- Live timing: lap, position on time or on the road as the format requires, current, last and best lap, gap to the rider ahead, sector colours. A results card at the end, then a restart. Best laps are stored per theme.

DASHBOARD
- A hand-plotted pixel instrument cluster where every reading is real: analogue rev counter with redline and shift lights, digital speed in the theme's units, gear, lean-angle gauge that records the maximum, coolant temperature, fuel, lap timer, position, a clock showing local time, warning lamps, and a map of the current course with a dot for every rider.
- In the helmet view: handlebars, gloved hands that turn the throttle and squeeze the brake lever, the screen edge, and two small mirrors that show a real rear view.

INTERFACE
- All text in English: a title card with the theme selector, one quiet strip of control hints with lap and position, the theme name, and a sound toggle. Sound is synthesised with Web Audio and off by default: an engine whose pitch follows the revs through six gears, wind, tyre squeal, bikes passing, start beeps, the echo off walls in village streets.

QUALITY BAR
- Smooth on an integrated GPU; drop internal resolution automatically if frames get slow.
- Before you call it done, run it in a headless browser and screenshot, for every theme, all three views plus the start. For Mountain Course also screenshot Bray Hill, the bike airborne at Ballaugh Bridge, Ramsey Hairpin, the tram crossing on the mountain, and a wall slide. Fix whatever looks wrong.
- Let the autopilot and the AI complete a full event in every theme and confirm that lap counting, time-trial ordering, the results card and stored best laps are correct, and that no bike gets stuck or leaves the road for good. Switch themes ten times in a row, then simulate several minutes of random riding and input in each theme, to confirm there are no errors.
````

## How this prompt was written

It was not written by hand. After Jet Arm, Claude was asked to write a prompt for a second game in the same style, and then to rework it around the Isle of Man TT:

> 基于这个 Pront 就这这我上面给出这一系列的 Pront 它是一个制作一个飞机游戏的。的这个 prompt。然后我想要去做一个另外的游戏。我希望你可以先给我返回另一个 prompt，这个 prompt 跟这个就这个新的游戏跟这个风格也是一样的，但它应该是可能可以是一个。摩托车相关的游戏。像是摩托车车竞技。你可以思考一下，先给出这个 prompt 本身。不要急着去开发。

*(Translation: "Based on this prompt, which is for an aeroplane game, I want to make a different game. First give me another prompt for a new game in the same style, maybe something with motorcycles, like motorcycle racing. Think about it and give the prompt itself; don't start building yet.")*

> 稍微修改一下prompt，增加”曼岛TT“的主题，以其为背景，可以去获取一些相关素材。可以做成多主题可切换的游戏

*(Translation: "Change the prompt a little: add the Isle of Man TT as the theme and setting; you can go and find some reference material. It can be a game with several switchable themes.")*

The prompt above is the result, sent back unchanged as the build request.

## Follow-ups

None to the game itself. Later the arcade added a course-select screen, and the in-game THEME button became COURSE; see [arcade.md](arcade.md).
