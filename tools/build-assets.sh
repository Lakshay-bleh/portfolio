#!/usr/bin/env bash
# Rebuild textures, the Draco model and the fallback poster. Needs Blender, KTX-Software, Python (numpy, Pillow).
set -euo pipefail
cd "$(dirname "$0")/.."
BLENDER=${BLENDER:-$HOME/tools/blender/blender-4.5.0-linux-x64/blender}
KTX=${KTX:-$(echo "$HOME"/tools/ktx/*/)}
tmp=$(mktemp -d)
python3 tools/textures.py "$tmp/tex"
"$BLENDER" -b --factory-startup -P tools/model.py -- "$tmp/tex" "$tmp/out" --poster > "$tmp/blender.log"
mkdir -p public/models public/tex
cp "$tmp/out/exchange.glb" public/models/
for t in wood floor; do LD_LIBRARY_PATH="$KTX/lib" "$KTX/bin/toktx" --t2 --genmipmap --encode etc1s --qlevel 200 --assign_oetf srgb "public/tex/$t.ktx2" "$tmp/tex/$t.png"; done
LD_LIBRARY_PATH="$KTX/lib" "$KTX/bin/toktx" --t2 --genmipmap --encode uastc --uastc_quality 2 --zcmp 18 --assign_oetf srgb public/tex/labels.ktx2 "$tmp/tex/labels.png"
python3 -c "from PIL import Image; import sys; Image.open(sys.argv[1]).resize((1100,1100)).save('public/poster.webp', quality=82)" "$tmp/out/poster.png"
