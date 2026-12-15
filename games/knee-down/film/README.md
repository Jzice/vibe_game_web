# The trailer: how it was made

The 72-second trailer is cut entirely from frames recorded out of the real games in this repository.
[`DIRECTION.md`](DIRECTION.md) has the plan: the shots, their timing and the reasons for each choice.

## What you need

- Node 20+ and Google Chrome. Playwright drives the Chrome you already have, so no browser download is needed.
- ffmpeg 7 or newer on your `PATH`, or set `FFMPEG=/path/to/ffmpeg`.
- Python 3 with `numpy`, `scipy` and `soundfile`, for the score.

```bash
cd film && npm install
```

## Make it

```bash
node tools/capture.mjs shots.mjs        # record every shot into build/shots/*.mp4 (about 15 minutes)
python3 audio/score.py                  # score + effects -> build/audio/{music,sfx,mix}.wav
ffmpeg -i build/audio/mix.wav -af "volume=5.3dB,alimiter=limit=0.82:attack=3:release=80:level=disabled" -c:a pcm_f32le build/audio/mix-norm.wav
node tools/compose.mjs master           # cut, dissolve and encode -> build/last-light-arcade.mp4
```

The other tools:
- `STILLS=0,60,120 node tools/capture.mjs shots.mjs J4` saves single frames of one shot instead of recording it. Use it to frame a shot.
- `tools/probe.mjs` runs a few lines of script against a game on the controlled clock. Use it to measure, for example, how long a missile takes to arrive.
- `tools/media.sh` cuts the README GIFs and stills from the recorded shots.

## How the recording works

`tools/capture.mjs` opens each game in headless Chrome at 1920×1080 and, once the game has loaded, takes over `requestAnimationFrame` and `performance.now`. It also seeds `Math.random` from the start. Each screenshot then advances the game by exactly 1/60 s of its own time, however long the screenshot takes, and a shot can be recorded again with the same result.

The games are driven through the small test handles they expose (`JETARM`, `KD`, `DUSK`, `DEPTHS`), so the shots use the games' own controls, cameras and autopilots.

A shot can log a value every frame (`probe`), such as the number of missiles in flight or blasts so far. `audio/score.py` reads those logs, so each effect lands on the frame where the hit happens.
