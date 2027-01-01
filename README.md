# Portfolio: one duck, six hats

Vite + Three.js. `npm run dev`; `tools/preview.sh` builds and copies to the folder served on 127.0.0.1:4181.
`tools/check.py PORT` is the cut-off check, `tools/stills.py PORT` renders the pictures for the plain version, `tools/fonts.py` subsets the fonts.
Fonts: Bagel Fat One and Gabarito (both OFL).

## Case pages

The one-minute pages under `/work/` are written in `tools/cases.mjs`, which runs before every build. They need no script and no WebGL. After changing a title or picture, run `python tools/og.py PORT` for new share pictures.
