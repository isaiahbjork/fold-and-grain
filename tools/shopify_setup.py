#!/usr/bin/env python3
"""Set up the fold-and-grain-demo dev store from products.csv via `shopify store execute`.

Idempotent-ish: metafield definitions, collections, pages, files and discounts that exist are skipped; products are
upserted by handle (productSet).
Run: python3 tools/shopify_setup.py [step ...]
steps: defs products publish collections pages policies menus files discounts shipping theme
"""
import csv, json, os, subprocess, sys, tempfile, time
from collections import OrderedDict

STORE = "fold-and-grain-demo.myshopify.com"
THEME_ID = "gid://shopify/OnlineStoreTheme/162628567111"
CLI = "/private/tmp/claude-501/s/502935494231/scratchpad/shopcli/node_modules/.bin/shopify"
ENV = dict(os.environ, PATH="/Users/zay/.nvm/versions/node/v22.23.5/bin:" + os.environ["PATH"], CI="1")
HERE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
IMG = "https://isaiahbjork.github.io/fold-and-grain/img"


def gql(query, variables=None, mutate=False):
    args = [CLI, "store", "execute", "-s", STORE, "--no-input", "-j", "-q", query]
    tmp = None
    if variables is not None:
        tmp = tempfile.NamedTemporaryFile("w", suffix=".json", delete=False)
        json.dump(variables, tmp)
        tmp.close()
        args += ["--variable-file", tmp.name]
    if mutate:
        args.append("--allow-mutations")
    out = subprocess.run(args, capture_output=True, text=True, env=ENV)
    if tmp:
        os.unlink(tmp.name)
    text = out.stdout
    start = text.find('\n{\n')
    body = text[start + 1:] if start >= 0 else text[text.find('{'):]
    try:
        data = json.loads(body)
    except Exception:
        sys.exit(f"bad output:\n{out.stdout[-2000:]}\n{out.stderr[-2000:]}")
    if data.get("errors"):
        print("GRAPHQL ERRORS:", json.dumps(data["errors"])[:1500])
    return data.get("data") or {}


NS = "fold"
MF = OrderedDict([
    ("tagline", ("Tagline", "single_line_text_field")),
    ("badge", ("Badge", "single_line_text_field")),
])
# Taglines and badges from storefront/src/data/products.json (the static storefront's data)
TAGLINES = {
    "module-shelf": "Two to four bays, three to five levels. Grows when you move.",
    "low-bench": "A slab bench with a wedged stretcher. Seat, shoe shelf, plant stand.",
    "daybed": "A guest bed that looks like it meant to be a sofa.",
    "side-table": "Two slabs, half-lapped, one top. Fits in a tote bag flat.",
    "textile-cushion": "Heavy woven cotton-linen, feather-free fill, 50 × 50 cm.",
    "module-door": "Hangs on the shelf wedges. Finger-hole pull.",
    "module-drawer": "A full-depth oak drawer on wooden runners.",
    "wall-anchor-kit": "Two oak cleats and steel angles. Any shelf over 3 levels should have one.",
    "oil-care-kit": "A year of hardwax oil, a cotton cloth and a fine pad.",
    "white-glove-assembly": "We build it, level it and fix it to the wall.",
    "sample-set": "Up to five 10 × 10 cm samples, mailed free.",
}
BADGES = {"module-shelf": "Configurable"}
FURNITURE_TYPES = ["Shelving", "Seating", "Beds", "Tables", "Textiles"]


def step_defs():
    have = gql('{ metafieldDefinitions(first:50, ownerType:PRODUCT, namespace:"fold"){ nodes { key } } }')
    have = {n["key"] for n in have["metafieldDefinitions"]["nodes"]}
    m = """mutation($d: MetafieldDefinitionInput!){ metafieldDefinitionCreate(definition:$d){
        createdDefinition { key } userErrors { field message code } } }"""
    for key, (name, typ) in MF.items():
        if key in have:
            print("def", key, "exists"); continue
        r = gql(m, {"d": {"name": name, "namespace": NS, "key": key, "type": typ, "ownerType": "PRODUCT",
                          "access": {"storefront": "PUBLIC_READ"}}}, mutate=True)
        print("def", key, r["metafieldDefinitionCreate"]["userErrors"] or "ok")


