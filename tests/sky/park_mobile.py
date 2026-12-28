"""Optional Chromium smoke test. Run python3 tests/sky/park_mobile.py with Playwright.
Uses the real HUD, touch input and park guide. No game assets or GPU needed.
"""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from shutil import which
from threading import Thread
from playwright.sync_api import sync_playwright


class Files(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


def check(page, url):
    page.route('**/play.html', lambda route: route.fulfill(
        content_type='text/html', body='<meta name="viewport" content="width=device-width, initial-scale=1">'
        '<link rel="stylesheet" href="sky.css"><main class="sky is-upright" data-view="play"></main>'))
    page.goto(url + '/sky/play.html')
    page.evaluate("""async()=>{
      const {createUI}=await import('./ui.js'),{createInput}=await import('./input.js'),
        {guide}=await import('./echo/park/guide.js'),{byId}=await import('./places/park.js');
      const root=document.querySelector('main'),input=createInput(root),ui=createUI(root,k=>k);
      input.attach();ui.show(null);
      const events=[],actions={jump:()=>events.push('jump'),steer:n=>events.push(n),hit:n=>events.push(n)};
      const book=guide({root,input,lang:'nl',save:{told:()=>false}},actions);
      function show(id){
        const g=byId[id];
        book.barFor(g);
        if(g)book.paint({g,elapsed:1,want:0},g.seconds?'23 s':'Speel na 1 5 3 2',1);
      }
      Object.assign(window,{input,events,book,show,ui,root});
    }""")
    for w,h in [(320,568),(390,844),(540,320),(568,320),(844,390),(1024,768)]:
        page.set_viewport_size(dict(width=w,height=h))
        failures = page.evaluate("""()=>{
          const errors=[];
          for(const id of ['','guardian','cinder','skiff','parcel','parade','meteor']){
            show(id);
            const buttons=[...document.querySelectorAll('.dp-top button,.dp-keys button,.sky-tools button,.dp-game,.sky-tb')].filter(el=>el.offsetWidth);
            buttons.forEach((b,i)=>{
              const r=b.getBoundingClientRect();
              if(r.left<0||r.top<0||r.right>innerWidth||r.bottom>innerHeight)errors.push([id,b.textContent,'overflow']);
              if(b.closest('.dp')&&b.tagName==='BUTTON'&&(r.width<44||r.height<44))errors.push([id,b.textContent,'small']);
              const top=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);
              if(b.tagName==='BUTTON'&&!b.contains(top))errors.push([id,b.textContent,'occluded',top.className]);
              for(const c of buttons.slice(i+1)){
                const q=c.getBoundingClientRect();
                if(r.right>q.left&&r.left<q.right&&r.top<q.bottom&&r.bottom>q.top)errors.push([id,b.textContent,'overlap',c.textContent]);
              }
            });
          }
          show('');
          document.querySelector('.dp button').click();
          const map=document.querySelector('.dp-page');
          if(map.scrollWidth>map.clientWidth||map.clientHeight>innerHeight)errors.push('map');
          book.close();
          if(map.contains(document.activeElement))errors.push('hidden map retained focus');
          return errors;
        }""")
        assert not failures,(w,h,failures)
    page.evaluate("show('parcel')")
    page.locator('.dp [data-do=jump]').tap()
    page.locator('.dp [data-do=right]').tap()
    assert page.evaluate('events')==['jump',1]
    page.evaluate("show('guardian')")
    page.locator('.dp [data-do="hit.5"]').tap()
    assert page.evaluate('events.at(-1)')==5
    page.evaluate("show('')")
    cdp=page.context.new_cdp_session(page)
    def touch(kind, *points):
        cdp.send('Input.dispatchTouchEvent',dict(type='touch'+kind,touchPoints=[dict(x=x,y=y,id=i) for i,(x,y) in enumerate(points)]))
    touch('Start',(110,400))
    touch('Move',(156,400))
    assert page.evaluate('input.read().x===1 && !input.look({}).lookX')
    touch('Start',(156,400),(670,400))
    touch('Move',(156,400),(690,400))
    assert page.evaluate('input.read().x===1 && input.look({}).lookX>0')
    touch('Skip')
    page.evaluate("show('glow')")
    touch('Start',(110,400))
    touch('Move',(156,400))
    assert page.evaluate('!input.read().x && input.look({}).lookX>0')
    touch('Skip')
    page.evaluate("show('')")
    page.locator('.dp [data-do=menu]').tap()
    page.keyboard.down('ArrowLeft')
    assert page.evaluate('book.open && !input.read().x')
    page.keyboard.up('ArrowLeft')
    page.keyboard.press('Escape')
    assert page.evaluate('!book.open')
    # Leave the park, keeping the shared input and UI used by the Isles.
    page.evaluate("""async()=>{
      book.dispose();
      const {openFerryMap}=await import('./echo/travel.js');
      window.ferry=()=>openFerryMap(root,'isles','nl',input,k=>events.push(k||'cancel'));
      ui.hint('jump',false,input.where);ui.hint('jump',true,input.where);
    }""")
    assert page.evaluate("document.querySelector('.sky-hint').dataset.at==='jump'")
    page.evaluate("ui.hint(null,true,input.where)")
    def center(selector):
        box=page.locator(selector).bounding_box()
        return (int(box['x']+box['width']/2),int(box['y']+box['height']/2))
    jump=center('.sky-tb-jump')
    # A short tap must be delivered once, a cancelled second tap never.
    touch('Start',jump)
    touch('Skip')
    touch('Start',jump)
    touch('Cancel')
    assert page.evaluate('[input.read().jump,input.read().jump,input.read().jump]')==[True,False,False]
    touch('Start',(110,400))
    touch('Move',(156,400))
    touch('Start',(156,400),jump)
    page.keyboard.down('ArrowUp')
    assert page.evaluate('input.touch && input.read().jump && input.read().x>0')
    page.keyboard.up('ArrowUp')
    touch('Skip')
    assert page.evaluate('!input.read().jump && !input.read().x')
    for w,h in [(320,568),(390,844),(568,320),(844,390)]:
        page.set_viewport_size(dict(width=w,height=h))
        page.keyboard.down('ArrowLeft')
        assert page.evaluate('input.read().x===-1')
        page.evaluate('ferry()')
        assert page.evaluate('input.read().x===0')
        page.keyboard.up('ArrowLeft')
        page.wait_for_timeout(320)
        assert page.evaluate("""()=>{
          const buttons=[...document.querySelectorAll('.sky-map.on button')];
          return buttons.length===7 && buttons.every(b=>{
            const r=b.getBoundingClientRect();
            return r.width>=44&&r.height>=44&&r.left>=0&&r.top>=0&&r.right<=innerWidth&&r.bottom<=innerHeight&&
              b.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));
          });
        }"""),(w,h)
        page.keyboard.press('Escape')
        assert page.evaluate("events.at(-1)==='cancel' && !document.querySelector('.sky-map.on')")
    page.evaluate('ferry()')
    page.locator('.sky-map.on [data-k=park]').tap()
    assert page.evaluate("events.at(-1)==='park'")
    print('Passed park HUD, mixed input, jump cancellation, two-thumb camera and ferry map checks')


if __name__ == '__main__':
    root=Path(__file__).resolve().parents[2]/'web'
    with ThreadingHTTPServer(('127.0.0.1',0),partial(Files,directory=root)) as server, sync_playwright() as pw:
        Thread(target=server.serve_forever,daemon=True).start()
        browser=pw.chromium.launch(executable_path=which('chromium'))
        try:
            check(browser.new_page(has_touch=True,is_mobile=True),f'http://127.0.0.1:{server.server_port}')
        finally:
            browser.close()
            server.shutdown()
