import sys,traceback; sys.argv=['x']+sys.argv[1:]; exec(open('/tmp/claude-0/s/315604982439/scratchpad/r2_body/view.py').read().split("if __name__")[0])
from body_list import IDS; IDS=sys.argv[1].split(",") if len(sys.argv)>1 else IDS
for g in IDS:
    try: a=out.finish(out.person(g)); b=out.finish(out.person(g,True)); print(g,'near',len(a['F']),'body',(a['F'].max(1)<a['nb']).sum(),'pts',len(a['V']),'| light',len(b['F']),'body',(b['F'].max(1)<b['nb']).sum(),'pts',len(b['V']))
    except Exception as e: tb=traceback.extract_tb(e.__traceback__); print(g,'FAIL',type(e).__name__,str(e)[:150],[(f.name,f.lineno) for f in tb][-4:])
