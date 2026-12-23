exec(open('/tmp/claude-0/s/315604982439/scratchpad/r2_head/patch3.py').read().split("edit(D+'hair_volume.py'")[0])
edit(D+'out.py',[("    q['N'] = normals(q['V'], q['F'])\n","    q['N'] = normals(q['V'], q['F'][np.sort(np.unique(np.sort(q['F'], 1), axis=0, return_index=True)[1])]) # what is seen from both sides counts once\n")])
edit(D+'cloth.py',[("np.clip((.068 + d)","np.clip((.076 + d)")])
