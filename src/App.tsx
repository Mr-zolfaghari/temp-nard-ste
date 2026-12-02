import { useCallback, useEffect, useState } from 'react'
import { ArrowLeft, BookOpen, Heart, Leaf, RefreshCw, Scissors, Sparkles } from 'lucide-react'
import Header from './components/Header'
import { connectNavigation } from './lib/navigation'
import { Album, HeroDoodles, LittleFlower, Sprig } from './components/Artwork'
import {InvitationSection,WorkshopFooter} from './components/KeepsakeSections'
import Dialogs from './components/Dialogs'
import Comments from './components/Comments'
import { StoreTools } from './components/Commerce'
import { shopRead } from './lib/shop'
import { applySeo } from './lib/editorial'
import { asset, config, type Catalog, type OpenView, type View } from './lib/workshop'
import './App.css'

function App() {
  const [catalog, setCatalog] = useState<Catalog>({ families: [], dolls: [] })
  const [loading, setLoading] = useState(true), [error, setError] = useState('')
  const [views, setViews] = useState<View[]>(()=>{const slug=new URLSearchParams(location.search).get('doll');return !config?.wordpress&&slug&&/^[\p{L}\p{N}_-]{1,100}$/u.test(slug)?[{type:'doll',slug}]:[]})
  const fetchCatalog = useCallback(async (signal?: AbortSignal) => {
    try {
      const fresh = await shopRead<Catalog>(config?.catalogUrl || '/api/catalog', { signal })
      if (!signal?.aborted) { setCatalog(fresh); setError('') }
    } catch (e) { if (!signal?.aborted) setError((e as Error).message) }
    finally { if (!signal?.aborted) setLoading(false) }
  }, [])
  const load = useCallback(() => { setLoading(true); setError(''); void fetchCatalog() }, [fetchCatalog])
  useEffect(() => {
    const controller = new AbortController()
    const timer = window.setTimeout(() => { void fetchCatalog(controller.signal) }, 0)
    const changed = () => { void fetchCatalog(controller.signal) }
    window.addEventListener('nardoon:shop-change', changed)
    return () => { clearTimeout(timer); controller.abort(); window.removeEventListener('nardoon:shop-change', changed) }
  }, [fetchCatalog])
  const open: OpenView = useCallback(view => setViews(prev => [...prev, view]), [])
  useEffect(() => {
    if (!config?.wordpress) return
    const nav = document.querySelector<HTMLElement>('.nd-page .nd-navigation')
    const disconnectNav = nav ? connectNavigation(nav, open) : undefined
    const click = (e: MouseEvent) => {
      const menuLink = (e.target as Element)?.closest('details.nd-menu a')
      menuLink?.closest('details')?.removeAttribute('open')
      const anchor = (e.target as Element)?.closest('a[href*="#nd-"]') as HTMLAnchorElement | null
      if (!anchor) return
      const action = anchor.hash.slice(4)
      if (!action) return
      e.preventDefault()
      if(action==='memory'||action==='design'||(action==='order'&&anchor.closest('.contact-strip,.family-card.tone-sky')))open({type:'contribution',initial:action==='memory'?'memory':'design'})
      else if (action === 'order' || action === 'contact') open({ type: 'inquiry', kind: action === 'order' ? 'order' : 'message' })
      else if (action === 'story' || action === 'search' || action === 'privacy') open({ type: action })
      else if(action==='social-instagram'||action==='social-telegram')open({type:'social',network:action==='social-instagram'?'instagram':'telegram'})
      else if (action.startsWith('family-')) open({ type: 'family', id: action.slice(7) })
      else if (action.startsWith('doll-')) open({ type: 'doll', slug: action.slice(5) })
    }
    document.addEventListener('click', click); return () => { document.removeEventListener('click', click); disconnectNav?.() }
  }, [open])
  const featured = catalog.dolls.find(doll => doll.slug === 'yalda-grandmother')
  const text=catalog.content
  const view = views[views.length - 1]
  useEffect(()=>{if(config?.wordpress||!catalog.seo)return;const p=view?.type==='doll'?catalog.dolls.find(d=>d.slug===view.slug):undefined;applySeo(p?{...catalog.seo,title:p.seo_title||p.title+' | ناردون',description:p.seo_description||p.description.slice(0,180),share_title:p.seo_title||p.title,share_description:p.seo_description||p.description.slice(0,180),image:asset(p.image),image_alt:p.image_alt}:catalog.seo,p?{type:'product',url:p.product_url||'/'}:undefined)},[catalog,view])
  const overlays = <><StoreTools open={open} count={catalog.cart_count}/>{view && <Dialogs view={view} catalog={catalog} open={open} close={() => setViews([])} back={views.length > 1 ? () => setViews(v => v.slice(0, -1)) : undefined} loading={loading} error={error} retry={load}/>}</>
  if (config?.wordpress) return <div className="nardoon-interactive" dir="rtl">{overlays}</div>
  return <div className="nardoon-site" dir="rtl" id="home"><a className="skip-link" href="#main">رفتن به محتوای اصلی</a><Header open={open} families={catalog.families}/><main id="main"><section className="hero" aria-labelledby="hero-title"><HeroDoodles/><div className="hero-inner page-width"><div className="hero-copy"><span className="hero-badge"><LittleFlower/>از کارگاه کوچکِ ناردون</span><h1 id="hero-title">{text?.lead||'یه عروسک،'}<br/><span>{text?.accent||'یه دنیا خاطره!'}<svg aria-hidden="true" viewBox="0 0 330 15" preserveAspectRatio="none"><path d="M4 10C92 1 198 1 326 7M36 14C140 5 226 9 286 10" fill="none" stroke="#D89490" strokeWidth="3.2" strokeLinecap="round"/></svg></span></h1>
    <p className="hero-description">{text?.intro||'اینجا مادربزرگ‌ها و پدربزرگ‌ها، با نخ و پارچه و کلی عشق به دنیا میان؛ برای زنده نگه داشتن خاطره‌های قشنگت.'}</p><div className="hero-ctas"><a href="#family" className="btn-primary">دیدن خانواده‌ی ناردون <ArrowLeft size={18}/></a><button className="btn-secondary" onClick={() => open({ type: 'story' })}><BookOpen size={17}/>قصه‌ی کارگاه</button></div><div className="handmade-notes"><span><Scissors/>کاملاً دست‌دوز</span><i/><span><Heart/>ساخته‌شده با عشق</span><i/><span><Leaf/>هر عروسک، یکتا</span></div></div><Album caption={featured?.title || 'مادربزرگِ یلدایی'} onOpen={() => featured ? open({ type: 'doll', slug: featured.slug }) : open({ type: 'photo', src: 'images/nardoon-grandma.webp', alt: 'مادربزرگ یلدایی، عروسک دست‌دوز ناردون' })}/></div><div className="torn-edge" aria-hidden="true"/></section>
    <section className="family-section page-width" id="family" aria-labelledby="family-title"><div className="section-heading"><div className="heading-line"><Sprig/><h2 id="family-title">خانواده‌ی ناردون</h2><Sprig flip/></div><p>هر کدوم یه قصه دارن؛ دوست داری با کدوم آشنا بشی؟</p></div>{loading ? <div className="family-grid" role="status" aria-label="در حال دریافت خانواده‌ی ناردون"><div className="card-skeleton"/><div className="card-skeleton"/><div className="card-skeleton"/><div className="card-skeleton"/></div> : error ? <div className="load-failed"><p>{error}</p><button className="btn-secondary" onClick={load}><RefreshCw size={15}/>تلاش دوباره</button></div> : <div className="family-grid">{catalog.families.map(family => <button className={`family-card tone-${family.tone}`} key={family.id} onClick={() => family.id === 'custom' ? open({type:'contribution',initial:'design'}) : open({ type: 'family', id: family.id })}><span className="family-card-copy"><strong>{family.title}</strong><span className="family-description">{family.description}</span><span className="family-link">{family.link_label}<ArrowLeft size={15}/></span></span><img className="family-art" src={asset(family.art)} alt=""/><span className="card-stitches" aria-hidden="true"/></button>)}</div>}</section>
    <section className="story-section page-width" aria-labelledby="story-title" id="story"><div className="story-paper"><div className="story-illustration"><span className="story-grid"/><img loading="lazy" decoding="async" width="852" height="600" src={asset('images/pomegranate-stitches.webp')} alt="تصویرسازی آبرنگیِ حلقهٔ گلدوزی با نقش انار، قرقرهٔ نخ و قیچی خیاطی"/><span className="story-art-caption">گوشه‌ای از دنیای من</span></div><div className="story-copy"><span className="eyebrow"><Sparkles size={15}/>پشتِ کوک‌های ناردون</span><h2 id="story-title">{text?.story_title||'از یک تکه پارچه تا یک آغوشِ کوچک'}</h2><p>{text?.story_copy||'برای من، عروسک‌سازی یعنی جون دادن به خاطره‌ها. از گره‌ی روسریِ مادربزرگ تا عینکِ گردِ پدربزرگ، هر جزئیات کوچیکی توی این کارگاه با دست و حوصله ساخته می‌شه.'}</p><button className="text-link" onClick={() => open({ type: 'story' })}>بیشتر از قصه‌ی ناردون <ArrowLeft size={16}/></button></div></div></section>
    <Comments/>
    <InvitationSection open={open}/></main><WorkshopFooter open={open} content={catalog.content}/>{overlays}</div>
}
export default App
