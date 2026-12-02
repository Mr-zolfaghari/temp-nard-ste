import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

// https://vite.dev/config/
export default defineConfig(async ({ mode }) => {
  const plugins = [react(), tailwindcss()];
  try {
    // @ts-expect-error The workspace's source-tag plugin is untyped JavaScript.
    const m = await import('./.vite-source-tags.js');
    plugins.push(m.sourceTags());
  } catch { /* Source tagging is optional outside the design workspace. */ }

  const env = loadEnv(mode, process.cwd(), ['VITE_', 'NEXT_PUBLIC_']);
  const processEnvDefines: Record<string, string> = {};
  for (const [key, value] of Object.entries(env)) {
    processEnvDefines[`process.env.${key}`] = JSON.stringify(value);
  }

  return {
    base: './',
    server:{host:'127.0.0.1',cors:false,fs:{strict:true}},
    preview:{host:'127.0.0.1',cors:false},
    build: { rollupOptions: { input: { index: 'index.html', desk: 'desk.html' } } },
    plugins: [...plugins, { name:'nardoon-public-metadata', transformIndexHtml:{order:'post',handler(html:string){
      if(!html.includes('<!--nd-canonical-home-->'))return html
      const host=process.env.VERCEL_PROJECT_PRODUCTION_URL||process.env.VERCEL_URL||''
      const origin=/^[a-z0-9.-]+$/i.test(host)?`https://${host}`:''
      const root=origin+'/',name='ناردون | کارگاه عروسک‌های دست‌ساز',photo=root+'images/nardoon-grandma.webp'
      const graph={'@context':'https://schema.org','@graph':[{'@type':'Organization','@id':root+'#organization',name:'کارگاه ناردون',url:root,logo:root+'favicon.svg'},{'@type':'WebSite','@id':root+'#website',url:root,name:'ناردون',inLanguage:'fa-IR',publisher:{'@id':root+'#organization'}},{'@type':'WebPage','@id':root+'#webpage',url:root,name,inLanguage:'fa-IR',isPartOf:{'@id':root+'#website'},primaryImageOfPage:{'@type':'ImageObject',url:photo}}]}
      return html.replace('<!--nd-canonical-home-->',`<link rel="canonical" href="${root}"><link rel="sitemap" type="application/xml" href="${root}sitemap.xml"><meta property="og:url" content="${root}"><meta name="twitter:title" content="${name}"><meta name="twitter:description" content="عکس‌ها و قصه‌های عروسک‌های دست‌ساز کارگاه ناردون"><meta name="twitter:image" content="${photo}"><meta name="twitter:image:alt" content="مادربزرگ یلدایی ناردون">`).replace(/(<meta property="og:image" content=")[^"]+(")/,`$1${photo}$2`).replace('<!--nd-home-entities-->',`<script type="application/ld+json">${JSON.stringify(graph).replace(/</g,'\\u003c')}</script>`)
    }}}],
    envPrefix: ['VITE_', 'NEXT_PUBLIC_'],
    define: processEnvDefines,
  };
})
