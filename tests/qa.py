from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from urllib.parse import urlparse, parse_qs
from playwright.sync_api import sync_playwright
from pathlib import Path
import json, threading, subprocess, sys
ROOT=Path(__file__).resolve().parents[1]
class Site(SimpleHTTPRequestHandler):
    def __init__(self,*a,**kw): super().__init__(*a,directory=str(ROOT/'dist'),**kw)
    def log_message(self,*a): pass
    def api(self,method):
        u=urlparse(self.path);route=u.path.split('/')[-1];length=int(self.headers.get('content-length',0));body=json.loads(self.rfile.read(length)) if length else {}
        req={'method':method,'headers':{k.lower():v for k,v in self.headers.items() if k.lower() in ['host','origin','content-type','content-length','authorization','x-nardoon-workspace']},'query':{k:v[0] for k,v in parse_qs(u.query).items()},'body':body}
        proc=subprocess.run(['node','--env-file=.env','tests/invoke.mjs',route],input=json.dumps(req),text=True,capture_output=True,cwd=ROOT,timeout=45)
        if proc.returncode: print(proc.stderr);self.send_error(500);return
        r=json.loads(proc.stdout.strip().splitlines()[-1]);self.send_response(r['code']);self.send_header('Content-Type','application/json');self.end_headers();self.wfile.write(json.dumps(r['body']).encode())
    def do_GET(self):self.api('GET') if self.path.startswith('/api/') else super().do_GET()
    def do_POST(self):self.api('POST')
    def do_PUT(self):self.api('PUT')
    def do_DELETE(self):self.api('DELETE')
server=ThreadingHTTPServer(('127.0.0.1',0),Site);threading.Thread(target=server.serve_forever,daemon=True).start()
base='http://127.0.0.1:'+str(server.server_port);out=ROOT/'tests/screens';out.mkdir(exist_ok=True)
try:
  with sync_playwright() as p:
    browser=p.chromium.launch(headless=True,args=['--no-sandbox']);page=browser.new_page(viewport={'width':1440,'height':1000},device_scale_factor=1)
    console=[];page.on('pageerror',lambda e:console.append(str(e)))
    page.goto(base,wait_until='networkidle',timeout=65000);page.locator('.family-card').first.wait_for(timeout=45000);page.evaluate('document.fonts.ready');page.screenshot(path=out/'desktop.png',full_page=True);print('Desktop layout:',page.locator('.hero').bounding_box(), 'family cards:',page.locator('.family-card').count())
    assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
    assert page.locator('img').evaluate_all('(els)=>els.every(e=>e.complete && e.naturalWidth>0)')
    page.locator('.family-card').first.click();page.locator('.doll-row').click();page.locator('.detail-photo button').click();assert page.locator('.full-photo img').is_visible();page.locator('.back-button').click();assert page.locator('.detail-copy h2').is_visible();page.keyboard.press('Escape')
    page.locator('.family-card').nth(1).click();assert page.locator('.empty-collection').is_visible();page.locator('.empty-collection button').click();assert page.locator('#nd-topic').input_value()=='پدربزرگ';page.keyboard.press('Escape')
    page.locator('.search-button').click();page.locator('.search-field input').fill('یلدا');assert page.locator('.doll-row').count()==1;page.locator('.search-field input').fill('zzzz');assert page.locator('.no-results').is_visible();page.locator('.no-results button').click();assert page.locator('.doll-row').count()==1;page.keyboard.press('Escape')
    page.locator('.order-header').click();page.locator('.submit-button').click();assert page.locator('.field-error').count()==3;page.locator('#nd-name').fill('آزمون خودکار کارگاه');page.locator('#nd-phone').fill('۰۹۰۰۰۰۰۰۰۰۰');page.locator('#nd-message').fill('این یک آزمون فنی ثبت درخواست است و پس از بررسی پاک می‌شود.');page.locator('.submit-button').click();page.locator('.receipt-ticket').wait_for(timeout=45000);print('Real submission verified:',page.locator('.receipt-ticket b').inner_text());page.locator('.receipt>.btn-primary').click();page.locator('.order-header').click();page.locator('.track-link').click();page.locator('.receipt-ticket').wait_for(timeout=45000);page.keyboard.press('Escape')
    page.get_by_role('button',name='بسته‌ی وردپرس',exact=True).click();assert page.locator('.kit-dialog a[download]').is_visible(); assert page.request.get(base+'/downloads/nardoon-wordpress.zip').status==200;page.keyboard.press('Escape')
    page.locator('.desktop-nav').get_by_role('button',name='ارتباط با من',exact=True).click();assert page.locator('.inquiry-content h2').inner_text()=='ارتباط با کارگاه';page.keyboard.press('Escape')
    for w in [1280,1024,768,390,375,320]:
      page.set_viewport_size({'width':w,'height':850});page.evaluate('window.scrollTo({top:0,behavior:"instant"})');page.wait_for_timeout(100);assert page.evaluate('document.documentElement.scrollWidth <= innerWidth'),w
      if w in [1280,390]:page.screenshot(path=out/f'width-{w}.png',full_page=True)
    page.set_viewport_size({'width':375,'height':812});page.locator('.menu-button').click();assert page.locator('.mobile-nav').is_visible();page.locator('.mobile-nav a[href="#family"]').click();assert not page.locator('.mobile-nav').is_visible();page.wait_for_timeout(600)
    # On the shorter page the anchor can reach the document end before aligning to the top.
    assert page.locator('#family').evaluate('el=>{const r=el.getBoundingClientRect();return r.top>=-1 && r.bottom<=innerHeight+1}')
    print('All checks passed: catalog, real save, persisted receipt, photo zoom, search, navigation, forms, download and six viewport sizes.');print('Browser errors:',console);assert not console;browser.close()
finally:server.shutdown()
