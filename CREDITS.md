# Credits

- **Photography: AI-generated, from this project's own 3D renders.** Every product photo, room scene, customer-style
  photo, close-up and add-on shot was generated in Google Flow (Nano Banana 2.1 and one Nano Banana Pro image), using the
  project's three.js renders as references so the furniture keeps the same design. The variant photos are edits
  of one master photo per product, so only the finish or fabric changes. The
  site files are built from the source images by `tools/images.py`. The customer photos in the reviews are generated, not real customers.
- **Room and detail photographs (Google Flow, Nano Banana 2.1):** the furnished living room, the study, the oak joint
  close-up, the care-kit tin, the wall anchor in use, the white-glove crew, the showroom and the materials flat-lay. Each was made
  with this project's own product photos as references so the furniture keeps its design. The sample-set picture and the three fabric chips are crops of the flat-lay.
- **3D wood textures:** cut from the natural, smoked and black-stained boards in this project's own Flow flat-lay, flattened
  for even light and laid out so the grain runs along each board.
- **3D:** the configurator, the product 3D views and the AR models are procedural three.js geometry with a GLSL wood shader
  written for this project (`storefront/src/three/`, `storefront/src/tools/`). Lighting uses three.js `RoomEnvironment` (MIT).
- **Named builds and the configurator poster:** captured from the live three.js configurator by `tools/presets.mjs`. The product-gallery detail shots are crops of the existing studio photographs (`tools/details.py`); no new photography.
- **Icons, logo, exploded assembly drawing, joint detail, elevation drawings:** hand-written SVG in `storefront/src/lib/svg.js`.
- **Fonts** (Fontshare, ITF Free Font License, free for commercial web use): Cabinet Grotesk 800, Satoshi 400/500,
  Sentient Italic. Subset to Latin and self-hosted.
- **Libraries:** three.js (MIT), GSAP + ScrollTrigger (free GSAP license), Lenis (MIT), `<model-viewer>` (Apache-2.0), Vite (MIT).
- **QR codes** for the AR handoff: qrcode-generator (MIT), generated in the browser.
