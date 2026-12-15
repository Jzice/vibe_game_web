# Dusk Rotor: the prompt

> One prompt, one game. This is the prompt exactly as it was sent to Claude Code (model: Claude Fable 5.2).
> The game in this repository is what came back, plus the follow-ups listed at the end.

````text
Build "Dusk Rotor": a pixel-art gunship helicopter flying toy that runs in the browser as one self-contained HTML file. No libraries and no image assets: raw WebGL2 for the world, Canvas 2D for the cockpit, everything drawn by code. Google Fonts are the only external resource (a pixel display face for the title, a monospace face for hints). This should feel like a polished indie game demo, not a tech test, so spend your effort on how it looks and how it feels to fly.

LOOK
- Render at a low internal resolution (about 340 px tall) and upscale with nearest-neighbour so pixels stay crisp. Limited palette, ordered 4x4 Bayer dithering between tones, no anti-aliasing, no smooth gradients. Keep large flat faces in a single tone; dither only at transitions.
- Setting: a harbour city at the last light of day. Warm low sun, violet shadows, peach clouds, lit windows, haze toward the horizon.

WORLD
- Generate a seamlessly tiling height field at load (use web workers and show a progress bar), then ray-march it per pixel in a fragment shader so any camera angle works.
- Water with depth bands from turquoise shallows to navy, shore foam, short white glints and sky reflection at low angles. Hills around the city with autumn forest, grey-violet rock and snow on the peaks. Puffy cumulus casting shadows, a sunset sky with a large sun disc.

CITY
- Lay the city out as a grid of square lots on levelled low ground beside the water, one building per lot, grouped into districts: small houses with tiled roofs at the fringe, mid-rise blocks, and a core of towers. Leave some lots as parks and squares.
- Draw buildings in the same shader by stepping through the lot grid and intersecting each lot's box. Four facade styles: stone, brick, glass, dark steel.
- Details: windows lit in warm and cool tones, shop fronts at street level, dark glass that throws the sunset back on sunlit faces, a few neon signs, parapets and rooftop plant, helipads on tall roofs, blinking red beacons.
- Streets run along the lot lines with dashed centre lines, pavements, street lamps whose pools of light are stronger in shadow, and traffic with headlights and tail lights keeping to its side.
- Buildings cast long shadows across streets and onto each other. In the distance they reduce to scattered lights.

HELICOPTER
- An original tandem-seat attack helicopter: chin gun, shoulder-mounted engines with glowing exhausts, stub wings carrying rocket pods and tip missiles, skids, a tail boom with fin and tail rotor, a gold-tinted stepped canopy, grey and slate splinter camouflage. Low-poly mesh, flat-shaded in three tones, with a one-pixel dark outline.
- Main and tail rotors spin as dithered blades the world shows through. Its shadow falls on ground and roofs, with the rotor disc as a fainter circle.

FLIGHT AND CONTROLS
- Mouse steers, and the cursor's distance from the centre of the screen sets the speed: at the centre the helicopter hovers. In the top view it flies toward the cursor at a fixed height; in chase and cockpit views horizontal offset turns and vertical offset climbs or descends, which also works in a hover.
- Click: barrel roll. Hold: boost. Right click or F: fire. Left and right buttons must work together. Add touch controls with on-screen buttons.
- The airframe leans into acceleration and banks in turns. It cannot pass through walls: it rises over obstacles ahead and stops against a wall it cannot clear. At low speed it can set down on roofs and streets. Flying low raises dust from the ground and spray from water.

CAMERAS
- Three views cycled with Space, blending smoothly over about a second: top-down (north up), chase, and cockpit. The chase camera shortens its boom when a building would block the view.

COCKPIT
- A hand-plotted pixel instrument panel where every reading is real: airspeed, artificial horizon, altimeter with digits, turn and slip, heading, vertical speed, an amber ground-mapping radar that shows the buildings, engine gauges, a clock showing local time, warning lamps, a collective lever.
- A head-up display whose pitch ladder sits exactly on the real horizon outside, with heading tape, speed, altitude, G, radar height, rocket count and warnings.

ROCKETS
- Eight unguided rockets in two pods of four; each tube reloads a few seconds after firing. Rockets fly with a flame and a thin smoke trail to where the nose points, or to the ground ahead when flying level.
- They burst on walls, roofs, ground and water: flash, fireball, lingering smoke and an expanding shock ring; a scorch with embers on land, spray and foam on water. Buildings are not destroyed.

INTERFACE
- All text in English: a title card, one quiet strip of control hints with a rocket counter, and a sound toggle. Sound is synthesised with Web Audio (engine with rotor beat, launches, explosions) and off by default.

QUALITY BAR
- Smooth on an integrated GPU; drop internal resolution automatically if frames get slow.
- Before you call it done, run it in a headless browser, screenshot all three views plus a rocket strike, and fix whatever looks wrong. Simulate ten minutes of random low flying and confirm the helicopter never ends up inside a building and nothing throws errors.
````

## Follow-ups

The build was interrupted once and resumed with two words:

> finish it
