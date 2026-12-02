import '../server/runtime-env.js';
import supabase from './db-client.js';
import {randomUUID} from 'node:crypto';
import {start,problem,fail,workspace,readBag,readSpace,products,available,basket,writeBag} from '../server/store.js';
export default async function handler(req,res){
 if(!start(req,res))return;
 try{
  const id=workspace(req);const [bag,space]=await Promise.all([readBag(id,supabase),readSpace(id,supabase)]);const list=available(await products(space),bag.orders),cart=basket(bag,list);
  if(req.method==='GET')return res.status(200).json(cart);
  const b=req.body||{};
  if(req.method==='POST' && b.action==='checkout'){
   if(!Number.isInteger(b.revision)||b.revision!==bag.revision)fail(409,'سبد تغییر کرده؛ مبلغ و تعداد را دوباره بررسی کنید.');
   if(!cart.items.length||cart.items.some(l=>l.qty>l.available||l.unit_price<1))fail(409,'موجودی یکی از عروسک‌ها کافی نیست یا سبد خالی است.');
   if(b.total!==cart.total)fail(409,'قیمت محصولات تغییر کرده؛ مبلغ تازه را بررسی کنید.');
   if(bag.orders.length>=200)fail(400,'ظرفیت سفارش‌های این فضای آزمایشی تکمیل شده است.');
   const key=randomUUID(),order={id:key,number:'ND-'+key.slice(0,8).toUpperCase(),created_at:new Date().toISOString(),status:'new',items:cart.items.map(({id,title,qty,unit_price,subtotal})=>({id,title,qty,unit_price,subtotal})),total:cart.total,currency:'تومان'};
   await writeBag(bag,{lines:[],orders:[order,...bag.orders]},supabase);return res.status(201).json(order);
  }
  if(!['POST','PUT','DELETE'].includes(req.method))fail(405,'روش درخواست مجاز نیست.');
  const pid=Number(b.id),prev=bag.lines.find(l=>l.id===pid)?.qty||0,qty=req.method==='DELETE'?0:req.method==='POST'?prev+Number(b.qty||1):Number(b.qty);
  if(!Number.isSafeInteger(pid)||!Number.isSafeInteger(qty)||qty<0||qty>99)fail(400,'تعداد انتخاب‌شده معتبر نیست.');
  if(qty){const p=list.find(p=>p.id===pid&&p.published);if(!p||!p.price||qty>p.available)fail(409,'موجودی این عروسک برای تعداد انتخابی کافی نیست.');}
  const lines=bag.lines.filter(l=>l.id!==pid);if(qty)lines.push({id:pid,qty});if(lines.length>30)fail(400,'حداکثر ۳۰ محصول متفاوت در سبد جا می‌گیرد.');
  const updated=await writeBag(bag,{lines},supabase);return res.status(200).json(basket(updated,list));
 }catch(e){return problem(res,e);}
}
