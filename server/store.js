import './runtime-env.js';
import supabase from '../api/db-client.js';
import { createClient } from '@supabase/supabase-js';
import { randomUUID } from 'node:crypto';
import { guard } from './http-guard.js';

export const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
export const fail = (status, message) => { const e = new Error(message); e.status = status; throw e; };
export function start(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*'); res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization, X-Nardoon-Workspace'); res.setHeader('Cache-Control', 'private, no-store');
  if(!guard(req,res,req.body?.kind==='image'?1500000:65536))return false;
  if (req.method === 'OPTIONS') { res.status(204).end(); return false; } return true;
}
export function problem(res, e) { console.error('Shop:', e.message); return res.status(e.status || 503).json({error:e.status ? e.message : 'ارتباط با فروشگاه برقرار نشد. دوباره تلاش کنید.'}); }
export function workspace(req, required=true) { const id=String(req.headers?.['x-nardoon-workspace'] || ''); if (uuid.test(id)) return id; if(required)fail(400,'شناسهٔ فضای کار معتبر نیست. صفحه را تازه کنید.');return ''; }
export async function checked(query) { const {data,error}=await query;if(error)throw error;return data; }
export async function staff(req, scope, authDb=supabase) {
  const token=String(req.headers?.authorization||'').replace(/^Bearer\s+/i,''); if(!token)fail(401,'ابتدا وارد پنل شوید.');
  const {data,error}=await authDb.auth.getUser(token);if(error || !data.user)fail(401,'نشست ورود معتبر نیست؛ دوباره وارد شوید.');
  const db=createClient(process.env.NEXT_PUBLIC_SUPABASE_URL,process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,{auth:{persistSession:false,autoRefreshToken:false},global:{headers:{Authorization:`Bearer ${token}`,'x-nardoon-workspace':scope}}});
  const row=await checked(db.from('nardoon_shop_staff').select('user_id,display_name').eq('user_id',data.user.id).maybeSingle());if(!row)fail(403,'این حساب مجوز مدیریت کارگاه را ندارد.');return {db,user:data.user,name:row.display_name};
}
export async function readSpace(id,db=supabase) { return id ? checked(db.from('nardoon_shop_spaces').select('*').eq('id',id).setHeader('x-nardoon-workspace',id).maybeSingle()) : null; }
export async function readBag(id,db=supabase) { const bag=id ? await checked(db.from('nardoon_shop_bags').select('*').eq('id',id).setHeader('x-nardoon-workspace',id).maybeSingle()) : null; return bag || {id,lines:[],orders:[],revision:0}; }
export async function baseProducts() {
  const [dolls,offers]=await Promise.all([checked(supabase.from('nardoon_dolls').select('*').eq('published',true).order('id')),checked(supabase.from('nardoon_shop_offers').select('*'))]);
  return dolls.map(d=>{const o=offers.find(x=>x.doll_id===d.id);return {...d,price:Number(o?.price||0),stock:Number(o?.stock||0),published:true};});
}
export async function products(space) { return space ? space.products : baseProducts(); }
export function available(list, orders) {
  const sold=new Map();for(const o of orders)if(o.status!=='cancelled')for(const line of o.items)sold.set(line.id,(sold.get(line.id)||0)+line.qty);
  return list.map(p=>({...p,available:Math.max(0,Number(p.stock)-(sold.get(p.id)||0)),currency:'تومان',price_label:new Intl.NumberFormat('fa-IR').format(Number(p.price))+' تومان'}));
}
export function basket(bag,list) {
  const items=bag.lines.map(line=>{const p=list.find(x=>x.id===line.id && x.published);return {id:line.id,qty:line.qty,title:p?.title||'محصول خارج از فروش',image:p?.image||'',unit_price:p?.price||0,available:p?.available||0,subtotal:(p?.price||0)*line.qty};});
  return {items,total:items.reduce((n,i)=>n+i.subtotal,0),count:items.reduce((n,i)=>n+i.qty,0),revision:bag.revision,last_order:bag.orders[0]||null};
}
export async function writeBag(bag,patch,db=supabase) {
  const next={...patch,revision:bag.revision+1};const req=bag.revision ? db.from('nardoon_shop_bags').update(next).eq('id',bag.id).eq('revision',bag.revision) : db.from('nardoon_shop_bags').insert({...bag,...next});
  const {data,error}=await req.select('*').setHeader('x-nardoon-workspace',bag.id).maybeSingle();if(error?.code==='23505'||(!error&&!data))fail(409,'سبد خرید تغییر کرده است. دوباره بررسی کنید.');if(error)throw error;return data;
}
export async function writeSpace(scope,owner,db,old,list) {
  const next={products:list,revision:(old?.revision||0)+1};const q=old ? db.from('nardoon_shop_spaces').update(next).eq('id',scope).eq('user_id',owner).eq('revision',old.revision) : db.from('nardoon_shop_spaces').insert({id:scope,user_id:owner,...next});
  const {data,error}=await q.select('revision').setHeader('x-nardoon-workspace',scope).maybeSingle();if(error?.code==='23505'||(!error&&!data))fail(409,'محصولات در پنجرهٔ دیگری تغییر کرده‌اند. صفحه را تازه کنید.');if(error)throw error;return data;
}
export function validateProduct(raw,existing,id) {
  const title=String(raw.title||'').trim(),description=String(raw.description||'').trim(),price=Number(raw.price),stock=Number(raw.stock),image=String(raw.image||'').trim();
  if(title.length<2||title.length>90||description.length<5||description.length>3000||!Number.isSafeInteger(price)||price<1||price>10000000000||!Number.isInteger(stock)||stock<0||stock>999||!['grandmothers','grandfathers','couples'].includes(raw.family_id))fail(400,'نام، توضیحات، قیمت، خانواده و موجودی محصول را بررسی کنید.');
  if(image!=='images/nardoon-grandma.webp' && !/^https:\/\/[^\s<>"']{3,1000}$/i.test(image))fail(400,'نشانی تصویر باید یک آدرس معتبر HTTPS باشد.');
  return {id,slug:existing?.slug||`doll-${randomUUID().slice(0,8)}`,title,description,price,stock,image,image_alt:String(raw.image_alt||title).trim().slice(0,150),seo_title:String(raw.seo_title||'').trim().slice(0,90),seo_description:String(raw.seo_description||'').trim().slice(0,300),family_id:raw.family_id,published:raw.published===true,tags:existing?.tags||['دست‌ساز','ناردون']};
}