def location_id():
    return gql('{ locations(first:1){ nodes { id name } } }')["locations"]["nodes"][0]["id"]


def read_products():
    rows = list(csv.DictReader(open(os.path.join(HERE, "products.csv"), encoding="utf-8")))
    prods = OrderedDict()
    for r in rows:
        h = r["Handle"]
        if h not in prods:
            prods[h] = {"head": r, "variants": [], "images": []}
        p = prods[h]
        if r["Option1 Value"]:
            p["variants"].append(r)
        if r["Image Src"]:
            p["images"].append((int(r["Image Position"] or 99), r["Image Src"], r["Image Alt Text"]))
    return prods


def step_products():
    loc = location_id()
    m = """mutation($input: ProductSetInput!){ productSet(synchronous:true, input:$input){
        product { id handle variants(first:1){ nodes { id } } } userErrors { field message code } } }"""
    for h, p in read_products().items():
        r0 = p["head"]
        opts = [(i, r0[f"Option{i} Name"]) for i in (1, 2, 3) if r0[f"Option{i} Name"]]
        img_srcs = {src for _, src, _ in p["images"]}
        variants = []
        for v in p["variants"]:
            vi = {
                "optionValues": [{"optionName": name, "name": v[f"Option{i} Value"]} for i, name in opts],
                "price": v["Variant Price"],
                "sku": v["Variant SKU"] or None,
                "inventoryPolicy": "CONTINUE" if v["Variant Inventory Policy"] == "continue" else "DENY",
                "taxable": v["Variant Taxable"].upper() != "FALSE",
                "inventoryItem": {"tracked": v["Variant Inventory Tracker"] == "shopify",
                                  "requiresShipping": v["Variant Requires Shipping"].upper() != "FALSE",
                                  **({"measurement": {"weight": {"value": float(v["Variant Grams"]), "unit": "GRAMS"}}}
                                     if v["Variant Grams"] else {})},
            }
            if v["Variant Compare At Price"]:
                vi["compareAtPrice"] = v["Variant Compare At Price"]
            if v["Variant Inventory Tracker"] == "shopify" and v["Variant Inventory Qty"]:
                vi["inventoryQuantities"] = [{"locationId": loc, "name": "available",
                                              "quantity": int(v["Variant Inventory Qty"])}]
            if v["Variant Image"] and v["Variant Image"] in img_srcs:
                vi["file"] = {"originalSource": v["Variant Image"], "contentType": "IMAGE"}
            variants.append(vi)
        product_options = []
        for i, name in opts:
            seen = []
            for v in p["variants"]:
                if v[f"Option{i} Value"] not in seen:
                    seen.append(v[f"Option{i} Value"])
            product_options.append({"name": name, "values": [{"name": x} for x in seen]})
        mfs = []
        if TAGLINES.get(h):
            mfs.append({"namespace": NS, "key": "tagline", "type": "single_line_text_field", "value": TAGLINES[h]})
        if BADGES.get(h):
            mfs.append({"namespace": NS, "key": "badge", "type": "single_line_text_field", "value": BADGES[h]})
        tags = [t.strip() for t in r0["Tags"].split(",") if t.strip()]
        if "hidden" in tags:
            # Helpers the cart adds (fronts, kits, assembly, samples): published so /cart/add.js accepts them,
            # kept out of search and sitemaps; the "all" collection only lists furniture types.
            mfs.append({"namespace": "seo", "key": "hidden", "type": "number_integer", "value": "1"})
        files = [{"originalSource": src, "alt": alt, "contentType": "IMAGE"} for _, src, alt in sorted(p["images"])]
        inp = {
            "handle": h, "title": r0["Title"], "descriptionHtml": r0["Body (HTML)"], "vendor": r0["Vendor"],
            "productType": r0["Type"], "tags": tags,
            "status": (r0["Status"] or "active").upper(),
            "seo": {"title": r0["SEO Title"] or None, "description": r0["SEO Description"] or None},
            "productOptions": product_options,
            "variants": variants, "metafields": mfs, "files": files,
        }
        if h == "module-shelf":
            inp["templateSuffix"] = "configurator"
        existing = gql('query($h:String!){ productByHandle(handle:$h){ id } }', {"h": h}).get("productByHandle")
        if existing:
            inp["id"] = existing["id"]
            inp.pop("files")  # don't duplicate media on re-runs
            for vi in variants:
                vi.pop("file", None)
        r = gql(m, {"input": inp}, mutate=True)
        res = r.get("productSet") or {}
        print("product", h, res.get("userErrors") or (res.get("product") or {}).get("id"))


