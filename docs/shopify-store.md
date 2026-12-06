# Push the Fold & Grain theme to a Shopify store

**Live Shopify store: https://fold-and-grain-demo.myshopify.com (password: maiyia) · test payments: card number 1,
any future expiry, any CVC.**

## Setup summary (done 2026-12-05)

The theme is published on the development store `fold-and-grain-demo` as theme 162628567111 ("Fold & Grain"), and
the store is set up the way sections 1 and 3 below describe, by `tools/shopify_setup.py` (Admin GraphQL through
`shopify store execute`; re-runnable, it skips or updates what exists):

| Step | What exists in the store |
|---|---|
| `defs` | product metafield definitions `fold.tagline` and `fold.badge` (single line text, storefront-readable). Shopify needs a namespace of 3+ characters, so the theme's `fg` namespace became `fold` |
| `products` | 11 products from `products.csv` via `productSet`: Module Shelf (27 variants, template `product.configurator`), Low Bench, Daybed, Side Table, Textile Cushion, and the helpers Module Door and Module Drawer (Single / Fitted set), Wall Anchor Kit, Oil Care Kit, White-Glove Assembly, Free Sample Set. 57 variants with SKUs, prices, weights, tracked stock at "Shop location" (deny or continue as in the CSV), a photo per variant, taglines and badges |
| `publish` | every product on the Online Store publication. The helpers are published so `/cart/add.js` accepts them, and carry `seo.hidden` so they stay out of search |
| `collections` | `all` (smart: Shelving, Seating, Beds, Tables, Textiles; it replaces the built-in /collections/all so the helpers stay off the grid), `living-room`, `bedroom`, `study`, `entryway` (by `room:` tag), `complete-the-room` (the drawer's "Complete the room" picks), and the unpublished `rewards-eligible` the gift discounts measure against (everything except the assembly service) |
| `pages` | `trade`, `showrooms`, `materials`, `rooms`, `reviews` (each with its template suffix), `care`, `faq`, `privacy`, `terms` |
| `menus` | `main-menu` (Shop, Build a shelf, Rooms, Materials, Trade, Showrooms), `footer-shop`, `footer` (Help), `footer-legal` |
| `files` | the hero (desktop and tall mobile crop), the three rooms, two customer photos, the oak macro, under Content → Files, used by the templates as `shopify://shop_images/fg-*.webp` |
| `discounts` | Free care kit over $400 and Free assembly over $2,000 (automatic Buy X Get Y, one per order, on `rewards-eligible`), code FIRSTHOME (10%, once per customer, combines with product and shipping discounts) |
| `shipping` | in the default profile's Domestic zone, next to Standard and Express: "White-glove delivery" $79 up to $999.99, "Free white-glove delivery" $0 from $1,000 (the theme's `free_whiteglove_threshold`), "Free samples by mail" $0 for a $0 cart (`deliveryProfileUpdate`) |
| `theme` | `themePublish` |

Theme settings (`config/settings_data.json`, pushed with the theme) point at products and collections by handle:
gift `oil-care-kit`, assembly `white-glove-assembly`, care `oil-care-kit`, samples `sample-set`, downsell shelf
`module-shelf`, gap picks, "Complete the room" `complete-the-room`, and the hero image to preload.
In admin (Chrome): Settings → Payments → test payment gateway activated; store name "Fold & Grain".
The storefront password stays on: development stores can't remove it.

Checked on the live store with Playwright (no card details entered, no order placed):
- the password page, then home (hero, the four pieces, configurator, rooms, assembly story), `/collections/all` (the five
  pieces, no helpers), the room filter, product, rooms, materials, reviews and FAQ pages, all with real products and photos;
- add to cart from the Side Table page opens the drawer with the line, the rewards bar and the care-kit suggestion;
- the configurator: a 2 × 3 natural build with 2 doors and 2 drawers ($777) adds **one** bundle: the shelf variant with
  `Size`, `Finish`, `Fronts`, `Fitted set`, `Delivery`, `_config` and `_bundle` properties, plus 2 Fitted-set doors and
  2 Fitted-set drawers sharing the `_bundle`; the cart passes $400, so the theme adds the Oil Care Kit (`_gift`) and
  Shopify's "Free care kit over $400" discount takes it to $0;
- free samples from the materials page: a $0 Free Sample Set line with a `Samples` property;
- "View in your room": before the 3D has loaded it opens `assets/shelf-3x4-smoked.glb` from the theme (200,
  `model/gltf-binary`, model-viewer loaded); after, it opens the shelf exported in the browser;
