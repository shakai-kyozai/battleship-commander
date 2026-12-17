#!/bin/bash
# Godot の書き出し（out/）から、jsDelivr で配る形（site/）を作る
set -e
OUT=$1; SITE=$2
rm -rf "$SITE"; mkdir -p "$SITE"
cp "$OUT/index.js" "$SITE/godot.js"
cp "$OUT/index.pck" "$SITE/godot.pck"
cp "$OUT/index.audio.worklet.js" "$SITE/godot.audio.worklet.js"
cp "$OUT/index.audio.position.worklet.js" "$SITE/godot.audio.position.worklet.js"
gzip -9 -n -c "$OUT/index.wasm" > "$SITE/godot.wasm.gz"
# 20MB をこえたら 19MB ずつに分ける（今は1つで足りる）
SZ=$(stat -c %s "$SITE/godot.wasm.gz")
if [ "$SZ" -gt 19000000 ]; then split -b 19000000 -d -a 1 "$SITE/godot.wasm.gz" "$SITE/godot.wasm.gz."; rm "$SITE/godot.wasm.gz"; fi
ls "$SITE" | grep 'wasm.gz' | python3 -c "import sys,json;print(json.dumps(sorted(l.strip() for l in sys.stdin)))" > "$SITE/parts.json"
echo "{\"wasm\":$(stat -c %s "$OUT/index.wasm"),\"pck\":$(stat -c %s "$OUT/index.pck")}" > "$SITE/sizes.json"
