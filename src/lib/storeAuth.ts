import {createClient} from '@supabase/supabase-js'
export const auth=createClient(import.meta.env.VITE_SUPABASE_URL,import.meta.env.VITE_SUPABASE_ANON_KEY)
export const DEMO_EMAIL='demo.shop@nardoon.example'
export const DEMO_PASS='NardoonDemo!1405'
export function googleLogin(){
 const clientId=import.meta.env.VITE_GOOGLE_CLIENT_ID,redirectUri=import.meta.env.VITE_GOOGLE_AUTH_PROXY
 if(!clientId||!redirectUri)throw new Error('ورود گوگل در این نصب فعال نیست؛ ورود دمو یا ایمیل را انتخاب کنید.')
 const state=btoa(JSON.stringify({origin:location.origin,appName:'Nardoon Workshop',supabaseUrl:import.meta.env.VITE_SUPABASE_URL,supabaseAnonKey:import.meta.env.VITE_SUPABASE_ANON_KEY}));
 const url=`https://accounts.google.com/o/oauth2/v2/auth?client_id=${encodeURIComponent(clientId)}&redirect_uri=${encodeURIComponent(redirectUri)}&response_type=code&scope=openid%20email%20profile&prompt=select_account&state=${encodeURIComponent(state)}`
 const popup=window.open(url,'google-auth',/iPhone|iPad|Android/i.test(navigator.userAgent)?'':'width=500,height=600');if(!popup)throw new Error('برای ورود گوگل، باز شدن پنجرهٔ جدید را مجاز کنید.')
 const onMessage=async(e:MessageEvent)=>{if(e.source!==popup||![new URL(redirectUri).origin,location.origin].includes(e.origin))return;if(e.data?.type==='google-auth-denied'){window.removeEventListener('message',onMessage);return}if(e.data?.type!=='google-auth-success')return;window.removeEventListener('message',onMessage);const {error}=await auth.auth.setSession({access_token:e.data.access_token,refresh_token:e.data.refresh_token});if(error)window.dispatchEvent(new CustomEvent('nd-auth-error',{detail:error.message}))};window.addEventListener('message',onMessage)
}
export async function finishGoogle(){if(new URLSearchParams(location.hash.slice(1)).has('google_auth_popup')){const {data}=await auth.auth.getSession();if(data.session)window.close()}}
