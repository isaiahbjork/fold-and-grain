"""Turn raw renders into responsive AVIF + WebP for the storefront (and JPG for Shopify CSV)."""
from PIL import Image
import os, sys
HERE = os.path.dirname(os.path.abspath(__file__))
RAW = os.path.join(HERE, '..', 'renders-raw'); OUT = os.path.join(HERE, '..', 'storefront', 'public', 'img')
CSV = os.path.join(HERE, '..', 'storefront', 'public', 'img', 'full'); os.makedirs(CSV, exist_ok=True)

def emit(im, name, widths, q=60):
    for w in widths:
        h = round(im.height * w / im.width)
        r = im.resize((w, h), Image.LANCZOS)
        r.save(f'{OUT}/{name}-{w}.avif', quality=q, speed=4)
        r.save(f'{OUT}/{name}-{w}.webp', quality=q + 18, method=6)

def crop(im, box):  # box in fractions l,t,r,b
    W, H = im.size
    return im.crop((int(box[0]*W), int(box[1]*H), int(box[2]*W), int(box[3]*H)))

PHOTOS = ['shelf-natural', 'shelf-smoked', 'shelf-black', 'bench-natural', 'bench-smoked', 'side-natural', 'side-smoked', 'side-black',
          'daybed-oat-natural', 'daybed-rust-natural', 'daybed-fern-natural', 'daybed-oat-smoked', 'daybed-rust-smoked', 'daybed-fern-smoked',
          'cushion-oat', 'cushion-rust', 'cushion-fern', 'cushions', 'anchor-kit', 'care-kit', 'assembly', 'sample-set']
RENDERS = []

def main():
    o = lambda n: Image.open(f'{RAW}/{n}.jpg').convert('RGB')
    # rooms are photographs (Flow / Nano Banana, fed the three.js scenes as references)
    hero = o('hero'); W, H = hero.size  # its own photograph, not one of the room scenes
    emit(hero, 'hero-living', [2400, 1600, 1000], q=56)
    emit(hero.crop((W - int(H * 0.92 * 1.5), int(H * 0.08), W, H)), 'hero-living-tall', [900, 600], q=56)  # mobile: 3:2 on the shelf
    emit(o('scale'), 'scale', [900, 600], q=60)
    for r in ['living', 'bedroom', 'study']:
        emit(o(f'room-{r}'), f'room-{r}', [1600, 900])
        o(f'room-{r}').resize((1600, 900), Image.LANCZOS).save(f'{CSV}/room-{r}.jpg', quality=86)
    # one backdrop tone across the range: the side tables were shot on a cooler grey wall than the rest
    GRADE = {'side-natural': (0.99, 0.955, 0.915), 'side-smoked': (0.99, 0.955, 0.915), 'side-black': (0.99, 0.955, 0.915),
             'bench-natural': (1.0, 0.99, 0.975), 'bench-smoked': (1.0, 0.99, 0.975)}
    for n in PHOTOS:  # square studio photographs, no crop
        im = o(n)
        if n in GRADE: im = Image.merge('RGB', [b.point(lambda v, g=g: min(255, round(v * g))) for b, g in zip(im.split(), GRADE[n])])
        s = min(im.size); im = im.crop(((im.width - s) // 2, (im.height - s) // 2, (im.width + s) // 2, (im.height + s) // 2))
        emit(im, n, [1000, 600], q=62)
        im.resize((1600, 1600), Image.LANCZOS).save(f'{CSV}/{n}.jpg', quality=86)
    for n in RENDERS:  # three.js renders: square crop around the object
        im = crop(o(n), (0.08, 0.08, 0.92, 0.92))
        emit(im, n, [1000, 600], q=62)
        im.resize((1600, 1600), Image.LANCZOS).save(f'{CSV}/{n}.jpg', quality=84)
    emit(o('oak-macro'), 'oak-macro', [900, 600], q=60)
    # round 4: the side table's own crop of the guest room, the showroom, the materials flat-lay
    side = o('room-bedroom-side'); emit(side, 'room-bedroom-side', [1600, 900]); side.resize((1600, round(1600 * side.height / side.width)), Image.LANCZOS).save(f'{CSV}/room-bedroom-side.jpg', quality=86)
    for n in ['showroom', 'flatlay']: emit(o(n), n, [1600, 900], q=58)
    for i in (1, 2, 3):  # customer photos
        emit(o(f'rev-{i}'), f'rev-{i}', [700], q=62)

main()