def online_store():
    return [p["id"] for p in gql('{ publications(first:20){ nodes { id name } } }')["publications"]["nodes"]
            if p["name"] == "Online Store"]


def publish(gid, pubs):
    r = gql("""mutation($id:ID!, $input:[PublicationInput!]!){ publishablePublish(id:$id, input:$input){
        userErrors { field message } } }""", {"id": gid, "input": [{"publicationId": x} for x in pubs]}, mutate=True)
    return r["publishablePublish"]["userErrors"] or "ok"


def step_publish():
    pubs = online_store()
    for p in gql('{ products(first:50){ nodes { id handle } } }')["products"]["nodes"]:
        print("publish", p["handle"], publish(p["id"], pubs))


def pid(handle):
    return gql('query($h:String!){ productByHandle(handle:$h){ id } }', {"h": handle})["productByHandle"]["id"]


def collections():
    return {c["handle"]: c["id"] for c in gql('{ collections(first:50){ nodes { id handle } } }')["collections"]["nodes"]}


def step_collections():
    have = collections()
    pubs = online_store()
    cm = """mutation($c: CollectionInput!){ collectionCreate(input:$c){ collection { id handle } userErrors { field message } } }"""
    type_rules = lambda types: {"appliedDisjunctively": True,
                                "rules": [{"column": "TYPE", "relation": "EQUALS", "condition": t} for t in types]}
    jobs = [
        # Overrides the built-in /collections/all so the hidden helpers (fronts, kits, samples) stay off the grid.
        ({"title": "Shop all", "handle": "all", "sortOrder": "MANUAL", "ruleSet": type_rules(FURNITURE_TYPES),
          "descriptionHtml": "<p>Solid oak furniture that flat-packs, builds without tools and moves house with you.</p>"}, True),
        ({"title": "Living room", "handle": "living-room", "ruleSet": {"appliedDisjunctively": False, "rules": [
            {"column": "TAG", "relation": "EQUALS", "condition": "room:living"}]},
          "descriptionHtml": "<p>A shelf that grows a bay at a time, a side table and cushions in oat, rust or fern.</p>"}, True),
        ({"title": "Bedroom", "handle": "bedroom", "ruleSet": {"appliedDisjunctively": False, "rules": [
            {"column": "TAG", "relation": "EQUALS", "condition": "room:bedroom"}]},
          "descriptionHtml": "<p>The daybed, a two-bay shelf as a bedside unit, and a side table that fits in a tote.</p>"}, True),
        ({"title": "Study", "handle": "study", "ruleSet": {"appliedDisjunctively": False, "rules": [
            {"column": "TAG", "relation": "EQUALS", "condition": "room:study"}]},
          "descriptionHtml": "<p>A credenza-height shelf with doors where the printer hides, and a bench by the window.</p>"}, True),
        ({"title": "Entryway", "handle": "entryway", "ruleSet": {"appliedDisjunctively": False, "rules": [
            {"column": "TAG", "relation": "EQUALS", "condition": "room:entry"}]},
          "descriptionHtml": "<p>A low bench for shoes, bags and the post.</p>"}, True),
        # Theme setting "Complete the room": shown in the drawer once every reward is reached.
        ({"title": "Complete the room", "handle": "complete-the-room", "sortOrder": "MANUAL",
          "products": [pid(h) for h in ("side-table", "textile-cushion", "low-bench", "wall-anchor-kit")],
          "descriptionHtml": "<p>Smaller pieces that finish a room.</p>"}, True),
        # What counts toward the reward tiers (theme rule: everything but the free gift and the assembly service).
        # Not published; the Buy X Get Y discounts measure their minimum against it.
        ({"title": "Counts toward rewards", "handle": "rewards-eligible",
          "ruleSet": type_rules(FURNITURE_TYPES + ["Shelf add-on", "Accessory", "Samples"]),
          "descriptionHtml": "<p>Used by the free care kit and free assembly discounts. Not shown on the store.</p>"}, False),
    ]
    for c, pub in jobs:
        if c["handle"] in have:
            print("collection", c["handle"], "exists"); continue
        r = gql(cm, {"c": c}, mutate=True)["collectionCreate"]
        print("collection", c["handle"], r["userErrors"] or r["collection"]["id"])
        if r["collection"] and pub:
            print("  publish", publish(r["collection"]["id"], pubs))


