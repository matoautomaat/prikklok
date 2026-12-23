"""one.py out.jpg id yaws...: big pictures of one head, soft renderer; prints how many triangles every part has"""
import sys; from see import *
w=sys.argv[2]; Y=[float(x) for x in sys.argv[3:]] or [0,-35,-90]
grid([view(w,y,W=640,size=.42,mid=(0,1.39,0)) for y in Y],3).save(sys.argv[1],quality=90)
