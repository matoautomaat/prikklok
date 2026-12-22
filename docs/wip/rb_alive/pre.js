for (let i = 0; i < 240 && !g.parts.alive; i++) await nap(150); const a = g.parts.alive; if (!a) return 'no alive ' + Object.keys(g.parts); 
