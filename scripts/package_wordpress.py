"""Package the real Elementor homepage and its local assets for an offline install."""
from pathlib import Path
from zipfile import ZipFile, ZIP_DEFLATED
import json, shutil, uuid, subprocess, re
root=Path(__file__).resolve().parents[1]
subprocess.run(['node','scripts/export_artwork.mjs'],cwd=root,check=True)
art=json.loads((root/'scripts/artwork.json').read_text())
p=root/'wordpress/nardoon-workshop'
a=p/'assets';a.mkdir(exist_ok=True)
for d in ['images','fonts']:
    shutil.copytree(root/'public'/d,a/d,dirs_exist_ok=True)
# Keep the authenticated studio lazy-loaded, also on WordPress subdirectory installs.
for old in a.glob('*.js'):old.unlink()
for chunk in (root/'dist/assets').glob('*.js'):shutil.copy(chunk,a/chunk.name)
for entry,output in [('index','app'),('desk','desk')]:
    doc=(root/('dist/'+entry+'.html')).read_text()
    script=re.search(r'<script[^>]*type="module"[^>]*src="([^"]+)"',doc).group(1)
    (a/(output+'.js')).write_text('import "./'+Path(script).name+'";\n')
    sheets=re.findall(r'<link[^>]*rel="stylesheet"[^>]*href="([^"]+)"',doc)
    css='\n'.join((root/'dist/assets'/Path(href).name).read_text() for href in sheets)
    (a/(output+'.css')).write_text(re.sub(r'(?<=url\()(["\']?)(?:\.\./|/)(fonts|images)/',r'\1./\2/',css))
# All content widgets, including the hero photograph, remain editable in Elementor.
def uid():return uuid.uuid4().hex[:7]
def widget(kind,settings,classes=''):
    if classes:settings['_css_classes']=classes
    return {'id':uid(),'elType':'widget','widgetType':kind,'settings':settings,'elements':[]}
def con(cls,children,anchor=''):
    s={'css_classes':cls,'content_width':'full','container_type':'flex','boxed_width':{'unit':'%','size':100,'sizes':[]},'padding':{'unit':'px','top':'0','right':'0','bottom':'0','left':'0','isLinked':True}}
    if anchor:s['_element_id']=anchor
    return {'id':uid(),'elType':'container','isInner':False,'settings':s,'elements':children}
def html(s,cls=''):return widget('html',{'html':s},cls)
def head(s,level='h2',cls=''):return widget('heading',{'title':s,'header_size':level},cls)
def txt(s,cls=''):return widget('text-editor',{'editor':'<p>'+s+'</p>'},cls)
def img(name,cls='',link=''):
    s={'image':{'url':'nd-media:'+name,'id':''},'image_size':'full','link_to':'custom' if link else 'none','link':{'url':link},'open_lightbox':'no'}
    return widget('image',s,cls)
def button(label,url,cls=''):return widget('button',{'text':label,'link':{'url':url},'size':'sm'},cls)
families=json.loads((root/'scripts/families.json').read_text())
(p/'families.json').write_text(json.dumps(families,ensure_ascii=False))
header=html(art['navigation'],'nd-nav-widget')
copy=con('hero-copy',[html('<span class="hero-badge">✿ از کارگاه کوچکِ ناردون</span>'),head('یه عروسک،','h1','nd-hero-title'),head('یه دنیا خاطره!','h2','nd-hero-second'),txt('اینجا مادربزرگ‌ها و پدربزرگ‌ها، با نخ و پارچه و کلی عشق به دنیا میان؛ برای زنده نگه داشتن خاطره‌های قشنگت.','hero-description'),con('hero-ctas',[button('دیدن خانواده‌ی ناردون ←','#family'),button('قصه‌ی کارگاه','#nd-story','nd-secondary')]),html('<div class="handmade-notes"><span>کاملاً دست‌دوز</span><i></i><span>ساخته‌شده با عشق</span><i></i><span>هر عروسک، یکتا</span></div>')])
album=con('album-stage',[html('<div class="album-gingham"></div><div class="album-paper"></div><img class="album-flowers" src="ND_ASSETS/images/wildflowers.webp" alt="">'),con('polaroid',[html('<span class="washi-tape"></span>'),img('nardoon-grandma.webp','nd-hero-image','#nd-doll-yalda-grandmother'),txt('مادربزرگِ یلدایی ♡','polaroid-caption')]),html('<img class="album-yarn" src="ND_ASSETS/images/yarn.webp" alt=""><span class="album-note">از آلبومِ ناردون</span>')])
album['elements'][-1]['settings']['html']+=re.search(r'(<svg class="album-twirls".*?</svg>)',art['album']).group(1)+re.search(r'(<svg class="album-heart".*?</svg>)',art['album']).group(1)
hero=con('hero',[html(art['doodles'],'decor-only'),con('hero-inner page-width',[copy,album]),html('<div class="torn-edge"></div>','decor-only')])
cards=[]
for f in families:
    cards.append(con('family-card tone-'+f['tone'],[head(f['title'],'h3','nd-card-title'),txt(f['description'],'family-description'),button(f['link_label']+' ←','#nd-design' if f['id']=='custom' else '#nd-family-'+f['id'],'family-link'),img(Path(f['art']).name,'family-art')]))
