import { useState, type FormEvent } from 'react'
import { ArrowLeft, Check, CircleCheck, Heart, LoaderCircle, MailOpen, Send, ShieldCheck } from 'lucide-react'
import { normalizedPhone, readJson, receiptAddress, requestUrl, type Receipt } from '../lib/workshop'

export default function Inquiry({ kind, subject = '', close }: { kind: 'order' | 'message'; subject?: string; close: () => void }) {
  const order = kind === 'order'
  const [name, setName] = useState(''), [phone, setPhone] = useState(''), [message, setMessage] = useState('')
  const [topic, setTopic] = useState(subject || 'مادربزرگ'), [honey, setHoney] = useState('')
  const [errors, setErrors] = useState<Record<string, string>>({}), [busy, setBusy] = useState(false)
  const [receipt, setReceipt] = useState<Receipt | null>(null), [checking, setChecking] = useState(false)
  const [saved, setSaved] = useState(() => { try { return localStorage.getItem('nardoon-receipt') || '' } catch { return '' } })
  async function submit(e: FormEvent) {
    e.preventDefault()
    if (busy) return
    const next: Record<string, string> = {}
    if (name.trim().length < 2) next.name = 'لطفاً نامتان را بنویسید (حداقل دو حرف).'
    if (!/^09\d{9}$/.test(normalizedPhone(phone))) next.phone = 'شمارهٔ همراه را با ۰۹ و در ۱۱ رقم وارد کنید.'
    if (message.trim().length < 10) next.message = 'کمی بیشتر از ایده‌تان بگویید؛ حداقل ۱۰ حرف.'
    setErrors(next)
    if (Object.keys(next).length) { requestAnimationFrame(() => document.getElementById(`nd-${Object.keys(next)[0]}`)?.focus()); return }
    setBusy(true)
    try {
      const result = await readJson<Receipt>(requestUrl, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ kind, name: name.trim(), phone: normalizedPhone(phone), subject: order ? topic : 'پیام به کارگاه', message: message.trim(), website: honey }) })
      setReceipt(result); setSaved(result.id)
      try { localStorage.setItem('nardoon-receipt', result.id) } catch { /* Storage is optional. */ }
      const current = await readJson<Receipt>(receiptAddress(result.id)).catch(() => result)
      setReceipt(current)
    } catch (e) { setErrors({ form: (e as Error).message }) } finally { setBusy(false) }
  }
  async function track() {
    setChecking(true); setErrors({})
    try { setReceipt(await readJson<Receipt>(receiptAddress(saved))) } catch (e) { setErrors({ form: (e as Error).message }) } finally { setChecking(false) }
  }
  if (receipt) return <div className="receipt rr-block"><span className="receipt-seal"><MailOpen size={36} strokeWidth={1.4}/><Check size={18}/></span><div className="eyebrow">دفترِ کارگاه ناردون</div><h2>پیامت به ناردون رسید!</h2><p>درخواستت در دفتر کارگاه ثبت شده. برای هماهنگی، از طریق شماره‌ای که نوشتی با تو در ارتباط خواهم بود.</p><div className="receipt-ticket"><span>شماره‌ی پیگیری</span><b dir="ltr">ND–{receipt.id.slice(0, 8).toUpperCase()}</b><span>وضعیت درخواست</span><strong><CircleCheck size={15}/>{receipt.status === 'done'?'رسیدگی‌شده':receipt.status === 'new' ? 'ثبت‌شده در کارگاه' : 'در حال پیگیری'}</strong></div><small>پیگیری این درخواست از همین مرورگر امکان‌پذیر است.</small><button className="btn-primary" onClick={close}>بازگشت به ناردون <ArrowLeft size={17}/></button></div>
  return <div className="inquiry-content"><div className="dialog-kicker"><Heart size={16}/> {order ? 'شبیه کسی که دوستش داری' : 'یک خط برای ناردون'}</div><h2>{order ? 'یه عروسک، به قصه‌ی تو' : 'ارتباط با کارگاه'}</h2><p className="intro-text">{order ? 'از مادربزرگ، پدربزرگ یا خاطره‌ی قشنگت بگو تا درباره‌ی ساخت عروسک دلخواهت حرف بزنیم.' : 'سؤال، پیشنهاد یا حرفی داری؟ اینجا بنویس تا از طریق شماره‌ی همراهت جواب بدهم.'}</p><form noValidate onSubmit={submit}><div className="form-two"><label htmlFor="nd-name">نام شما <span className="required">*</span><input id="nd-name" autoComplete="given-name" maxLength={80} value={name} onChange={e => setName(e.target.value)} placeholder="نام و نام خانوادگی" aria-invalid={!!errors.name} aria-describedby={errors.name ? 'name-error' : undefined}/>{errors.name && <small id="name-error" className="field-error">{errors.name}</small>}</label><label htmlFor="nd-phone">شماره‌ی همراه <span className="required">*</span><input id="nd-phone" dir="ltr" type="tel" inputMode="tel" autoComplete="tel" maxLength={18} value={phone} onChange={e => setPhone(e.target.value)} placeholder="۰۹۱۲ ۳۴۵ ۶۷۸۹" aria-invalid={!!errors.phone} aria-describedby={errors.phone ? 'phone-error' : undefined}/>{errors.phone && <small id="phone-error" className="field-error">{errors.phone}</small>}</label></div>{order && <label htmlFor="nd-topic">چه عروسکی توی ذهنته؟<select id="nd-topic" value={topic} onChange={e => setTopic(e.target.value)}>{subject && !['مادربزرگ', 'پدربزرگ', 'مادربزرگ و پدربزرگ', 'یک ایده‌ی دیگر'].includes(subject) && <option>{subject}</option>}<option>مادربزرگ</option><option>پدربزرگ</option><option>مادربزرگ و پدربزرگ</option><option>یک ایده‌ی دیگر</option></select></label>}<label htmlFor="nd-message">{order ? 'کمی از جزئیاتش بگو' : 'پیام شما'} <span className="required">*</span><textarea id="nd-message" rows={4} maxLength={2000} value={message} onChange={e => setMessage(e.target.value)} placeholder={order ? 'مثلاً مادربزرگم همیشه یک روسری گل‌ریز می‌بست و…' : 'سلام ناردون، …'} aria-invalid={!!errors.message} aria-describedby={errors.message ? 'message-error' : undefined}/>{errors.message && <small id="message-error" className="field-error">{errors.message}</small>}</label><div className="honey" aria-hidden="true"><input tabIndex={-1} autoComplete="off" value={honey} onChange={e => setHoney(e.target.value)} name="website" aria-label="وب‌سایت"/></div><p className="form-note"><ShieldCheck size={15}/>{order ? 'این فرم فقط درخواست ساخت است و تعهدی برای خرید ندارد.' : 'شماره‌ی شما فقط برای پاسخ به همین پیام استفاده می‌شود.'}</p>{errors.form && <p className="form-error" role="alert">{errors.form}</p>}<button className="btn-primary submit-button" type="submit" disabled={busy}>{busy ? <LoaderCircle className="spin" size={17}/> : <Send size={17}/>} {busy ? 'در حال ثبت…' : order ? 'ثبت درخواست اختصاصی' : 'فرستادن پیام'}</button></form>{saved && <button className="track-link" onClick={track} disabled={checking}>{checking ? 'در حال بررسی…' : 'پیگیری آخرین درخواست من'} <ArrowLeft size={14}/></button>}</div>
}
