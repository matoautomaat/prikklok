await bot(); await ev(async () => { for (let i = 0; i < 3 && __sky.resto.busy; i++) { __sky.act(); await VT.run(3); } }); await go('castle', 'fair_to_castle');
