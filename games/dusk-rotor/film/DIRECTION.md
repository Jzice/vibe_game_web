# Last Light Arcade: promo film direction

## Brief

- **What it sells:** four free pixel-art games that run in a browser from one HTML file each: Jet Arm, Knee Down, Dusk Rotor and Dusk Depths, published together as Last Light Arcade.
- **Scope:** all four games as they ship today; desktop browser play. The phone touch controls are real, but the film does not show them.
- **Format:** 16:9, 1920×1080, 60 fps, about 72 s. Titles are in English with Chinese subtitles.
- **Claims the film makes, and where each comes from:**
  - Every picture in the film is a recorded frame of the real game, captured by `tools/capture.mjs` from the page as published.
  - "One HTML file each, no install": the repository layout.
  - "Free and open source": MIT licence, public repository.
  - "Drawn by code": the games load no image files; Google Fonts are the only external resource.

## What the four games share (the product's character)

- Almost all of them are set at **last light**: a low sun, pink-orange sky and violet shadows. The exceptions are two Knee Down courses, Coast Pass (first light) and Red Mesa (high noon). The film's words therefore say "drawn by code", not "one sunset".
- They all render at a **low internal resolution** with nearest-neighbour upscaling and **4×4 Bayer dithering**.
- Each one opens on **its own title card**: the pixel display face with a red-and-ink drop shadow, which steps away (CSS `steps()`) when you take control.
- Their interfaces move in **steps, not eases**: blinking prompts, stepped fades, menus that snap.
- Each game has **one signature moment**: the missile strike, the massed start, the rocket salvo, and the torpedo hit in slow motion.

## Three directions considered

1. **"Four worlds toward the sun" (chosen).** The film is one continuous dusk. Each section opens facing the sun on that game's own title card, then cuts on the beat through its best moments. Sections join with an ordered-dither dissolve. Synthwave score at 120 BPM.
2. **"Arcade attract mode".** The film poses as a cabinet's demo loop: CRT frame, INSERT COIN, scores. Rejected: the games have no score-attack identity (three of the four are toys), and a CRT frame would hide the pixel art the games are proud of.
3. **"Made of code".** Split screens of source next to picture. Rejected for a player-facing film; the README carries that story instead.

Reason for 1: the shared sunset is what makes four separate games feel like one arcade. It is also true of every frame, so nothing has to be staged.

## Techniques taken from the product ("because the games have X, the film uses Y")

1. **The games dither with a 4×4 Bayer matrix, so sections change with a Bayer dissolve.** The same matrix decides which 6-px cell flips from one world to the next (an `xfade` custom expression).
2. **Each game has its own title card, so each section opens on it.** The real attract-mode camera plays behind the real title, then the card steps out as play begins.
3. **The interfaces move in steps, so the film's captions do too.** They reveal in 6 hard steps, never eased. Captions use the games' own faces: Press Start 2P and JetBrains Mono, plus a plain sans for Chinese.
4. **Dusk Depths plays its first hit in slow motion, so that moment is the film's climax.** The score drops out for the 1.25 s of slow motion and comes back on the impact.
5. **Everything happens toward a low sun, so every section's first shot faces the sun.** This carries the light, rather than a graphic device, across each cut.

Not reused from earlier films in this workspace: no particle convergence, no glowing horizon line, no character fields.

## Picture rules

- **Pixels:** frames are captured at 1920×1080 from the live page. No resampling until the final encode.
- **Cuts:** cuts land on beats (0.5 s at 120 BPM). Sections change on bar lines (2 s) with a 0.5 s Bayer dissolve in 6-px cells.
- **Caption block:** bottom-left, 64 px from the left and 72 px from the bottom.
  - Box: ink `#17132b` at 88%, 2 px cream `#fff1d6` border, 6 px hard ink shadow.
  - Number: gold `#ffc983`, Press Start 2P, 18 px.
  - Name: cream, Press Start 2P, 34 px, with a 3 px red `#e8483a` / 6 px ink shadow.
  - English line: JetBrains Mono 500, 22 px, cream at 90%.
  - Chinese line: PingFang SC / Hiragino Sans GB, 24 px, gold.
  - Reveal in 6 steps over 0.3 s; leave in 4 steps.
- **In-game HUD:** hidden in cinematic shots. Kept where it is the subject (the periscope, the cockpit, the torpedo camera's run line).
- **First frame:** the finished opening card, title already on screen.

## Shot list (seconds; 120 BPM, a bar is 2 s)

| Time | Shot | Source | Notes |
|---|---|---|---|
| 0.0–6.0 | OPEN | arcade home page, header only | Title complete from frame 0; tagline steps in at 2.0; dissolve out at 5.5 |
| 6.0–9.5 | J1 | Jet Arm title → take control | Title steps out at 8.0; caption 01 |
| 9.5–12.0 | J2 | Jet Arm chase | Barrel roll on the beat at 10.0 |
| 12.0–14.5 | J3 | Jet Arm cockpit | Banking through a valley |
| 14.5–20.0 | J4 | Jet Arm chase, missile | Fires at 15.0; impact on a downbeat |
| 20.0–24.0 | K1 | Knee Down, coast | Title, five red lights, the massed start; caption 02 |
| 24.0–27.0 | K2 | Knee Down, coast | Chase in the pack, leaning |
| 27.0–30.5 | K3 | Knee Down, mountain | Helicopter view of the TT course |
| 30.5–34.0 | K4 | Knee Down, mesa | Helmet view, speed run |
| 34.0–37.5 | R1 | Dusk Rotor title → take control | Caption 03 |
| 37.5–40.0 | R2 | Dusk Rotor cockpit | Between the towers |
| 40.0–43.0 | R3 | Dusk Rotor chase | Rocket salvo, impact |
| 43.0–46.0 | R4 | Dusk Rotor top | Over the harbour |
| 46.0–49.5 | D1 | Dusk Depths title → take the conn | Caption 04 |
| 49.5–52.0 | D2 | Dusk Depths periscope | Locked on the carrier, solution READY |
| 52.0–57.0 | D3 | Dusk Depths torpedo camera | Run, pull back, slow-motion hit (score drops out) |
| 57.0–60.0 | D4 | Dusk Depths under water | Reef, fish, the boat gliding past |
| 60.0–64.0 | MONTAGE | 8 cuts × 0.5 s | One from each game, then one more from each |
| 64.0–72.0 | END | arcade home page, full grid | Call to action, address, repository; stepped fade to ink at 71.0 |

## Sound

- **Score:** code-synthesised synthwave at 120 BPM in A minor, matching the dusk palette. Square-wave arpeggio, saw pad, pulse bass, a gated-noise snare.
  - Each section adds or changes a layer: drums enter at Jet Arm, an octave bass for Knee Down, half-time for Dusk Rotor, a filtered-down sonar motif for Dusk Depths, the full mix for the montage, and the pad resolving at the end.
- **Effects:** missile launch and impact, engine wash under the bikes, rocket salvo, sonar ping, torpedo launch, and the hit after the slow motion.
  - Their times come from the capture logs, not guesses.
