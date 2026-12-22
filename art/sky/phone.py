#!/usr/bin/env python3
"""WOLKENTUIN: the painted sheets once more, small, for phones (tiers low and medium): <name>_s.webp next to <name>.webp.
A phone of 844 points wide shows 1770 dots; at the distance you see a thing the small sheet has as many dots as the screen.
It halves what must be fetched before you walk and takes three quarters of the memory away. Run it again after every change of a big sheet:

    python3 art/sky/phone.py            makes what is older than its big one        python3 art/sky/phone.py all      makes everything
"""
import os, sys
from PIL import Image

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'web', 'sky', 'assets')
# name: (width, quality). The height follows.
SHEETS = {
    'garden/garden': (1024, 84), 'isles': (1024, 84), 'wonders': (1024, 82), 'resto_garden': (1024, 82),
    'look/far': (1280, 82), 'look/clouds': (1024, 88), 'look/bank': (1408, 84), 'look/hills': (1408, 84),
    'nature/leaves': (768, 84), 'nature/cliff': (704, 82), 'fx/fx': (512, 88),
}

def main():
    every = 'all' in sys.argv[1:]
    for name, (w, q) in SHEETS.items():
        big, small = os.path.join(ROOT, name + '.webp'), os.path.join(ROOT, name + '_s.webp')
        if not every and os.path.exists(small) and os.path.getmtime(small) >= os.path.getmtime(big): continue
        im = Image.open(big); size = (w, round(im.height * w / im.width))
        # every channel by itself: the colour under what is see-through stays, so no dark rim comes round a leaf
        out = Image.merge(im.mode, [c.resize(size, Image.LANCZOS) for c in im.split()])
        out.save(small, 'WEBP', quality=q, method=6, exact=True, alpha_quality=92)
        print(f'{name}: {im.size} {os.path.getsize(big) // 1000} kB -> {size} {os.path.getsize(small) // 1000} kB')

if __name__ == '__main__': main()
