const S='/home/user/prikklok-trial/web/sky/';
const T=await import(S+'texts.js');const src=(await import('fs')).readFileSync(S+'texts.js','utf8');
const nl=T.texts('nl');
for(const k of ['castle','haunt','fair']){const m=await import(S+'places/'+k+'.js');const C=m.makeCourse({level:2});const X=C.texts||{};console.log(k,Object.keys(X).length);for(const q in X){const a=X[q];if(!Array.isArray(a)||a.length!==2||!a[0]||!a[1]||/[\u4e00-\u9fff]/.test(a[0])||!/[\u4e00-\u9fff]/.test(a[1]))console.log('  odd',q,a);if(src.includes(`'${q}':`)||new RegExp(`[ {]${q}: \\[`).test(src))console.log('  overrides',q,a,nl(q));}
console.log(JSON.stringify(X).slice(0,6000));console.log('guards',JSON.stringify(C.guards));console.log('areas',C.areas.map(a=>[a.key,a.mood,nl('area.'+a.key)]));}
const g=await import(S+'echo/rules/guards.js');console.log(JSON.stringify(g,null,0).slice(0,3500));
