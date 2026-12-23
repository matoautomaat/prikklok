import fs from 'fs'; import { BY_ID, SPECIES } from './cand/web/sky/echo/rules/species.js';
const J = JSON.parse(fs.readFileSync('old.json')), D = JSON.parse(J['echo.world.old']), N = ['kwaki','lotil','snippo','trommo','zegella','oeli','lampio'], ids = [];
for (const s of N) { const id = 'c' + D.next++; ids.push(id); D.creatures[id] = { ...D.creatures.c2, id, species: s, stage: 0, level: 22, xp: 0, hearts: 3 }; D.players.old.book[s] = 1; }
for (const f in D.players.old.bag.shards) D.players.old.bag.shards[f] = 90; D.players.old.team.walk = ids.slice(0, 3); D.players.old.team.fight = [ids[3], ids[2], ids[1]]; D.players.old.party = [ids[3], ids[2], ids[1], ids[0], ids[5], ids[6]];
D.players.seven = D.players.old; delete D.players.old; for (const c of Object.values(D.creatures)) if (c.staff === 'old') c.staff = 'seven';
const sky = JSON.parse(J['sky.save.old']); fs.writeFileSync('seven.json', JSON.stringify({ 'sky.save.seven': JSON.stringify(sky), 'echo.world.seven': JSON.stringify(D) })); console.log(ids.join(), N.map(s => JSON.stringify(BY_ID[s].grows)).join(' '));
