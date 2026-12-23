LINES={'snippo':[
 ('rules/species.js',"];\n\nexport const BY_ID","""  S('snippo', 'ember', 'attacker', 'uncommon', 'quad', 'wickdash',
    [st('Snippo', '纸狮', 82, 52, 43, 60, 0.5, 0.34), st('Snipperleeuw', '焰狮', 120, 76, 62, 81, 1.05, 0.62)],
    { homes: { ember: 1.6, meadow: 0.7, crags: 0.5 }, times: { dusk: 1.6, morning: 1.3 }, weather: { breeze: 1.4, rain: 0.3 }, note: ['Gevouwen uit rood papier. Bij de eerste trom begint hij te dansen.', '用红纸折成，鼓声一响就会跳舞。'] }),
""",False),
 ('rules/moves.js',"};\n// A kind that is not in the list above","  snippo: ['wicktap', 'coaltoss', 'wickdash', 'ribbonspin', 'lampoil', 'cinderrain', 'hearthglow', 'skyrocket'],\n",False),
 ('beasts/_stand.js',"};\nexport function standIn","  snippo: ['#CC3A2B', '#F7E8C6', '#EE6E2B', '#6B1F22', ['#3A1512', '#D9691F']],\n",False),
 ('music.js',"  };\n  for (const id in SAY)","    snippo: [() => [v(0, 0.4, [300, 430, 390, 250], 'ao', 0.95, 0.3), tick(9, 0.02, 0.45, 1400, 3600, 0.16), chime(0.3, 90, 0.5, 0.1)], () => [many(3, i => v(i * 0.13, 0.11, [380 + i * 45, 520 + i * 45], 'a', 0.85, 0.25)), tick(8, 0, 0.42, 1600, 3800, 0.18), chime(0.34, 93, 0.5, 0.1)], () => [v(0, 0.2, [300, 340, 500], 'oa', 0.85, 0.25), tick(4, 0.04, 0.2, 1800, 3600, 0.14)], 230],\n",False),
],'trommo':[]}
