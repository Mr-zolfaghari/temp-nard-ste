import { config, readJson, fa, type Doll } from './workshop'
export type Line = { id:number; title:string; qty:number; unit_price:number; subtotal:number; image?:string; available?:number }
export type ShopOrder = { id:string; number:string; status:string; status_label?:string; total:number; currency:string; created_at:string; items:Line[]; edit_url?:string; delivery?:{name:string;phone:string;address:string;method:string;payment:string} }
export type Cart = { items:Line[]; count:number; total:number; revision:number; last_order:ShopOrder|null }
export type StudioData = { mode:'demo'|'live'; manager:string; currency:string; products:Doll[]; orders:ShopOrder[]; revision:number; orders_more?:boolean }
export const money=(value:number,unit='تومان')=>`${fa(value)} ${unit}`
export const shopChanged=()=>window.dispatchEvent(new Event('nardoon:shop-change'))
let memoryScope=''
export function shopScope(){if(memoryScope)return memoryScope;try{const saved=localStorage.getItem('nd-shop-workspace');if(saved&&/^[a-f0-9-]{36}$/i.test(saved))return memoryScope=saved;memoryScope=crypto.randomUUID();localStorage.setItem('nd-shop-workspace',memoryScope)}catch{memoryScope=crypto.randomUUID()}return memoryScope}
export function shopRead<T>(url:string,init:RequestInit={}){const headers=new Headers(init.headers);if(!config?.wordpress)headers.set('X-Nardoon-Workspace',shopScope());if(init.body)headers.set('Content-Type','application/json');return readJson<T>(url,{...init,headers})}
export const orderLabel=(s:string)=>({new:'در انتظار بررسی',pending:'در انتظار پرداخت','on-hold':'در انتظار بررسی',processing:'در حال آماده‌سازی',completed:'تکمیل‌شده',cancelled:'لغوشده',refunded:'مستردشده',failed:'ناموفق'}[s]||s)
export type EditorCall=<T>(method:string,body?:unknown)=>Promise<T>
export function editorRequest(token:string,owner:boolean):EditorCall{return <T,>(method:string,body?:unknown)=>{const h:Record<string,string>={};if(config?.wordpress){if(owner)h['X-WP-Nonce']=config.managerNonce!;else h['X-Nardoon-Demo']=token}else h.Authorization=`Bearer ${token}`;return shopRead<T>(config?.editorUrl||'/api/editorial',{method,headers:h,body:body?JSON.stringify(body):undefined})}}
