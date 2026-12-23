"""CLOUD GARDEN - the skeleton everybody shares. people.py puts bodies and clothes on it, moves.py makes it move.

Metres, glTF axes: +X = the character's left, +Y = up, +Z = the way they face. Rest pose: A-pose, arms 50 degrees down.
1.56 m to the crown (1.62 with hair), a little under five heads tall. The simulation gives them 1.35 m and a radius of 0.42.
Everybody has the same bones and lengths, so every movement fits everybody. Bones with an x_ name hang loose (hair, sash, scarf,
skirt, umbrella on the back): each character has its own, people.js swings them, moves.py never touches them.
"""
import math
D = (math.cos(math.radians(50)), -math.sin(math.radians(50)), 0.0)            # down the left arm
def _go(a, l, d=D): return tuple(round(p + l * q, 5) for p, q in zip(a, d))
SHOULDER = (.132, 1.160, -.010); ELBOW = _go(SHOULDER, .222); WRIST = _go(ELBOW, .204); KNUCKLE = _go(WRIST, .078); TIP = _go(WRIST, .150)
HIP = (.078, .845, .000); KNEE = (.084, .458, .010); ANKLE = (.088, .086, -.018); BALL = (.092, .024, .082); TOE = (.092, .022, .135)
CHIN_Y, CROWN_Y, HEAD_CENTRE = 1.222, 1.560, (0, 1.395, .008)
# (name, parent, head, tail)
BONES = [
    ('hips', None, (0, .865, 0), (0, .955, 0)), ('spine', 'hips', (0, .955, 0), (0, 1.060, 0)), ('chest', 'spine', (0, 1.060, 0), (0, 1.195, 0)),
    ('neck', 'chest', (0, 1.195, -.012), (0, 1.248, -.004)), ('head', 'neck', (0, 1.248, -.004), (0, 1.560, 0)),
]
_L = [('shoulder', 'chest', (.030, 1.165, -.006), SHOULDER), ('upperarm', 'shoulder', SHOULDER, ELBOW), ('forearm', 'upperarm', ELBOW, WRIST),
      ('hand', 'forearm', WRIST, KNUCKLE), ('fingers', 'hand', KNUCKLE, TIP), ('thumb', 'hand', _go(WRIST, .022, (D[0], D[1], .55)), _go(WRIST, .066, (D[0], D[1], .55))),
      ('thigh', 'hips', HIP, KNEE), ('shin', 'thigh', KNEE, ANKLE), ('foot', 'shin', ANKLE, BALL), ('toe', 'foot', BALL, TOE)]
for side, m in (('l', 1), ('r', -1)):
    flip = lambda p: (p[0] * m, p[1], p[2])
    for n, par, a, b in _L: BONES.append((f'{n}_{side}', f'{par}_{side}' if par in ('shoulder', 'upperarm', 'forearm', 'hand', 'thigh', 'shin', 'foot') else par, flip(a), flip(b)))
# where things are held or carried: (bone, offset from that bone's head in rest axes)
GRIP = {'umbrella': ('hand_r', (0, 0, 0)), 'back': ('chest', (0, .02, -.105)), 'belt': ('hips', (0, .03, 0))}
# In the GLB every bone is a node with ONLY a translation (parent head -> own head) and the identity rotation in rest pose, so a
# rotation in a clip is a rotation in the axes above. Clips: 30 keys a second, rotations for all bones above, a translation only for hips.
if __name__ == '__main__':
    for b in BONES: print(*b)
