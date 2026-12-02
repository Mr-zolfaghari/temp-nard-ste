import '../server/runtime-env.js';
import { randomUUID } from 'node:crypto';
import supabase from './db-client.js';
import {guard,budget} from '../server/http-guard.js';

const digits = (value) => String(value || '').replace(/[۰-۹]/g, c => String(c.charCodeAt(0) - 1776)).replace(/[٠-٩]/g, c => String(c.charCodeAt(0) - 1632));
export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  res.setHeader('Cache-Control', 'no-store');
  if(!guard(req,res,12000))return;
  if (req.method === 'OPTIONS') return res.status(204).end();
  try {
    if (req.method === 'GET') {
      const id = String(req.query.id || '');
      if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)) return res.status(400).json({ error: 'کد پیگیری معتبر نیست.' });
      const { data, error } = await supabase.from('nardoon_requests').select('id,status,created_at,kind').eq('id', id).setHeader('x-nardoon-receipt', id).maybeSingle();
      if (error) throw error;
      if (!data) return res.status(404).json({ error: 'درخواست پیدا نشد.' });
      return res.status(200).json({ id: data.id, status: data.status, kind: data.kind, created_at: data.created_at });
    }
    if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });
    if(!budget(req,'inquiry',6,60000)){res.setHeader('Retry-After','60');return res.status(429).json({error:'لطفاً یک دقیقه دیگر دوباره تلاش کنید.'});}
    const body = req.body || {};
    const name = String(body.name || '').trim();
    const phone = digits(body.phone).replace(/[\s\-()]/g, '').replace(/^\+98/, '0');
    const message = String(body.message || '').trim();
    const kind = body.kind === 'message' ? 'message' : 'order';
    const subject = String(body.subject || '').trim().slice(0, 100);
    if (body.website || name.length < 2 || name.length > 80 || !/^09\d{9}$/.test(phone) || message.length < 10 || message.length > 2000) return res.status(400).json({ error: 'نام، شمارهٔ همراه و توضیحات را بررسی کنید.' });
    const { count, error: countError } = await supabase.from('nardoon_requests').select('id', { head: true, count: 'exact' }).eq('phone', phone).gte('created_at', new Date(Date.now() - 600000).toISOString());
    if (countError) throw countError;
    if ((count || 0) >= 4) return res.status(429).json({ error: 'چند پیام از این شماره ثبت شده؛ لطفاً ده دقیقه دیگر تلاش کنید.' });
    const id = randomUUID();
    const { data, error } = await supabase.from('nardoon_requests').insert({ id, kind, name, phone, message, subject, status: 'new' }).select('id,kind,status,created_at').setHeader('x-nardoon-receipt', id).single();
    if (error) throw error;
    return res.status(201).json({ id: data.id, status: data.status, kind: data.kind, created_at: data.created_at });
  } catch (error) {
    console.error('Workshop request failed:', error.message);
    return res.status(503).json({ error: 'ارتباط با دفتر کارگاه برقرار نشد. لطفاً دوباره تلاش کنید.' });
  }
}