family=con('family-section page-width',[con('section-heading',[con('heading-line',[html(art['sprig']),head('خانواده‌ی ناردون','h2','nd-section-title'),html(art['flipped'])]),txt('هر کدوم یه قصه دارن؛ دوست داری با کدوم آشنا بشی؟')]),con('family-grid',cards)],'family')
story=con('story-section page-width',[con('story-paper',[con('story-illustration',[img('pomegranate-stitches.webp')]),con('story-copy',[txt('پشتِ کوک‌های ناردون','eyebrow'),head('از یک تکه پارچه تا یک آغوشِ کوچک'),txt('برای من، عروسک‌سازی یعنی جون دادن به خاطره‌ها. از گره‌ی روسریِ مادربزرگ تا عینکِ گردِ پدربزرگ، هر جزئیات کوچیکی توی این کارگاه با دست و حوصله ساخته می‌شه.'),button('بیشتر از قصه‌ی ناردون ←','#nd-story','nd-story-link')])])],'story')
contact=con('contact-strip nd-share-strip nd-letterbox page-width',[html('<img width="240" height="190" loading="lazy" decoding="async" src="ND_ASSETS/images/letter-parcel.svg" alt="">','nd-letter-art'),con('nd-contact-copy',[txt('از میزِ نامه‌های کارگاه','nd-letter-eyebrow'),head('از خاطره‌ات بنویس، از طرحت بگو'),txt('یک یادگاری برای آلبوم ناردون بنویس یا ایدهٔ عروسک دلخواهت را خصوصی به کارگاه بفرست.')]),button('نوشتن خاطره یا نظر','#nd-memory','nd-secondary nd-share-memory'),button('درخواست طراحی عروسک','#nd-design','nd-secondary nd-share-design')])
footer=html(art['footer'])
comments=widget('shortcode',{'shortcode':'[nardoon_comments]'})
template={'version':'0.4','title':'خانه‌ی ناردون','type':'page','page_settings':{'template':'elementor_canvas','hide_title':'yes'},'content':[con('nd-page',[header,hero,family,story,comments,contact,footer],'home')]}
(p/'home.elementor.json').write_text(json.dumps(template,ensure_ascii=False,indent=1));shutil.copy(root/'public/favicon.svg',a/'images/pomegranate.svg')
for dest in [root/'public/downloads',root/'dist/downloads']:dest.mkdir(exist_ok=True)
zip_path=root/'public/downloads/nardoon-wordpress.zip'
with ZipFile(zip_path,'w',ZIP_DEFLATED,compresslevel=8,strict_timestamps=False) as z:
    for f in p.rglob('*'):
        if f.is_file():z.write(f,Path('nardoon-workshop')/f.relative_to(p))
shutil.copy(zip_path,root/'dist/downloads'/zip_path.name)
print('Installable WordPress plugin:',zip_path.name,'—',round(zip_path.stat().st_size/1024),'KB')
