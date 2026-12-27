from playwright.sync_api import sync_playwright
from pathlib import Path
from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
from threading import Thread
class Quiet(SimpleHTTPRequestHandler):
    def log_message(self,*args): pass
server=ThreadingHTTPServer(('127.0.0.1',0),Quiet)
Thread(target=server.serve_forever,daemon=True).start()
url=f'http://127.0.0.1:{server.server_port}/'
with sync_playwright() as w:
    for engine in (w.chromium,w.webkit):
        browser=engine.launch()
        context=browser.new_context(service_workers='block')
        p=context.new_page()
        errors=[]
        p.on('pageerror',lambda e: errors.append(str(e)))
        p.goto(url)
        p.click('[data-kapu-igen]')
        p.goto(url+'beallitasok.html')
        p.select_option('#tema','sotet')
        p.reload()
        assert p.locator('html').get_attribute('data-tema')=='sotet'
        p.goto(url+'leckek/L01.html')
        p.locator('#jegyzet').evaluate('el=>el.closest("details").open=true')
        p.fill('#jegyzet','teszt')
        p.wait_for_function("JSON.parse(localStorage['erinto.v1']).leckek.L01.jegyzet==='teszt'")
        q=context.new_page()
        q.goto(url+'beallitasok.html')
        q.on('dialog',lambda d:d.accept())
        q.click('#torles')
        p.wait_for_selector('#kapu',state='visible')
        assert p.evaluate("localStorage.getItem('erinto.v1')") is None
        p.click('[data-kapu-igen]')
        for f in sorted(Path('.').rglob('*.html')):
            p.goto(url+f.as_posix())
            p.evaluate('document.fonts.ready')
            if f.parent.name=='leckek':
                p.locator('.leckeugras a[href="#melyites"]').click()
                for selector in ('.hatter','.eset'):
                    p.locator(selector+' summary').click()
                    assert p.locator(selector).evaluate('d=>d.open')
                assert p.locator('.muhely .forraslista a').first.is_visible()
                q=p.locator('.kviz-kerdes').last
                correct=int(q.get_attribute('data-helyes'))
                q.locator('.kviz-v').nth(correct).click()
                assert q.locator('.kviz-magy').is_visible()
                assert q.locator('.helyes').count()==1
                assert p.evaluate("id=>!!JSON.parse(localStorage['erinto.v1']).ismetles[id]", q.get_attribute('data-id'))
                p.locator('#irodalom summary').click()
            for width in (320,390,768,1440):
                p.set_viewport_size({'width':width,'height':820})
                if p.evaluate('document.documentElement.scrollWidth>innerWidth+1'):
                    errors.append((str(f),width))
        assert not errors,errors
        if engine==w.chromium:
            c=browser.new_context()
            p=c.new_page()
            p.goto(url)
            p.evaluate('navigator.serviceWorker.ready.then(()=>true)')
            p.reload()
            c.set_offline(True)
            assert p.goto(url+'leckek/L03.html').ok
        browser.close()
server.shutdown()
