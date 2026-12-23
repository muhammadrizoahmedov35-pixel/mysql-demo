
const $=id=>document.getElementById(id), sprite='./oceanus-bottle.webp', seaImage='./oceanus-sea.jpg';
let moving=!matchMedia("(prefers-reduced-motion: reduce)").matches, toastTimer, current=0, loaded=false, sending=false, loadSequence=0;
const API_PATH = '/api/messages';
const visitorToken=(()=>{try{let v=localStorage.getItem('oceanus-visitor');if(!/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(v||'')){v=crypto.randomUUID();localStorage.setItem('oceanus-visitor',v)}return v}catch{try{return crypto.randomUUID()}catch{return null}}})();
// Statistik identifikator reaksiya identifikatoridan alohida saqlanadi.
const statsToken=(()=>{try{let v=localStorage.getItem('oceanus-stats-v1');if(!/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(v||'')){v=crypto.randomUUID();localStorage.setItem('oceanus-stats-v1',v)}return v}catch{return null}})();
let trackVisit=true;

async function requestMessages(fetcher=fetch, method='GET', payload=null) {
  const controller=new AbortController();
  const timer=setTimeout(()=>controller.abort(),12000);
  try {
    const response=await fetcher(API_PATH,{
      method, credentials:'same-origin', cache:'no-store', signal:controller.signal,
      headers:method==='POST'?{'Content-Type':'application/json','Accept':'application/json'}:{'Accept':'application/json',...(statsToken&&trackVisit?{'X-Oceanus-Visitor':statsToken}:{})},
      ...(payload?{body:JSON.stringify(payload)}:{})
    });
    if(!response.ok) throw new Error('HTTP '+response.status);
    if(method==='POST'){
      // A successful response can be JSON or empty; do not retry POST automatically.
      const type=response.headers.get('content-type')||'';
      if(type.includes('application/json')){
        const result=await response.json();
        if(result?.error||result?.success===false)throw new Error('API rejected the letter');
      } else if(type.includes('text/html'))throw new Error('API route returned HTML');
      return true;
    }
    const result=await response.json();
    trackVisit=false;
    const rows=Array.isArray(result)?result:result?.messages;
    if(!Array.isArray(rows))throw new Error('Invalid messages response');
    return rows.filter(m=>m&&typeof m.name==='string'&&typeof m.text==='string').map(m=>{
      const d=new Date(m.created_at);
      return {id:m.id,name:m.name.slice(0,60),text:m.text.slice(0,500),date:m.created_at&&!Number.isNaN(d.valueOf())?d.toLocaleDateString('uz-UZ'):''};
    });
  } finally { clearTimeout(timer); }
}