PAGES = [
    ("trade", "Trade program", "trade", """<p class="eyebrow">For designers, architects and stagers</p>
<h2>15% off, and one person who picks up</h2>
<ul>
<li>15% off every order, stacking with free white-glove over $1,000.</li>
<li>A named rep with a direct line, who can hold stock for a project for 30 days.</li>
<li>CAD, SketchUp and Revit files for every module and finish.</li>
<li>Client sample boxes: all six finishes and fabrics, mailed free, as often as you need them.</li>
<li>Net-30 invoicing after your first three orders.</li>
</ul>
<blockquote><p>“Our rep held twelve smoked-oak bays for a restaurant fit-out while the landlord dithered. Nobody else would.”</p><p>Interior designer, Chicago</p></blockquote>"""),
    ("showrooms", "Showrooms", "showrooms", """<p>Come and build one yourself. Both showrooms keep a flat-packed shelf by the door. Most visitors put it together before they've taken their coat off.</p>"""),
    ("materials", "Materials", "materials", """<h2>Three woods, three fabrics, one oil</h2>
<p>Natural oak, smoked oak, black-stained ash. Oat, rust and fern cotton-linen. One hardwax oil for all three woods. A scratch is a sanding job, not a write-off: the <a href="/pages/care">care guide</a> takes ten minutes a year.</p>"""),
    ("rooms", "Shop the look", "rooms", """<p>Every piece in these rooms is in the shop. Tap a dot in a picture to see it and add it from there.</p>"""),
    ("care", "Care guides", "", """<h2>Ten minutes a year</h2>
<p>Oiled oak wants a damp cloth most days and a fresh coat of oil about once a year. That's it.</p>
<h3>Everyday</h3>
<p>Wipe with a cloth wrung out in warm water. Dry it off. No sprays with silicone, they stop the oil soaking in later.</p>
<h3>Once a year</h3>
<p>Rub a thin coat of our hardwax oil in with the grain, wait 15 minutes, buff off the excess. A 250 ml tin does a 4-bay shelf twice.</p>
<h3>Marks and rings</h3>
<p>A white ring is moisture under the oil: a warm hairdryer lifts most. Scratches: 240-grit paper with the grain, then re-oil the patch.</p>
<h3>Smoked oak</h3>
<p>The color goes all the way through, so sanding won't reveal pale wood. Use the same oil.</p>
<h3>Black-stained ash</h3>
<p>Re-oil with the tinted black oil we send with the shelf. Sand lightly: the stain is about 1 mm deep.</p>
<h3>Fabric covers</h3>
<p>Cushion and daybed covers unzip and wash at 30°C. Dry flat; a warm iron takes out creases.</p>"""),
    ("faq", "FAQ", "", """<h2 id="assembly">Assembly</h2>
<h3>Do I really need no tools?</h3>
<p>Really. Shelves drop into slots, and oak wedges lock them. A palm push sets each wedge.</p>
<h3>How long does assembly take?</h3>
<p>Under a minute for the Side Table, three for the Low Bench, about eleven for a 3 × 4 shelf and fifteen for the Daybed.</p>
<h3>Can I add bays or levels later?</h3>
<p>Yes. An extra bay ships with one side panel and its shelves, because it shares the side next door. Doors and drawers hang on the same wedges and can be added any time.</p>
<h2 id="delivery">Delivery and returns</h2>
<h3>When will it arrive?</h3>
<p>We show a real date before you pay. Orders in before 2 pm ET start in the workshop that day. Natural oak ships in 3 working days, smoked oak in 5, black-stained ash in 10, then about 4 days in transit.</p>
<h3>What does white-glove delivery cost?</h3>
<p>$79, and free on orders over $1,000. Two people bring it to the room you choose and take the packaging away. Curbside delivery is always available.</p>
<h3>How does the 100-night trial work?</h3>
<p>If it isn't right, we collect it free, flat-packed, and refund you in full.</p>
<h3>Can I try the wood first?</h3>
<p>Yes. Order up to five free 10 × 10 cm samples from the Materials page. They arrive in an envelope in 3 working days.</p>"""),
    ("privacy", "Privacy, briefly", "", None),  # body from POLICIES (the CLI app has no write_legal_policies scope)
    ("terms", "Terms of sale", "", None),
    ("reviews", "Reviews", "reviews", """<p>Reviews from owners, photographed in their homes, appear here with our replies. We reply to every review under four stars, in public, and say what we changed.</p>"""),
]


