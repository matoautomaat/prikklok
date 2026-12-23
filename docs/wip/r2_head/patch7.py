exec(open('patch3.py').read().split("edit(D+'hair_volume.py'")[0])
edit(D+'hair_volume.py',[
("smin = lambda a, b, k:",'''def built(text, *more):
    """C text -> the finished library, kept in the temporary folder"""
    import hashlib; d = os.path.join(tempfile.gettempdir(), 'crowd_c'); os.makedirs(d, exist_ok=True); so = f"{d}/{hashlib.sha1(text.encode()).hexdigest()[:16]}.so"
    if not os.path.exists(so): c = f'{d}/{os.getpid()}.c'; open(c, 'w').write(text); subprocess.run(['cc', '-O3', *more, '-shared', '-fPIC', '-o', c + '.so', c, '-lm'], check=True); os.replace(c + '.so', so)
    return ctypes.CDLL(so)
smin = lambda a, b, k:'''),
("    d = tempfile.mkdtemp(); open(d + '/l.c', 'w').write(LOCK); subprocess.run(['cc', '-O3', '-ffast-math', '-shared', '-fPIC', '-o', d + '/l.so', d + '/l.c', '-lm'], check=True); return ctypes.CDLL(d + '/l.so')","    return built(LOCK, '-ffast-math')"),
("        for m in s.m: D = smin(D, s._mass(m, X, Y, Z)[0], .006)","""        for m in s.m: # only where it can be
            W, A, B = (np.interp(ax[1], s.y, s.t[:, k]).astype('f4')[None, :, None] + abs(m['out']) + m['depth'] + abs(m['wave'][1]) + .012 for k in range(3)); k = (np.abs(X) < W) & (Z < A) & (Z > -B) & (Y < s.top + .02); D[k] = smin(D[k], s._mass(m, X[k], Y[k], Z[k])[0], .006)"""),
])
t=open(D+'hair_volume.py').read(); i=t.index("    d = tempfile.mkdtemp(); src ="); j=t.index("return ctypes.CDLL(d + '/q.so')")+len("return ctypes.CDLL(d + '/q.so')")
t=t[:i]+"    return built(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'people_parts', 'qem.c')).read())"+t[j:]; open(D+'hair_volume.py','w').write(t)
edit(D+'head.py',[
("    import ctypes, subprocess, tempfile; d = tempfile.mkdtemp(); open(d + '/r.c', 'w').write(RAYS); subprocess.run(['cc', '-O3', '-ffast-math', '-shared', '-fPIC', '-o', d + '/r.so', d + '/r.c', '-lm'], check=True); return ctypes.CDLL(d + '/r.so')","    from hair_volume import built; return built(RAYS, '-ffast-math')"),
("@functools.lru_cache(None)\ndef _head(who, lo):\n    COUNT.clear()\n",'''@functools.lru_cache(None)
def _head(who, lo):
    """a head that was made before with the same numbers and the same code is taken from the temporary folder"""
    import hashlib, inspect, tempfile, hair_volume, hair_kit, head_shape; me = os.path.join(tempfile.gettempdir(), 'crowd_heads'); os.makedirs(me, exist_ok=True); p = WHO[who]; f = HH.STYLE[p['style']]; other = set(HH.STYLE.values()) - {f, HH.messy, HH.short, HH.bob}
    text = inspect.getsource(f) + repr(sorted(p.items(), key=str)) + repr(FP.BOX) + ''.join(inspect.getsource(m) for m in (hair_volume, hair_kit, head_shape)) + inspect.getsource(sys.modules[__name__]) + ''.join(inspect.getsource(g) for n, g in sorted(vars(HH).items()) if inspect.isfunction(g) and g.__module__ == HH.__name__ and g not in other and g.__name__ != '<lambda>'); f = f"{me}/{who}{'~' if lo else ''}_{hashlib.sha1(text.encode()).hexdigest()[:16]}.npy"
    if not os.path.exists(f): q = _make(who, lo); np.save(f'{f}.{os.getpid()}.npy', q, allow_pickle=True); os.replace(f'{f}.{os.getpid()}.npy', f)
    return np.load(f, allow_pickle=True).item()
def _make(who, lo):
    COUNT.clear()
'''),
])