let serverLetters=[]; const letters=()=>serverLetters;
const toast=msg=>{ $('toast').textContent=msg;clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('toast').textContent='',2500) };
function seed(i){let n=Math.sin(i*127.1+311.7)*43758.5453;return n-Math.floor(n)}
const readIds=new Set();try{const saved=JSON.parse(localStorage.getItem('oceanus-opened-v1')||'[]');if(Array.isArray(saved))saved.slice(-2000).filter(x=>/^\d+$/.test(String(x))).forEach(x=>readIds.add(String(x)))}catch{}
function markRead(id){id=String(id);readIds.add(id);try{localStorage.setItem('oceanus-opened-v1',JSON.stringify([...readIds].slice(-2000)))}catch{}for(const el of $('bottles').children)if(el.dataset.messageId===id){el.dataset.opened='1';el.setAttribute('aria-label',(el.dataset.name||'Maktub')+' — ochilgan')}}
function makeBottle(i,x,y,real=false,index=0,zone="sea",originalReal=false,density=30){
 const b=document.createElement(real?'button':'div');b.className='bottle'+(real?' real':'')+(zone==='shore'?' shore':'');const m=real?letters()[index]:null;
 if(m){b.type='button';b.dataset.messageId=String(m.id);b.dataset.name=m.name;b.dataset.opened=readIds.has(String(m.id))?'1':'0';b.setAttribute('aria-label',m.name+' — '+(b.dataset.opened==='1'?'ochilgan':'ochilmagan'));b.onclick=()=>{const n=letters().findIndex(v=>String(v.id)===String(m.id));if(n>=0)showLetter(n)}}else b.setAttribute('aria-hidden','true');
 const standard=zone==='shore'?(real?39:31)+(seed(i+3)*5):((real||originalReal)?48+seed(i+3)*10:36+seed(i+3)*15);
 const dense=Math.sqrt(30/density),s=density>30?Math.max(20,Math.min(standard*dense,Math.sqrt(innerWidth*innerHeight*.49/density)*.72)):standard;
 b.style.setProperty('--x',x+'%');b.style.setProperty('--y',y+'%');b.style.setProperty('--size',s+'px');b.style.setProperty('--hit',Math.max(22,Math.min(44,s+4))+'px');b.style.setProperty('--angle',(zone==='shore'?(-72+seed(i+4)*144):(-80+seed(i+4)*160))+'deg');b.style.setProperty('--tint',i%3===0?'sepia(.8) saturate(1.35) hue-rotate(355deg) brightness(.87)':'none');b.dataset.x=x;b.dataset.y=y;b.dataset.real=real?"1":"0";b.dataset.zone=zone;b.dataset.dense=density>30?'1':'0';
 const pic=new Image();pic.src=sprite;pic.alt='';pic.draggable=false;b.appendChild(pic);
 if(m){const label=document.createElement('span');label.className='bottle-name';label.textContent=m.name.trim()||'Nomsiz';label.setAttribute('aria-hidden','true');b.appendChild(label);b.setAttribute('title',m.name)}
 $('bottles').appendChild(b)
}
function layoutBottles(total, w=innerWidth,h=innerHeight){
  const count=Math.min(7,Math.max(0,total)), positions=[],rows=Math.ceil(count/2),spacing=Math.min(12,Math.max(9,6500/Math.max(h,1)));
  for(let i=0;i<count;i++){
    const row=Math.floor(i/2),inRow=Math.min(2,count-row*2);
    // Real letters stay together, entirely in the water, not on the beach.
    const x=inRow===1?60:((i%2===0)?50:70.5);
    const y=43+(row-(rows-1)/2)*spacing+(inRow===2?(i%2===0?-.8:.8):0);
    positions.push({x,y,real:true,index:i});
  }
  const candidates=[];
  for(let k=0;k<260;k++)candidates.push({x:8+seed(k+700)*72,y:15+seed(k+1000)*65});
  const distance=(a,b)=>Math.hypot((a.x-b.x)*w/100,(a.y-b.y)*h/100);
  while(positions.length<15){
    let best=-1,score=-Infinity;
    for(let i=0;i<candidates.length;i++){
      const p=candidates[i];
      const gap=positions.length?Math.min(...positions.map(q=>distance(p,q)-(q.real?12:0))):Math.min(p.x*w/100,(83-p.x)*w/100)+seed(i)*3;
      if(gap>score){score=gap;best=i}
    }
    const p=candidates.splice(best,1)[0];positions.push({...p,real:false,index:-1});
  }
  return positions;
}
function shoreLayout(total,w=innerWidth,h=innerHeight){
  const n=Math.min(15,Math.max(0,total)), positions=[];
  const inner=96-100*38/Math.max(w,260);
  const midOrder=[7,8,6,9,5,10,4,11,3,12,2,13,1,14,0];
  const msgBySlot=new Map(midOrder.slice(0,n).map((slot,index)=>[slot,index]));
  for(let i=0;i<15;i++){
    const x=(i%2===0?94.5:inner);
    const y=15+i*(62/14);
    positions.push({x,y,real:msgBySlot.has(i),index:msgBySlot.get(i)??-1});
  }
  return positions;
}
// Preserve the original 15 shore and 15 sea positions; add water slots only after all are full.
function allSlots(total,w=innerWidth,h=innerHeight){
 const shore=shoreLayout(15,w,h).sort((a,b)=>a.index-b.index).map(p=>({...p,zone:'shore'}));
 const sea=layoutBottles(2,w,h).map(p=>({...p,zone:'sea',originalReal:p.real}));
 const slots=[...shore,...sea],target=Math.max(30,Math.min(100,total));
 if(target===30)return slots;
 const candidates=Array.from({length:900},(_,i)=>({x:5+seed(i+4000)*79,y:13+seed(i+6000)*68,zone:'sea',gap:Infinity}));
 const d=(a,b)=>((a.x-b.x)*w/100)**2+((a.y-b.y)*h/100)**2;
 for(const p of candidates)for(const q of slots)p.gap=Math.min(p.gap,d(p,q));
 while(slots.length<target){let best=0;for(let i=1;i<candidates.length;i++)if(candidates[i].gap>candidates[best].gap)best=i;const p=candidates.splice(best,1)[0];slots.push(p);for(const q of candidates)q.gap=Math.min(q.gap,d(q,p))}
 return slots;
}
function renderBottles(){
 $('bottles').replaceChildren();const n=letters().length,slots=allSlots(n);
 slots.forEach((p,i)=>{const index=n-1-i;makeBottle(i+(p.zone==='shore'?300:0),p.x,p.y,index>=0&&index<n,index,p.zone,p.originalReal,slots.length)});
}
let archiveRows=[],archiveCursor='start',archiveBusy=false,readingArchive=false,readingFromList=false,archiveMore=true;
function showLetter(index,source=letters(),fromList=false){
 if(!source.length){toast(loaded?"Maktub hozircha yo‘q.":"Maktublar hozircha yuklanmadi.");return}
 readingArchive=source===archiveRows;readingFromList=fromList;current=((index%source.length)+source.length)%source.length;const m=source[current];markRead(m.id);
 $('readName').textContent=m.name;$('readText').textContent=m.text;$('readDate').textContent=m.date;if(!$('readDialog').open)$('readDialog').showModal();openSocial(m.id)
}
$('nextLetter').onclick=()=>{const source=readingArchive?archiveRows:letters(),i=source.findIndex(m=>String(m.id)===String(activeLetterId));showLetter((i<0?current:i)+1,source,readingFromList)};
$('closeRead').onclick=()=>{$('readDialog').close();if(readingFromList){renderLetterList(readingArchive);$('listDialog').showModal()}};
$('write').onclick=()=>$('writeDialog').showModal();$('closeWrite').onclick=()=>$('writeDialog').close();
let listArchive=false;
function renderLetterList(archived){
 listArchive=archived;$('listTitle').textContent=archived?'Maktublar arxivi':'Dengizdagi maktublar';const rows=archived?archiveRows:letters(),root=$('listRows');root.replaceChildren();
 for(const [i,m] of rows.entries()){const btn=document.createElement('button');btn.type='button';btn.className='list-letter '+(readIds.has(String(m.id))?'opened':'unopened');btn.textContent=m.name+' · '+(readIds.has(String(m.id))?'Ochil­gan':'Ochilmagan');btn.onclick=()=>{$('listDialog').close();showLetter(i,rows,true)};root.appendChild(btn)}
 $('listStatus').textContent=archived?(archiveBusy?'Yuklanmoqda…':rows.length?rows.length+' ta maktub':'Arxiv hozircha bo‘sh.'):(rows.length+' ta maktub');
 $('archiveMore').hidden=!archived||!archiveMore;$('archiveMore').disabled=archiveBusy;
}
async function loadArchive(reset=false){
 if(archiveBusy)return;if(reset){archiveRows=[];archiveCursor='start';archiveMore=true}if(!archiveMore)return;
 archiveBusy=true;renderLetterList(true);const c=new AbortController(),timer=setTimeout(()=>c.abort(),12000);
 try{const response=await fetch(API_PATH,{credentials:'same-origin',cache:'no-store',signal:c.signal,headers:{'Accept':'application/json','X-Oceanus-Archive-Before':archiveCursor}});if(!response.ok)throw Error('HTTP '+response.status);const data=await response.json();if(!Array.isArray(data.messages))throw Error('Noto‘g‘ri javob');for(const m of data.messages){if(!m||typeof m.name!=='string'||typeof m.text!=='string'||archiveRows.some(x=>String(x.id)===String(m.id)))continue;const d=new Date(m.created_at);archiveRows.push({id:m.id,name:m.name,text:m.text,date:Number.isNaN(+d)?'':d.toLocaleDateString('uz-UZ')})}archiveMore=typeof data.next==='string'&&/^\d+$/.test(data.next);if(archiveMore)archiveCursor=data.next;archiveBusy=false;if(listArchive)renderLetterList(true)}
 catch(e){archiveBusy=false;if(listArchive){renderLetterList(true);$('listStatus').textContent='Arxiv yuklanmadi. Qayta urinib ko‘ring.'}}finally{clearTimeout(timer)}
}
$('menuArchive').onclick=()=>{$('menuDialog').close();$('listDialog').showModal();renderLetterList(true);loadArchive(true)};
$('archiveMore').onclick=()=>loadArchive();$('closeList').onclick=()=>$('listDialog').close();
function animateLetter(text){
  if(matchMedia('(prefers-reduced-motion: reduce)').matches)return Promise.resolve();
  const scene=$('rollScene'),sheet=$('rollSheet');sheet.textContent=text.slice(0,125);
  $('rollBottle').src=sprite;scene.hidden=false;
  return new Promise(resolve=>setTimeout(()=>{scene.hidden=true;resolve()},2500));
}
async function refreshLetters(quiet=false){
  const sequence=++loadSequence;
  try{
    const rows=await requestMessages();
    if(sequence!==loadSequence)return false;
    serverLetters=rows.slice(0,100); loaded=true; renderBottles();
    $('dataStatus').textContent=serverLetters.length?'Dengizda '+serverLetters.length+' ta maktub.':'Dengiz hozircha bo‘sh.';
    return true;
  }catch(e){
    if(sequence!==loadSequence)return false;
    $('dataStatus').textContent='Maktublarni yuklab bo‘lmadi. Yangilab ko‘ring.';
    if(!quiet)toast('Maktublarni yuklab bo‘lmadi.');
    return false;
  }
}
$('refreshLetters').onclick=()=>refreshLetters();
$('letterForm').onsubmit=async e=>{
  e.preventDefault();if(sending)return;
  const name=$('name').value.trim(),text=$('message').value.trim();
  if(!name||!text||name.length>60||text.length>500)return;
  sending=true;$('sendLetter').disabled=true;$('sendLetter').textContent='Yuborilmoqda…';
  try{
    await requestMessages(fetch,'POST',{name,text});
    $('letterForm').reset();$('writeDialog').close();
    await animateLetter(text);
    toast('Maktub yuborildi.');
    if(!await refreshLetters(true))toast('Maktub yuborildi. Ro‘yxatni yangilang.');
  }catch(e){
    toast('Yuborish tasdiqlanmadi. Qayta yuborishdan oldin ro‘yxatni tekshiring.');
    await refreshLetters(true);
  }finally{
    sending=false;$('sendLetter').disabled=false;$('sendLetter').textContent='Dengizga yuborish';
  }
};
$('menu').onclick=()=>$('menuDialog').showModal();$('closeMenu').onclick=()=>$('menuDialog').close();$('menuRead').onclick=()=>{$('menuDialog').close();renderLetterList(false);$('listDialog').showModal()};
// The letter ID, never its on-screen slot, identifies every interaction.
const reactionList=[['like','👍'],['love','❤️'],['smile','😊'],['wow','😮'],['clap','👏'],['star','⭐']];
const giftList='🌹 💐 🌷 🌸 🌻 🌺 🪻 🪷 🌼 🍀 🌿 🌱 🪴 🌵 🌴 🌳 🍁 🍂 🍃 🦋 🐚 🪸 🐬 🐳 🐢 🐠 🐙 🦀 🐟 🐡 🐧 🐦 🕊️ 🐇 🐈 🐕 🦉 🦢 🦜 🐝 🧸 🎀 🎁 🎈 🎉 🎊 🎂 🧁 🍰 🍪 🍫 🍬 🍭 🍓 🍒 🍇 🍉 🍑 🍍 🥭 🍎 🍊 🍋 🥝 🫐 🍐 🥥 🍌 🍵 ☕ 🧃 🥛 🍯 🥨 🥐 🥞 🍦 🧇 🥧 🍩 ⭐ 🌟 ✨ 🌙 ☀️ 🌈 ☁️ ❄️ 💎 👑 🏆 🥇 🏅 🎨 🎵 🎻 🎹 📚 🪄 🕯️'.split(' ');
let activeLetterId=null, socialRevision=0, socialBusy=false, socialReady=false, giftTarget=null, chosenGift=-1;
const socialMake=(tag,text)=>{const e=document.createElement(tag);if(text!=null)e.textContent=String(text);return e};
function safeCount(v){return Math.max(0,Number(v)||0)}
async function socialAPI(id,data){
 const c=new AbortController(),t=setTimeout(()=>c.abort(),12000);
 try{const r=await fetch('/api/interactions?id='+encodeURIComponent(id),{method:data?'POST':'GET',credentials:'same-origin',cache:'no-store',signal:c.signal,...(data?{headers:{'Content-Type':'application/json'},body:JSON.stringify({id,visitor:visitorToken,...data})}:{})});const j=await r.json();if(!r.ok||j.error)throw Error(j.error||'Server xatosi');return j}finally{clearTimeout(t)}
}
function socialControls(){
 $('giftOpen').disabled=!socialReady||socialBusy||!visitorToken;$('commentSend').disabled=!socialReady||socialBusy;
 for(const b of Array.from($('reactionButtons').children))b.disabled=b.dataset.retry==='1'?socialBusy:!socialReady||socialBusy||!visitorToken;
}
function openSocial(rawId){
 activeLetterId=Number(rawId);socialRevision++;socialReady=false;chosenGift=-1;giftTarget=null;
 if($('giftDialog').open)$('giftDialog').close();
 $('reactionButtons').replaceChildren();$('letterComments').replaceChildren();$('receivedGifts').replaceChildren();
 $('giftCount').textContent='';$('commentText').value='';$('interactionStatus').textContent='Muhokama yuklanmoqda…';
 socialControls();if(Number.isSafeInteger(activeLetterId)&&activeLetterId>0)loadSocial(activeLetterId);else $('interactionStatus').textContent='Maktub ID raqami topilmadi.';
}
async function loadSocial(id){
 const rev=++socialRevision;
 try{
  const d=await socialAPI(id);if(rev!==socialRevision||id!==activeLetterId)return false;
  if(!Array.isArray(d.reactions)||!Array.isArray(d.gifts)||!Array.isArray(d.comments))throw Error('Noto‘g‘ri javob');
  $('reactionButtons').replaceChildren();for(const [key,emoji] of reactionList){const n=safeCount(d.reactions.find(x=>x.reaction===key)?.count);const b=socialMake('button',emoji+' '+n);b.type='button';b.setAttribute('aria-label',key+' '+n);b.onclick=()=>saveSocial(id,{kind:'reaction',reaction:key});$('reactionButtons').appendChild(b)}
  $('receivedGifts').replaceChildren();let total=0;for(const g of d.gifts){const count=safeCount(g.count);total+=count;const emoji=giftList[Number(g.gift_id)];if(emoji&&count)$('receivedGifts').appendChild(socialMake('span',emoji+' '+count))}
  $('giftCount').textContent=total+' ta sovg‘a';
  $('letterComments').replaceChildren();if(!d.comments.length)$('letterComments').appendChild(socialMake('p','Hali izoh yo‘q.'));
  for(const entry of d.comments){const a=socialMake('article'),date=new Date(entry.created_at);a.appendChild(socialMake('strong',entry.name));a.appendChild(socialMake('p',entry.text));a.appendChild(socialMake('small',Number.isNaN(+date)?'':date.toLocaleString('uz-UZ')));$('letterComments').appendChild(a)}
  socialReady=true;$('interactionStatus').textContent='';socialControls();return true;
 }catch(e){if(rev===socialRevision&&id===activeLetterId){socialReady=false;$('interactionStatus').textContent='Muhokamani yuklab bo‘lmadi.';const retry=socialMake('button','Qayta urinish');retry.type='button';retry.dataset.retry='1';retry.onclick=()=>loadSocial(id);$('reactionButtons').replaceChildren();$('reactionButtons').appendChild(retry);$('giftOpen').disabled=true;$('commentSend').disabled=true;}return false}
}
async function saveSocial(id,data){
 if(socialBusy||!socialReady||id!==activeLetterId||(data.kind!=='comment'&&!visitorToken))return false;
 socialBusy=true;socialControls();$('interactionStatus').textContent='Saqlanmoqda…';
 try{await socialAPI(id,data);if(id===activeLetterId){await loadSocial(id);toast('Saqlandi.')}return true}
 catch(e){if(id===activeLetterId)$('interactionStatus').textContent=e.message||'Saqlash tasdiqlanmadi.';return false}
 finally{socialBusy=false;socialControls()}
}
$('letterCommentForm').onsubmit=async e=>{e.preventDefault();const id=activeLetterId,name=$('commentName').value.trim(),text=$('commentText').value.trim();if(!name||!text)return;if(await saveSocial(id,{kind:'comment',name,text})&&id===activeLetterId)$('commentText').value=''};
$('giftOpen').onclick=()=>{if(!socialReady||socialBusy)return;giftTarget=activeLetterId;chosenGift=-1;$('giftGrid').replaceChildren();$('giftStatus').textContent='';$('giftSend').disabled=true;giftList.forEach((emoji,i)=>{const b=socialMake('button',emoji);b.type='button';b.setAttribute('aria-label','Sovg‘a '+emoji);b.setAttribute('aria-pressed','false');b.onclick=()=>{chosenGift=i;Array.from($('giftGrid').children).forEach((el,j)=>el.setAttribute('aria-pressed',String(i===j)));$('giftSend').disabled=false};$('giftGrid').appendChild(b)});$('giftDialog').showModal()};
$('giftCancel').onclick=()=>$('giftDialog').close();
$('giftSend').onclick=async()=>{if(chosenGift<0||giftTarget!==activeLetterId)return;const id=giftTarget,gift=chosenGift;$('giftSend').disabled=true;if(await saveSocial(id,{kind:'gift',gift})){if($('giftDialog').open&&giftTarget===id)$('giftDialog').close()}else{$('giftStatus').textContent='Sovg‘a yuborilmadi. Qayta urinib ko‘ring.';$('giftSend').disabled=false}};