def step_pages():
    have = {p["handle"]: p["id"] for p in gql('{ pages(first:50){ nodes { id handle } } }')["pages"]["nodes"]}
    cm = """mutation($page: PageCreateInput!){ pageCreate(page:$page){ page { id handle } userErrors { field message } } }"""
    um = """mutation($id:ID!, $page: PageUpdateInput!){ pageUpdate(id:$id, page:$page){ page { id handle } userErrors { field message } } }"""
    for handle, title, suffix, body in PAGES:
        body = body or POLICIES[{"privacy": "PRIVACY_POLICY", "terms": "TERMS_OF_SERVICE"}[handle]]
        page = {"title": title, "body": body, "isPublished": True}
        if suffix:
            page["templateSuffix"] = suffix
        if handle in have:
            r = gql(um, {"id": have[handle], "page": page}, mutate=True)
            print("page", handle, r["pageUpdate"]["userErrors"] or "updated")
        else:
            page["handle"] = handle
            r = gql(cm, {"page": page}, mutate=True)
            print("page", handle, r["pageCreate"]["userErrors"] or "ok")


POLICIES = {
    "PRIVACY_POLICY": """<p>Last updated November 2026. Plain English first. Questions go to the workshop team, hello@foldandgrain.com, 8 am to 6 pm ET.</p>
<h3>What we keep</h3><p>Your name, address, email and order, so we can make and deliver it. A phone number only if you give one, and only for the delivery crew.</p>
<h3>What stays on your device</h3><p>Your cart, recently viewed pieces and whether you have seen a pop-up. These live in your browser, not on our servers.</p>
<h3>What we never do</h3><p>Sell or rent your details, or add you to a list you did not tick.</p>
<h3>Payments</h3><p>Card details go straight to the payment provider at checkout. We never see or store them.</p>
<h3>Your rights</h3><p>Ask for a copy of your data, or for us to delete it, and we will do it within 30 days.</p>""",
    "TERMS_OF_SERVICE": """<p>Last updated November 2026. Plain English first. Questions go to the workshop team, hello@foldandgrain.com, 8 am to 6 pm ET.</p>
<h3>Prices</h3><p>In US dollars, including the fronts and finish you chose. Tax is added at checkout.</p>
<h3>Delivery dates</h3><p>The date we show is our promise. If we miss it by more than two business days, delivery is refunded.</p>
<h3>The 100-night trial</h3><p>Return anything within 100 nights of delivery for a full refund. We collect it free.</p>
<h3>Guarantee</h3><p>10 years on every joint and board against defects in materials and making.</p>
<h3>Trade accounts</h3><p>Trade pricing applies to approved accounts and cannot be combined with other codes.</p>""",
    "REFUND_POLICY": """<p>Return anything within 100 nights of delivery for a full refund. We collect it free, flat-packed, from the room it is in. Refunds go back to the original payment method within 5 business days of collection.</p>""",
    "SHIPPING_POLICY": """<p>Natural oak ships in 3 working days, smoked oak in 5, black-stained ash in 10; transit is about 4 days. Orders in before 2 pm ET start in the workshop that day.</p>
<p>White-glove delivery is $79 and free on orders over $1,000: two people bring it to the room you choose and take the packaging away. Wood and fabric samples are mailed free.</p>""",
}


