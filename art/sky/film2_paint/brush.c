// Lays brush marks into a picture, one after another, back to front. A mark: x, y, half size along and across (pixels), angle, r, g, b, cover, which brush, how much the hairs of the brush show.
// cc -O3 -march=native -ffast-math -shared -fPIC brush.c -o brush.so -lm
#include <math.h>
void lay(float *im, int W, int H, const float *br, int B, const float *m, long n) {
  for (long i = 0; i < n; i++, m += 11) {
    float a = m[2], b = m[3], c = cosf(m[4]), s = sinf(m[4]), hw = fabsf(a * c) + fabsf(b * s), hh = fabsf(a * s) + fabsf(b * c); if (a < .25f || b < .2f) continue;
    int x0 = (int)floorf(m[0] - hw), x1 = (int)ceilf(m[0] + hw), y0 = (int)floorf(m[1] - hh), y1 = (int)ceilf(m[1] + hh); if (x0 < 0) x0 = 0; if (y0 < 0) y0 = 0; if (x1 >= W) x1 = W - 1; if (y1 >= H) y1 = H - 1;
    const float *t = br + (long)m[9] * B * B * 2; float g = m[10], al = m[8];
    for (int y = y0; y <= y1; y++) { float *p = im + ((long)y * W + x0) * 4; for (int x = x0; x <= x1; x++, p += 4) {
      float dx = x - m[0], dy = y - m[1], u = ((dx * c + dy * s) / a * .5f + .5f) * B - .5f, v = ((-dx * s + dy * c) / b * .5f + .5f) * B - .5f; int iu = (int)floorf(u), iv = (int)floorf(v); if (iu < 0 || iv < 0 || iu >= B - 1 || iv >= B - 1) continue;
      float fu = u - iu, fv = v - iv; const float *q = t + ((long)iv * B + iu) * 2; float A = (q[0] * (1 - fu) + q[2] * fu) * (1 - fv) + (q[B * 2] * (1 - fu) + q[B * 2 + 2] * fu) * fv; if (A < .004f) continue; float L = (q[1] * (1 - fu) + q[3] * fu) * (1 - fv) + (q[B * 2 + 1] * (1 - fu) + q[B * 2 + 3] * fu) * fv;
      A *= al; L = 1 + (L - 1) * g; p[0] += (m[5] * L - p[0]) * A; p[1] += (m[6] * L - p[1]) * A; p[2] += (m[7] * L - p[2]) * A; p[3] += (1 - p[3]) * A; } } } }