renderBottles(); $('scene').classList.add('scene-ready'); refreshLetters(true);
// One water field drives both the shader and the bottles.
const canvas=$('sea');
let gl=null, drawWater=null, fallbackDraw=null, frameId=0,last=0,elapsed=0;
try{gl=canvas.getContext('webgl',{alpha:false,antialias:false,powerPreference:'low-power'})}catch{}
const smooth=(a,b,x)=>{const u=Math.max(0,Math.min(1,(x-a)/(b-a)));return u*u*(3-2*u)};
function waveOffset(x,y,t){
 const water=1-smooth(.927,.988,x),shore=Math.exp(-Math.pow((x-.948)*25,2));
 const a=Math.sin(y*61+x*32-t*2),b=Math.sin(y*89-x*51+t*1.1),c=Math.sin(y*25+x*18-t*.65);
 return [(a*.008+b*.0035+c*.010+Math.sin(y*12-t*.78)*.012)*water+Math.sin(y*27-t*1.5)*.011*shore,
 (Math.cos(x*53+y*36-t*1.4)*.004+b*.002+Math.cos(y*12-t*.78)*.004)*water];
}
function bottleMotion(t,cx,cy,w,h){
 for(const el of $('bottles').children){
  const u=Number(el.dataset.x)/100*cx+1-cx,v=Number(el.dataset.y)/100*cy+(1-cy)*.5;
  // Invert the shader texture displacement: the displayed water travels opposite to its sample offset.
  let p=u,q=v;for(let i=0;i<2;i++){const f=waveOffset(p,q,t);p=u-f[0];q=v-f[1]}
  let dx=(p-u)/cx*w,dy=(q-v)/cy*h;
  let tilt=Math.sin(v*61+u*32-t*2)*4+Math.sin(v*25+u*18-t*.65)*2;
  if(el.dataset.dense==='1'){dx=Math.max(-4,Math.min(4,dx));dy=Math.max(-4,Math.min(4,dy));}
  if(el.dataset.zone==='shore'){
    // A passing crest makes a readable message bottle bob in place.
    const crest=Math.max(0,Math.sin(v*61+u*32-t*2))**2;
    dx=Math.max(-3,Math.min(3,dx*.14))*crest;
    dy=Math.max(-4,Math.min(4,dy*.22))*crest;
    tilt=tilt*.85*crest;
  }
  el.style.transform='translate3d(calc(-50% + '+dx.toFixed(2)+'px),calc(-50% + '+dy.toFixed(2)+'px),0) rotate('+tilt.toFixed(2)+'deg)';
 }
}
if(gl)try{
 const vert='attribute vec2 p; varying vec2 v; void main(){v=vec2((p.x+1.)*.5,(1.-p.y)*.5);gl_Position=vec4(p,0.,1.);}';
 const frag=`precision mediump float;varying vec2 v;uniform sampler2D tex;uniform float t;uniform vec2 crop;
 vec2 waveOffset(vec2 uv){float water=1.-smoothstep(.927,.988,uv.x);float z=(uv.x-.948)*25.;float shore=exp(-z*z);float a=sin(uv.y*61.+uv.x*32.-t*2.);float b=sin(uv.y*89.-uv.x*51.+t*1.1);float c=sin(uv.y*25.+uv.x*18.-t*.65);return vec2((a*.008+b*.0035+c*.010+sin(uv.y*12.-t*.78)*.012)*water+sin(uv.y*27.-t*1.5)*.011*shore,(cos(uv.x*53.+uv.y*36.-t*1.4)*.004+b*.002+cos(uv.y*12.-t*.78)*.004)*water);}
 void main(){vec2 uv=v*crop+vec2(1.-crop.x,(1.-crop.y)*.5);vec2 off=waveOffset(uv);vec3 color=texture2D(tex,clamp(uv+off,vec2(.001),vec2(.999))).rgb;float water=1.-smoothstep(.927,.988,uv.x);float shimmer=sin(uv.y*105.+uv.x*122.-t*1.6)*sin(uv.x*34.-uv.y*42.+t*.7);color+=shimmer*.015*water;gl_FragColor=vec4(color,1.);}`;
 const compile=(type,src)=>{let s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));return s};
 const pr=gl.createProgram();gl.attachShader(pr,compile(gl.VERTEX_SHADER,vert));gl.attachShader(pr,compile(gl.FRAGMENT_SHADER,frag));gl.linkProgram(pr);if(!gl.getProgramParameter(pr,gl.LINK_STATUS))throw Error('shader');gl.useProgram(pr);
 const buffer=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buffer);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),gl.STATIC_DRAW);const p=gl.getAttribLocation(pr,'p');gl.enableVertexAttribArray(p);gl.vertexAttribPointer(p,2,gl.FLOAT,false,0,0);
 const texture=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,texture);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
 const time=gl.getUniformLocation(pr,'t'),crop=gl.getUniformLocation(pr,'crop'),img=new Image();
 img.onload=()=>{try{gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,img);drawWater=(t,cx,cy,w,h)=>{const size=Math.min(devicePixelRatio||1,1.25),rw=Math.round(w*size),rh=Math.round(h*size);if(canvas.width!==rw||canvas.height!==rh){canvas.width=rw;canvas.height=rh;gl.viewport(0,0,rw,rh)}gl.uniform2f(crop,cx,cy);gl.uniform1f(time,t);gl.drawArrays(gl.TRIANGLE_STRIP,0,4);canvas.style.visibility='visible'};if(!moving)tick(performance.now())}catch{canvas.style.display='none'}};
 img.onerror=()=>{canvas.style.display='none'};img.src=seaImage;
 canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();drawWater=null;canvas.style.visibility='hidden'});
}catch{canvas.style.display='none'}
// Smooth software warp: interpolate one continuous displacement grid across each pixel.
const fallbackCanvas=document.createElement('canvas');fallbackCanvas.setAttribute('aria-hidden','true');
fallbackCanvas.className='fallback-canvas';canvas.after(fallbackCanvas);
const soft=fallbackCanvas.getContext('2d',{alpha:false,willReadFrequently:true}),softImage=new Image();
let lastSoftDraw=-1000, softCache=null;
if(soft){
  softImage.onload=()=>{
    fallbackDraw=(t,cx,cy,w,h)=>{
      if(drawWater){fallbackCanvas.style.visibility='hidden';return}
      if(t-lastSoftDraw<.06&&fallbackCanvas.style.visibility==='visible')return;
      lastSoftDraw=t;
      const scale=Math.min(1,420/w,740/h),rw=Math.max(2,Math.round(w*scale)),rh=Math.max(2,Math.round(h*scale));
      try{
        if(!softCache||softCache.w!==rw||softCache.h!==rh||softCache.cx!==cx||softCache.cy!==cy){
          fallbackCanvas.width=rw;fallbackCanvas.height=rh;
          const iw=softImage.width,ih=softImage.height;
          soft.drawImage(softImage,(1-cx)*iw,(1-cy)*ih/2,cx*iw,cy*ih,0,0,rw,rh);
          softCache={w:rw,h:rh,cx,cy,source:soft.getImageData(0,0,rw,rh).data,output:soft.createImageData(rw,rh)};
        }
        const gridX=24,gridY=40,gW=gridX+1;
        const gx=new Float32Array(gW*(gridY+1)),gy=new Float32Array(gx.length);
        for(let j=0;j<=gridY;j++)for(let i=0;i<=gridX;i++){
          const u=1-cx+i/gridX*cx,v=(1-cy)/2+j/gridY*cy,o=waveOffset(u,v,t),k=j*gW+i;
          gx[k]=o[0]*rw/cx;gy[k]=o[1]*rh/cy;
        }
        const src=softCache.source,out=softCache.output.data;
        for(let y=0;y<rh;y++){
          const yf=y/(rh-1)*gridY,j=Math.min(gridY-1,Math.floor(yf)),fy=yf-j;
          for(let x=0;x<rw;x++){
            const xf=x/(rw-1)*gridX,i=Math.min(gridX-1,Math.floor(xf)),fx=xf-i,k=j*gW+i;
            const dx=(gx[k]+(gx[k+1]-gx[k])*fx)*(1-fy)+(gx[k+gW]+(gx[k+gW+1]-gx[k+gW])*fx)*fy;
            const dy=(gy[k]+(gy[k+1]-gy[k])*fx)*(1-fy)+(gy[k+gW]+(gy[k+gW+1]-gy[k+gW])*fx)*fy;
            const sx=Math.max(0,Math.min(rw-1,x+dx)),sy=Math.max(0,Math.min(rh-1,y+dy));
            const ax=Math.floor(sx),ay=Math.floor(sy),bx=Math.min(rw-1,ax+1),by=Math.min(rh-1,ay+1),ux=sx-ax,uy=sy-ay;
            const p=(y*rw+x)*4,s0=(ay*rw+ax)*4,s1=(ay*rw+bx)*4,s2=(by*rw+ax)*4,s3=(by*rw+bx)*4;
            for(let c=0;c<3;c++)out[p+c]=(src[s0+c]*(1-ux)+src[s1+c]*ux)*(1-uy)+(src[s2+c]*(1-ux)+src[s3+c]*ux)*uy;
            out[p+3]=255;
          }
        }
        soft.putImageData(softCache.output,0,0);fallbackCanvas.style.visibility='visible';
      }catch{fallbackCanvas.style.visibility='hidden';fallbackDraw=null}
    };
    if(!moving)tick(performance.now());
  };
  softImage.src=seaImage;
}
function tick(now){
 const w=innerWidth,h=innerHeight,r=w/h,ir=941/1672,cx=Math.min(1,r/ir),cy=Math.min(1,ir/r);
 if(last&&moving)elapsed+=Math.min((now-last)/1000,.05);last=now;
 if(drawWater){drawWater(elapsed,cx,cy,w,h);fallbackCanvas.style.visibility="hidden"}else if(fallbackDraw)fallbackDraw(elapsed,cx,cy,w,h);
 bottleMotion(elapsed,cx,cy,w,h);
 if(moving)frameId=requestAnimationFrame(tick);
}
window.resumeWaves=()=>{cancelAnimationFrame(frameId);last=0;tick(performance.now())};
window.stopWaves=()=>{cancelAnimationFrame(frameId);last=0};
window.addEventListener('resize',()=>{renderBottles();lastSoftDraw=-1000;if(!moving)tick(performance.now())});window.resumeWaves();if(!moving){document.body.classList.add("paused");$('pauseicon').setAttribute("d","M8 5l12 7-12 7z");$('pause').setAttribute("aria-label","Harakatni davom ettirish")}
$('pause').onclick=()=>{moving=!moving;document.body.classList.toggle('paused',!moving);$('pauseicon').setAttribute('d',moving?'M9 5v14M15 5v14':'M8 5l12 7-12 7z');$('pause').setAttribute('aria-label',moving?'Harakatni to‘xtatish':'Harakatni davom ettirish');if(moving)window.resumeWaves();else window.stopWaves()};

