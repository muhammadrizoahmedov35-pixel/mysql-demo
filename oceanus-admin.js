'use strict';
const $=id=>document.getElementById(id);
let loading=false,authorized=false,timer=null,tab='overview',filterId=null,records={messages:[],comments:[],writer_rows:[]},mutating=false;
async function request(data){const c=new AbortController(),t=setTimeout(()=>c.abort(),15000);try{const r=await fetch('/api/oceanus-admin',{credentials:'same-origin',cache:'no-store',signal:c.signal,...(data?{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)}:{})});const j=await r.json();if(!r.ok){const e=new Error(j.error||'Server xatosi');e.status=r.status;throw e}return j}finally{clearTimeout(t)}}
const make=(tag,text)=>{const a=document.createElement(tag);if(text!=null)a.textContent=String(text);return a};
const dateText=v=>{if(!v)return '';const s=String(v).replace(' ','T'),d=new Date(/Z$|[+-]\d\d:\d\d$/.test(s)?s:s+'Z');return Number.isNaN(+d)?'':d.toLocaleString('uz-UZ',{timeZone:'Asia/Tashkent'})};
const normalize=v=>String(v??'').normalize('NFKC').toLocaleLowerCase().trim();
const matches=(item,q)=>[item.name,item.text,item.id,item.message_id].some(v=>normalize(v).includes(q));
function visibleRows(){if(tab==='letters')return records.messages.filter(x=>matches(x,normalize($('letterSearch').value)));if(tab==='discussion')return records.comments.filter(x=>(filterId===null||Number(x.message_id)===filterId)&&matches(x,normalize($('commentSearch').value)));if(tab==='writers')return records.writer_rows.filter(x=>matches(x,normalize($('writerSearch').value)));return []}
function showTab(next){tab=next;for(const b of document.querySelectorAll('[data-tab]'))b.setAttribute('aria-pressed',String(b.dataset.tab===tab));for(const id of ['overview','letters','writers','discussion'])$(id).hidden=id!==tab;$('csvExport').hidden=tab==='overview';renderCurrent()}
function renderCurrent(){
 if(tab==='overview')return;
 const rows=visibleRows(),target=$(tab==='letters'?'messages':tab==='writers'?'writerRows':'comments');
 target.replaceChildren();
 if(tab==='letters')$('letterCount').textContent=rows.length+' ta natija · oxirgi '+records.messages.length+' ta maktub ichidan (200 tagacha)';
 if(tab==='discussion'){$('commentCount').textContent=rows.length+' ta natija · oxirgi '+records.comments.length+' ta izoh ichidan (200 tagacha)';$('commentFilter').textContent=filterId===null?'':'Maktub #'+filterId;$('clearFilter').hidden=filterId===null}
 if(!rows.length)target.textContent='Hozircha yozuv yo‘q.';
 for(const item of rows){const a=make('article');a.append(make('strong',item.name));
 if(tab==='writers'){a.append(make('p',item.total+' ta maktub'),make('small',dateText(item.latest)));target.append(a);continue}
 a.append(make('p',item.text),make('small',(tab==='discussion'?'Maktub #'+item.message_id:'Maktub #'+item.id)+' · '+dateText(item.created_at)));
 const actions=make('div');actions.className='article-actions';
 if(tab==='letters'){const b=make('button','Muhokamani ko‘rish');b.type='button';b.className='discuss';b.onclick=()=>{filterId=Number(item.id);$('commentSearch').value='';showTab('discussion')};actions.append(b)}
 const action=tab==='letters'?'delete-message':'delete-comment',b=make('button','O‘chirish');b.type='button';
 b.onclick=async()=>{if(mutating||loading||!authorized)return;if(!confirm(action==='delete-message'?'Maktub va unga tegishli izohlar, reaksiyalar hamda sovg‘alar butunlay o‘chirilsinmi?':'Izoh butunlay o‘chirilsinmi?'))return;mutating=true;b.disabled=true;$('refreshAdmin').disabled=true;try{await request({action,id:item.id});await load()}catch(e){if(e.status===403)deny();$('status').textContent=e.message;b.disabled=false}finally{mutating=false;$('refreshAdmin').disabled=false}};
 actions.append(b);a.append(actions);target.append(a)}
}
function renderStats(s){const columns={visitors:'visitors',today_visitors:'today_visitors',messagesCount:'messages',today_messages:'today_messages',writersCount:'writers',commentsCount:'comments',reactionsCount:'reactions',giftsCount:'gifts'};
 for(const [id,k] of Object.entries(columns))$(id).textContent=s?.[k]==null?'—':Number(s[k]).toLocaleString('uz-UZ');
 $('statsNote').textContent=!s?'Statistika hozircha olinmadi.':s.visitors==null?'Tashrif statistikasi mavjud emas.':'Tashriflar '+(s.since||'ishga tushgandan')+' boshlab hisoblangan. Hisob brauzerlar bo‘yicha, anonim. Bugun — O‘zbekiston vaqti.';
}
function deny(){authorized=false;records={messages:[],comments:[],writer_rows:[]};$('adminContent').hidden=true;$('loginLink').hidden=false;clearInterval(timer);$('autoRefresh').checked=false;for(const id of ['messages','comments','writerRows'])$(id).replaceChildren();renderStats(null)}
async function load(){if(loading)return;loading=true;$('refreshAdmin').disabled=true;try{const d=await request();if(!Array.isArray(d.messages)||!Array.isArray(d.comments))throw Error('Server javobi noto‘g‘ri');authorized=true;records={messages:d.messages,comments:d.comments,writer_rows:d.stats?.writer_rows||[]};$('adminContent').hidden=false;$('loginLink').hidden=true;$('status').textContent='● Yangilandi: '+new Date().toLocaleTimeString('uz-UZ',{timeZone:'Asia/Tashkent'});renderStats(d.stats);renderCurrent()}catch(e){if(e.status===403||!authorized)deny();$('status').textContent=e.message||'Server xatosi'}finally{loading=false;$('refreshAdmin').disabled=mutating}}
function csvCell(value){let s=String(value??'');if(/^[\s\uFEFF]*[=+\-@\t\r]/.test(s))s="'"+s;return '"'+s.replace(/"/g,'""')+'"'}
$('csvExport').onclick=()=>{if(!authorized||tab==='overview')return;const fields=tab==='letters'?['id','name','text','created_at']:tab==='discussion'?['id','message_id','name','text','created_at']:['name','total','latest'];const lines=[fields.map(csvCell).join(','),...visibleRows().map(r=>fields.map(k=>csvCell(r[k])).join(','))];const url=URL.createObjectURL(new Blob(['\uFEFF'+lines.join('\r\n')],{type:'text/csv;charset=utf-8'}));const a=make('a');a.href=url;a.download='oceanus-'+tab+'.csv';a.click();setTimeout(()=>URL.revokeObjectURL(url),2000)};
for(const b of document.querySelectorAll('[data-tab]'))b.onclick=()=>showTab(b.dataset.tab);
for(const id of ['letterSearch','writerSearch','commentSearch'])$(id).oninput=renderCurrent;
$('clearFilter').onclick=()=>{filterId=null;renderCurrent()};
$('refreshAdmin').onclick=()=>{if(!mutating)load()};
$('autoRefresh').onchange=()=>{clearInterval(timer);if($('autoRefresh').checked)timer=setInterval(()=>{if(authorized&&!document.hidden&&!mutating)load()},120000)};
load();
