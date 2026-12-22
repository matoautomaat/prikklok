const {chromium}=require('playwright');(async()=>{const b=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']}),c=await b.newContext({viewport:{width:1400,height:900},locale:'nl-BE'}),p=await c.newPage();p.setDefaultTimeout(15000);
await p.goto('https://www.google.com/maps/search/'+encodeURIComponent("Chen's Garden Roeselaarseweg 69 8820 Torhout")+'?hl=nl',{waitUntil:'domcontentloaded'});await p.waitForTimeout(3000);
for(const t of ['Alles afwijzen','Alles accepteren','Reject all'])try{await p.getByRole('button',{name:t}).first().click({timeout:2500});break}catch{}
await p.waitForTimeout(8000);console.log(p.url().slice(0,300));await p.screenshot({path:'maps1.jpg',type:'jpeg',quality:70});
const im=await p.evaluate(()=>[...new Set([...document.querySelectorAll('img,button,a,div')].flatMap(e=>[e.src,e.style&&e.style.backgroundImage]).filter(Boolean).filter(s=>/googleusercontent|streetviewpixels|ggpht/.test(s)))]);console.log(im.length);im.slice(0,30).forEach(u=>console.log(u.slice(0,220)));
console.log((await p.evaluate(()=>document.body.innerText)).slice(0,700));await b.close()})()
