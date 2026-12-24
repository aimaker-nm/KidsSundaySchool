#!/bin/bash
# go2.sh <dir> "<title>" [stills "t1,t2"]   scene.js = lib.js + body.js
set -e; cd "$(dirname "$0")"; export PATH=$PWD/bin:$PATH HYPERFRAMES_NO_TELEMETRY=1
cat lib.js $1/body.js > $1/scene.js; storm/.venv/bin/python sfx.py $1; python3 kit.py $1 "$2"
if [ -n "$3" ]; then rm -f $1/s[0-9]*.png; node shots.mjs $1 "$3"; else bash ../skill-x/explainer-video/scripts/render.sh $PWD/$1 $PWD/$1/out.mp4; fi
