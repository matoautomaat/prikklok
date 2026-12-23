import sys,json,glob,os,subprocess; from L import rq
tag=sys.argv[1]; pts=[[float(v) for v in q.split(',')] for q in sys.argv[2].split(';')]
for f in glob.glob('shots/%s_*.png'%tag): os.remove(f)
print(rq('walk',{'tag':tag,'pts':pts,'ms':int(sys.argv[3]) if len(sys.argv)>3 else 45000,'every':int(sys.argv[4]) if len(sys.argv)>4 else 2500}))
l=sorted(glob.glob('shots/%s_*.png'%tag),key=lambda f:int(f.split('_')[-1][:-4])); subprocess.run([sys.executable,'sheet.py','shots/%s.jpg'%tag,'8','235',*l])