- the drawer's checkout button (`/discount/FIRSTHOME?redirect=/checkout`) reaches Shopify checkout with the Test Payment
  Gateway: subtotal $777, care kit and samples free, FIRSTHOME −$77.70, total $699.30 before shipping
  (`store-checkout.png`). Shipping rates were read back through the Admin API: White-glove $79 to $999.99, free from $1,000.

Shopify's bot check ("Your connection needs to be verified") starts answering a headless browser after a burst of
requests from one IP; it clears after about 15 minutes. The checks above were run in slower passes.

Theme bugs the real store exposed, fixed and pushed:
- **Metafield namespace.** `fg` is too short for Shopify (3 characters minimum); the theme now reads `fold.tagline` and `fold.badge`.
- **"From" prices showed $0.00.** The card and the room hotspots ran `money` on the translated "From …" string instead of
  on the price, so the Module Shelf card read "$0.00". Fixed in `snippets/product-card.liquid` and `sections/shop-the-room.liquid`.
- **The configurator added every build twice.** The JS chunks import shared code from `./theme.js`, which resolves to the
  unversioned asset URL, while the layout loads `theme.js?v=…`; the browser ran two copies of `theme.js`, so on pages with
  the configurator or assembly story every cart listener fired twice. `snippets/fg-importmap.liquid` (an import map from
  each chunk's plain URL to its versioned `asset_url`) makes them one module, and the preload helper resolves through the
  same map so each chunk downloads once. `tools/build-theme.mjs` regenerates both.
- **Empty review sections on product pages** (heading and room tabs over nothing): the product templates now carry
  six reviews each (shelf reviews on the configurator page), and a "0 min build" label is hidden for pieces with no assembly.
- **Placeholders instead of photos** on the home hero, rooms and materials sections: the templates now point at the uploaded files.
- **Footer** repeated the main menu and the Help links in the legal row; it now has its own Shop, Help and legal menus, as on the static site.
- **Rooms page** rendered its title under the room slider; the page header now comes first.

Not done (needs an app, a plan or a scope the CLI auth doesn't have):
- Shopify's own legal policies (Settings → Policies): the CLI's store auth lacks `write_legal_policies`, so privacy and
  terms are pages; refund and shipping policies are not set.
- Product reviews and star ratings from a reviews app (`reviews.rating` metafields): the reviews are theme blocks.
- Delivery-date display in checkout (a delivery-customization app or Plus), and strict enforcement of the Fitted-set
  variants (a Cart Transform or validation Function).
- Shop Pay and other express wallets: the dev store only runs the test gateway.

## 1. Store setup (once)
1. Shopify admin → **Products → Import** → upload `products.csv`. It creates 11 products:
   Module Shelf (27 variants: Width × Height × Finish), Low Bench, Daybed, Side Table, Textile Cushion,
   and hidden helpers: Module Door and Module Drawer (Finish × Pricing: *Single* or *Fitted set*, 10% off),
   Wall Anchor Kit ($24), Oil Care Kit ($38), White-Glove Assembly ($149, no shipping), Free Sample Set ($0).
   Low Bench, Side Table, Textile Cushion and the kits track stock and stop at zero, so "only N left" is real.
   Tags `badge:Bestseller` / `badge:Back in stock` drive the quiet badges.
   Image URLs in the CSV point at the live site (`isaiahbjork.github.io/fold-and-grain/img/full/…`), and each variant row has a `Variant Image`, so
   Shopify pulls the renders in during import.
2. Metafields (Settings → Custom data → Products), namespace `fold` (Shopify needs 3+ characters, so not `fg`):
   `fold.tagline` (single line text), `fold.badge` (single line text). Fill tagline from `storefront/src/data/products.json`.
3. Collections: an automated collection "All" (or use the built-in `all`), plus optional room collections.
   Room filtering on the collection page uses product tags `room:living`, `room:bedroom`, `room:study`, `room:entry`
   (already in the CSV).
4. Navigation: `main-menu` (Shop, Build a shelf, Rooms, Materials, Trade, Showrooms) and `footer` (Care, FAQ, Reviews, Privacy, Terms).
5. Pages: create **Trade** (template `page.trade`), **Showrooms** (`page.showrooms`), **Materials** (`page.materials`), **Rooms** (`page.rooms`).
6. Set the Module Shelf product to template **product.configurator**.

## 2. Upload the theme
Either:
- Admin → **Online Store → Themes → Add theme → Upload zip file** → `theme.zip`, or
- CLI (needs `shopify` CLI ≥ 3 and Node 22):
  ```bash
  cd theme
  shopify theme dev --store your-store.myshopify.com     # local preview with hot reload
  shopify theme push --unpublished --store your-store.myshopify.com
  ```

## 3. Theme editor
- **Theme settings → Delivery & cart:** free white-glove threshold ($1,000), fee ($79), daily cut-off (14 h, workshop time zone),
  transit days (4), non-working days, and the "Complete the room" collection.
- **Theme settings → Lead times:** working days to dispatch per finish (3 / 5 / 10).
- **Homepage:** upload the hero image (`storefront/public/img/full/room-living.jpg`) and the room images into
  Hero and Shop the room; set the same hero image in *Search & social → Homepage hero image to preload*.
- **Shelf configurator** section: pick Module Shelf, Module Door and Module Drawer.

- **Theme settings → Upsells & offers** (all prefilled in `settings_data.json`, re-pick after import if handles differ):
  gift tier ($400, Oil Care Kit), top tier ($2,000, "Free assembly"), assembly and care products, furniture product types,
  "close the gap" products, the shelf for the 2-bay downsell, the sample set, the first-order code (FIRSTHOME, 10%, 15 min),
  exit-intent copy, the low-stock threshold (5) and its text.
- **Delivery & cart:** workshop time zone for the cut-off, express checkout buttons, payment icons.
- **Product template:** the *Pairs with* section takes up to 3 products; leave it empty to use Shopify's complementary
  recommendations (Search & Discovery app → Product recommendations → Complementary). *Recently viewed* needs no setup.
- Star ratings near the title read the standard `reviews.rating` / `reviews.rating_count` metafields that review apps write.

### Make the offers real (Shopify admin → Discounts)
The theme only shows what Shopify will honour, so create these before going live:
1. **FIRSTHOME**: discount code, 10% off, one use per customer, *Combines with* product discounts. The cart sends
   shoppers to `/discount/FIRSTHOME?redirect=/checkout` while the 15-minute hold is live; after it ends the code is not applied.
2. **Free care kit**: automatic *Buy X Get Y*: customer buys $400 from a collection of everything but the assembly service, gets
   1 Oil Care Kit 100% off, max 1 use per order. (*Amount off products* with a $400 minimum doesn't work: Shopify measures
   that minimum against the discounted kit alone.)
   The theme adds the kit with a hidden `_gift` property at $400 and removes it below.
3. **Free assembly**: automatic *Buy X Get Y* the same way: $2,000 bought, 1 White-Glove Assembly 100% off.
4. **Free white-glove delivery**: a $0 shipping rate with a $1,000 minimum, next to a $79 white-glove rate up to $999.99.
5. **Fitted set**: no discount needed, the *Fitted set* variants of Module Door / Drawer are priced 10% lower. The theme only
   picks them when every bay has a front; for strict enforcement add a Cart Transform or validation Function (Plus).

## 4. AR models
`assets/shelf-<bays>x<levels>-<finish>.glb` (27 files, ~140–200 KB each) ship in the theme. If the store rejects
`.glb` theme assets, upload them under **Content → Files** and paste that folder URL into
*Theme settings → Search & social → AR models folder*.
(`fold-and-grain-demo` accepted all 27 as theme assets; they are served as `model/gltf-binary`.)

## 5. How the cart works on Shopify
"Add configuration to cart" posts one `/cart/add.js` request with up to three lines that share a `_bundle` property:
the shelf variant (with `Size`, `Finish`, `Doors`, `Drawers`, `Delivery` line-item properties) plus Module Door and
Module Drawer lines in the matching finish. Prices therefore always come from Shopify, not from the JS.
The gift note is the cart note; "Leave prices off the delivery note" is a cart attribute (`Hide prices`).
Upsells, the gift and the removal downsell use the same Ajax endpoints (`/cart/add.js`, `/cart/change.js`); their rules
live in `storefront/src/commerce/rules.js`, shared byte for byte with the static storefront. The drawer renders Shopify's
dynamic checkout buttons (`content_for_additional_checkout_buttons`) and `shop.enabled_payment_types` icons; the product
forms render `{{ form | payment_terms }}` for Shop Pay Installments.

## 6. Checkout
Shopify Checkout handles the Baymard checkout items: enable guest checkout ("Accounts are optional" or
"Customer accounts" → sign in optional), set phone to **Optional**, and turn on delivery date display with a
delivery-customization app or Checkout Extensibility (Plus). `storefront/checkout.html` shows that flow.