// Fully offline, live procedural surf ambience; audio starts after browser permission/first gesture.
let ctx,master,soundOn=false,wantsAudio=true,audioStarted=false,noiseSources=[];
function createSurf(){const Audio=window.AudioContext||window.webkitAudioContext;if(!Audio)throw Error('AudioContext unavailable');ctx=new Audio();const sr=ctx.sampleRate,length=sr*6,noise=ctx.createBuffer(2,length,sr);for(let ch=0;ch<2;ch++){const d=noise.getChannelData(ch);let z=0;for(let i=0;i<length;i++){z=.985*z+.015*(Math.random()*2-1);d[i]=z*4+(Math.random()*2-1)*.32}const n=Math.round(sr*.035);for(let j=0;j<n;j++){let k=j/n;d[length-n+j]=d[length-n+j]*(1-k)+d[j]*k}}
master=ctx.createGain();master.gain.value=0;master.connect(ctx.destination);
function layer(freq,type,base,depth,period){const src=ctx.createBufferSource();src.buffer=noise;src.loop=true;const f=ctx.createBiquadFilter();f.type=type;f.frequency.value=freq;f.Q.value=.5;const g=ctx.createGain();g.gain.value=base;src.connect(f);f.connect(g);g.connect(master);const osc=ctx.createOscillator();osc.type='sine';osc.frequency.value=1/period;const amp=ctx.createGain();amp.gain.value=depth;osc.connect(amp);amp.connect(g.gain);src.start();osc.start();noiseSources.push(src,osc)}
layer(480,'lowpass',.52,.20,6.8);layer(1550,'bandpass',.25,.15,8.3);layer(3600,'highpass',.09,.035,5.5);
}
function soundUI(){ $('soundwaves').setAttribute('d',soundOn?'M15 9q4 3 0 6m3-9q7 6 0 12':'M15 9l6 6m0-6-6 6');$('sound').setAttribute('aria-label',soundOn?'Dengiz ovozini o‘chirish':'Dengiz ovozini yoqish');$('menuSound').textContent=soundOn?'Dengiz ovozini o‘chirish':'Dengiz ovozini yoqish'}
async function startSound(){if(!wantsAudio)return;try{if(!ctx)createSurf();await ctx.resume();if(ctx.state==='running'){master.gain.setTargetAtTime(.29,ctx.currentTime,.4);soundOn=true;audioStarted=true;soundUI()}}catch{soundOn=false;soundUI()}}
function toggleSound(){if(soundOn||(!audioStarted&&ctx&&ctx.state==='running')){wantsAudio=false;soundOn=false;master.gain.setTargetAtTime(0,ctx.currentTime,.16);soundUI()}else{wantsAudio=true;startSound()}}
$('sound').onclick=toggleSound;$('menuSound').onclick=()=>{toggleSound();$('menuDialog').close()};document.addEventListener('pointerdown',e=>{if(wantsAudio&&!soundOn&&!e.target.closest('#sound,#menuSound'))startSound()},{passive:true});document.addEventListener('keydown',e=>{if(wantsAudio&&!soundOn&&!e.target.closest('#sound,#menuSound'))startSound()});soundUI();
