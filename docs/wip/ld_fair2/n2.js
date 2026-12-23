const spots=[SP]; const o=[]; for (const [n,x,,z] of spots) { const t=await ev(([n,x,z])=>{const y=__sky.C.solids[0].top(x,z); return H.look([[n,x,y+.05,z,Math.PI]],6);},[n,x,z]); log(t[0]); }
