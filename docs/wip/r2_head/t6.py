import sys,time; W='/home/user/prikklok-r2/art/sky/'; sys.path[:0]=[W+'crowd_parts',W+'people_parts',W]
import cProfile,pstats,crowd; crowd.kit()
import out
t=time.time(); pr=cProfile.Profile(); pr.enable(); a=out.finish(out.person(sys.argv[1])); t1=time.time(); b=out.finish(out.person(sys.argv[1],True)); t2=time.time(); c=out.cell(a); pr.disable(); print('near',t1-t,'light',t2-t1,'cell',time.time()-t2,len(a['F']),len(b['F']))
pstats.Stats(pr).sort_stats('tottime').print_stats(12)
