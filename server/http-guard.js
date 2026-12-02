// Same-origin browser mutations. Authorization and row-level checks still apply
// independently: an omitted Origin is not proof of a trusted caller.
import {createHash} from 'node:crypto';
const budgets=new Map();
export function budget(req,group,limit,ms){const now=Date.now();for(const [k,v]of budgets)if(v.end<=now)budgets.delete(k);const address=String(req.headers?.['x-vercel-forwarded-for']||req.socket?.remoteAddress||'local').split(',')[0];const key=createHash('sha256').update(group+'|'+address).digest('hex');const slot=budgets.get(key)||{count:0,end:now+ms};if(slot.count>=limit||(!budgets.has(key)&&budgets.size>=5000))return false;slot.count++;budgets.set(key,slot);return true;}
export function guard(req,res,maxBytes=65536){
 res.setHeader('X-Content-Type-Options','nosniff');res.setHeader('Referrer-Policy','no-referrer');
 const origin=req.headers?.origin;
 if(origin){let valid=false;try{const u=new URL(origin);valid=['https:','http:'].includes(u.protocol)&&u.host===String(req.headers.host||'')}catch{/* invalid origin */}if(!valid){res.status(403).json({error:'مبدأ درخواست مجاز نیست.'});return false;}res.setHeader('Access-Control-Allow-Origin',origin);res.setHeader('Vary','Origin');}
 if(['POST','PUT','DELETE','PATCH'].includes(req.method)){
  if(Number(req.headers?.['content-length']||0)>maxBytes||Buffer.byteLength(JSON.stringify(req.body||{}))>maxBytes){res.status(413).json({error:'حجم درخواست بیش از حد مجاز است.'});return false;}
  if(req.headers?.['content-type']&&!String(req.headers['content-type']).toLowerCase().startsWith('application/json')){res.status(415).json({error:'قالب درخواست باید JSON باشد.'});return false;}
 }return true;
}
