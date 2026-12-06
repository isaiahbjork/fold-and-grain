"""renders-raw/preset-*.png and config-poster*.png -> responsive AVIF + WebP in storefront/public/img."""
from PIL import Image
import os, glob
HERE = os.path.dirname(os.path.abspath(__file__)); RAW = os.path.join(HERE, '..', 'renders-raw'); OUT = os.path.join(HERE, '..', 'storefront', 'public', 'img')
def emit(im, name, widths, q=62):
    for w in widths:
        r = im.resize((w, round(im.height * w / im.width)), Image.LANCZOS)
        r.save(f'{OUT}/{name}-{w}.avif', quality=q, speed=4); r.save(f'{OUT}/{name}-{w}.webp', quality=q + 18, method=6)
from PIL import ImageChops
def tight(im, margin=0.16):
    # square crop around the shelf and its shadow, so every build fills its card the same way
    bg = Image.new('RGB', im.size, im.getpixel((4, 4)))
    box = ImageChops.difference(im, bg).convert('L').point(lambda v: 255 if v > 14 else 0).getbbox()
    l, t, r, b = box; cx, cy = (l + r) / 2, (t + b) / 2; side = max(r - l, b - t) * (1 + margin)
    side = min(side, im.width, im.height); x0 = max(0, min(im.width - side, cx - side / 2)); y0 = max(0, min(im.height - side, cy - side / 2))
    return im.crop((int(x0), int(y0), int(x0 + side), int(y0 + side)))
for f in sorted(glob.glob(f'{RAW}/preset-*.png')):
    emit(tight(Image.open(f).convert('RGB')), os.path.basename(f)[:-4], [1000, 600]); print('img', os.path.basename(f))
emit(Image.open(f'{RAW}/config-poster.png').convert('RGB'), 'config-poster', [1000, 600], q=58)
emit(Image.open(f'{RAW}/config-poster-sq.png').convert('RGB'), 'config-poster-sq', [800], q=58)
print('posters done')
