#!/bin/sh
set -eu
cd "$(dirname "$0")"
mkdir -p build dist
export PATH="$HOME/.blood/bin:$PATH"
blood build --release --opt=z --target wasm32-unknown-unknown --emit cdylib -o build/doudou.wasm
