# see.py out.png "lan:straw bo:panda+shades" [cols] [px] [yaws]
import sys, os; os.environ.setdefault('OMP_NUM_THREADS','2'); sys.path.insert(0,'/home/user/prikklok-kin/art/sky'); sys.dont_write_bytecode=True
import wear, wear_see
T=set(k for r in sys.argv[2].split() for k in r.split(':')[1].split('+')); 
wear.HEAD_,wear.BACK_=wear.HEAD,wear.BACK
got,fits=wear.build(T)
rows=[(r.split(':')[0],r.split(':')[1].split('+')) for r in sys.argv[2].split()]
yaws=tuple(int(x) for x in (sys.argv[5] if len(sys.argv)>5 else '0,90,180,325').split(','))
wear_see.draw(sys.argv[1],got,fits,wear,rows,int(sys.argv[4]) if len(sys.argv)>4 else 230,None,yaws,int(sys.argv[3]) if len(sys.argv)>3 else 1)
