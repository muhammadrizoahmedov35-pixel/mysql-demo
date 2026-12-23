import {test} from 'node:test';
import assert from 'node:assert/strict';
import {adapt} from '../lib/netlify-adapter.js';
import {createHandler} from '../api/messages.js';
test('Netlify GET wraps the same parameterized 50-message handler',async()=>{
 const route=adapt(createHandler(()=>({execute:async (sql,args)=>{assert.deepEqual(args,[50]);return [[{id:1,name:'Mehmon',text:'Salom',created_at:'2026-12-23 00:00:00'}]]}})));
 const r=await route(new Request('https://example.netlify.app/api/messages'));
 assert.equal(r.status,200);assert.equal((await r.json())[0].name,'Mehmon');assert.equal(r.headers.get('cache-control'),'no-store')
});
test('JSON, query, cookie and host are preserved and response cookie returned',async()=>{
 const handler=adapt(async(req,res)=>{assert.equal(req.query.action,'login');assert.equal(req.headers.host,'example.netlify.app');assert.equal(req.headers.origin,'https://example.netlify.app');assert.deepEqual(req.body,{name:'Mehmon'});assert.equal(req.headers.cookie,'test=placeholder');res.setHeader('Set-Cookie','test=placeholder; HttpOnly; Secure');return res.status(201).json({ok:true})});
 const r=await handler(new Request('https://example.netlify.app/api/auth?action=login',{method:'POST',headers:{'content-type':'application/json',origin:'https://example.netlify.app',cookie:'test=placeholder'},body:JSON.stringify({name:'Mehmon'})}));assert.equal(r.status,201);assert.match(r.headers.get('set-cookie'),/HttpOnly/);assert.deepEqual(await r.json(),{ok:true});
});
test('malformed or oversized request rejected before handler',async()=>{
 const route=adapt(()=>assert.fail('handler must not run'));
 for(const [body,status] of [['{',400],['x'.repeat(8193),413]]){const r=await route(new Request('https://example.netlify.app/api/messages',{method:'POST',headers:{'content-type':'application/json'},body}));assert.equal(r.status,status)}
});
test('all seven direct Netlify function routes declared',async()=>{
 const files=['messages','interactions','auth','admin','legacy-messages','api','oceanus-admin'];
 const expected=['/api/messages','/api/interactions','/api/auth','/api/admin','/api/legacy-messages','/api/archive','/api/oceanus-admin'];
 for(let i=0;i<files.length;i++){const mod=await import('../netlify/functions/'+files[i]+'.mjs');assert.equal(typeof mod.default,'function');assert.ok(mod.config.path.includes(expected[i]))}
});
