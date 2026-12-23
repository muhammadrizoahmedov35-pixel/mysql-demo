import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createAdmin} from '../api/oceanus-admin.js';
async function run({method='GET',body,authorize=async()=>null,pool=()=>assert.fail('DB should not open'),headers={}}={}){
 const res={code:0,setHeader(){},status(n){this.code=n;return this},json(v){this.body=v;return this}};
 await createAdmin({authorize,pool})({method,headers,body},res);return res;
}
test('guest cannot read or mutate moderation data',async()=>{assert.equal((await run()).code,403);assert.equal((await run({method:'POST',body:{id:1,action:'delete-message'},headers:{origin:'https://site.test',host:'site.test','content-type':'application/json'}})).code,403)})
test('cross-site writes rejected before authorization',async()=>{assert.equal((await run({method:'POST',authorize:()=>assert.fail('must not authorize'),headers:{origin:'https://other.test',host:'site.test','content-type':'application/json'}})).code,403)})
test('moderator lists use parameterized limits',async()=>{const r=await run({authorize:async()=>({role:'admin'}),pool:()=>({execute:async(sql,v)=>{assert.match(sql,/LIMIT \?/);assert.deepEqual(v,[200]);return [[]]}})});assert.equal(r.code,200)})
test('deletion removes dependent entries and message inside transaction',async()=>{const events=[];const r=await run({method:'POST',headers:{origin:'https://site.test',host:'site.test','content-type':'application/json'},body:{id:7,action:'delete-message'},authorize:async()=>({role:'admin'}),pool:()=>({getConnection:async()=>({beginTransaction:async()=>events.push('begin'),execute:async(sql,v)=>{assert.deepEqual(v,[7]);events.push(sql)},commit:async()=>events.push('commit'),rollback:async()=>events.push('rollback'),release:()=>events.push('release')})})});assert.equal(r.code,200);assert.equal(events.length,7);assert.equal(events[0],'begin');assert.equal(events[5],'commit');assert.equal(events[6],'release')})
