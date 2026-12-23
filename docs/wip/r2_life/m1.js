for (const q of C.parties) { q.fun = q.cheer = q.tea = 999; q.stay = 9999; }
const P = by('g04'), Q = P.party.who[1]; await spot(P.x + 2.2, P.z + 1.2, 0, 1500);
log.push('g04 ' + JSON.stringify([P.x, P.z, P.at?.id, P.seen, P.close])); 
P.party.talker = null; C.now.eat(P); sim(0.3); await out('m_eat', { n: 10, dt: 0.27, first: true, fov: 30, cam: on(P, 1.9, 0.75, 1.35, 0.92) });
C.now.drink(P); await out('m_drink', { n: 10, dt: 0.36, first: true, fov: 30, cam: on(P, 1.9, 0.75, 1.35, 0.92) });
C.now.sit(P); await out('m_up', { n: 10, dt: 0.2, first: true, fov: 36, cam: on(P, 2.6, 1.1, 1.3, 0.75) }); sim(0.4); await out('m_sit', { n: 10, dt: 0.22, first: true, fov: 36, cam: on(P, 2.6, 1.1, 1.3, 0.75) });
