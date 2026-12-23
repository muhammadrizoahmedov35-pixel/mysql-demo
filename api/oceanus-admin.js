import {legacyConnection,sameOrigin} from '../lib/legacy-db.js';
import {getPool} from './messages.js';
import {createHash} from 'node:crypto';
async function adminUser(req){
 const session=String(req.headers?.cookie||'').split(';').map(x=>x.trim()).find(x=>x.startsWith('galaxy_session='))?.slice(15);
 if(!session||!(/^[a-f0-9]{64}$/).test(session))return null;
 let db;try{db=await legacyConnection();const [r]=await db.execute('SELECT u.id,u.role,u.is_blocked FROM sessions s JOIN users u ON u.id=s.user_id WHERE s.token_hash=? AND s.expires_at>UTC_TIMESTAMP() LIMIT 1',[createHash('sha256').update(session).digest('hex')]);return r[0]&&!r[0].is_blocked&&['admin','superadmin'].includes(r[0].role)?r[0]:null}finally{if(db)await db.end()}
}
export function createAdmin({authorize=adminUser,pool=getPool}={}){
return async(req,res)=>{
 res.setHeader('Cache-Control','no-store');
 if(!['GET','POST'].includes(req.method))return res.status(405).json({error:'Noto‘g‘ri usul'});
 if(req.method==='POST'&&(!sameOrigin(req)||String(req.headers?.['content-type']||'').split(';')[0]!=='application/json'))return res.status(403).json({error:'Ruxsat yo‘q'});
 try{
  if(!await authorize(req))return res.status(403).json({error:'Admin ruxsati kerak'});
  const db=pool();
  if(req.method==='GET'){
   const [messages]=await db.execute('SELECT id,name,text,created_at FROM messages ORDER BY id DESC LIMIT ?',[200]);
   const [comments]=await db.execute('SELECT id,message_id,name,text,created_at FROM comments ORDER BY id DESC LIMIT ?',[200]);
   return res.status(200).json({messages,comments});
  }
  const id=Number(req.body?.id), action=req.body?.action;
  if(!Number.isSafeInteger(id)||id<1||id>2147483647)return res.status(400).json({error:'ID noto‘g‘ri'});
  if(action==='delete-comment'){await db.execute('DELETE FROM comments WHERE id=?',[id]);return res.status(200).json({ok:true})}
  if(action==='delete-message'){
    const conn=await db.getConnection();
    try{await conn.beginTransaction();await conn.execute('DELETE FROM comments WHERE message_id=?',[id]);await conn.execute('DELETE FROM reactions WHERE message_id=?',[id]);await conn.execute('DELETE FROM gifts WHERE message_id=?',[id]);await conn.execute('DELETE FROM messages WHERE id=?',[id]);await conn.commit();return res.status(200).json({ok:true})}catch(e){await conn.rollback();throw e}finally{conn.release()}
  }
  return res.status(400).json({error:'Amal noto‘g‘ri'});
 }catch(e){console.error('Oceanus admin',e?.code||'DB_ERROR');return res.status(503).json({error:'Xizmat vaqtincha ishlamayapti.'})}
}
}
export default createAdmin();
