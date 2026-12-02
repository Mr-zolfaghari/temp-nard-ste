import type { CopyFields, SeoFields } from './editorial'
export type Family = { id: string; title: string; description: string; link_label: string; art: string; tone: string; position: number }
export type Doll = { id: number; slug: string; title: string; family_id: string; description: string; image: string; image_alt: string; tags: string[]; price?:number; stock?:number; available?:number; published?:boolean; currency?:string; price_label?:string; product_id?:number; product_url?:string; purchase_url?:string; seo_title?:string; seo_description?:string }
export type Catalog = { families: Family[]; dolls: Doll[]; cart_count?:number; content?:CopyFields; seo?:SeoFields }
export type Receipt = { id: string; status: string; created_at: string; kind: string }
export type View = { type: 'search' | 'story' | 'privacy' | 'wordpress' | 'cart' } | { type: 'family'; id: string } | { type: 'doll'; slug: string } | { type: 'photo'; src: string; alt: string } | { type: 'inquiry'; kind: 'order' | 'message'; subject?: string } | { type:'contribution'; initial:'memory'|'design' } | {type:'social';network:'instagram'|'telegram'}
export type OpenView = (view: View) => void

declare global { interface Window { NardoonConfig?: { wordpress: boolean; assetBase: string; catalogUrl: string; requestUrl: string; contributionUrl?:string; heroPhoto?: string; cartUrl?:string; studioUrl?:string; demoUrl?:string; loginUrl?:string; logoutUrl?:string; managerNonce?:string; mediaUrl?:string; adminLinks?:Record<string,string>; editorUrl?:string; privatePath?:string; homeUrl?:string; loginCsrf?:string; sitemapUrl?:string; seoPageUrl?:string; albumUrl?:string; imageMapUrl?:string } } }
export const config = window.NardoonConfig
export const asset = (path: string) => /^(https?:|data:|blob:)/.test(path) ? path : `${config?.assetBase || '/'}${path.replace(/^\//, '')}`
export const requestUrl = config?.requestUrl || '/api/requests'
export const fa = (v: number) => new Intl.NumberFormat('fa-IR').format(v)
export const normalize = (s: string) => s.replace(/ي/g, 'ی').replace(/ك/g, 'ک').replace(/[\u064B-\u065F\u200c\s]/g, '').toLowerCase()
export const normalizedPhone = (s: string) => s.replace(/[۰-۹]/g, c => String(c.charCodeAt(0) - 1776)).replace(/[٠-٩]/g, c => String(c.charCodeAt(0) - 1632)).replace(/[\s\-()]/g, '').replace(/^\+98/, '0')
export async function readJson<T>(url: string, init?: RequestInit): Promise<T> {
  let res: Response
  const timeout = AbortSignal.timeout(18000)
  const signal = init?.signal ? AbortSignal.any([init.signal, timeout]) : timeout
  try { res = await fetch(url, { ...init, signal }) } catch { throw new Error('ارتباط برقرار نشد. اینترنت را بررسی کنید و دوباره امتحان کنید.') }
  const data = await res.json().catch(() => null)
  if(location.pathname.endsWith('/mymodiriat.php')&&(res.status===401||data?.code==='nd_forbidden')&&/studio|editorial/.test(url))window.dispatchEvent(new Event('nardoon:session-expired'))
  if (!res.ok || !data) throw new Error(typeof data?.error === 'string' ? data.error : typeof data?.message === 'string' ? data.message : 'دریافت اطلاعات ممکن نشد. لطفاً دوباره تلاش کنید.')
  return data as T
}
export const receiptAddress = (id: string) => `${requestUrl}${requestUrl.includes('?') ? '&' : '?'}id=${encodeURIComponent(id)}`
