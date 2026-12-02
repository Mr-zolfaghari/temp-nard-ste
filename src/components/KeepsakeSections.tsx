import {useRef,useState,type MouseEvent} from 'react'
import {ArrowLeft,ArrowUp,Check,Copy,Heart,MailOpen,PenLine,Scissors,Send} from 'lucide-react'
import {Brand,Sprig} from './Artwork'
import {asset,config,type OpenView} from '../lib/workshop'
import {footerProfile,type CopyFields} from '../lib/editorial'
import './KeepsakeSections.css'

export function InvitationSection({open}:{open:OpenView}){
 return <section className="contact-strip nd-share-strip nd-letterbox page-width" aria-labelledby="nd-share-heading">
  <div className="nd-letter-art" aria-hidden="true"><img loading="lazy" decoding="async" width="240" height="190" src={asset('images/letter-parcel.svg')} alt=""/></div>
  <div className="nd-share-copy"><span className="nd-letter-eyebrow"><MailOpen size={15}/>از میزِ نامه‌های کارگاه</span><h2 id="nd-share-heading">از خاطره‌ات بنویس، از طرحت بگو</h2><p>یک یادگاری برای آلبوم ناردون بنویس یا ایدهٔ عروسک دلخواهت را خصوصی به کارگاه بفرست.</p></div>
  <button type="button" className="btn-secondary nd-share-memory" onClick={()=>open({type:'contribution',initial:'memory'})}><span>نوشتن خاطره یا نظر</span></button>
  <button type="button" className="btn-secondary nd-share-design" onClick={()=>open({type:'contribution',initial:'design'})}><span>درخواست طراحی عروسک</span></button>
 </section>
}
export function NetworkMark({network}:{network:'instagram'|'telegram'}){return network==='instagram'?<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4.2"/><circle cx="17.8" cy="6.8" r="1" fill="currentColor" stroke="none"/></svg>:<svg aria-hidden="true" viewBox="0 0 24 24" fill="currentColor"><path d="M20.9 3.7c-.36-.33-.91-.25-1.36-.08L3.1 10.05c-1.05.42-1.06 1.12-.2 1.4l4.26 1.34 1.67 5.2c.2.55.41.73.8.73.31 0 .57-.13.83-.39l2.35-2.24 4.55 3.36c.77.42 1.3.21 1.49-.71l2.51-13.62c.1-.68.03-1.14-.46-1.42ZM8.21 12.47l9.96-6.26c.44-.28.76-.12.43.17l-8.33 7.58-.32 2.88-1.74-4.37Z"/></svg>}

type Network='instagram'|'telegram'
export function WorkshopFooter({open,content,native=false}:{open?:OpenView;content?:CopyFields;native?:boolean}){
 const act=(e:MouseEvent<HTMLAnchorElement>,view:Parameters<OpenView>[0])=>{if(open){e.preventDefault();open(view)}}
 const social=(n:Network)=>{const label=n==='instagram'?'اینستاگرام':'تلگرام';const url=footerProfile(content?.[`${n}_url`],n);return <a data-nd-social={n} className={`nd-network nd-net-${n}`} href={url||`#nd-social-${n}`} target={url?'_blank':undefined} rel={url?'noopener noreferrer':undefined} aria-label={url?`صفحهٔ ناردون در ${label}`:`اشتراک‌گذاری ناردون در ${label}`} onClick={e=>{if(!url)act(e,{type:'social',network:n})}}><span className="nd-network-mark"><NetworkMark network={n}/></span><span>{label}</span></a>}
 return <footer className="nd-thread-footer" dir="rtl"><div className="nd-footer-main page-width">
  <div className="nd-footer-identity"><Brand/><p>با نخ و پارچه و مهر، برای خاطره‌هایی که دوستشان داریم.</p><span className="nd-footer-signature">با مهر، از کارگاه ناردون <Heart size={15}/></span></div>
  <nav className="nd-footer-nav" aria-label="دسترسی‌های پایین صفحه"><h2>گشتی در ناردون</h2><a href="#family">خانواده‌ی ناردون</a><a href="#story">قصه‌ی کارگاه</a><a href="#comments">از نگاه شما</a><a href="#nd-contact" onClick={e=>act(e,{type:'inquiry',kind:'message'})}>ارتباط با کارگاه</a></nav>
  <div className="nd-footer-social"><span className="nd-footer-littleline" aria-hidden="true"/><h2>شبکه‌های اجتماعی</h2><div className="nd-network-list">{social('instagram')}{social('telegram')}</div><Sprig/></div>
 </div><div className="nd-footer-seam page-width"><span>ناردون <i aria-hidden="true">✦</i> عروسک‌های دست‌ساز</span><div className="footer-links">{native?<a href="#nd-privacy">حریم خصوصی</a>:<button type="button" onClick={()=>open?.({type:'privacy'})}>حریم خصوصی</button>}{!native&&<button type="button" onClick={()=>open?.({type:'wordpress'})}>بسته‌ی وردپرس</button>}<a className="nd-footer-up" href="#home" aria-label="بازگشت به بالای صفحه"><ArrowUp size={16}/></a></div></div></footer>
}
export function SocialShare({network}:{network:Network}){
 const field=useRef<HTMLInputElement>(null),[copied,setCopied]=useState(false),[manual,setManual]=useState(false)
 const url=new URL(config?.homeUrl||document.querySelector<HTMLLinkElement>('link[rel="canonical"]')?.href||'/',location.origin);url.search='';url.hash='';const address=url.href,label=network==='instagram'?'اینستاگرام':'تلگرام'
 async function copy(){try{await navigator.clipboard.writeText(address);setCopied(true);setManual(false)}catch{field.current?.focus();field.current?.select();let success=false;try{success=document.execCommand('copy')}catch{/* Manual copy is available. */}setCopied(success);setManual(!success)}}
 return <section className="nd-social-share"><span className={`nd-social-seal nd-net-${network}`}><NetworkMark network={network}/></span><div className="dialog-kicker">ناردون را معرفی کن</div><h2>یک لینک برای یک دوست</h2><p>{network==='telegram'?'آلبوم را در تلگرام برای کسی بفرست که این عروسک‌ها یادش می‌اندازند.':'لینک آلبوم را کپی کن و در پیام اینستاگرام برای دوستت بفرست.'}</p><label htmlFor="nd-share-address">نشانی عمومی کارگاه</label><div className="nd-copy-field"><input ref={field} id="nd-share-address" dir="ltr" readOnly value={address} onFocus={e=>e.target.select()}/><button type="button" onClick={copy}>{copied?<Check size={15}/>:<Copy size={15}/>} {copied?'کپی شد':'کپی لینک'}</button></div><small aria-live="polite">{manual?'نشانی انتخاب شد؛ آن را با گزینهٔ کپی دستگاهت بردار.':copied?'لینک آمادهٔ فرستادن است.':''}</small><a className="btn-primary" target="_blank" rel="noopener noreferrer" href={network==='telegram'?`https://t.me/share/url?url=${encodeURIComponent(address)}&text=${encodeURIComponent('آلبوم عروسک‌های دست‌ساز ناردون')}`:'https://www.instagram.com/'}>{network==='telegram'?<Send size={16}/>:<NetworkMark network={network}/>} {network==='telegram'?'فرستادن در تلگرام':`باز کردن ${label}`}<ArrowLeft size={15}/></a></section>
}

// These small stamps are shared by the two editable Elementor button widgets.
export function LetterStamp({design=false}:{design?:boolean}){return <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 40 40" fill="none"><rect x="1" y="1" width="38" height="38" rx="9" fill={design?'#e1e7d5':'#f0dce1'}/><rect x="4" y="4" width="32" height="32" rx="6" stroke={design?'#91a181':'#c894a3'} strokeDasharray="2.5 2.5"/>{design?<Scissors x="10" y="10" width="20" height="20" color="#71815e" strokeWidth={1.5}/>:<PenLine x="10" y="10" width="20" height="20" color="#a36076" strokeWidth={1.5}/>}</svg>}
