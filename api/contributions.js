import '../server/runtime-env.js';
import supabase from './db-client.js';
import {workspace,uuid,fail,problem} from '../server/store.js';
import {BASE} from '../server/editorial.js';
import {guard,budget} from '../server/http-guard.js';

const clean=(v,min,max)=>{if(typeof v!=='string'||v.trim().length<min||v.trim().length>max)fail(400,'نام و متن فرم را دوباره بررسی کن.');return v.trim();};
const mobile=v=>String(v||'').replace(/[۰-۹]/g,c=>String(c.charCodeAt(0)-1776)).replace(/[٠-٩]/g,c=>String(c.charCodeAt(0)-1632)).replace(/[\s\-()]/g,'').replace(/^\+98/,'0');
export default async function handler(req,res){
 res.setHeader('Access-Control-Allow-Origin','*');res.setHeader('Access-Control-Allow-Methods','GET, POST, OPTIONS');res.setHeader('Access-Control-Allow-Headers','Content-Type, X-Nardoon-Workspace');res.setHeader('Cache-Control','private, no-store');
 if(!guard(req,res,12000))return;if(req.method==='OPTIONS')return res.status(204).end();if(!['GET','POST'].includes(req.method)){res.setHeader('Allow','GET, POST, OPTIONS');return res.status(405).json({error:'روش درخواست مجاز نیست.'});}
 try{
  const scope=workspace(req);if(scope===BASE)fail(403,'فضای ارسال معتبر نیست.');
  const b=req.body||{},id=String(req.method==='GET'?req.query?.id||'':b.receipt||'');if(!uuid.test(id))fail(400,'شناسهٔ ارسال معتبر نیست.');
  const receipt=()=>supabase.from('nardoon_editor_records').select('id,kind,published,revision').eq('id',id).eq('space_id',scope).eq('payload->>origin','visitor').setHeader('x-nardoon-workspace',scope).setHeader('x-nardoon-submission',id).maybeSingle();
  const result=row=>({id:row.id,kind:row.kind==='quote'?'memory':'design',status:row.kind==='quote'?(row.published?'published':'pending'):'received'});
  if(req.method==='GET'){const {data,error}=await receipt();if(error)throw error;if(!data)fail(404,'رسید این ارسال در دسترس نیست.');return res.status(200).json(result(data));}
  if(b.website||!['memory','design'].includes(b.kind))fail(400,'نوع درخواست معتبر نیست.');
  if(!budget(req,'visitor-contribution',5,600000)){res.setHeader('Retry-After','600');fail(429,'چند پیام دریافت شد. لطفاً ده دقیقه دیگر دوباره تلاش کن.');}
  const memory=b.kind==='memory',author=clean(b.name,2,65),body=clean(b.body,memory?5:10,memory?1400:2000);let payload;
  if(memory){if(b.consent!==true)fail(400,'برای ارسال خاطره، اجازهٔ انتشار پس از تأیید لازم است.');payload={origin:'visitor',moderation:'pending',consent:true,author,body,caption:''};}
  else {const phone=mobile(b.phone),subject=clean(b.subject,1,100);if(!/^09\d{9}$/.test(phone))fail(400,'شمارهٔ همراه باید ۱۱ رقم باشد و با ۰۹ شروع شود.');payload={origin:'visitor',request_type:'design',title:'درخواست طراحی: '+author,body:`نام: ${author}\nشمارهٔ همراه: ${phone}\nموضوع: ${subject}\n\n${body}`,status:'new',note:''};}
  // No anonymous update or publish operation. Both branches start private.
  const row={id,space_id:scope,user_id:null,kind:memory?'quote':'message',payload,published:false,position:0,revision:1};
  const {data,error}=await supabase.from('nardoon_editor_records').insert(row).select('id,kind,published,revision').setHeader('x-nardoon-workspace',scope).setHeader('x-nardoon-submission',id).single();
  if(error?.code==='23505'){const old=await receipt();if(old.data&&old.data.kind===row.kind)return res.status(200).json(result(old.data));fail(409,'این ارسال قبلاً ثبت شده است.');}if(error)throw error;return res.status(201).json(result(data));
 }catch(e){return problem(res,e);}
}
