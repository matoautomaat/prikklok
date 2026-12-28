import sys, numpy as np
from PIL import Image
a, b = (np.asarray(Image.open(p).convert('RGB'), float) for p in sys.argv[1:3]); d = abs(a - b); print('largest difference', d.max(), 'mean', round(d.mean(), 5))
