#!/bin/sh
# joins the source pieces into the one self-contained page
cd "$(dirname "$0")" && cat 01-head.html 02-core.js 03-world.js 04-mesh.js 05-sim.js 06-view.js 07-hud.js 08-ui.js > ../index.html && wc -c ../index.html
