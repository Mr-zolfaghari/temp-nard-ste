import { useEffect, useRef, type ReactNode } from 'react'
import { ArrowLeft, BookOpen, ChevronDown, ChevronLeft, Heart, House, Mail, Menu, MessageCircle, Scissors, Search, ShoppingBag, X } from 'lucide-react'
import { Brand, Pomegranate } from './Artwork'
import { asset, type Family, type OpenView } from '../lib/workshop'
import { connectNavigation } from '../lib/navigation'
import './Navigation.css'

function SectionLink({ id, label, icon, drawer = false }: { id: string; label: string; icon: ReactNode; drawer?: boolean }) {
  return <a href={`#${id}`} data-nav-section={id} aria-current={id === 'home' ? 'location' : undefined} className={drawer ? 'nd-drawer-link' : 'nd-nav-item'}>{icon}<span>{label}</span>{drawer && <ChevronLeft className="nd-link-arrow" aria-hidden="true"/>}</a>
}

function ShopShortcuts(){return <div className="nd-nav-shop-tools"><button type="button" data-nav-action="cart"><ShoppingBag size={14}/>سبد خرید</button></div>}

function FamilyChoices({ families }: { families: Family[] }) {
  const albums = families.filter(f => f.id !== 'custom')
  if (!albums.length) return null
  return <div className="nd-nav-families">{albums.map(f => <button type="button" key={f.id} data-nav-action="family" data-family={f.id} className={`nd-family-choice tone-${f.tone}`}><img src={asset(f.art)} alt="" width={61} height={62} decoding="async"/><span>{f.title}<ChevronLeft aria-hidden="true"/></span></button>)}</div>
}

export default function Header({ open, families }: { open: OpenView; families: Family[] }) {
  const ref = useRef<HTMLElement>(null)
  useEffect(() => ref.current ? connectNavigation(ref.current, open) : undefined, [open])
  return <header className="site-header nd-navigation" ref={ref} dir="rtl">
    <div className="header-inner page-width">
      <div className="nd-brand-group"><button type="button" className="menu-button" aria-label="باز کردن فهرست ناردون" aria-expanded="false" aria-haspopup="dialog" aria-controls="mobile-menu"><Menu size={20} strokeWidth={1.7}/></button><Brand/></div>
      <nav className="desktop-nav" aria-label="منوی اصلی">
        <SectionLink id="home" label="خانه" icon={<House/>}/>
        <details className="nd-family-menu"><summary className="nd-nav-item" data-nav-section="family" aria-controls="family-menu"><BookOpen/><span>خانواده‌ی ناردون</span><ChevronDown className="nd-menu-caret"/></summary>
          <div className="nd-family-panel" id="family-menu"><div className="nd-menu-caption"><BookOpen/>آلبومِ عروسک‌های ناردون</div><FamilyChoices families={families}/><a className="nd-album-link" href="#family">دیدن همه‌ی خانواده <ArrowLeft size={15}/></a><ShopShortcuts/></div>
        </details>
        <SectionLink id="story" label="قصه‌ی کارگاه" icon={<Scissors/>}/>
        <SectionLink id="comments" label="از نگاه شما" icon={<MessageCircle/>}/>
        <button type="button" className="nd-nav-item" data-nav-action="contact"><Mail/><span>ارتباط با من</span></button>
      </nav>
      <div className="header-actions"><button type="button" className="search-button" data-nav-action="search" aria-label="جست‌وجو در عروسک‌ها"><Search size={19} strokeWidth={1.7}/></button><button type="button" className="order-header" data-nav-action="order"><Heart size={16} strokeWidth={1.7}/>سفارش اختصاصی</button></div>
    </div>
    <dialog className="nd-menu-drawer" id="mobile-menu" aria-labelledby="nd-drawer-title">
      <div className="nd-drawer-mast"><Pomegranate className="nd-drawer-fruit"/><div><small>گشتی در کارگاه</small><h2 id="nd-drawer-title">فهرست ناردون</h2></div><button type="button" data-nav-close className="nd-drawer-close" aria-label="بستن فهرست"><X/></button></div>
      <nav className="mobile-nav nd-drawer-nav" aria-label="منوی همراه">
        <button type="button" className="nd-drawer-search" data-nav-action="search"><Search size={18}/><span>جست‌وجو در آلبوم عروسک‌ها</span><ArrowLeft size={15}/></button>
        <SectionLink drawer id="home" label="خانه" icon={<House/>}/>
        <div className="nd-drawer-catalog"><div className="nd-drawer-catalog-head"><span className="nd-menu-caption"><BookOpen/>خانواده‌ی ناردون</span><a href="#family" data-nav-section="family">دیدن همه <ArrowLeft size={13}/></a></div><FamilyChoices families={families}/></div>
        <SectionLink drawer id="story" label="قصه‌ی کارگاه" icon={<Scissors/>}/>
        <SectionLink drawer id="comments" label="از نگاه شما" icon={<MessageCircle/>}/>
        <button type="button" className="nd-drawer-link" data-nav-action="contact"><Mail/>ارتباط با من<ChevronLeft className="nd-link-arrow"/></button>
      </nav>
      <div className="nd-drawer-bottom"><button type="button" className="nd-drawer-order" data-nav-action="order"><Heart/>سفارش اختصاصی<ArrowLeft/></button><ShopShortcuts/></div>
    </dialog>
  </header>
}
