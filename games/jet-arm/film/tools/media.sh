#!/bin/sh
# README media from the recorded shots: looping GIFs at the games' own pixel size (640x360) and stills at 1280x720.
# Usage: film/tools/media.sh   (run after capture.mjs; reads JT/KT/RT/DT start times from the environment if given)
set -e
cd "$(dirname "$0")/.."
FF=${FFMPEG:-ffmpeg}; S=build/shots; M=../docs/media; mkdir -p $M
gif() { # name shot start duration
  $FF -v error -y -ss $3 -t $4 -i $S/$2.mp4 -vf "fps=20,scale=640:360:flags=neighbor,split[a][b];[a]palettegen=max_colors=128:stats_mode=full[p];[b][p]paletteuse=dither=none" -loop 0 $M/$1.gif
}
still() { # name shot time
  $FF -v error -y -ss $3 -i $S/$2.mp4 -frames:v 1 -vf "scale=1280:720:flags=neighbor" $M/$1.png
}
gif jet-arm J4 ${JT:-1.2} 3.4
gif knee-down K1 ${KT:-1.6} 3.2
gif dusk-rotor R3 0.1 2.9
gif dusk-depths D3 ${DT:-1.6} 3.4
still jet-arm-cockpit J3 1.6
still knee-down-mesa K4 2.4
still knee-down-mountain K3 1.8
still dusk-rotor-cockpit R2 0.05
still dusk-depths-periscope D2 2.3
still dusk-depths-reef D4 1.6
ls -la $M
