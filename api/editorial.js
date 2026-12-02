import '../server/runtime-env.js';
import supabase from './db-client.js';
import {start,workspace,staff,fail,problem} from '../server/store.js';
import {readEditorial,editEntry,uploadEditorPhoto} from '../server/editorial.js';
import {budget} from '../server/http-guard.js';
export default async function handler(req,res){if(!start(req,res))return;try{const scope=workspace(req),{db,user}=await staff(req,scope,supabase);if(req.method==='GET')return res.status(200).json(await readEditorial(scope,db,true));if(!['POST','PUT','DELETE'].includes(req.method))fail(405,'روش مجاز نیست.');const b=req.body||{};if(b.kind==='image'&&req.method==='POST'){if(!budget(req,'editor-image',12,600000))fail(429,'برای بارگذاری عکس بعدی چند دقیقه صبر کنید.');return res.status(201).json(await uploadEditorPhoto(db,scope,user.id,b));}return res.status(req.method==='POST'?201:200).json(await editEntry(db,scope,user.id,b,req.method));}catch(e){return problem(res,e);}}
