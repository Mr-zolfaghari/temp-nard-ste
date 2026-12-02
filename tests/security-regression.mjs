// Defensive acceptance checks for the generated application. No scanning,
// exploit payloads, credential guessing, or changes to real customer records.
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {readFileSync} from 'node:fs';
import editor from '../api/editorial.js';
import studio from '../api/studio.js';
import cart from '../api/cart.js';
import comments from '../api/comments.js';
import requests from '../api/requests.js';
import discover from '../api/discovery.js';
const scope=randomUUID();
async function call(route,method,body={},headers={},query={}){let code=200,data;const h={};const res={setHeader(k,v){h[k]=v;},status(n){code=n;return this;},json(v){data=v;},send(v){data=v;},end(){}};await route({method,body,query,headers:{host:'workshop.example.test','x-nardoon-workspace':scope,...headers}},res);return {code,data,headers:h};}
for(const resource of [editor,studio])assert.equal((await call(resource,'GET')).code,401);
for(const resource of [cart,requests,studio,editor])assert.equal((await call(resource,'POST',{}, {origin:'https://other.example.test'})).code,403);
assert.equal((await call(requests,'POST',{message:'a'.repeat(13001)})).code,413);
assert.equal((await call(requests,'POST',{}, {'content-type':'text/plain'})).code,415);
assert.equal((await call(comments,'POST')).code,405);
const map=await call(discover,'GET',{}, {},{kind:'sitemap'});assert.equal(map.code,200);assert(map.data.includes('<urlset'));assert(!map.data.includes('mymodiriat')&&!map.data.includes('desk.html'));
assert.equal((await call(discover,'GET',{}, {},{kind:'product',slug:'not-a-published-doll'})).code,404);
const config=JSON.parse(readFileSync('vercel.json','utf8'));assert(config.rewrites.some(r=>r.source==='/mymodiriat.php'&&r.destination==='/desk.html'));const gate=config.headers.find(r=>r.source==='/mymodiriat.php');assert(gate.headers.some(h=>h.key==='Cache-Control'&&h.value.includes('no-store')));assert(gate.headers.some(h=>h.key==='X-Robots-Tag'&&h.value.includes('noindex')));
const privatePage=readFileSync('dist/desk.html','utf8');assert(!privatePage.includes('rrweb')&&!privatePage.includes('data-arena-recording'));
console.log('PASS: authentication boundaries, same-origin mutation rules, input budgets, read-only testimonials, private-page cache/indexing rules, sitemap scope, and clean private shell.');
