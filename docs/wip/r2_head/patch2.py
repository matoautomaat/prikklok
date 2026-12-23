p='/home/user/prikklok-r2/art/sky/crowd_parts/hair_volume.py'; t=open(p).read()
def rep(a,b):
    global t
    assert a in t, a[:60]; t=t.replace(a,b,1)
rep("smin = lambda a, b, k:",'''LOCK = r"""
#include <math.h>
#include <stdlib.h>
/* one lock (n points P, across B, outwards O, along T, half width w, half thickness t) added softly to the field D (nx ny nz, from lo, cell h) */
void lock(float *D, const int *N, const float *lo, float h, int n, const float *P, const float *B, const float *O, const float *T, const float *w, const float *t, float k) {
  int a[3], b[3]; float mx = 0, sg = 0; for (int i = 0; i < n; i++) { if (w[i] > mx) mx = w[i]; if (t[i] > mx) mx = t[i]; } mx += .012f;
  for (int j = 0; j < 3; j++) { float u = 9, v = -9; for (int i = 0; i < n; i++) { if (P[3*i+j] < u) u = P[3*i+j]; if (P[3*i+j] > v) v = P[3*i+j]; } a[j] = (int)floorf((u-mx-lo[j])/h); b[j] = (int)ceilf((v+mx-lo[j])/h)+1; if (a[j] < 0) a[j] = 0; if (b[j] > N[j]) b[j] = N[j]; if (a[j] >= b[j]) return; }
  int sx = b[0]-a[0], sy = b[1]-a[1], sz = b[2]-a[2]; float *Q = malloc(sizeof(float)*sx*sy*sz); for (int i = 0; i < sx*sy*sz; i++) Q[i] = .05f;
  for (int i = 0; i < n-1; i++) { const float *p = P+3*i, *p1 = p+3, *bb = B+3*i, *oo = O+3*i, *tt = T+3*i; float e[3] = {p1[0]-p[0], p1[1]-p[1], p1[2]-p[2]}, l = e[0]*e[0]+e[1]*e[1]+e[2]*e[2]+1e-12f; int c[3], d[3]; float r_ = fmaxf(fmaxf(w[i], w[i+1]), fmaxf(t[i], t[i+1])) + .012f;
    for (int j = 0; j < 3; j++) { c[j] = (int)floorf((fminf(p[j],p1[j])-r_-lo[j])/h); d[j] = (int)ceilf((fmaxf(p[j],p1[j])+r_-lo[j])/h)+1; if (c[j] < a[j]) c[j] = a[j]; if (d[j] > b[j]) d[j] = b[j]; }
    for (int x = c[0]; x < d[0]; x++) for (int y = c[1]; y < d[1]; y++) for (int z = c[2]; z < d[2]; z++) { float r[3] = {lo[0]+x*h-p[0], lo[1]+y*h-p[1], lo[2]+z*h-p[2]}, u = (r[0]*e[0]+r[1]*e[1]+r[2]*e[2])/l; u = u < 0 ? 0 : u > 1 ? 1 : u; for (int j = 0; j < 3; j++) r[j] -= u*e[j];
      float ww = w[i]*(1-u)+w[i+1]*u, hh = t[i]*(1-u)+t[i+1]*u, m = fminf(ww,hh), g = (r[0]*bb[0]+r[1]*bb[1]+r[2]*bb[2])/ww, o = (r[0]*oo[0]+r[1]*oo[1]+r[2]*oo[2])/hh, q = (r[0]*tt[0]+r[1]*tt[1]+r[2]*tt[2])/m; q = sqrtf(g*g+o*o+q*q); float s = sqrtf(r[0]*r[0]+r[1]*r[1]+r[2]*r[2])*(1-1/fmaxf(q,.05f)); float *f = Q+((x-a[0])*sy+(y-a[1]))*sz+(z-a[2]); if (q < .05f) s = -m; if (s < *f) *f = s; } }
  for (int x = 0; x < sx; x++) for (int y = 0; y < sy; y++) for (int z = 0; z < sz; z++) { float *f = D+((size_t)(x+a[0])*N[1]+(y+a[1]))*N[2]+(z+a[2]), q = Q[(x*sy+y)*sz+z], v = k-fabsf(*f-q); v = v < 0 ? 0 : v; *f = fminf(*f,q)-v*v/(4*k); }
  free(Q); }"""
@functools.lru_cache(None)
def _l():
    d = tempfile.mkdtemp(); open(d + '/l.c', 'w').write(LOCK); subprocess.run(['cc', '-O3', '-ffast-math', '-shared', '-fPIC', '-o', d + '/l.so', d + '/l.c', '-lm'], check=True); return ctypes.CDLL(d + '/l.so')
smin = lambda a, b, k:''')
i=t.index("            c, r = (l['P'], max("); j=t.index("            D[sl] = smin(D[sl], d.reshape")
rep(t[i:j],"""            if 'P' in l:
                f = lambda a: np.ascontiguousarray(a, 'f4').ctypes.data_as(ctypes.c_void_p); K_ = [np.ascontiguousarray(l[k], 'f4') for k in ('P', 'B', 'O', 'T', 'w', 't')]; N_ = np.array(D.shape, 'i4'); lo_ = np.array(lo, 'f4'); _l().lock(D.ctypes.data_as(ctypes.c_void_p), N_.ctypes.data_as(ctypes.c_void_p), lo_.ctypes.data_as(ctypes.c_void_p), ctypes.c_float(h), len(l['P']), *[q.ctypes.data_as(ctypes.c_void_p) for q in K_], ctypes.c_float(l['k'])); continue
            c, r = l['ball'][None], l['r']; a = np.clip(((c.min(0) - r - .012 - lo) / h).astype(int), 0, n - 1); b = np.clip(((c.max(0) + r + .012 - lo) / h).astype(int) + 2, 1, n); sl = tuple(slice(i, j) for i, j in zip(a, b)); G = np.stack([X[sl], Y[sl], Z[sl]], -1); sh = G.shape[:3]; G = G.reshape(-1, 3); d = s._lock(l, G)[0]
""")
rep("        if s.m and not s.L: pass\n","")
open(p,'w').write(t)
