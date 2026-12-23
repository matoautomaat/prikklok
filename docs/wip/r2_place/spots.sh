# spots.sh <tag> <hour> <names,...>   the real game at these places, with calls and triangles
cd "$(dirname "$0")"; js=""; IFS=,; for n in $3; do js="$js${js:+@@}g.cam.hands=0; const q=g.resto.where('$n'); g.set(q.x,q.y,q.z,q.yaw); g.cam.yaw=q.yaw; await nap(${NAP:-2600}); const i=g.w.renderer.info.render; return '$n calls '+i.calls+' tris '+i.triangles+' eye '+(g.w.camera.position.y-g.at.y).toFixed(2)+' missing '+g.resto.missing"; done
bash run.sh "$1" "at=${AT:-bar}&hour=$2&who=xin" "$js"