def step_policies():
    """Needs the write_legal_policies scope, which the CLI's store auth lacks; privacy and terms are pages instead."""
    m = """mutation($p: ShopPolicyInput!){ shopPolicyUpdate(shopPolicy:$p){ shopPolicy { type url } userErrors { field message } } }"""
    for typ, body in POLICIES.items():
        r = gql(m, {"p": {"type": typ, "body": body}}, mutate=True)
        res = r.get("shopPolicyUpdate") or {}
        print("policy", typ, res.get("userErrors") or (res.get("shopPolicy") or {}).get("url"))


def step_menus():
    menus = {m["handle"]: m for m in gql('{ menus(first:20){ nodes { id handle title } } }')["menus"]["nodes"]}
    prods = {p["handle"]: p["id"] for p in gql('{ products(first:50){ nodes { id handle } } }')["products"]["nodes"]}
    pages = {p["handle"]: p["id"] for p in gql('{ pages(first:50){ nodes { id handle } } }')["pages"]["nodes"]}
    colls = collections()

    def http(title, url):
        return {"title": title, "type": "HTTP", "url": url}

    pg = lambda t, h: {"title": t, "type": "PAGE", "resourceId": pages[h]}
    pr = lambda t, h: {"title": t, "type": "PRODUCT", "resourceId": prods[h]}
    co = lambda t, h: {"title": t, "type": "COLLECTION", "resourceId": colls[h]}
    main = [co("Shop", "all"), pr("Build a shelf", "module-shelf"), pg("Rooms", "rooms"), pg("Materials", "materials"),
            pg("Trade", "trade"), pg("Showrooms", "showrooms")]
    # Footer columns as on the static site: Shop (pieces + samples), Help, and a legal row
    fshop = [pr("Module Shelf", "module-shelf"), pr("Low Bench", "low-bench"), pr("Daybed", "daybed"),
             pr("Side Table", "side-table"), pr("Cushions", "textile-cushion"), http("Free samples", "/pages/materials#samples")]
    footer = [pg("Care guides", "care"), pg("Assembly FAQ", "faq"), pg("Reviews", "reviews"), pg("Trade program", "trade"),
              http("Delivery & returns", "/pages/faq#delivery")]
    legal = [pg("Privacy", "privacy"), pg("Terms", "terms")]
    upd = """mutation($id:ID!, $title:String!, $items:[MenuItemUpdateInput!]!){ menuUpdate(id:$id, title:$title, items:$items){
        menu { handle } userErrors { field message } } }"""
    cre = """mutation($title:String!, $handle:String!, $items:[MenuItemCreateInput!]!){ menuCreate(title:$title, handle:$handle, items:$items){
        menu { handle } userErrors { field message } } }"""
    for handle, title, items in (("main-menu", "Main menu", main), ("footer-shop", "Footer: Shop", fshop),
                                 ("footer", "Footer: Help", footer), ("footer-legal", "Footer: Legal", legal)):
        if handle in menus:
            r = gql(upd, {"id": menus[handle]["id"], "title": title, "items": items}, mutate=True)
            res = r.get("menuUpdate") or {}
            print("menu", handle, res.get("userErrors") or "updated")
        else:
            r = gql(cre, {"title": title, "handle": handle, "items": items}, mutate=True)
            res = r.get("menuCreate") or {}
            print("menu", handle, res.get("userErrors") or "created")


