// The same sums on every phone and on the service. The language does not say what the last digit of a sine is: an iPhone, a
// Chromebook and the service each give their own, and a fight that is played again can then part from the one you played, so that
// a win was refused. Here sine and the like are made only of + - * / and roots, which are the same everywhere to the last bit.
//   import { Math } from './combat/rt_exact.js'   at the top of a file whose sums the service does again (rules, walking, terrain)
// Never use ** there: write x * x. (The way of working is the well-known one of the free library fdlibm.)
const M = globalThis.Math, { sqrt, abs, floor } = M;
const HALF = 1.57079632673412561417e+00, HALF_T = 6.07710050650619224932e-11, HALF2 = 6.07710050630396597660e-11, HALF2_T = 2.02226624879595063154e-21, PER = 6.36619772367581382433e-01, QUARTER = 0.7853981633974483;
const ksin = (x, y) => { const z = x * x, v = z * x, r = 8.33333333332248946124e-03 + z * (-1.98412698298579493134e-04 + z * (2.75573137070700676789e-06 + z * (-2.50507602534068634195e-08 + z * 1.58969099521155010221e-10))); return x - ((z * (0.5 * y - v * r) - y) - v * -1.66666666666666324348e-01); };
const kcos = (x, y) => { const z = x * x, w = z * z, r = z * (4.16666666666666019037e-02 + z * (-1.38888888888741095749e-03 + z * 2.48015872894767294178e-05)) + w * w * (-2.75573143513906633035e-07 + z * (2.08757232129817482790e-09 + z * -1.13596475577881948265e-11)), h = 0.5 * z, q = 1 - h; return q + (((1 - q) - h) + (z * r - x * y)); };
// x - n * pi/2, in two parts
function wave(x, k) { // k 0: sine, 1: cosine
  if (!(abs(x) < 8e5)) return k ? M.cos(x) : M.sin(x); // never in this game
  if (abs(x) <= QUARTER) return k ? kcos(x, 0) : ksin(x, 0);
  const n = floor(x * PER + 0.5); let r = x - n * HALF, w = n * HALF_T, y = r - w;
  if (abs(y) < 1e-4 * abs(x)) { const t = r; w = n * HALF2; r = t - w; w = n * HALF2_T - ((t - r) - w); y = r - w; } // nearly on a quarter: one step finer
  const e = (r - y) - w, q = ((n % 4) + 4 + k) % 4;
  return q === 0 ? ksin(y, e) : q === 1 ? kcos(y, e) : q === 2 ? -ksin(y, e) : -kcos(y, e);
}
const sin = x => wave(x, 0), cos = x => wave(x, 1);
function atan(x) {
  const neg = x < 0 || Object.is(x, -0), a = abs(x); let id = -1, t = a, hi = 0, lo = 0;
  if (a !== a) return NaN; if (a > 1e19) return neg ? -1.5707963267948966 : 1.5707963267948966;
  if (a >= 0.4375) {
    if (a < 0.6875) { id = 0; t = (2 * a - 1) / (2 + a); hi = 4.63647609000806093515e-01; lo = 2.26987774529616870924e-17; }
    else if (a < 1.1875) { id = 1; t = (a - 1) / (a + 1); hi = 7.85398163397448278999e-01; lo = 3.06161699786838301793e-17; }
    else if (a < 2.4375) { id = 2; t = (a - 1.5) / (1 + 1.5 * a); hi = 9.82793723247329054082e-01; lo = 1.39033110312309984516e-17; }
    else { id = 3; t = -1 / a; hi = 1.57079632679489655800e+00; lo = 6.12323399573676603587e-17; }
  }
  const z = t * t, w = z * z;
  const s1 = z * (3.33333333333329318027e-01 + w * (1.42857142725034663711e-01 + w * (9.09088713343650656196e-02 + w * (6.66107313738753120669e-02 + w * (4.97687799461593236017e-02 + w * 1.62858201153657823623e-02)))));
  const s2 = w * (-1.99999999998764832476e-01 + w * (-1.11111104054623557880e-01 + w * (-7.69187620504482999495e-02 + w * (-5.83357013379057348645e-02 + w * -3.65315727442169155270e-02))));
  const v = id < 0 ? t - t * (s1 + s2) : hi - ((t * (s1 + s2) - lo) - t);
  return neg ? -v : v;
}
const LO = 1.2246467991473531772e-16, PI = M.PI;
function atan2(y, x) {
  if (x !== x || y !== y) return NaN;
  const ny = y < 0 || Object.is(y, -0), nx = x < 0 || Object.is(x, -0);
  if (y === 0) return nx ? ny ? -PI : PI : y;
  if (x === 0) return ny ? -PI / 2 : PI / 2;
  const z = atan(abs(y / x));
  return nx ? ny ? (z - LO) - PI : PI - (z - LO) : ny ? -z : z;
}
const hypot = (a, b = 0, c = 0) => sqrt(a * a + b * b + c * c);
function exp(x) {
  if (x !== x) return NaN; if (x > 700) return Infinity; if (x < -700) return 0;
  const k = floor(x * 1.44269504088896338700 + 0.5), hi = x - k * 6.93147180369123816490e-01, lo = k * 1.90821492927058770002e-10, r = hi - lo, t = r * r;
  const c = r - t * (1.66666666666666019037e-01 + t * (-2.77777777770155933842e-03 + t * (6.61375632143793436117e-05 + t * (-1.65339022054652515390e-06 + t * 4.13813679705723846039e-08))));
  let y = 1 - ((lo - (r * c) / (2 - c)) - hi), n = abs(k), p = 2, f = 1; while (n) { if (n % 2) f *= p; p *= p; n = floor(n / 2); }
  return k < 0 ? y / f : y * f;
}
const own = {}; for (const k of Object.getOwnPropertyNames(M)) own[k] = M[k];
const E = Object.freeze({ ...own, sin, cos, atan, atan2, hypot, exp });
export { E as Math };
