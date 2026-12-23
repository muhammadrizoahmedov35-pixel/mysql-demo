import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createHandler,getPool} from '../api/messages.js';
function response(){
  return {code:0,headers:{},body:null,setHeader(k,v){this.headers[k]=v},status(c){this.code=c;return this},json(b){this.body=b;return this}};
}
const run=async (method,body,execute,headers={'content-type':'application/json'})=>{
  const res=response();
  await createHandler(()=>({execute}))({method,body,headers},res);
  return res;
};
test('GET has fixed limit, parameter and UTC time',async()=>{
  const r=await run('GET',null,async(sql,args)=>{
    assert.match(sql,/ORDER BY id DESC LIMIT \?/);assert.deepEqual(args,[50]);
    return [[{id:7,name:'Mehmon',text:'Salom',created_at:'2026-12-23 09:00:00'}]];
  });
  assert.equal(r.code,200);assert.equal(r.body[0].created_at,'2026-12-23T09:00:00Z');
  assert.equal(r.headers['Cache-Control'],'no-store');
});
test('POST preserves SQL-like and HTML-like text only as bound parameters',async()=>{
  const name="A' OR 1=1 --",text='<img src=x onerror=alert(1)>';
  const r=await run('POST',{name,text},async(sql,args)=>{
    assert.equal(sql,'INSERT INTO messages (name, text, created_at) VALUES (?, ?, UTC_TIMESTAMP())');
    assert.deepEqual(args,[name,text]);return [{insertId:42}];
  });
  assert.equal(r.code,201);assert.equal(r.body.id,42);
});
test('rejects invalid input without opening DB',async()=>{
  for(const body of [null,{},[],{name:' ',text:'abc'},{name:'a'.repeat(61),text:'abc'},{name:'a',text:'😀'.repeat(501)},{name:'a',text:4},{name:'a\n b',text:'abc'},{name:'a',text:'\u0000'},'{bad json']){
    const r=await run('POST',body,()=>assert.fail('DB should not be called'));
    assert.equal(r.code,400);
  }
});
test('rejects unsupported methods and wrong content type',async()=>{
  const a=await run('DELETE',{},()=>assert.fail());assert.equal(a.code,405);assert.equal(a.headers.Allow,'GET, POST');
  const b=await run('POST',{name:'a',text:'b'},()=>assert.fail(),{'content-type':'text/plain'});assert.equal(b.code,415);
});
test('errors returned without internal DB info',async()=>{
  const r=await run('GET',null,()=>{throw new Error('test secret');});
  assert.equal(r.code,503);assert.doesNotMatch(JSON.stringify(r.body),/test secret/);
});
test('all five env variables are required before connection',()=>{
  const keys=['DB_HOST','DB_PORT','DB_USER','DB_PASSWORD','DB_NAME'];const old=Object.fromEntries(keys.map(k=>[k,process.env[k]]));
  try{for(const k of keys)delete process.env[k];assert.throws(()=>getPool(),/environment variables/)}
  finally{for(const k of keys){if(old[k]!==undefined)process.env[k]=old[k];else delete process.env[k];}}
});
