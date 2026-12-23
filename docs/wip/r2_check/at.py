# at.py tag "x,z,yaw;..." [nap]     pictures at these places
import sys,subprocess; from L import rq
tag,pts=sys.argv[1],sys.argv[2]; nap=sys.argv[3] if len(sys.argv)>3 else '1600'; o=[]
for i,q in enumerate(pts.split(';')):
    a=rq('do',{'js':"const [x,z,yaw]=[%s], P=g.resto.at; g.cam.hands=0; g.set(P.x+x,P.y+(g.resto.site?0.2:0),P.z+z,yaw); g.cam.yaw=yaw; await nap(%s); const i=g.w.renderer.info.render, c=g.w.camera.position; return 'calls '+i.calls+' tris '+i.triangles+' fade '+g.resto.fade.now.length+' room '+g.resto.room+' lens '+Math.hypot(c.x-g.at.x,c.z-g.at.z).toFixed(2)+' '+(c.y-g.at.y).toFixed(2);"%(q,nap),'out':'%s_%d.png'%(tag,i)}); print(i,q,a,flush=True); o.append('shots/%s_%d.png'%(tag,i))
subprocess.run([sys.executable,'sheet.py','shots/%s.jpg'%tag,'5','330',*o])
