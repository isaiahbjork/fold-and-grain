# Fold & Grain

A custom Shopify Online Store 2.0 theme and storefront for modular solid-oak furniture that ships flat and goes together with oak wedges and no tools. The centrepiece is a live 3D shelf configurator built from procedural three.js geometry, with no model files.

![The configurator: adding a bay and a level, switching from natural to smoked to black-stained oak, turning the shelf, and tapping a cubby to add a door](docs/scroll.gif)

**Case study (60 s)** · click the frame to play

[![Fold & Grain case study video, 60 seconds](docs/case-study-poster.jpg)](https://isaiahbjork.github.io/fold-and-grain/case-study.mp4)

**Live site:** https://isaiahbjork.github.io/fold-and-grain/ · [configurator](https://isaiahbjork.github.io/fold-and-grain/module-shelf.html)

**Live Shopify store:** https://fold-and-grain-demo.myshopify.com (password: maiyia) · test payments: card number 1, any future expiry, any CVC

## What's inside

- **The configurator.** Choose 2 to 4 bays, 3 to 5 levels and one of three finishes, then place doors and drawers cubby by cubby. Tap a cubby on the 3D shelf, or on the small front map in the form, to cycle it through open, door and drawer. Dimension lines sit on the model, and the price and delivery date update live.
- **Real oak on the model.** Each finish's texture is cut from photographed boards, with the grain running along each board. Door and drawer fronts are reeded through a tangent-space normal map, and every shelf end shows its wedged through-tenon.
- **View in your room.** The shelf, exactly as configured, is exported to a GLB in the browser and opened in `<model-viewer>`: AR Quick Look on iOS, Scene Viewer on Android, and a QR code on desktop that opens the same build on a phone.
- **A to-scale drawing.** The front elevation shows every door and drawer where you put it, beside a 69 in figure, with a plan view for depth. Units switch between inches and centimetres.
- **Named builds.** The Alcove, The Wall Unit, The Credenza and The Library are rendered by the configurator itself (`tools/presets.mjs`), and each opens with its build loaded.
- **The store around it.** Shop-the-room spreads with hotspots, an assembly story drawn as a scroll-pinned exploded isometric in SVG, product galleries where every finish swaps to its own photo, and reviews that belong to their product.
- **The cart.** A configured shelf shows a snapshot of the shelf as you built it, the shelf and its add-ons go in as one bundle, and one bar tracks progress to free white-glove delivery. The drawer scrolls on its own and locks the page behind it.

## Screens

| Desktop | |
|---|---|
| ![Hero](docs/screens/desktop-1.jpg) | ![Named builds](docs/screens/desktop-2.jpg) |
| ![Configurator](docs/screens/desktop-3.jpg) | ![Assembly](docs/screens/desktop-4.jpg) |

| Mobile | | | |
|---|---|---|---|
| ![Hero](docs/screens/mobile-1.jpg) | ![Named builds](docs/screens/mobile-2.jpg) | ![Configurator](docs/screens/mobile-3.jpg) | ![Shop the look](docs/screens/mobile-4.jpg) |

## Repository layout

| Path | What |
|---|---|
| `theme/` | The Shopify theme: sections with schemas and blocks, JSON templates, snippets (including generated SVG), settings, and assets with the configurator bundle, textures and GLBs |
| `storefront/` | The Vite source shared by the theme and the GitHub Pages storefront. `src/three/` and `src/configurator/` hold the 3D stage and the configurator, `src/commerce/` holds the cart rules shared with the theme, and `scripts/` generates the catalog and pages |
| `tools/` | Theme assembly, renders and posters captured from the live 3D stage, the image pipeline, the store setup script, the pre-launch sample clean-up (`clear_sample_content.py`), and QA scripts for overflow and the upsell flow |
| `products.csv` | The Shopify product import: 11 products and 57 variants |
| `docs/shopify-store.md` | How the live store is set up: products, collections, pages, menus, discounts and delivery |

## Stack

Shopify Liquid (OS 2.0 sections, blocks, line-item properties and the AJAX cart), three.js with a custom GLSL wood shader, `<model-viewer>`, GSAP with ScrollTrigger, and Lenis, all built with Vite 6. Images are processed with Python (Pillow).

## How it's built

- **One configurator, two homes.** The same configurator code runs in the theme and in the static storefront. The cart rules (bundles, reward tiers, gifts, downsells) live in one module, `storefront/src/commerce/`, which both read.
- **The poster is the first frame.** `tools/poster.mjs` captures the live 3D stage's first frame as the poster image, so the swap from image to WebGL is invisible. The 3D scene is a dynamic import, and the GLB exporter, `<model-viewer>` and the QR library load only when someone asks for AR.
- **Pictures from the model.** The named builds and the configurator poster are rendered from the live stage (`tools/presets.mjs`), so the pictures and the configurator are the same object.
- **GLB export in the browser.** "View in your room" builds a GLB from the current scene (finish, texture, reeds, every front) on the device, so AR always matches the configuration.
- **Shopify-native commerce.** Fitted-set fronts are real variants priced 10% lower. Bundles are linked with `_bundle` line properties, the gift line uses `_gift` with an automatic discount, and "Pairs with" falls back to `recommendations` with `intent=complementary`. Payment reassurance uses `payment_terms` and `shop.enabled_payment_types`.
- **Honest dates.** Delivery counts business days and skips US holidays, lead time depends on the finish, and the 2 pm New York cut-off has its own countdown.
- **Accessibility and motion.** The configurator is a real form, with radio groups, labelled steppers and `aria-live` price and date announcements. Reduced motion turns off Lenis and GSAP, shows the assembly in its final state, and puts the 3D stage behind a "View in 3D" button.

## Performance

Lighthouse 12.8, mobile, on the live storefront (measured 2026-12-06):

| Page | Performance | Accessibility | Best practices | SEO | LCP | TBT | CLS |
|---|---|---|---|---|---|---|---|
| Home (median of 3) | 100 | 100 | 100 | 100 | 1.4 s | 0 ms | 0 |
| Configurator (Module Shelf) | 100 | 100 | 100 | 100 | 1.2 s | 30 ms | 0 |

## Before you launch

This store is set up as a showcase, so it ships with sample reviews, ratings, badges and other sample proof, marked illustrative in the footer. One command clears them before a real store opens:

```bash
python3 tools/clear_sample_content.py                                          # dry run: lists everything it would remove
python3 tools/clear_sample_content.py --push --store your-shop.myshopify.com   # clean the templates, clear the sample store data, push
```

It hides the sample photo reviews on the home, product, Module Shelf and Reviews pages, blanks the hero's "4.8 / 2,416 / 96% assembled" line, and with `--store` removes the `badge:Bestseller` tag and rewrites the Reviews page intro without the sample count. `theme/` is left as it is: the cleaned copy goes to `build/theme-clean/`, and sections are hidden rather than deleted, so the store's own reviews app or real testimonials can take their place in the theme editor.

## Run locally

```bash
cd storefront && npm ci
npm run dev      # generates the catalog and pages, then starts Vite
npm run build    # dist/ for GitHub Pages
cd .. && node tools/build-theme.mjs   # configurator bundle, CSS, fonts, textures, GLBs, SVG snippets, theme.zip
```

On a store: `shopify theme dev --path theme --store <store>`. `docs/shopify-store.md` and `tools/shopify_setup.py` cover the store data. `tools/deploy.sh` publishes `storefront/dist` to the `gh-pages` branch.

## Credits

The product, room and detail photos were generated in Google Flow from the project's own three.js renders, so every piece keeps its exact design. The 3D models and the wood shader are procedural three.js. Cabinet Grotesk, Satoshi and Sentient are from Fontshare (ITF Free Font License). See [CREDITS.md](CREDITS.md).

Designed and built by [Isaiah Bjorklund](https://isaiahbjork.com).
