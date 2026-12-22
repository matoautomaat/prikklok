cd /tmp/claude-0/s/315604982439/scratchpad/rb_crowd; rm -f shots/m?.png
P='const c=g.resto.crowd,A=g.resto.at,to=(x,z,yaw)=>g.set(A.x+x,A.y+.15,A.z+z,yaw);'
bash game.sh "at=bar&hour=0.4" m1.png,m2.png "$P to(-8.3,0.45,-Math.PI/2); await nap(3000); return [c.people[19].seen,c.people[19].d,c.servers.map(p=>[p.x.toFixed(1),p.z.toFixed(1),p.busy])]@@$P to(-9.2,-2.2,-Math.PI/2); await nap(2500); return [c.near?.id,c.people[17].act]"
TIER=low bash game.sh "at=south&hour=0.4" m3.png "$P const i=g.w.renderer?.info||g.look?.renderer?.info; await nap(2500); return {tris:c.bodies.tris,shade:c.bodies.shade,near:c.near?.id}"
bash game.sh "at=south&hour=0.83" m4.png "$P await nap(2500); const q=c, B=c.bodies, n=g.w.scene.children.length; const shades=[...(g.w.look.shades||[])].length; q.dispose(); return {parent:!!q.group.parent,shadesBefore:shades,shadesAfter:[...(g.w.look.shades||[])].length,geo:B.mesh.geometry.attributes.position.count}"
echo done
