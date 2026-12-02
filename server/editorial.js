import './runtime-env.js';
import supabase from '../api/db-client.js';
import {createHash,randomUUID} from 'node:crypto';
import {checked,fail} from './store.js';
export const BASE='00000000-0000-4000-8000-000000000001';
function social(raw,n){if(raw===undefined||raw==='')return '';if(typeof raw!=='string'||raw.length>240)fail(400,'نشانی شبکهٔ اجتماعی معتبر نیست.');const v=raw.trim(),ig=n==='instagram',host=ig?'www.instagram.com':'t.me';if(!v)return '';let u;try{u=new URL(v.startsWith('@')?`https://${host}/${v.slice(1)}`:v);}catch{fail(400,'لینک عمومی یا شناسهٔ همان شبکه را وارد کنید.');}const m=u.pathname.match(ig?/^\/([a-z0-9._]{1,30})\/?$/i:/^\/([a-z][a-z0-9_]{3,31})\/?$/i);if(u.protocol!=='https:'||u.port||u.username||u.password||!(ig?['instagram.com','www.instagram.com']:['t.me','telegram.me']).includes(u.hostname.toLowerCase())||!m||/^(share|proxy|login|accounts|direct|explore|reels?|stories)$/i.test(m[1]))fail(400,'لینک عمومی یا شناسهٔ معتبر همان شبکه را وارد کنید.');return `https://${host}/${m[1]}${ig?'/':''}`;}
const str=(v,max,min=0)=>{if(typeof v!=='string'||v.trim().length<min||v.trim().length>max)fail(400,'طول یا نوع یکی از فیلدها معتبر نیست.');return v.trim();};
const img=v=>{if(!v)return '';if(v==='images/nardoon-grandma.webp')return v;let u;try{u=new URL(v)}catch{fail(400,'نشانی تصویر معتبر نیست.')}if(u.protocol!=='https:'||u.username||u.password||v.length>1000)fail(400,'نشانی تصویر باید HTTPS باشد.');return u.href;};
export async function readEditorial(scope='',db=supabase,privateRead=false){
 let q=db.from('nardoon_editor_records').select('id,space_id,user_id,kind,payload,published,position,revision,updated_at').in('space_id',scope?[BASE,scope]:[BASE]).order('position').order('updated_at',{ascending:false}).limit(400);
 if(!privateRead)q=q.eq('published',true).in('kind',['content','seo','quote']);const rows=await checked(q.setHeader('x-nardoon-workspace',scope));
 const single=kind=>rows.find(r=>r.kind===kind&&r.space_id===scope)||rows.find(r=>r.kind===kind&&r.space_id===BASE);
 const list=kind=>rows.filter(r=>r.kind===kind&&(privateRead?r.space_id===scope:r.published&&(r.payload?.origin!=='visitor'||(r.payload.consent===true&&r.payload.moderation==='approved')))).map(r=>({...r.payload,id:r.id,published:r.published,position:r.position,revision:r.revision,updated_at:r.updated_at}));
 return {content:single('content')?.payload||{},seo:single('seo')?.payload||{},content_revision:single('content')?.space_id===scope?single('content').revision:0,seo_revision:single('seo')?.space_id===scope?single('seo').revision:0,testimonials:list('quote'),inbox:privateRead?list('message'):[]};
}
export async function editEntry(db,scope,owner,b,method){
 if(scope===BASE)fail(403,'فضای عمومی از طریق حساب دمو قابل ویرایش نیست.');const kind=b.kind;if(!['content','seo','quote','message'].includes(kind))fail(400,'بخش نامعتبر است.');
 const singleton=kind==='content'||kind==='seo';const digest=createHash('sha256').update(scope+':'+kind).digest('hex');const id=singleton?`${digest.slice(0,8)}-${digest.slice(8,12)}-4${digest.slice(13,16)}-8${digest.slice(17,20)}-${digest.slice(20,32)}`:(b.id||randomUUID());if(!/^[a-f0-9-]{36}$/i.test(id))fail(400,'شناسه معتبر نیست.');
 const old=await checked(db.from('nardoon_editor_records').select('*').eq('space_id',scope).eq('id',id).eq('kind',kind).setHeader('x-nardoon-workspace',scope).maybeSingle());
 const visitor=old?.payload?.origin==='visitor';
 if(old&&old.user_id!==owner&&!(old.user_id===null&&visitor))fail(403,'دسترسی مجاز نیست.');if(b.id&&!old&&!singleton)fail(404,'این مورد پیدا نشد.');if(Number(b.revision||0)!==(old?.revision||0))fail(409,'اطلاعات تغییر کرده است. پیش از ذخیره، تازه‌سازی کنید.');
 if(visitor&&kind==='quote'){
  if(method!=='PUT'||!['approve','decline'].includes(b.review))fail(400,'برای نوشتهٔ کاربر، تأیید یا عدم انتشار را انتخاب کنید.');
  const publish=b.review==='approve';if(publish&&old.payload.consent!==true)fail(400,'اجازهٔ انتشار این روایت ثبت نشده است.');
  let q=db.from('nardoon_editor_records').update({user_id:owner,published:publish,payload:{...old.payload,moderation:publish?'approved':'declined'},revision:old.revision+1,updated_at:new Date().toISOString()}).eq('id',id).eq('space_id',scope).eq('kind','quote').eq('revision',old.revision);
  q=old.user_id===null?q.is('user_id',null):q.eq('user_id',owner);const saved=await checked(q.select('id,revision').setHeader('x-nardoon-workspace',scope).maybeSingle());if(!saved)fail(409,'روایت تغییر کرده است؛ فهرست را تازه کنید.');return saved;
 }
 if(method==='DELETE'){if(singleton||!old)fail(400,'امکان حذف وجود ندارد.');const gone=await checked(db.from('nardoon_editor_records').delete().eq('id',id).eq('user_id',owner).eq('revision',old.revision).select('id').setHeader('x-nardoon-workspace',scope).maybeSingle());if(!gone)fail(409,'اطلاعات تغییر کرده است.');return {ok:true};}
 const v=b.value||{};let payload,published=true,position=0;
 if(kind==='content')payload={lead:str(v.lead,55,2),accent:str(v.accent,55,2),intro:str(v.intro,420,8),story_title:str(v.story_title,100,2),story_copy:str(v.story_copy,1600,10),instagram_url:social(v.instagram_url??old?.payload.instagram_url,'instagram'),telegram_url:social(v.telegram_url??old?.payload.telegram_url,'telegram')};
 if(kind==='seo')payload={title:str(v.title,90,2),description:str(v.description,300,10),share_title:str(v.share_title||'',100),share_description:str(v.share_description||'',350),image:img(v.image),image_alt:str(v.image_alt||'',150),indexable:v.indexable===true};
 if(kind==='quote'){payload={author:str(v.author,65,2),caption:str(v.caption||'',100),body:str(v.body,1400,5)};published=v.published===true;position=Number(v.position||0);if(!Number.isInteger(position)||position<0||position>999)fail(400,'ترتیب نمایش معتبر نیست.');}
 if(kind==='message'){const status=v.status||'new';if(!['new','working','done'].includes(status))fail(400,'وضعیت نامعتبر است.');payload={...(visitor?{origin:'visitor',request_type:'design'}:{}),title:old?.payload.title||str(v.title,100,2),body:old?.payload.body||str(v.body,2000,5),status,note:str(v.note||'',1200)};published=false;}
 const row={kind,payload,published,position,revision:(old?.revision||0)+1,updated_at:new Date().toISOString()};
 if(!old&&!singleton){const {count,error}=await db.from('nardoon_editor_records').select('id',{head:true,count:'exact'}).eq('space_id',scope).eq('kind',kind).setHeader('x-nardoon-workspace',scope);if(error)throw error;if((count||0)>=(kind==='quote'?100:200))fail(400,'ظرفیت این بخش از فضای دمو تکمیل شده است.');}
 let query=old?db.from('nardoon_editor_records').update({...row,user_id:owner}).eq('id',id).eq('space_id',scope).eq('revision',old.revision):db.from('nardoon_editor_records').insert({...row,id,space_id:scope,user_id:owner});
 if(old)query=old.user_id===null?query.is('user_id',null):query.eq('user_id',owner);
 const {data,error}=await query.select('id,revision').setHeader('x-nardoon-workspace',scope).maybeSingle();if(error?.code==='23505'||(!error&&!data))fail(409,'اطلاعات هم‌زمان تغییر کرده است. دوباره تلاش کنید.');if(error)throw error;return data;
}
export async function uploadEditorPhoto(db,scope,owner,b){
 if(typeof b.file!=='string'||b.file.length>1450000)fail(400,'حداکثر حجم تصویر یک مگابایت است.');const bytes=Buffer.from(b.file,'base64');if(bytes.length<8||bytes.length>1048576||bytes[0]!==255||bytes[1]!==216||bytes[2]!==255||bytes.at(-2)!==255||bytes.at(-1)!==217)fail(400,'تنها عکس JPEG معتبر پذیرفته می‌شود.');
 let pos=2,validSize=false;while(pos+9<bytes.length&&bytes[pos]===255){const marker=bytes[pos+1];if(marker===218||marker===217)break;const len=bytes.readUInt16BE(pos+2);if(len<2||pos+2+len>bytes.length)break;if([192,193,194].includes(marker)&&len>=7){const h=bytes.readUInt16BE(pos+5),w=bytes.readUInt16BE(pos+7);validSize=w>0&&h>0&&w<=4096&&h<=4096;break;}pos+=len+2;}if(!validSize)fail(400,'ابعاد یا ساختار عکس معتبر نیست.');
 const path=`${owner}/${scope}/${randomUUID()}.jpg`;const {error}=await db.storage.from('nardoon-editor-photos').upload(path,bytes,{contentType:'image/jpeg',upsert:false});if(error)throw error;
 const {data}=db.storage.from('nardoon-editor-photos').getPublicUrl(path);return {image:data.publicUrl};
}
