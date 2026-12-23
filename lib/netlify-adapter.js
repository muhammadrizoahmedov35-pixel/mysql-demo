// Adapt the existing shared API handlers to Netlify's Request/Response runtime.
export function adapt(handler) {
  return async function netlifyHandler(request) {
    const url = new URL(request.url);
    const headers = Object.fromEntries(request.headers.entries());
    headers.host = url.host;
    let body;
    if (request.method !== 'GET' && request.method !== 'HEAD') {
      if (Number(headers['content-length'] || 0) > 8192) return error(413,'Xabar hajmi juda katta.');
      const media = String(headers['content-type'] || '').split(';')[0].trim().toLowerCase();
      const text = await request.text();
      if (Buffer.byteLength(text, 'utf8') > 8192) return error(413, 'Xabar hajmi juda katta.');
      if (media === 'application/json') {
        try { body = text ? JSON.parse(text) : null; }
        catch { return error(400, 'JSON noto‘g‘ri.'); }
      } else body = text;
    }
    const req = {method:request.method, headers, query:Object.fromEntries(url.searchParams.entries()), body};
    const resultHeaders = new Headers({'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'});
    let status=200, payload, sent=false;
    const res = {
      setHeader(key,value){if(Array.isArray(value)){resultHeaders.delete(key);for(const item of value)resultHeaders.append(key,String(item));}else resultHeaders.set(key,String(value));return this;},
      status(code){status=code;return this;},
      json(value){payload=JSON.stringify(value);sent=true;return this;}
    };
    try{
      await handler(req,res);
      if(!sent)return error(500,'Server javobi mavjud emas.');
      return new Response(request.method==='HEAD'?null:payload,{status,headers:resultHeaders});
    }catch(e){console.error('[Oceanus Netlify]',e?.code||'HANDLER_ERROR');return error(503,'Xizmat vaqtincha ishlamayapti.')}
  };
}
function error(status,message){return new Response(JSON.stringify({error:message}),{status,headers:{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}})}
