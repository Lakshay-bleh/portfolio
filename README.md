# Lakshay Jain — portfolio

Live at https://lakshay-jain.vercel.app

The centrepiece is "The Exchange", an original telephone switchboard modelled in Blender. Scrolling pulls it apart
into four layers (interface, APIs, AI agents, infrastructure) and it closes again at Contact. Each jack is a
project or a job; the dial and keys work. Sound is synthesised in the browser and is off until switched on.

React, Vite, three.js (react-three-fiber), Lenis. Draco geometry, KTX2 textures.

```sh
npm install && npm run dev
npm run build
tools/build-assets.sh   # rebuild model, textures and fallback still (Blender + KTX-Software)
```

Text lives in `src/content.js`. Without WebGL2, or with reduced motion or data saver on, a rendered still is shown instead.
