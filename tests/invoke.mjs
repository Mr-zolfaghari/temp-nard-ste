// Exercise the actual Vercel API handlers with the project's real database.
const route = process.argv[2];
if (!['catalog', 'requests', 'comments','cart','studio','editorial','discovery','contributions'].includes(route)) process.exit(1);
const { default: handler } = await import(`../api/${route}.js`);
const request = JSON.parse(await new Response(process.stdin).text());
const result = { code: 200, headers: {}, body: null };
const response = {setHeader(k, v) { result.headers[k] = v; }, status(c) { result.code = c; return this; }, json(body) { result.body=body; }, send(body){result.body=body;}, end() {}};
await handler(request, response);
console.log(JSON.stringify(result));
