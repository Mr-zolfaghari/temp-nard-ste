import '../server/runtime-env.js';
import supabase from './db-client.js';
import {start,problem,fail,workspace,staff,readBag,readSpace,products,available,writeBag,writeSpace,validateProduct} from '../server/store.js';
export default async function handler(req,res){
 if(!start(req,res))return;
 try{
  const scope=workspace(req),{db,user,name}=await staff(req,scope);
  const [space,bag]=await Promise.all([readSpace(scope,db),readBag(scope,supabase)]);if(space&&space.user_id!==user.id)fail(403,'این فضای کار متعلق به این حساب نیست.');
  const list=await products(space),b=req.body||{};
  if(req.method==='GET')return res.status(200).json({mode:'demo',manager:name,currency:'تومان',products:available(list,bag.orders),orders:bag.orders,revision:space?.revision||0});
  if(req.method==='PUT'&&b.action==='status'){
   const o=bag.orders.find(o=>o.id===b.id);if(!o)fail(404,'سفارش پیدا نشد.');
   if(!['new','processing','completed','cancelled'].includes(b.status))fail(400,'وضعیت معتبر نیست.');
   if(o.status==='cancelled'&&b.status!=='cancelled')fail(409,'برای سفارش لغوشده، سفارش تازه ثبت کنید.');
   await writeBag(bag,{orders:bag.orders.map(x=>x.id===b.id?{...x,status:b.status}:x)},db);return res.status(200).json({ok:true});
  }
  if(!['POST','PUT','DELETE'].includes(req.method))fail(405,'روش درخواست مجاز نیست.');
  if(b.revision!==(space?.revision||0))fail(409,'فهرست تغییر کرده است؛ پیش از ذخیره آن را تازه کنید.');
  const id=req.method==='POST'?Math.max(0,...list.map(p=>p.id),...bag.orders.flatMap(o=>o.items.map(l=>l.id)))+1:Number(b.id),old=list.find(x=>x.id===id);
  if(req.method!=='POST'&&!old)fail(404,'محصول پیدا نشد.');
  if(req.method==='POST'&&list.length>=100)fail(400,'فضای آزمایشی حداکثر ۱۰۰ محصول دارد.');
  let next=list.filter(p=>p.id!==id);
  if(req.method!=='DELETE')next=[...next,validateProduct(b.product||{},old,id)].sort((a,b)=>a.id-b.id);
  await writeSpace(scope,user.id,db,space,next);return res.status(req.method==='POST'?201:200).json({ok:true,id});
 }catch(e){return problem(res,e);}
}
