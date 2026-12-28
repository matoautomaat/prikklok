# The photo of portrait.mjs becomes a drawing in ink and water colour on paper, with the same hand as the story book (tales_pages.py).
#   python3 art/sky/men_parts/portrait.py <dir>   ->  web/sky/assets/tales/orin.webp, kael.webp (512 x 512)
import sys, os; HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE + '/..')
import tales_pages as T; from PIL import Image
T.W = T.H = 1024; dst = T.OUT; T.OUT = sys.argv[1]
for n in sys.argv[2:] or ('orin', 'kael'): T.page(f'{sys.argv[1]}/{n}.png', n); Image.open(f'{sys.argv[1]}/{n}.webp').convert('RGB').resize((512, 512), Image.LANCZOS).save(f'{dst}/{n}.webp', quality=82, method=6); print(n, os.path.getsize(f'{dst}/{n}.webp'))
