const S='/home/user/prikklok-trial/web/sky/';
const {PIECES}=await import(S+'pieces.js');const nat=(await import(S+'nature.js')).NATURE;
for(const k of ['castle','haunt','fair']){const m=await import(S+'places/'+k+'.js');const same=Object.keys(m.PIECES||{}).filter(n=>PIECES[n]&&JSON.stringify(PIECES[n])!==JSON.stringify(m.PIECES[n]));console.log(k,Object.keys(m.PIECES||{}).length,'clash:',same.map(n=>[n,PIECES[n],m.PIECES[n]]),'nature',Object.keys(m.PIECES||{}).filter(n=>nat.includes(n)));}
