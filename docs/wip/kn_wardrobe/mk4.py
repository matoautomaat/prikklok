import json
r=[]
for w,p in [('lan',6),('bo',0),('xin',0),('asami',0)]:
    for n,e in [('cheer',{'x':{'anim':'cheer'}}),('glide',{'p':{'ground':None,'vy':-1,'vz':5,'jumps':1,'glide':1,'gliding':True}}),('wave',{'x':{'anim':'wave'}}),('idle',{})]: r.append(dict(who=w,head='straw',palette=p,note=n,t=2.3,**e))
json.dump(dict(f1=dict(rows=r,yaws=[0,150],cols=4,zoom='big',size=190)),open('jobs4.json','w'))
