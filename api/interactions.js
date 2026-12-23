import {getPool} from './messages.js';
const reactions = new Set(['like','love','smile','wow','clap','star']);
const validId = v=>Number.isInteger(v)&&v>0&&v<=2147483647;
const validToken = v=>typeof v==='string'&&/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i.test(v);
const validText=(v,max)=>typeof v==='string'&&v.trim()&&Array.from(v.trim()).length<=max&&!/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/u.test(v);
export function createInteractions(provider=getPool){
return async (req,res)=>{
  res.setHeader('Cache-Control','no-store');
  res.setHeader('X-Content-Type-Options','nosniff');
  if(!['GET','POST'].includes(req.method)){res.setHeader('Allow','GET, POST');return res.status(405).json({error:'Noto‘g‘ri usul.'})}
  let b=req.body;
  if(req.method==='POST'){
    if(String(req.headers?.['content-type']||'').split(';')[0]!=='application/json')return res.status(415).json({error:'JSON kerak.'});
    if(Number(req.headers?.['content-length']||0)>8192)return res.status(413).json({error:'Xabar juda katta.'});
    if(typeof b==='string'){try{b=JSON.parse(b)}catch{return res.status(400).json({error:'Noto‘g‘ri ma’lumot.'})}}
  }
  const id=Number(req.method==='GET'?req.query?.id:b?.id);
  if(!validId(id))return res.status(400).json({error:'Maktub topilmadi.'});
  try {
    const db=provider();
    const [exists]=await db.execute('SELECT id FROM messages WHERE id = ?',[id]);
    if(!exists.length)return res.status(404).json({error:'Maktub topilmadi.'});
    if(req.method==='POST'){
      if(b?.kind==='reaction'&&validToken(b.visitor)&&reactions.has(b.reaction)){
        await db.execute('INSERT INTO reactions (message_id, visitor, reaction) VALUES (?, ?, ?) ON DUPLICATE KEY UPDATE reaction = VALUES(reaction)',[id,b.visitor,b.reaction]);
      }else if(b?.kind==='gift'&&validToken(b.visitor)&&Number.isInteger(b.gift)&&b.gift>=0&&b.gift<100){
        await db.execute('INSERT INTO gifts (message_id, visitor, gift_id) VALUES (?, ?, ?) ON DUPLICATE KEY UPDATE gift_id = VALUES(gift_id)',[id,b.visitor,b.gift]);
      }else if(b?.kind==='comment'&&validText(b.name,60)&&validText(b.text,500)&&!/[\r\n\t]/.test(b.name)){
        await db.execute('INSERT INTO comments (message_id, name, text, created_at) VALUES (?, ?, ?, UTC_TIMESTAMP())',[id,b.name.trim(),b.text.trim()]);
      }else return res.status(400).json({error:'Ma’lumotni tekshiring.'});
      return res.status(201).json({ok:true});
    }
    const [r]=await db.execute('SELECT reaction, COUNT(*) AS count FROM reactions WHERE message_id = ? GROUP BY reaction',[id]);
    const [c]=await db.execute('SELECT id,name,text,created_at FROM comments WHERE message_id = ? ORDER BY id DESC LIMIT ?',[id,50]);
    const [g]=await db.execute('SELECT gift_id, COUNT(*) AS count FROM gifts WHERE message_id = ? GROUP BY gift_id',[id]);
    return res.status(200).json({reactions:r,comments:c.map(x=>({...x,created_at:String(x.created_at).replace(' ','T')+'Z'})),gifts:g});
  }catch(e){console.error('[Oceanus] interactions',e?.code||'DB_ERROR');return res.status(503).json({error:'Xizmat vaqtincha ishlamayapti.'})}
}
}
export default createInteractions();
