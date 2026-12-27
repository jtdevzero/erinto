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
        p.set_viewport_size({"width":375,"height":812})
        p.click('#salon > summary')
        p.wait_for_selector('#tabs button')
        assert p.locator('#collection form').count()==1
        assert p.locator('#stage article').count()>0
        p.click('#salon > summary')
        p.locator('a[href="eszkozok/labor.html#paros"]').click()
        assert p.locator('#actions button').count()>0
        p.goto(url+'eszkozok/labor.html#atlasz')
        p.wait_for_selector('#models button')
        p.set_default_timeout(10000)
        def click(selector,i=0):
            p.locator('#elab '+selector).nth(i).evaluate('b=>b.click()')
        def fits():
            assert p.evaluate("document.documentElement.scrollWidth<=innerWidth")
        for model in range(2):
            click('#models button',model)
            for part in range(4):
                click('#parts button',part)
                assert p.locator('#desc h2').inner_text()
                fits()
        click('#solo')
        assert p.locator('#solo').get_attribute('aria-pressed')=='true'
        click('#resetView')
        assert p.locator('#solo').get_attribute('aria-pressed')=='false'
        click('#labnav button',4)
        assert p.locator('#day option').count()==30
        for day in range(30):
            p.select_option('#day',str(day))
            assert p.locator('#labview h2').inner_text()
            fits()
        click('#match')
        assert p.locator('#set').input_value()=='19'
        assert p.locator('#set option').count()==20
        before=p.evaluate("JSON.stringify(localStorage)")
        click('#labnav button',1)
        for who in range(2):
            click('#actions button')
            for j in range(10):
                click('#actions button',0 if j==0 else (who+j)%4)
        click('#actions button')
        assert p.locator('#labview .note').count()==1
        assert p.evaluate("JSON.stringify(localStorage)")==before
        click('#wipe')
        click('#labnav button',2)
        for j in range(4):
            click('#phase button',j)
            click('summary')
            fits()
        click('#labnav button',3)
        for j in range(3):
            click('#scene button',j)
            click('#play')
            p.wait_for_function("document.querySelector('#labview input').value>0")
            click('#play')
            click('#reset')
            fits()
        assert not errors,errors
        p.set_viewport_size({"width":1280,"height":800})
        p.goto(url)
        p.goto(url+'beallitasok.html')
        p.evaluate("localStorage.setItem('erinto.media.v1','[]')")
        secret='szilva-felho-mero'
        p.fill('#kulcs',secret)
        p.click('#nyitas')
        p.fill('#lap','Ezt nem mentjük nyílt szövegként.')
        p.fill('#kulcs',secret)
        p.fill('#megerosit',secret)
        p.click('#zaras')
        p.wait_for_selector('#lap',state='hidden')
        assert 'Ezt nem mentjük' not in p.evaluate("JSON.stringify(localStorage)")
        p.fill('#kulcs','rossz-jelszo-000')
        p.click('#nyitas')
        p.wait_for_function("document.querySelector('#allapot').textContent.startsWith('Nem sikerült')")
        assert p.locator('#lap').is_hidden()
        p.fill('#kulcs',secret)
        p.click('#nyitas')
        p.wait_for_selector('#lap')
        assert p.input_value('#lap')=='Ezt nem mentjük nyílt szövegként.'
        p.click('#eldob')
        assert p.input_value('#lap')==''
        p.check('#diszkret')
        p.goto(url+'leckek/L01.html')
        assert not p.locator('.nyitany img').is_visible()
        assert not p.locator('.vonalak').is_visible()
        p.goto(url+'eszkozok/labor.html#atlasz')
        assert p.locator('#elab canvas').count()==1
        assert not p.locator('#elab canvas').is_visible()
        p.goto(url+'beallitasok.html')
        with p.expect_navigation(wait_until='load'):
            p.uncheck('#diszkret')
        for width in (320, 390, 1280):
            p.set_viewport_size(dict(width=width,height=820))
            for path in ('','leckek/L01.html','leckek/L02.html','leckek/L104.html'):
                p.goto(url+path)
                p.locator('img.kep').first.evaluate('el=>el.decode()')
                assert p.locator('img.kep').first.is_visible()
                assert p.evaluate("document.documentElement.scrollWidth <= innerWidth"), (path,width)
        p.locator('body').press('Home')
        p.goto(url+'leckek/L01.html')
        p.locator('.terkep summary').first.click()
        p.locator('.terkep button').first.click()
        assert p.locator('dialog.nagyito[open]').is_visible()
        p.keyboard.press('Escape')
        assert not p.locator('dialog.nagyito[open]').count()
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
        for key in ['erinto.media.v1','erinto.privat.v1']:
            assert p.evaluate('k=>localStorage.getItem(k)',key) is None
        p.click('[data-kapu-igen]')
        print(engine.name, 'Törlés és állapot rendben',flush=True)
        for f in sorted(Path('.').rglob('*.html')):
            p.goto(url+f.as_posix())
            p.evaluate('document.fonts.ready')
            if f.parent.name=='leckek':
                p.locator('.leckeugras a[href="#melyites"]').click()
                for selector in ('.hatter','.eset'):
                    p.locator(selector+' summary').click()
                    assert p.locator(selector).evaluate('d=>d.open')
                assert p.locator('.muhely .forraslista a').first.is_visible()
                p.locator('#dontes button').first.evaluate('b=>b.click()')
                p.locator('#dontes button').first.evaluate('b=>b.click()')
                assert p.locator('.agak[data-path]').count()==1
                questions=p.locator('.kviz-kerdes')
                assert questions.count()==4
                for q in questions.all():
                    correct=int(q.get_attribute('data-helyes'))
                    q.locator('.kviz-v').nth(correct).click()
                    assert q.locator('.kviz-magy').is_visible()
                    assert q.locator('.helyes').count()==1
                    assert p.evaluate("id=>!!JSON.parse(localStorage['erinto.v1']).ismetles[id]", q.get_attribute('data-id'))
                assert p.locator('.kviz-eredmeny').inner_text()=='4 kérdésből 4 helyes.'
                assert p.locator('#kesz-gomb').get_attribute('aria-pressed')=='true'
                p.locator('#irodalom summary').click()
            if f.parent.name=='programok' and f.stem!='index':
                field=p.locator('input[data-f]').first
                field.evaluate('el=>el.click()')
                p.reload()
                assert field.is_checked()
            if f.as_posix()=='eszkozok/labor.html':
                assert p.locator('#labnav button').count()==5
            elif f.parent.name=='eszkozok' and f.stem!='index':
                assert p.locator('#eszkoz').inner_text().strip(),f
            for width in (320,390,768,1440):
                p.set_viewport_size({'width':width,'height':820})
                if p.evaluate('document.documentElement.scrollWidth>innerWidth+1'):
                    errors.append((str(f),width))
        print(engine.name, 'Oldalak és kvízek rendben',flush=True)
        p.goto(url+'utak.html')
        for field in p.locator('#profil select').all():
            field.select_option('3')
        p.get_by_text('Profil mentése',exact=True).click()
        p.reload()
        assert p.locator('#profil meter').count()==5
        p.locator('#par input').first.check()
        p.get_by_text('Kijelölt témáim megosztása',exact=True).click()
        p.fill('#par input[placeholder]','E1-13')
        p.get_by_text('Közös témák megmutatása',exact=True).click()
        assert p.locator('#par h3').all_text_contents()==['Kérések']
        assert p.evaluate("!localStorage['erinto.v1'].includes('E1-13')")
        p.get_by_text('Páros adatok ürítése',exact=True).click()
        assert p.locator('#par input:checked,#par h3').count()==0
        p.get_by_text('Profil törlése',exact=True).click()
        p.reload()
        assert p.locator('#profil meter').count()==0
        p.goto(url+'kereses.html?q=stopperórából')
        p.locator('#talalatok a[href*="L22.html"]').first.wait_for()
        p.goto(url+'leckek/L48.html')
        assert p.locator('.kviz-eredmeny').is_visible()
        p.click('#kviz-ujra')
        assert p.locator('.kviz-eredmeny').is_hidden()
        p.locator('.kviz-kerdes').first.locator('.kviz-v').first.click()
        assert p.locator('.kviz-magy').first.is_visible()
        p.goto(url+'beallitasok.html')
        p.fill('#jelszo','proba-teszt-2026')
        p.select_option('#tema','sotet')
        with p.expect_download() as downloaded:
            p.click('#export')
        file=downloaded.value.path()
        import json
        assert set(json.loads(file.read_text()))=={'erinto','iv','salt','adat'}
        p.fill('#jelszo','hibas-jelszo')
        p.set_input_files('#import',file)
        p.wait_for_function("document.querySelector('#muvelet').textContent.includes('Hibás fájl')")
        p.select_option('#tema','vilagos')
        p.fill('#jelszo','proba-teszt-2026')
        p.once('dialog',lambda dialog:dialog.accept())
        with p.expect_navigation():
            p.set_input_files('#import',file)
        p.wait_for_function("document.documentElement.dataset.tema==='sotet'")
        assert p.evaluate("Object.keys(JSON.parse(localStorage['erinto.v1']).leckek).length===104")
        assert not errors,errors
        if engine==w.chromium:
            c=browser.new_context()
            p=c.new_page()
            p.goto(url)
            p.evaluate('navigator.serviceWorker.ready.then(()=>true)')
            p.reload()
            p.goto(url+'beallitasok.html')
            p.click('[data-kapu-igen]')
            p.click('#gyorsitotar')
            p.wait_for_function("document.querySelector('#offline-allapot').textContent.includes('frissült')",timeout=90000)
            c.set_offline(True)
            for i in range(1,105):
                assert p.goto(url+f'leckek/L{i:02}.html').ok
                assert p.locator('#melyites').count()==1
        browser.close()
server.shutdown()
