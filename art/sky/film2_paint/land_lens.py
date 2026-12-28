# Film 2, painted: the lenses of art/sky/rose_her/her.js, so that the land stands behind Elowen as it must. eye and look for a second of the song. No kit needed: it is asked before kit.start.
import numpy as np
mix = lambda a, b, k: a + (b - a) * k
class Lens:  # the lenses of her.js, so that the land stands behind her as it must: eye and look for a second of the song
    clamp = staticmethod(lambda x: min(1., max(0., x))); ease = staticmethod(lambda k: k * k * (3 - 2 * k))
    @staticmethod
    def near(t): g = Lens.ease(Lens.clamp((t - 46.6) / 5.3)); return [mix(.20, .14, g), mix(1.40, 1.42, g), mix(1.98, 1.82, g)], [mix(.075, .06, g), mix(1.415, 1.43, g), 0]
    @staticmethod
    def hand(t): g = Lens.ease(Lens.clamp((t - 61.6) / 4.9)); return [mix(-.30, -.24, g), mix(1.49, 1.48, g), mix(1.56, 1.40, g)], [mix(-.05, -.045, g), mix(1.385, 1.395, g), .10]
    @staticmethod
    def path(t):  # where she flies
        turn = lambda q: mix(1.28, .52, Lens.ease(Lens.clamp((q - 55.6) / 5.4))); u = t - 54.4; q = 54.4 + u * (np.arange(40) + .5) / 40; a = np.array([turn(x) for x in q]); return -3.1 + np.sin(a).sum() * .74 * u / 40, -4.6 + np.cos(a).sum() * .74 * u / 40
    @staticmethod
    def glide(t): k = Lens.clamp((t - 54.4) / 7.2); g = Lens.ease(k); x, z = Lens.path(t); return [mix(-1.1, x + .55, g), mix(1.05, 1.02, g), mix(z + 6.6, z + 3.15, g)], [mix(x + .55, x + .12, Lens.ease(Lens.clamp(k * 1.3))), mix(.62, .70, g), z]
