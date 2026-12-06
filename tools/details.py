"""Detail shots for the product galleries, cropped from the 1600 px studio masters (no new photography).
Boxes are in master pixels (l, t, r, b); each crop is emitted square at 800 and 500 px as AVIF + WebP."""
from PIL import Image, ImageFilter
import os
HERE = os.path.dirname(os.path.abspath(__file__))
FULL = os.path.join(HERE, '..', 'storefront', 'public', 'img', 'full'); OUT = os.path.join(HERE, '..', 'storefront', 'public', 'img')
CROPS = {
    'detail-bench-joint': ('bench-natural', (150, 600, 710, 1160)),
    'detail-bench-end': ('bench-natural', (980, 420, 1480, 920)),
    'detail-side-base': ('side-natural', (480, 780, 1120, 1420)),
    'detail-side-top': ('side-natural', (300, 440, 900, 1040)),
    'detail-daybed-leg': ('daybed-oat-natural', (1000, 780, 1560, 1340)),
    'detail-daybed-bolster': ('daybed-oat-natural', (860, 560, 1460, 1160)),
    'detail-cushion-weave': ('cushion-oat', (640, 560, 1180, 1100)),
    'detail-cushion-edge': ('cushion-oat', (980, 860, 1440, 1320)),
}
for name, (src, box) in CROPS.items():
    im = Image.open(f'{FULL}/{src}.jpg').convert('RGB').crop(box)
    for w in (800, 500):
        r = im.resize((w, w), Image.LANCZOS)
        if w > im.width: r = r.filter(ImageFilter.UnsharpMask(radius=1.2, percent=60, threshold=2))
        r.save(f'{OUT}/{name}-{w}.avif', quality=62, speed=4)
        r.save(f'{OUT}/{name}-{w}.webp', quality=80, method=6)
    print('wrote', name)
