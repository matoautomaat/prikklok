await bot(); const show = l => l[3].join('\n   ');
for (const [n, x, y, z, yaw] of [['gate', 0, 48, -14, Math.PI], ['hallin', 0, 48, -28, 0]]) { await ev(([x, y, z, yaw]) => H.at(x, y, z, yaw, 1), [x, y, z, yaw]); await ev(() => VT.run(0.5)); const l = await ev(() => H.pass(70)); log(n, l[0], l[1], l[2]); log(show(l)); await shot('c_' + n); }
