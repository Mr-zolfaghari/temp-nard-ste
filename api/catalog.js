import '../server/runtime-env.js';
import supabase from './db-client.js';
import {workspace,readSpace,readBag,products,available,checked} from '../server/store.js';
import {readEditorial} from '../server/editorial.js';

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization, X-Nardoon-Workspace');
  if (req.method === 'OPTIONS') return res.status(204).end();
  if (req.method !== 'GET') return res.status(405).json({ error: 'Method not allowed' });
  try {
    const scope=workspace(req,false);
    const [families, space, bag, editorial] = await Promise.all([
      checked(supabase.from('nardoon_families').select('id,title,description,link_label,art,tone,position').order('position')),
      readSpace(scope), readBag(scope),readEditorial(scope),
    ]);
    const dolls=available(await products(space),bag.orders).filter(p=>p.published).map(p=>({...p,product_url:space?undefined:'/album/'+encodeURIComponent(p.slug)}));
    res.setHeader('Cache-Control', 'private, no-store');
    return res.status(200).json({ families, dolls, content:editorial.content,seo:editorial.seo,cart_count:bag.lines.reduce((n,l)=>n+l.qty,0) });
  } catch (error) {
    console.error('Catalog read failed:', error.message);
    return res.status(503).json({ error: 'آلبوم فعلاً در دسترس نیست. لطفاً دوباره تلاش کنید.' });
  }
}
