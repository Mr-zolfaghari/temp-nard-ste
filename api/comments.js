import '../server/runtime-env.js';
import supabase from './db-client.js';
import {readEditorial} from '../server/editorial.js';
import {workspace} from '../server/store.js';

const columns = 'id,author_name,body,created_at';
const pageSize = 2;

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');
  res.setHeader('Allow', 'GET, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization, X-Nardoon-Workspace');
  res.setHeader('Cache-Control', 'no-store');
  if (req.method === 'OPTIONS') return res.status(204).end();
  if (req.method !== 'GET') return res.status(405).json({ error: 'این بخش فقط برای نمایش نظرات است.' });
  try {
    const page = Number(req.query?.page || 1);
    if (!Number.isSafeInteger(page) || page < 1 || page > 100000) return res.status(400).json({ error: 'شمارهٔ صفحه معتبر نیست.' });
    const start = (page - 1) * pageSize;
    const ed=await readEditorial(workspace(req,false));const quotes=ed.testimonials.map(q=>({id:q.id,author_name:q.author,body:q.body,caption:q.caption,created_at:q.updated_at}));
    const skip=Math.max(0,start-quotes.length);const { data, error } = await supabase.from('nardoon_comments').select(columns).eq('approved', true).order('created_at', { ascending: false }).order('id', { ascending: false }).range(skip,skip+pageSize);
    if (error) throw error;
    const items=quotes.slice(start).concat(data);return res.status(200).json({ items: items.slice(0, pageSize), more: items.length > pageSize });
  } catch (error) {
    console.error('Comment storage:', error.message);
    return res.status(503).json({ error: 'دفتر نظرات فعلاً در دسترس نیست. لطفاً دوباره تلاش کن.' });
  }
}
