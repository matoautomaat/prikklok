cd /tmp/claude-0/s/315604982439/scratchpad/rb_crowd; rm -f shots/q?.png
P='const R=g.resto,c=R.crowd,A=R.at,by=(P,d,a)=>{const y=P.yaw+a;g.set(A.x+P.x+Math.sin(y)*d,A.y+P.y,A.z+P.z+Math.cos(y)*d,y+Math.PI)};'
bash game.sh "at=terrace&hour=0.4" q1.png,q2.png "$P by(c.people[18],2.4,0); await nap(2500); return [c.people[18].seen,c.near?.id]@@$P by(c.parties[4].who[0],2.2,.5); await nap(1500); c.greet(); await nap(1200); return [c.bodies.tris,c.bodies.shade]"
TIER=high DPR=2 bash game.sh "at=front&hour=0.4" q3.png "$P await nap(2500); return [c.bodies.tris,c.bodies.shade]"
echo "== orders"; timeout 110 bash orders.sh 2>&1 | tail -6 | cut -c1-500
echo "== long"; timeout 115 bash long.sh 2>&1 | tail -8 | cut -c1-600
echo done
