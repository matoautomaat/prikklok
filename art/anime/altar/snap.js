// The snap of two fingers, one hand close by. snapPic(k): 0 thumb and middle finger press, 1 just snapped, 2 after it, opening a little
function reach(b,t,d1,out){ // the thumb: first bone fixed, the other two bend so that the tip comes at t
 const L=[4.5,3.5,2.7];d1=V.nrm(d1);const p=V.add(b,V.mul(d1,L[0]));let v=V.add(t,V.mul(p,-1)),l=Math.min(Math.hypot(...v),L[1]+L[2]-.05);const u=V.nrm(v),a=Math.acos(cl((L[1]*L[1]+l*l-L[2]*L[2])/(2*L[1]*l),-1,1)),q=V.nrm(V.add(out,V.mul(u,-V.dot(out,u)))),d2=V.add(V.mul(u,Math.cos(a)),V.mul(q,Math.sin(a))),e=V.add(p,V.mul(d2,L[1]));return[d1,d2,V.nrm(V.add(V.add(p,V.mul(u,l)),V.mul(e,-1)))]}
const tipOf=(k,A)=>{const F=FING[k];let a=0,y=F.b[1],z=F.b[2];A.slice(0,3).forEach((q,j)=>{a+=q*D2;y+=Math.cos(a)*F.L[j];z-=Math.sin(a)*F.L[j]});return[F.b[0],y,z]};
const SNAP=[
 ()=>{const m=[72,58,20,0],t=tipOf('m',m);return{i:[34,30,14,-3],m,r:[82,86,40,2],l:[84,82,40,5],T:reach([1.5,2,-.5],[t[0]+.75,t[1]-1.05,t[2]-.35],[.62,.52,-.6],[.7,-.3,-.6]),Tn:[.6,-.3,-.8]}},
 ()=>{const m=[84,88,44,0];return{i:[50,46,22,-3],m,r:[80,88,44,2],l:[80,84,44,5],T:[[.62,.62,-.5],[.35,.86,-.42],[.05,.93,-.36]],Tn:[.7,-.2,-.7]}},
 ()=>{const m=[70,72,34,0];return{i:[42,38,18,-4],m,r:[74,80,40,2],l:[72,74,38,6],T:[[.70,.62,-.4],[.52,.84,-.3],[.34,.92,-.2]],Tn:[.7,-.2,-.7]}}];
function snapPic(k,W=1920,H=1080,o={}){const m=frame3(o.y||[.20,1,.12],o.z||[.66,.05,-.75],[0,0,0],o.side||-1);return handPic([{side:o.side||-1,m,pose:SNAP[k]()}],{at:o.at||[0,10,46],to:o.to||[0,7.5,0],fov:30},{...HANDLOOK,light:[.35,.55,.75],glow:{p:[-9,12,6],r:15,col:'#d9a2ff'}},W,H)}
