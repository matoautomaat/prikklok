// query: place=meadow&hour=0.86
if (!await ready()) return 'no duel'; const out = {};
for (const [id, want] of [['krakel', 'heavy'], ['diepbek', 'wide'], ['donderwiek', 'aim'], ['holle', 'heavy']]) {
  if (!await fight(id, 9)) return 'no ' + id; await secs(1.7); await shoot('b_' + id + '_1'); await run(asks); await shoot('b_' + id + '_2'); if (await upTo(() => G()?.f.giant.sign?.shape === want, 16)) { await shoot('b_' + id + '_3'); pick(); await run(() => D.phase !== 'ask'); await secs(2.4); await shoot('b_' + id + '_4'); }
  out[id] = [D.site?.gap, G()?.h, G()?.r, calls()]; D.stop(); await nap(200);
}
return out;
