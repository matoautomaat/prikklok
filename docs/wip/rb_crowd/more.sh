cd /tmp/claude-0/s/315604982439/scratchpad/rb_crowd; rm -f shots/m?.png
P='const c=g.resto.crowd,A=g.resto.at,to=(x,z,yaw,y=.15)=>g.set(A.x+x,A.y+y,A.z+z,yaw);'
bash game.sh "at=bar&hour=0.4" m1.png,m2.png "$P to(-8.6,0.45,-Math.PI/2); await nap(3000); return [c.people[19].seen,c.bodies.tris,c.bodies.shade]@@$P to(-8.9,7.2,1.3); await nap(2500); return [c.near?.id,c.bodies.tris,c.bodies.shade]"
TIER=low bash game.sh "at=front&hour=0.4" m3.png "$P await nap(2500); return {tris:c.bodies.tris,shade:c.bodies.shade,near:c.near?.id}"
bash game.sh "at=bar&hour=0.83" m4.png "$P to(-9.2,-2.2,-Math.PI/2); await nap(2500); return {tris:c.bodies.tris,shade:c.bodies.shade}"
../blend/bin/python strip.py g2.png m1.png m2.png m3.png m4.png
echo done
