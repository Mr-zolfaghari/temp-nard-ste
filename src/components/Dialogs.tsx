import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { ArrowLeft, ArrowRight, BookOpen, Check, Download, Heart, LoaderCircle, PackageOpen, RefreshCw, Search, X } from 'lucide-react'
import { asset, fa, normalize, type Catalog, type Doll, type OpenView, type View } from '../lib/workshop'
import { LittleFlower, Sprig } from './Artwork'
import Inquiry from './Inquiry'
import Contribution from './Contribution'
import { CartContent } from './Commerce'
import DollPassport,{PhotoViewer} from './DollPassport'
import {SocialShare} from './KeepsakeSections'

function Modal({ children, close, back, photo, wide, title }: { children: ReactNode; close: () => void; back?: () => void; photo?: boolean; wide?: boolean; title: string }) {
  const ref = useRef<HTMLDivElement>(null)
  const closeRef = useRef(close)
  useEffect(() => { closeRef.current = close }, [close])
  useLayoutEffect(() => {
    const before = document.activeElement as HTMLElement | null
    const overflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const initialFocus = requestAnimationFrame(() => { (ref.current?.querySelector('[data-first-focus]') as HTMLElement || ref.current?.querySelector('button'))?.focus() })
    const keydown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeRef.current()
      if (e.key === 'Tab') {
        const items = [...(ref.current?.querySelectorAll<HTMLElement>('button:not(:disabled), a[href], input:not([tabindex="-1"]), textarea, select, [tabindex="0"]') || [])].filter(el => el.offsetParent !== null)
        const first = items[0], last = items[items.length - 1]
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last?.focus() } else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first?.focus() }
      }
    }
    document.addEventListener('keydown', keydown)
    return () => { cancelAnimationFrame(initialFocus); document.body.style.overflow = overflow; document.removeEventListener('keydown', keydown); before?.focus({ preventScroll: true }) }
  }, [])
  return <div className={`modal-overlay rr-block ${photo ? 'photo-overlay' : ''}`} onMouseDown={e => { if (e.currentTarget === e.target) close() }}><div dir="rtl" ref={ref} role="dialog" aria-modal="true" aria-label={title} className={`dialog ${photo ? 'photo-dialog' : ''} ${wide ? 'dialog-wide' : ''}`}><div className="dialog-toolbar">{back ? <button className="back-button" onClick={back}><ArrowRight size={15}/>بازگشت</button> : <span className="toolbar-label"><LittleFlower/>ناردون</span>}<button className="close-button" onClick={close} aria-label="بستن پنجره"><X size={19}/></button></div>{children}</div></div>
}
function DollRow({ doll, open }: { doll: Doll; open: OpenView }) {
  return <button className="doll-row" onClick={() => open({ type: 'doll', slug: doll.slug })}><img src={asset(doll.image)} alt={doll.image_alt}/><span><small>{doll.family_id==='couples'?'زوج‌های ناردون · مجموعهٔ دونفره':doll.family_id==='grandfathers'?'از خانواده‌ی پدربزرگ‌ها':'از خانواده‌ی مادربزرگ‌ها'}</small><strong>{doll.title}</strong><em>{doll.price_label||'عکس و قصه‌ی عروسک'} <ArrowLeft size={14}/></em></span><span className="row-chevron"><ArrowLeft size={19}/></span></button>
}
function SearchContent({ catalog, open }: { catalog: Catalog; open: OpenView }) {
  const [query, setQuery] = useState('')
  const results = catalog.dolls.filter(d => normalize(d.title + d.description + d.tags.join(' ') + (catalog.families.find(f=>f.id===d.family_id)?.title||'')).includes(normalize(query)))
  return <div className="search-content"><div className="dialog-kicker"><BookOpen size={15}/>آلبومِ کارگاه</div><h2>دنبال کدوم عروسکی؟</h2><div className="search-field"><Search size={20}/><input data-first-focus value={query} onChange={e => setQuery(e.target.value)} aria-label="جست‌وجو در آلبوم" placeholder="اسم عروسک یا بخشی از قصه‌اش…"/>{query && <button aria-label="پاک کردن جست‌وجو" onClick={() => setQuery('')}><X size={16}/></button>}</div><p className="result-count" aria-live="polite">{fa(results.length)} عروسک در آلبوم {query ? 'پیدا شد' : 'ناردون'}</p>{results.map(d => <DollRow key={d.id} doll={d} open={open}/>)}{!results.length && <div className="no-results"><Search size={30}/><h3>عروسکی با این نام پیدا نشد</h3><p>«مادربزرگ» یا «یلدا» را جست‌وجو کن.</p><button className="text-link" onClick={() => setQuery('')}>نمایش همه‌ی عروسک‌ها <ArrowLeft size={14}/></button></div>}</div>
}
export default function Dialogs({ view, open, close, back, catalog, loading, error, retry }: { view: View; open: OpenView; close: () => void; back?: () => void; catalog: Catalog; loading: boolean; error: string; retry: () => void }) {
  let body: ReactNode, title = 'ناردون'
  const needsCatalog = view.type === 'family' || view.type === 'search' || view.type === 'doll'
  if (needsCatalog && (loading || error)) {
    title = 'دریافت آلبوم'; body = <div className="data-state">{loading ? <><LoaderCircle className="spin"/>در حال ورق زدن آلبوم…</> : <><p>{error}</p><button className="btn-secondary" onClick={retry}><RefreshCw size={16}/>تلاش دوباره</button></>}</div>
  } else if (view.type === 'search') { title = 'جست‌وجو در آلبوم'; body = <SearchContent catalog={catalog} open={open}/> }
  else if (view.type === 'inquiry') { title = view.kind === 'order' ? 'درخواست سفارش اختصاصی' : 'ارتباط با من'; body = <Inquiry kind={view.kind} subject={view.subject} close={close}/> }
  else if (view.type === 'contribution') { title='دفتر خاطره و طرح ناردون';body=<Contribution initial={view.initial} families={catalog.families} close={close}/> }
  else if (view.type === 'cart') { title = 'سبد خرید ناردون'; body = <CartContent open={open} close={close}/> }
  else if (view.type === 'social') {title='معرفی ناردون';body=<SocialShare network={view.network}/>}
  else if (view.type === 'photo') { title = view.alt; body = <PhotoViewer src={view.src} alt={view.alt}/> }
  else if (view.type === 'family') {
    const f = catalog.families.find(item => item.id === view.id), dolls = catalog.dolls.filter(d => d.family_id === view.id)
    title = f?.title || 'خانواده‌ی ناردون'
    const pair=view.id==='couples',subject=pair?'زوج ناردون':view.id==='grandmothers'?'مادربزرگ':'پدربزرگ'
    body = <div className="collection-content"><div className={`collection-banner tone-${f?.tone || 'rose'}`}><div><span className="dialog-kicker">از خانواده‌ی ناردون</span><h2>{title}</h2><p>{f?.description}</p></div>{f && <img src={asset(f.art)} alt=""/>}</div>{dolls.length ? <><p className="result-count">{fa(dolls.length)} {pair?'زوج':'عروسک'} در این آلبوم</p>{dolls.map(d => <DollRow key={d.id} doll={d} open={open}/>)}</> : <div className="empty-collection"><Sprig/><h3>{pair?'آلبومِ قصه‌های دونفره':'این آلبوم هنوز در حال دوخته‌شدنه…'}</h3><p>{pair?'هنوز زوجی در این آلبوم منتشر نشده. هر زوج شامل دو عروسک است که با هم، به‌عنوان یک محصول فروخته می‌شوند.':`عکس‌های این خانواده به‌مرور به آلبوم اضافه می‌شن. اگر ${subject}ِ خاصی توی ذهنته، می‌تونی همین حالا ازش بگی.`}</p><button className="btn-primary" onClick={() => open({ type: 'inquiry', kind: 'order', subject })}><Heart size={16}/>{pair?'درخواست ساخت یک زوج':`درخواست ${subject} اختصاصی`}</button></div>}</div>
  } else if (view.type === 'doll') {
    const doll = catalog.dolls.find(d => d.slug === view.slug)
    title = doll?.title || 'قصه‌ی عروسک'
    if(doll)return <DollPassport key={doll.id} doll={doll} family={catalog.families.find(f=>f.id===doll.family_id)?.title||'ناردون'} open={open} close={close} back={back}/>
    body=<div className="data-state"><PackageOpen/><p>این عروسک در آلبوم پیدا نشد.</p><button className="btn-secondary" onClick={() => open({ type: 'search' })}>باز کردن آلبوم</button></div>
  } else if (view.type === 'story') {
    title = 'قصه‌ی کارگاه ناردون'; body = <article className="story-dialog"><img width="852" height="600" decoding="async" src={asset('images/pomegranate-stitches.webp')} alt="تصویرسازی حلقهٔ گلدوزیِ انار با نخ آلویی و پارچهٔ سبز گل‌ریز"/><span className="dialog-kicker">چند خط از سازنده‌ی ناردون</span><h2>قصه از یک تکه پارچه شروع شد…</h2><p>سلام، به کارگاه کوچیک من خوش اومدی. من با نخ و پارچه، مادربزرگ‌ها و پدربزرگ‌هایی می‌سازم که انگار از دل یک خاطره اومدن.</p><p>برای من، قشنگ‌ترین قسمت عروسک‌سازی همون جزئیات کوچیکه؛ گره‌ی یک روسری گل‌دار، قابِ گردِ یک عینک، یا لبخندی که با چند کوک روی صورت عروسک می‌شینه.</p><p>«ناردون» آلبوم همین آغوش‌های کوچیکه. اینجا می‌تونی عروسک‌ها رو از نزدیک ببینی، قصه‌شون رو بخونی و از خاطره‌ای بگی که دلت می‌خواد به یک عروسک تبدیل بشه.</p><div className="story-signature">با مهر، ناردون <Heart size={17}/></div><button className="btn-primary" onClick={() => open({ type: 'inquiry', kind: 'message' })}>یک پیام برای کارگاه <ArrowLeft size={16}/></button></article>
  } else if (view.type === 'wordpress') {
    title = 'بسته‌ی وردپرس ناردون'; body = <article className="kit-dialog"><div className="dialog-kicker"><PackageOpen size={17}/>برای صاحب کارگاه</div><h2>ناردون، روی وردپرس شما</h2><p>این نمایش آنلاین، پیش‌نمایش طرح است. بسته‌ی زیر همین صفحه را به یک برگه‌ی واقعی و قابل‌ویرایش در المنتور تبدیل می‌کند.</p><ol className="install-steps"><li><span>۱</span><div><b>آماده کردن وردپرس</b><p>قالب «Hello Elementor» و افزونه‌ی رایگان «Elementor» را نصب و فعال کنید.</p></div></li><li><span>۲</span><div><b>نصب بسته‌ی ناردون</b><p>فایل ZIP را در «افزونه‌ها ← افزودن افزونه ← بارگذاری افزونه» نصب و فعال کنید.</p></div></li><li><span>۳</span><div><b>ساخت برگه‌ی نخست</b><p>در «ابزارها ← راه‌اندازی ناردون»، دکمه‌ی ساخت را بزنید. سپس برگه‌ی «خانه‌ی ناردون» را با المنتور ویرایش کنید.</p></div></li></ol><div className="kit-facts"><span><Check size={15}/>عکس و تصویرسازی‌ها</span><span><Check size={15}/>فرم سفارش و صندوق پیام</span><span><Check size={15}/>ابزارک‌های قابل‌ویرایش</span></div><a className="btn-primary" download href={asset('downloads/nardoon-wordpress.zip')}><Download size={17}/>دریافت بسته‌ی نصب وردپرس</a></article>
  } else { title = 'حریم خصوصی'; body = <article className="privacy-dialog"><div className="dialog-kicker">خیالت راحت</div><h2>حریم خصوصی در ناردون</h2><p>برای تماشای آلبوم نیازی به ساخت حساب نیست. نام، شمارهٔ همراه و توضیحات درخواست طراحی یا پیام خصوصی فقط برای پیگیری همان درخواست در دفتر کارگاه نگهداری می‌شوند و به تستیمونی تبدیل نمی‌شوند.</p><p>اگر «خاطره یا نظر» را انتخاب کنی، فقط با اجازهٔ خودت و پس از تأیید مدیر، نام نمایشی و نوشته‌ات در بخش «آنچه شما در مورد ما می‌گویید» منتشر می‌شوند. در این نوشته اطلاعات تماس وارد نکن.</p><p>میان‌بر پیگیری فرم‌های سفارش و تماس در مرورگرت ذخیره می‌شود؛ با پاک کردن داده‌های سایت، این میان‌بر هم پاک خواهد شد.</p><p>برای اصلاح، حذف یا برداشتن روایتت از نمایش، از بخش ارتباط با من پیام بده و کد ثبت را بنویس.</p><button className="btn-secondary" onClick={() => open({ type: 'inquiry', kind: 'message' })}>ارتباط با کارگاه <ArrowLeft size={15}/></button></article> }
  return <Modal key={view.type + (view.type === 'inquiry' ? view.kind : '')} close={close} back={back} title={title} photo={view.type === 'photo'} wide={view.type === 'doll'}>{body}</Modal>
}
