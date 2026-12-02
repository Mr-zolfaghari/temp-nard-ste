"""Bounded smoke test against the real local WordPress/Elementor install."""
from pathlib import Path
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from urllib.parse import urlparse,parse_qs
import threading,subprocess,json,zipfile
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[1];wp=Path('/tmp/nardoon-wp-check/wordpress');p=wp.parent
with zipfile.ZipFile(root/'public/downloads/nardoon-wordpress.zip') as z:z.extractall(wp/'wp-content/plugins')
boot="$_SERVER['HTTP_HOST']='127.0.0.1:18765';$_SERVER['SERVER_NAME']='127.0.0.1';$_SERVER['SERVER_PORT']=18765;$_SERVER['REQUEST_URI']='/';$_SERVER['SERVER_PROTOCOL']='HTTP/1.1';$_SERVER['REQUEST_METHOD']='GET';$_SERVER['SCRIPT_NAME']='/index.php';$_SERVER['PHP_SELF']='/index.php';"
def php(s):return subprocess.run(['php','-d','memory_limit=768M'],input='<?php '+boot+s,text=True,cwd=wp,capture_output=True,timeout=40,check=True).stdout
# This is only the disposable local test database. Preserve all real user content.
php("require 'wp-load.php';wp_set_current_user(1);delete_option('nardoon_front_page');$_POST['front']='1';$_REQUEST['_wpnonce']=wp_create_nonce('nardoon_install');do_action('admin_post_nardoon_install');")
page_html=php("define('WP_USE_THEMES',true);require 'wp-blog-header.php';");(p/'home.html').write_text(page_html)
catalog=php("require 'wp-load.php';echo wp_json_encode(rest_do_request('/nardoon/v1/catalog')->get_data());")
class H(SimpleHTTPRequestHandler):
 def __init__(self,*args,**kw):super().__init__(*args,directory=str(wp),**kw)
 def log_message(self,*a):pass
 def do_GET(self):
  if self.path=='/' or 'rest_route=/nardoon/v1/catalog' in self.path:
   self.send_response(200);self.send_header('Content-Type','text/html; charset=utf-8' if self.path=='/' else 'application/json');self.end_headers();self.wfile.write((page_html if self.path=='/' else catalog).encode());return
  super().do_GET()
s=ThreadingHTTPServer(('127.0.0.1',18765),H);threading.Thread(target=s.serve_forever,daemon=True).start()
try:
 with sync_playwright() as pc:
  b=pc.chromium.launch(args=['--no-sandbox']);page=b.new_page(viewport={'width':1280,'height':900});page.goto('http://127.0.0.1:18765',wait_until='networkidle');page.evaluate('document.fonts.ready');page.screenshot(path=root/'tests/screens/wordpress-final.png',full_page=True);print('Native layout: ',page.locator('.hero-inner,.album-stage,.polaroid,.family-card').evaluate_all('(es)=>es.map(e=>[e.clientWidth,e.clientHeight])'))
  assert page.locator('.nd-hero-image img').evaluate('e=>e.complete && e.naturalWidth>0');assert page.locator('.polaroid').bounding_box()['height']<440
  page.locator('.nd-navigation .search-button').click();page.locator('.search-field input').fill('یلدا');assert page.locator('.doll-row').count()==1;page.locator('.doll-row').click();page.locator('.detail-photo button').click();assert page.locator('.full-photo img').is_visible();page.keyboard.press('Escape')
  page.locator('.family-link a').nth(1).click();assert page.locator('.empty-collection').is_visible();page.keyboard.press('Escape');page.locator('.order-header').click();assert page.locator('#nd-phone').is_visible();page.keyboard.press('Escape')
  page.set_viewport_size({'width':375,'height':812});page.evaluate('window.scrollTo({top:0,behavior:"instant"})');page.screenshot(path=root/'tests/screens/wordpress-mobile.png',full_page=True);assert page.evaluate('document.documentElement.scrollWidth <= innerWidth');print('Native desktop/mobile, search, image zoom, family galleries and order form passed.');b.close()
finally:s.shutdown()
