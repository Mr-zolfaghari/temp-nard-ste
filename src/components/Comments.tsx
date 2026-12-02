import { useEffect, useState } from 'react'
import { ChevronLeft, ChevronRight, Heart, LoaderCircle, Quote, RefreshCw } from 'lucide-react'
import { fa } from '../lib/workshop'
import { shopRead } from '../lib/shop'
import './Comments.css'

type Note = { id: string; author_name: string; body: string; created_at: string; caption?:string }

function Entry({ note }: { note: Note }) {
  return <article className="nd-note nd-quote-card">
    <Quote className="nd-quote-stamp" size={20} aria-hidden="true"/><blockquote dir="auto">{note.body}</blockquote>
    <div className="nd-note-by"><span className="nd-note-initial" aria-hidden="true">{Array.from(note.author_name)[0]}</span><div><strong dir="auto">{note.author_name}</strong>{note.caption&&<small>{note.caption}</small>}</div></div>
  </article>
}

export default function Comments() {
  const [items, setItems] = useState<Note[]>([]), [more, setMore] = useState(false)
  const [page, setPage] = useState(1), [revision, setRevision] = useState(0)
  const [loading, setLoading] = useState(true), [loadError, setLoadError] = useState('')
  useEffect(()=>{const update=(e:StorageEvent)=>{if(e.key==='nd-voices-updated'){setPage(1);setRevision(n=>n+1)}};window.addEventListener('storage',update);return()=>window.removeEventListener('storage',update)},[])
  useEffect(() => {
    const controller = new AbortController()
    shopRead<{ items: Note[]; more: boolean }>(`/api/comments?page=${page}`, { signal: controller.signal })
      .then(data => { if (!controller.signal.aborted) { setItems(data.items); setMore(data.more); setLoadError('') } })
      .catch((err: Error) => { if (!controller.signal.aborted) setLoadError(err.message) })
      .finally(() => { if (!controller.signal.aborted) setLoading(false) })
    return () => controller.abort()
  }, [page, revision])
  function load(next: number) { setLoading(true); setLoadError(''); setPage(next); setRevision(n => n + 1) }
  return <section className="nd-comments page-width" id="comments" aria-labelledby="nd-comments-title" dir="rtl">
    <div className="nd-guestbook nd-voices">
      <div className="nd-book-heading"><span className="eyebrow"><Heart size={14}/>روایتِ همراهان ناردون</span><h2 id="nd-comments-title">آنچه شما در مورد ما می‌گویید</h2><span className="nd-voice-stitch" aria-hidden="true"/></div>
      {loading ? <p className="nd-comment-empty" role="status"><LoaderCircle size={17} className="spin"/>در حال ورق زدن دفتر نظرات…</p> : loadError ? <div className="nd-comment-empty" role="alert"><span>{loadError}</span><button className="text-link" onClick={() => load(page)}><RefreshCw size={14}/>تلاش دوباره</button></div> : <>
        {items.length ? <div className="nd-note-list">{items.map(note => <Entry key={note.id} note={note}/>)}</div> : <p className="nd-comment-empty"><Quote size={22}/>هنوز روایتی برای انتشار انتخاب نشده است.</p>}
        {(page > 1 || more) && <nav className="nd-comment-pager" aria-label="صفحات نظرات"><button disabled={page === 1} onClick={() => load(page - 1)}><ChevronRight size={15}/>تازه‌تر</button><span>صفحهٔ {fa(page)}</span><button disabled={!more} onClick={() => load(page + 1)}>قدیمی‌تر<ChevronLeft size={15}/></button></nav>}
      </>}
    </div>
  </section>
}
