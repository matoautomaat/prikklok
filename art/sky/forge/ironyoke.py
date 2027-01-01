"""The Ironyoke, 铁牛重卫: the heavy one. Twice as broad as you, black iron from the horns to the hooves, a face you never see, and a hammer as large as its own head. Slow; what it hits, moves.
    python art/sky/forge/forge.py art/sky/forge/ironyoke.py --light --game"""
from herd import *
smooth = lambda P, N: -.0026*dents(P, 15, 3)+.0045*np.exp(-(P[:, 0]/.010)**2)*(P[:, 2] > 0)-.0035*np.exp(-((P[:, 1]-.575-.25*np.abs(P[:, 0]))/.006)**2)-.0035*np.exp(-((P[:, 1]-.515-.20*np.abs(P[:, 0]))/.006)**2)
def wear(s): cuirass(s, .455, .765, .185, .008, .020, 560, detail=smooth); shoulders(s, (.128, .108, .132), .018, .016, 190, 3); helm(s, .228, -.080, True, 560); greaves(s); horns(s, WIDE, [.044, .0420, .0370, .0260, .0030])
def more(B, C, P):
    from coat import mix, ss, hexa, ramp; ember = hexa('#ff6a1c')
    m = B.on('plate'); x, y, z = P[m].T; q = np.c_[x, y-.655]/.075; import horngate as H; d, e = H.sign(q); k = (z > 0)*ss(.03, -.03, d)*ss(-.02, .03, e); C[m] = mix(C[m], hexa('#d08a34'), .85*k); g = .85*(z > 0)*ss(.010, .004, np.abs(y-.575-.25*np.abs(x))); C[m] = mix(C[m], hexa('#0c090b'), g)
    m = B.on('helm'); x, u, v = face(P[m]).T; C[m] = mix(C[m], ramp(.35+(C[m] @ [.35, .5, .15]), *GOLD), .9*ss(.006, .003, np.abs(np.abs(x)-.012))*(v > -.02)); m = B.on('blade'); q = own(P[m], .60); f = (q[:, 0] > .150)*ss(.018, .008, np.abs(np.abs(q[:, 2])-.040)-.008)*ss(.016, .008, np.abs(q[:, 1]-.028)); C[m] = mix(C[m], ember, f); C[m] = mix(C[m], hexa('#b9a98e'), .35*(q[:, 0] > .165)*(1-f)); B.glow[m] = .9*f
globals().update(rank(BROAD, 1.06, drop=('lid', 'knob', 'rope0', 'rope1', 'horn', 'stump', 'cord', 'end0', 'end1', 'fringe', 'strap', 'knot'), wear=wear, weapon=hammer, hide='black', dress=dict(apron=('#14080a', '#4a1414', '#8a2a20', '#d0704a'), plate=DARK, pauldron0=DARK, pauldron1=DARK, pauldron2=DARK, helm=DARK, greave=DARK, kneecap=DARK, skirt=('#14080a', '#4a1414', '#8a2a20', '#d0704a'), wrap_l=DARK, wrap_r=DARK, rope=GOLD), more=more))
