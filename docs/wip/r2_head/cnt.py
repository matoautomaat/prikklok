import sys; sys.path[:0]=['/home/user/prikklok-r2/art/sky/crowd_parts']
import head as H
for w in sys.argv[1:] or H.IDS:
    q=H._head(w,False); c=H.COUNT[-1]; print(w,len(q['F']),'skull',c[0],'neck',c[1],'ears',c[2:4].sum(),'rest',list(c[4:]))
