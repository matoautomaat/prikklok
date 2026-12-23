for (let i = 0; i < 60 && !g.parts.beasts; i++) await nap(100);
const mk = (id, species, stage, level, o) => ({ id, species, stage, level, temper: 'calm', hue: 'plain', ...o });
