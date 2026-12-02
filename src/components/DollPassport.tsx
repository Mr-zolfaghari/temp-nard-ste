import {useLayoutEffect,useRef,useState,type KeyboardEvent} from 'react'
import {createPortal} from 'react-dom'
import {ArrowRight,BookOpen,ChevronLeft,Expand,Heart,Image as ImageIcon,Layers,Scissors,ZoomIn,ZoomOut,X} from 'lucide-react'
import {asset,type Doll,type OpenView} from '../lib/workshop'
import {LittleFlower} from './Artwork'
import {ProductOffer} from './Commerce'
import './DollPassport.css'

export default function DollPassport({doll,family,open,close,back}:{doll:Doll;family:string;open:OpenView;close:()=>void;back?:()=>void}){
 const ref=useRef<HTMLDialogElement>(null),[tab,setTab]=useState<'story'|'details'>('story'),storyTab=useRef<HTMLButtonElement>(null),detailsTab=useRef<HTMLButtonElement>(null)
 const pair=doll.family_id==='couples'
 useLayoutEffect(()=>{const d=ref.current;if(!d)return;const before=document.activeElement as HTMLElement|null,old=document.body.style.overflow;d.showModal();document.body.style.overflow='hidden';d.querySelector<HTMLElement>('.nd-pass-close')?.focus({preventScroll:true});return()=>{d.close();document.body.style.overflow=old;before?.focus({preventScroll:true})}},[])
 function keys(e:KeyboardEvent){if(!['ArrowLeft','ArrowRight','Home','End'].includes(e.key))return;e.preventDefault();const next=e.key==='Home'?'story':e.key==='End'?'details':tab==='story'?'details':'story';setTab(next);(next==='story'?storyTab:detailsTab).current?.focus()}
 const zoom=()=>open({type:'photo',src:doll.image,alt:doll.image_alt||doll.title})
 return createPortal(<dialog ref={ref} dir="rtl" className="nd-doll-passport rr-block" aria-labelledby="nd-pass-title" onCancel={e=>{e.preventDefault();close()}} onClick={e=>{if(e.target===e.currentTarget){const r=e.currentTarget.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)close()}}}>
  <div className="nd-pass-head"><div className="nd-pass-heading"><BookOpen size={17}/><span>دفترِ عروسک‌های ناردون</span></div><div className="nd-pass-controls">{back&&<button type="button" className="back-button" onClick={back}><ArrowRight size={15}/>بازگشت</button>}<button className="close-button nd-pass-close" type="button" onClick={close} aria-label="بستن پنجرهٔ عروسک"><X size={18}/></button></div></div>
  <div className="doll-detail nd-pass-pages"><figure className="nd-pass-figure"><div className="detail-photo nd-pass-portrait"><img src={asset(doll.image)} alt={doll.image_alt||doll.title}/><button type="button" onClick={zoom}><Expand size={14}/>دیدن عکس کامل</button></div><figcaption><ImageIcon size={13}/>عکس واقعی محصول <i aria-hidden="true"/> از آلبومِ کارگاه</figcaption></figure>
   <section className="detail-copy nd-pass-copy"><span className="nd-pass-family"><LittleFlower/> {family}</span><h2 id="nd-pass-title">{doll.title}</h2>{doll.tags.length>0&&<div className="tag-list">{doll.tags.map(t=><span key={t}>{t}</span>)}</div>}
    <div className="nd-pass-tabs" role="tablist" aria-label="دربارهٔ عروسک" onKeyDown={keys}><button type="button" ref={storyTab} role="tab" id="nd-pass-story-tab" aria-controls="nd-pass-story" aria-selected={tab==='story'} tabIndex={tab==='story'?0:-1} onClick={()=>setTab('story')}><BookOpen size={14}/>قصهٔ عروسک</button><button type="button" ref={detailsTab} role="tab" id="nd-pass-info-tab" aria-controls="nd-pass-info" aria-selected={tab==='details'} tabIndex={tab==='details'?0:-1} onClick={()=>setTab('details')}><Layers size={14}/>شناسنامه</button></div>
    <div className="nd-pass-pane" id="nd-pass-story" role="tabpanel" aria-labelledby="nd-pass-story-tab" hidden={tab!=='story'} tabIndex={0}><p>{doll.description}</p></div>
    <div className="nd-pass-pane" id="nd-pass-info" role="tabpanel" aria-labelledby="nd-pass-info-tab" hidden={tab!=='details'} tabIndex={0}><dl><div><dt>خانواده</dt><dd>{family}</dd></div><div><dt>واحد فروش</dt><dd>{pair?'یک زوج کامل (دو عروسک)':'یک عروسک'}</dd></div><div><dt>ساخت</dt><dd>دست‌سازِ کارگاه ناردون</dd></div></dl></div>
    {pair&&<div className="nd-pass-pair-note"><Heart size={14}/>قیمت و تعداد برای هر دو عروسک با هم است.</div>}
    <div className="nd-pass-links"><button type="button" onClick={()=>open({type:'inquiry',kind:'order',subject:doll.title})}><Scissors size={14}/>سفارش ساخت مشابه</button>{doll.product_url&&<a href={doll.product_url}>صفحهٔ محصول <ChevronLeft size={13}/></a>}</div>
   </section></div>
  <ProductOffer doll={doll} open={open}/>
 </dialog>,document.body)
}
export function PhotoViewer({src,alt}:{src:string;alt:string}){const [zoom,setZoom]=useState(false);return <figure className="full-photo nd-photo-viewer"><div className="nd-photo-viewport" data-zoom={zoom?'large':'fit'} tabIndex={zoom?0:undefined} aria-label={zoom?'عکس بزرگ‌شده؛ برای دیدن جزئیات جابه‌جا کنید':undefined}><img src={asset(src)} alt={alt} onDoubleClick={()=>setZoom(v=>!v)}/></div><div className="nd-photo-meta"><figcaption>{alt}</figcaption><button type="button" className="nd-zoom-control" aria-pressed={zoom} onClick={()=>setZoom(v=>!v)}>{zoom?<ZoomOut size={15}/>:<ZoomIn size={15}/>} {zoom?'اندازهٔ کامل':'بزرگ‌نمایی'}</button></div></figure>}
