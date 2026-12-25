"""WOLKENTUIN - the bones of the figures of the lands by name (folk_parts/kit.py has them), for who cannot load that kit beside the kit of the village."""
import re, os, math, sys
import rig
import numpy as np
A = lambda *a: np.array(a, float); _t = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'folk_parts', 'kit.py')).read()
_s = {'A': A, 'rig': rig, 'np': np, 'math': math, 'mir': lambda p: A(-p[0], p[1], p[2])}
exec(_t[_t.index('D, S0, E0'):_t.index('NB = ')], _s); HUMAN = _s['HUMAN']; NAMES = [b[0] for b in HUMAN]; UP = [b[1] for b in HUMAN]; REST = [b[2] for b in HUMAN]
