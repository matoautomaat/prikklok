import xin_moves as X; from xin_moves import *
R,P,i=M.solve(X.folded()); W,Q=M.world(R,P)
for s in 'lr':
    for b in ('upperarm','forearm','hand','fingers'): print(b+'_'+s,Q[b+'_'+s].round(3))
    d=M.A(*(M.D if s=='l' else M.MIR@M.D)); print('tip',(Q['fingers_'+s]+W['fingers_'+s]@d*.072).round(3))
