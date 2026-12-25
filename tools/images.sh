#!/bin/sh
# The one photograph of the game: the sky above the horizon, as a small AVIF.
# Needs cwebp's dwebp and an ffmpeg with SVT-AV1 (brew install webp ffmpeg).
set -eu
cd "$(dirname "$0")/.."
T=$(mktemp -d)
dwebp -quiet assets/kloppenheim_06_tonemapped.webp -crop 0 0 3072 776 -o "$T/sky.png"
ffmpeg -loglevel error -y -i "$T/sky.png" -vf scale=2048:516:flags=lanczos,format=yuv420p10le -frames:v 1 -c:v libsvtav1 -preset 2 -crf 36 assets/light/sky.avif
rm -r "$T"
wc -c assets/light/*
