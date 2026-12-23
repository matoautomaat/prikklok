exec(open('patch3.py').read().split("edit(D+'hair_volume.py'")[0])
edit(D+'hair_volume.py',[("        D, o, h = s.field(); from scipy.ndimage","        D, o, h = KEEP.get(s.p.get('id')) or s.field(); KEEP.clear(); KEEP[s.p.get('id')] = D, o, h; from scipy.ndimage"),("class Vol(K.Hair):","KEEP = {} # near and light version come from the same sums\nclass Vol(K.Hair):")])
