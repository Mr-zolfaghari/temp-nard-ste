export type CopyFields={lead:string;accent:string;intro:string;story_title:string;story_copy:string;instagram_url?:string;telegram_url?:string}
export function footerProfile(raw:string|undefined,network:'instagram'|'telegram'){
 if(typeof raw!=='string'||!raw.trim())return '';const host=network==='instagram'?'www.instagram.com':'t.me'
 try{const v=raw.trim(),u=new URL(v.startsWith('@')?`https://${host}/${v.slice(1)}`:v),h=u.hostname.toLowerCase(),m=u.pathname.match(network==='instagram'?/^\/([a-z0-9._]{1,30})\/?$/i:/^\/([a-z][a-z0-9_]{3,31})\/?$/i);if(u.protocol!=='https:'||u.port||u.username||u.password||!(network==='instagram'?['instagram.com','www.instagram.com']:['t.me','telegram.me']).includes(h)||!m||/^(share|proxy|login|accounts|direct|explore|reels?|stories)$/i.test(m[1]))return '';return `https://${host}/${m[1]}${network==='instagram'?'/':''}`}catch{return ''}
}
export type SeoFields={title:string;description:string;share_title:string;share_description:string;image:string;image_alt:string;indexable:boolean}
export type Endorsement={id:string;author:string;caption:string;body:string;published:boolean;position:number;revision:number;updated_at?:string;origin?:string;moderation?:'pending'|'approved'|'declined';consent?:boolean}
export type InboxNote={id:string;title:string;body:string;status:string;note:string;revision:number;updated_at?:string;origin?:string;request_type?:string}
export type Editorial={content:CopyFields;seo:SeoFields;content_revision:number;seo_revision:number;testimonials:Endorsement[];inbox:InboxNote[]}
export function applySeo(seo:SeoFields,page?:{type:'product';url:string}){
 if(!seo?.title)return;document.title=seo.title
 const tag=(name:string,value:string,property=false)=>{const a=property?'property':'name';let el=document.head.querySelector<HTMLMetaElement>(`meta[${a}="${name}"]`);if(!el){el=document.createElement('meta');el.setAttribute(a,name);document.head.append(el)}el.content=value}
 tag('description',seo.description);tag('robots',seo.indexable?'index,follow,max-image-preview:large':'noindex,follow');let canonical=document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');if(!canonical){canonical=document.createElement('link');canonical.rel='canonical';document.head.append(canonical)}canonical.href=new URL(page?.url||'/',location.origin).href
 const title=seo.share_title||seo.title,description=seo.share_description||seo.description,image=new URL(seo.image||'images/nardoon-grandma.webp',location.origin+'/').href
 tag('og:type',page?.type||'website',true);tag('og:site_name','ناردون',true);tag('og:locale','fa_IR',true);tag('og:url',canonical.href,true);tag('og:title',title,true);tag('og:description',description,true);tag('og:image',image,true);tag('og:image:alt',seo.image_alt,true);tag('twitter:card','summary_large_image');tag('twitter:title',title);tag('twitter:description',description);tag('twitter:image',image);tag('twitter:image:alt',seo.image_alt)
}
