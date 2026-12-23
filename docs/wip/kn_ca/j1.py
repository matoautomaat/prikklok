import json
N=['kwaki','lotil','snippo','trommo','zegella','oeli','lampio']
J=[]
OLD=['vonkel','theepo','porsela','zijdra','bambas','mosso','vliero','tingel','dakko','geodor','lumi','inkra']
for id in N:
    J.append(dict(out='near_'+id,h=420,rows=[[dict(id=id,stage=s,yaw=y) for y in (.5,-.1,-1.5,2.6)] for s in (0,1)]))
json.dump(J,open('j1.json','w'))
A=['walk','call','happy','sleep','sit','attack','special','play']
json.dump([dict(out='acts_'+id,w=1600,h=260,rows=[[dict(id=id,stage=s,yaw=-1.1,act=a,at={'call':.7,'happy':.42,'attack':.5,'special':1.3,'play':1.6}.get(a)) for a in A] for s in (0,1)]) for id in N],open('j2.json','w'))
mix=['vonkel','kwaki','mosso','lotil','porsela','snippo','geodor','trommo','dakko','zegella']; mx2=['theepo','oeli','zijdra','lampio','lumi','tingel','vliero','bambas','inkra','oeli']
json.dump([dict(out='mix%d'%s,w=1600,h=330,mood=['noon','night','noon','night'],rows=[[dict(id=i,stage=s,yaw=.4) for i in m] for m in (mix,mix,mx2,mx2)]) for s in (0,1)],open('j3.json','w'))
