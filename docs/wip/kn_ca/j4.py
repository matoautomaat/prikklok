import json
json.dump([dict(out='lotil2',h=420,rows=[[dict(id='lotil',stage=0,yaw=y,gap=.95) for y in (.5,-.1,-1.5)],[dict(id='lotil',stage=1,yaw=y,gap=1.9) for y in (.5,-.1,-1.2)]])],open('j4.json','w'))