# Images the theme's sections pick (hero, rooms, reviews, showroom), uploaded to Content > Files and referenced
# from the templates as shopify://shop_images/<filename>.
FILES = [
    ("fg-hero-living.webp", "hero-living-2400.webp", "A natural oak Module Shelf with books and ceramics and a smoked oak side table, in late window light"),
    ("fg-hero-living-tall.webp", "hero-living-tall-900.webp", "A natural oak Module Shelf with books and ceramics, in late window light"),
    ("fg-room-living.webp", "room-living-1600.webp", "Living room with a natural oak 3 × 4 shelf and a side table"),
    ("fg-room-bedroom.webp", "room-bedroom-1600.webp", "Guest room with the daybed in oat and a two-bay shelf"),
    ("fg-room-study.webp", "room-study-1600.webp", "Study with a smoked oak credenza shelf and the low bench"),
    ("fg-rev-1.webp", "rev-1-700.webp", "A customer's natural oak shelf in their living room"),
    ("fg-rev-2.webp", "rev-2-700.webp", "A customer's daybed made up as a guest bed"),
    ("fg-rev-3.webp", "rev-3-700.webp", "A customer's 4 × 5 shelf"),
    ("fg-showroom.webp", "showroom-1600.webp", "The Grand Rapids showroom with every finish side by side"),
    ("fg-oak-macro.webp", "oak-macro-900.webp", "Quarter-sawn white oak end grain under hardwax oil"),
]


def step_files():
    have = {}
    for f in gql('{ files(first:100, query:"filename:fg-*"){ nodes { ... on MediaImage { id fileStatus image { url } } alt } } }')["files"]["nodes"]:
        if f.get("image"):
            have[f["image"]["url"].split("/")[-1].split("?")[0]] = f["id"]
    todo = [{"originalSource": f"{IMG}/{src}", "filename": name, "alt": alt, "contentType": "IMAGE"}
            for name, src, alt in FILES if name not in have]
    if todo:
        r = gql("""mutation($f:[FileCreateInput!]!){ fileCreate(files:$f){ files { id fileStatus } userErrors { field message } } }""",
                {"f": todo}, mutate=True)
        print("files", r["fileCreate"]["userErrors"] or [x["fileStatus"] for x in r["fileCreate"]["files"]])
    for _ in range(20):
        nodes = gql('{ files(first:100, query:"filename:fg-*"){ nodes { ... on MediaImage { fileStatus image { url } } } } }')["files"]["nodes"]
        if nodes and all(n.get("fileStatus") == "READY" for n in nodes) and len(nodes) >= len(FILES):
            for n in nodes:
                print("file", n["image"]["url"].split("/")[-1].split("?")[0], n["fileStatus"])
            return
        time.sleep(3)
    print("files not all READY yet:", nodes)


def step_discounts():
    have = {n["discount"]["title"] for n in
            gql('{ discountNodes(first:50){ nodes { discount { ... on DiscountAutomaticBasic { title } ... on DiscountCodeBasic { title } ... on DiscountAutomaticBxgy { title } } } } }')
            ["discountNodes"]["nodes"] if n.get("discount")}
    care, assembly = pid("oil-care-kit"), pid("white-glove-assembly")
    elig = collections()["rewards-eligible"]
    start = "2026-12-01T00:00:00Z"
    stack = {"orderDiscounts": True, "productDiscounts": True, "shippingDiscounts": True}
    bxgy = """mutation($d: DiscountAutomaticBxgyInput!){ discountAutomaticBxgyCreate(automaticBxgyDiscount:$d){
        automaticDiscountNode { id } userErrors { field message } } }"""
    code = """mutation($d: DiscountCodeBasicInput!){ discountCodeBasicCreate(basicCodeDiscount:$d){
        codeDiscountNode { id } userErrors { field message } } }"""

    # Gift tiers are Buy X Get Y: an "amount off products" discount measures its minimum against the discounted
    # product alone (a $38 kit never reaches $400), so the threshold sits on what the customer buys.
    def gift(title, at, product):
        return {"title": title, "startsAt": start, "combinesWith": stack, "usesPerOrderLimit": "1",
                "customerBuys": {"value": {"amount": at}, "items": {"collections": {"add": [elig]}}},
                "customerGets": {"value": {"discountOnQuantity": {"quantity": "1", "effect": {"percentage": 1.0}}},
                                 "items": {"products": {"productsToAdd": [product]}}}}
    jobs = [
        # Rewards tier 1: the Oil Care Kit free at $400 (the theme adds/removes it as a `_gift` line itself)
        ("Free care kit over $400", bxgy, "discountAutomaticBxgyCreate", gift("Free care kit over $400", "400.00", care)),
        # Top tier: White-Glove Assembly free at $2,000 (the drawer offers it as free once the tier is reached)
        ("Free assembly over $2,000", bxgy, "discountAutomaticBxgyCreate", gift("Free assembly over $2,000", "2000.00", assembly)),
        # First-order code the cart applies during the 15-minute hold
        ("FIRSTHOME first order 10%", code, "discountCodeBasicCreate", {
            "title": "FIRSTHOME first order 10%", "code": "FIRSTHOME", "startsAt": start, "appliesOncePerCustomer": True,
            "combinesWith": {"orderDiscounts": False, "productDiscounts": True, "shippingDiscounts": True},
            "context": {"all": "ALL"},
            "customerGets": {"value": {"percentage": 0.10}, "items": {"all": True}}}),
    ]
    for title, m, key, d in jobs:
        if d["title"] in have:
            print("discount", title, "exists"); continue
        r = gql(m, {"d": d}, mutate=True)
        print("discount", title, (r.get(key) or {}).get("userErrors") or "ok")


