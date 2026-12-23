# L.py go "at=bar&hour=0.4&who=xin" | L.py do file.js.list : [["name","js"],...] ; env LP
import sys,json,urllib.request,os
def rq(p,d): return urllib.request.urlopen(urllib.request.Request('http://127.0.0.1:%s/%s'%(os.environ.get('LP','8192'),p),json.dumps(d).encode()),timeout=300).read().decode().strip()
if __name__=='__main__':
    if sys.argv[1]=='go': print(rq('go',{'q':sys.argv[2]}))
