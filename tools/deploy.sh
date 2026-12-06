#!/bin/bash
# Fold & Grain: publishes storefront/dist (build it first: cd storefront && npm run build).
# Publishes to the gh-pages branch of github.com/isaiahbjork/fold-and-grain as a normal commit (no force-push).
# GitHub Pages serves gh-pages; main holds the source and README and is never touched here.
set -e
# case-study.mp4 at the site root is the README's case-study video, published on its own; the exclude keeps --delete from removing it.
REPO=isaiahbjork/fold-and-grain
ROOT=$(cd "$(dirname "$0")/.." && pwd)
[ -d "$ROOT/storefront/dist" ] || { echo "build storefront/dist first"; exit 1; }
OUT="$ROOT/storefront/dist"
TMP=$(mktemp -d)
git clone -q --depth 1 --branch gh-pages "https://github.com/$REPO.git" "$TMP"
rsync -a --delete --exclude .git --exclude case-study.mp4 --exclude .DS_Store "$OUT/" "$TMP/"
touch "$TMP/.nojekyll"
cd "$TMP" && git add -A
if git diff --cached --quiet; then echo "gh-pages already up to date"; else git commit -qm "Publish site build" && git push -q origin gh-pages; fi
cd "$ROOT" && rm -rf "$TMP"
echo "https://isaiahbjork.github.io/${REPO#*/}/"
