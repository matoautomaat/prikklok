const i=g.world?.renderer?.info||g.w?.renderer?.info; return JSON.stringify({parts:Object.keys(g.resto.P), missing:g.resto.missing, info:i?i.render:null, keys:Object.keys(g).join()})
