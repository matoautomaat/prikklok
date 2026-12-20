const parts={
  pop:[0,.142],cut:[.142,.084],bell:[.226,.246],served:[.472,.492],
  oops:[.964,.369],wash:[1.333,.369],wok:[1.702,.85],win:[2.552,.738],tick:[3.29,.123]
};
const effects={ready:'bell',alarm:'tick',burn:'oops',late:'oops',wrong:'oops',ticket:'bell',
  rice:'pop',steam:'pop',drop:'oops',pick:'pop',plate:'pop',fresh:'bell',added:'pop',helped:'pop'};
export function soundtrack(signal){
  let ctx,fx,song,enabled=true,playing=false;
  try {enabled=localStorage.getItem('kitchen.mute')!=='1'}catch{}
  const refresh=()=>{
    if(!ctx)return;
    if(enabled&&playing&&!document.hidden)ctx.resume().catch(()=>{});
    else ctx.suspend().catch(()=>{});
  };
  function load(){
    if(ctx||signal.aborted||!enabled)return;
    try{
      ctx=new (window.AudioContext||window.webkitAudioContext)();
      const decode=async (name)=>{
        const res=await fetch(new URL(name,import.meta.url),{signal});
        return ctx.decodeAudioData(await res.arrayBuffer());
      };
      decode('sounds.wav').then(b=>fx=b).catch(()=>{});
      decode('jade.mp3').then(b=>{
        if(signal.aborted)return;
        const volume=ctx.createGain();volume.gain.value=.29;volume.connect(ctx.destination);
        song=ctx.createBufferSource();song.buffer=b;song.loop=true;song.connect(volume);song.start();
      }).catch(()=>{});
    }catch{}
  }
  signal.addEventListener('abort',()=>{song?.stop();ctx?.close().catch(()=>{})},{once:true});
  document.addEventListener('visibilitychange',refresh,{signal});
  return {
    active(v){playing=v;if(v)load();refresh()},
    get enabled(){return enabled},
    toggle(){enabled=!enabled;try{localStorage.setItem('kitchen.mute',enabled?'0':'1')}catch{}if(playing)load();refresh()},
    play(k){
      const cue=parts[effects[k]||k];if(!fx||!enabled||!playing||!cue)return;
      const src=ctx.createBufferSource();src.buffer=fx;
      const amp=ctx.createGain();amp.gain.value=k==='cut'?.46:.73;
      src.connect(amp);amp.connect(ctx.destination);src.start(0,...cue);
    }
  };
}
