await tap(195, 510); await ev(() => VT.run(0.5)); await shot('s_ask'); await tap(240, 740); await ev(() => VT.run(1)); log(await ev(() => __sky.resto.state)); await shot('s_go');