def step_shipping():
    """Delivery rates matching the theme: white-glove $79, free over $1,000 (free_whiteglove_threshold), samples mailed free."""
    q = """{ deliveryProfiles(first:5){ nodes { id default profileLocationGroups { locationGroup { id }
        locationGroupZones(first:20){ nodes { zone { id name } methodDefinitions(first:20){ nodes { id name } } } } } } } }"""
    prof = [p for p in gql(q)["deliveryProfiles"]["nodes"] if p["default"]][0]
    usd = lambda a: {"amount": a, "currencyCode": "USD"}
    methods = [
        {"name": "Free white-glove delivery", "description": "Two people, room of your choice, packaging taken away. Orders of $1,000 or more.",
         "active": True, "rateDefinition": {"price": usd("0.00")},
         "priceConditionsToCreate": [{"operator": "GREATER_THAN_OR_EQUAL_TO", "criteria": usd("1000.00")}]},
        {"name": "White-glove delivery", "description": "Two people, room of your choice, packaging taken away.",
         "active": True, "rateDefinition": {"price": usd("79.00")},
         "priceConditionsToCreate": [{"operator": "LESS_THAN_OR_EQUAL_TO", "criteria": usd("999.99")}]},
        {"name": "Free samples by mail", "description": "Wood and fabric samples in an envelope, 3 business days.",
         "active": True, "rateDefinition": {"price": usd("0.00")},
         "priceConditionsToCreate": [{"operator": "LESS_THAN_OR_EQUAL_TO", "criteria": usd("0.00")}]},
    ]
    groups = []
    for g in prof["profileLocationGroups"]:
        zones = []
        for z in g["locationGroupZones"]["nodes"]:
            names = {m["name"] for m in z["methodDefinitions"]["nodes"]}
            todo = [m for m in methods if m["name"] not in names]
            print("shipping zone", z["zone"]["name"], "has", sorted(names), "adding", [m["name"] for m in todo])
            if todo:
                zones.append({"id": z["zone"]["id"], "methodDefinitionsToCreate": todo})
        if zones:
            groups.append({"id": g["locationGroup"]["id"], "zonesToUpdate": zones})
    if not groups:
        return
    r = gql("""mutation($id:ID!, $p: DeliveryProfileInput!){ deliveryProfileUpdate(id:$id, profile:$p){
        profile { id } userErrors { field message } } }""", {"id": prof["id"], "p": {"locationGroupsToUpdate": groups}}, mutate=True)
    print("shipping", r.get("deliveryProfileUpdate"))


def step_theme():
    r = gql("""mutation($id:ID!){ themePublish(id:$id){ theme { id name role } userErrors { field message } } }""",
            {"id": THEME_ID}, mutate=True)
    print("theme", r["themePublish"])


STEPS = OrderedDict([("defs", step_defs), ("products", step_products), ("publish", step_publish),
                     ("collections", step_collections), ("pages", step_pages), ("policies", step_policies),
                     ("menus", step_menus), ("files", step_files), ("discounts", step_discounts),
                     ("shipping", step_shipping), ("theme", step_theme)])

if __name__ == "__main__":
    for s in (sys.argv[1:] or [k for k in STEPS if k not in ("theme", "policies")]):
        print(f"== {s}")
        STEPS[s]()
