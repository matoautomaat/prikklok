const N='/home/user/prikklok-trial/web/sky/';
const nc=await import(N+'echo/rules/core.js'),{memoryDb}=await import(N+'echo/rules/memory.js'),{createField}=await import(N+'echo/rules/field.js'),{createStore}=await import(N+'echo/store.js');
const nap=ms=>new Promise(r=>setTimeout(r,ms)), m={},box={getItem:k=>m[k]??null,setItem:(k,v)=>{m[k]=v}};
const db=memoryDb(),core=nc.createCore(db); let skew=0,line=true,delay=0,calls=[]; const clock=()=>Date.now()+skew;
const call=async(action,args)=>{calls.push(action);if(!line)throw Object.assign(new Error('network'),{code:'network'});const a=await core.run({staff:'me',action,args,now:clock(),roll:Math.random});await nap(delay);if(!line)throw Object.assign(new Error('network'),{code:'network'});return a};
const mk=()=>createStore({call,id:'me',store:box,clock,patience:[50,50]});
let s=mk();await s.open();await s.do('start',{species:'bambas'});
const c0=Object.values(db.S.creatures)[0];c0.level=18;['vonkel','porsela','tingel'].forEach((q,i)=>{db.S.creatures['x'+i]={...c0,id:'x'+i,species:q};db.S.players.me.party.push('x'+i)});await s.do('hello');
// leave for another land while things are under way
delay=200; s.do('cat',{id:'k_camp1'}).catch(()=>{});s.do('cat',{id:'k_camp2'}).catch(()=>{});s.do('feed',{id:c0.id,n:1}).catch(()=>{});await nap(60);s.close();const s2=mk();await s2.open();await nap(1500);
console.log('travel in the middle: cats',s2.state.cats,'server',db.S.players.me.cats,'dumplings',db.S.players.me.bag.dumplings,'(4-1)');delay=0;
// line drops during a guard fight, won, the phone goes away, 4 hours later
const f=await s2.do('fight',{guard:'cs_hall'}),F=createField(f);while(!F.done)F.act(F.advice());line=false;s2.do('fightEnd',{fight:f.fight,choices:F.log}).catch(()=>{});await nap(150);s2.close();
skew=4*3600e3;line=true;calls=[];const s3=mk();s3.on((st,w)=>w.refused&&console.log('refused',w.refused,w.code));await s3.open();await nap(400);console.log('phone won',F.result.won,'guards after',s3.state.guards,'calls',calls.join());
