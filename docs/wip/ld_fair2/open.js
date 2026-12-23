await p.setViewportSize({width:390,height:844}).catch(()=>0); await get(); await open('lang=nl&place=fair&film=0&tier=medium&weather=clear&hour=0.4');
log(await ev(()=>BOT.info())); await shot('start');
