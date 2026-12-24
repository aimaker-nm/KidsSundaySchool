#!/bin/bash
# go.sh <storm|sower> "<title>" [stills "t1,t2"]  (no stills = full render)
set -e; cd "$(dirname "$0")"; export PATH=$PWD/bin:$PATH HYPERFRAMES_NO_TELEMETRY=1
storm/.venv/bin/python sfx.py $1; python3 kit.py $1 "$2"
if [ -n "$3" ]; then node shots.mjs $1 "$3"; else bash ../skill-x/explainer-video/scripts/render.sh $PWD/$1 $PWD/$1/out.mp4; fi
