// Use the same illustrated details in the editable WordPress page as in the preview.
import { build } from 'esbuild';
import { createRequire } from 'node:module';
import { renderToStaticMarkup } from 'react-dom/server';
import { createElement } from 'react';
import { readFileSync, writeFileSync } from 'node:fs';
const result = await build({ stdin:{contents:"export * from './src/components/Artwork'; export {WorkshopFooter,LetterStamp} from './src/components/KeepsakeSections'; export {default as Header} from './src/components/Header'",resolveDir:process.cwd()},loader:{'.css':'empty'},bundle:true,platform:'node',format:'cjs',jsx:'automatic',write:false,external:['react','react/jsx-runtime'],define:{'window.NardoonConfig':'undefined'}});
const mod={exports:{}};
new Function('require','module','exports',result.outputFiles[0].text)(createRequire(import.meta.url),mod,mod.exports);
const art=mod.exports;
const render = (Component,props={})=>renderToStaticMarkup(createElement(Component,props)).replace(/<link[^>]*>/g,'').replaceAll('src="/images/','src="ND_ASSETS/images/');
writeFileSync('public/images/note-stamp.svg',render(art.LetterStamp));
writeFileSync('public/images/sewing-stamp.svg',render(art.LetterStamp,{design:true}));
writeFileSync('scripts/artwork.json',JSON.stringify({footer:render(art.WorkshopFooter,{native:true}),navigation:render(art.Header,{families:JSON.parse(readFileSync('scripts/families.json','utf8')),open:()=>{}}),brand:render(art.Brand),smallBrand:render(art.Brand,{small:true}),doodles:render(art.HeroDoodles),sprig:render(art.Sprig),flipped:render(art.Sprig,{flip:true}),flower:render(art.LittleFlower),album:render(art.Album,{caption:'مادربزرگِ یلدایی',onOpen:()=>{}})}));
