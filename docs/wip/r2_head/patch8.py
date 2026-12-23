exec(open('patch3.py').read().split("edit(D+'hair_volume.py'")[0])
edit(D+'hair_volume.py',[("gaussian_filter(D, 1.6)[::2, ::2, ::2] - .0015","gaussian_filter(D, 1.2)[::2, ::2, ::2] - .0045")])
