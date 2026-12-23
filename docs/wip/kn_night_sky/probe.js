const g=__sky,r=g.w.renderer,gl=r.getContext(),cv=r.domElement; const nm=o=>(o.name||o.type)+':'+(o.material?.name||'');
const rd=()=>{ g.w.render(0); const b=new Uint8Array(8*8*4), out=[]; for(const [x,y] of [[60,60],[60,250],[330,60],[250,300]]){ gl.readPixels(Math.round(x*cv.width/390),Math.round(cv.height*(1-y/844)),8,8,gl.RGBA,gl.UNSIGNED_BYTE,b); const s=[0,0,0]; for(let i=0;i<64;i++)for(let c=0;c<3;c++)s[c]+=b[i*4+c]/64; out.push(s.map(v=>+v.toFixed(1))); } return out; };
const base=rd(), again=rd(), log=[['base',base],['again',again]];
const go=(o,d)=>{ for(const c of o.children){ if(!c.visible)continue; c.visible=false; const q=rd(); c.visible=true; const df=q.map((p,i)=>p.map((v,k)=>+(v-base[i][k]).toFixed(1))); if(df.flat().some(v=>Math.abs(v)>1.4)){ log.push([d+nm(c),df.map(v=>v.join(' ')).join(' | ')]); if(c.children.length&&d.length<6) go(c,d+'>'); } } };
go(g.w.scene,''); 
const U=g.w.look.U; for(const k of ['stars','moon','rays','dark']){ const v=U[k].value; U[k].value=0; const q=rd(); U[k].value=v; log.push(['U.'+k+'=0',q]); }
return log;
