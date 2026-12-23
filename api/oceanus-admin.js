import {legacyConnection,sameOrigin} from '../lib/legacy-db.js';
import {getPool,ensureVisitTable} from './messages.js';
import {createHash} from 'node:crypto';
async function adminUser(req){
 const session=String(req.headers?.cookie||'').split(';').map(x=>x.trim()).find(x=>x.startsWith('galaxy_session='))?.slice(15);
 if(!session||!(/^[a-f0-9]{64}$/).test(session))return null;
 let db;try{db=await legacyConnection();const [r]=await db.execute('SELECT u.id,u.role,u.is_blocked FROM sessions s JOIN users u ON u.id=s.user_id WHERE s.token_hash=? AND s.expires_at>UTC_TIMESTAMP() LIMIT 1',[createHash('sha256').update(session).digest('hex')]);return r[0]&&!r[0].is_blocked&&['admin','superadmin'].includes(r[0].role)?r[0]:null}finally{if(db)await db.end()}
}
const num=v=>Number(v)||0;
async function optionalRows(db,sql){
 try{const [rows]=await db.execute(sql,[]);return rows}
 catch(e){if(e?.code!=='ER_NO_SUCH_TABLE'&&e?.errno!==1146)throw e;return null}
}
export async function getStatistics(db){
 const [m]=await db.execute("SELECT COUNT(*) AS messages, COUNT(DISTINCT name) AS writers, COALESCE(SUM(DATE(created_at + INTERVAL 5 HOUR)=DATE(UTC_TIMESTAMP()+INTERVAL 5 HOUR)),0) AS today_messages FROM messages",[]);
 const c=await optionalRows(db,'SELECT COUNT(*) AS total FROM comments');
 const r=await optionalRows(db,'SELECT COUNT(*) AS total FROM reactions');
 const g=await optionalRows(db,'SELECT COUNT(*) AS total FROM gifts');
 const [writers]=await db.execute('SELECT name,COUNT(*) AS total,MAX(created_at) AS latest FROM messages GROUP BY name ORDER BY latest DESC LIMIT 200',[]);
 let visitors=null,today_visitors=null,since=null;
 try{
  await ensureVisitTable(db);
  const [v]=await db.execute('SELECT COUNT(DISTINCT visitor_hash) AS total, COUNT(DISTINCT CASE WHEN visit_day=DATE(UTC_TIMESTAMP()+INTERVAL 5 HOUR) THEN visitor_hash END) AS today, MIN(visit_day) AS since FROM oceanus_visit_days',[]);
  visitors=num(v[0].total);today_visitors=num(v[0].today);since=v[0].since;
 }catch(e){console.error('Oceanus visit stats',e?.code||'DB_ERROR')}
 return {visitors,today_visitors,since,messages:num(m[0].messages),today_messages:num(m[0].today_messages),writers:num(m[0].writers),comments:c?num(c[0].total):null,reactions:r?num(r[0].total):null,gifts:g?num(g[0].total):null,writer_rows:writers};
}
export function createAdmin({authorize=adminUser,pool=getPool}={}){
return async(req,res)=>{
 res.setHeader('Cache-Control','no-store');res.setHeader('X-Content-Type-Options','nosniff');
 if(!['GET','POST'].includes(req.method))return res.status(405).json({error:'Noto‘g‘ri usul'});
 if(req.method==='POST'&&(!sameOrigin(req)||String(req.headers?.['content-type']||'').split(';')[0]!=='application/json'))return res.status(403).json({error:'Ruxsat yo‘q'});
 try{
  if(!await authorize(req))return res.status(403).json({error:'Admin ruxsati kerak'});
  const db=pool();
  if(req.method==='GET'){
   const [messages]=await db.execute('SELECT id,name,text,created_at FROM messages ORDER BY id DESC LIMIT 200',[]);
   const comments=await optionalRows(db,'SELECT id,message_id,name,text,created_at FROM comments ORDER BY id DESC LIMIT 200')||[];
   let stats=null;try{stats=await getStatistics(db)}catch(e){console.error('Oceanus stats',e?.code||'DB_ERROR')}
   return res.status(200).json({messages,comments,stats});
  }
  const id=Number(req.body?.id),action=req.body?.action;
  if(!Number.isSafeInteger(id)||id<1||id>2147483647)return res.status(400).json({error:'ID noto‘g‘ri'});
  if(action==='delete-comment'){await db.execute('DELETE FROM comments WHERE id=?',[id]);return res.status(200).json({ok:true})}
  if(action==='delete-message'){
   const conn=await db.getConnection();try{await conn.beginTransaction();await conn.execute('DELETE FROM comments WHERE message_id=?',[id]);await conn.execute('DELETE FROM reactions WHERE message_id=?',[id]);await conn.execute('DELETE FROM gifts WHERE message_id=?',[id]);await conn.execute('DELETE FROM messages WHERE id=?',[id]);await conn.commit();return res.status(200).json({ok:true})}catch(e){await conn.rollback();throw e}finally{conn.release()}
  }
  return res.status(400).json({error:'Amal noto‘g‘ri'});
 }catch(e){console.error('Oceanus admin',e?.code||'DB_ERROR');return res.status(503).json({error:'Xizmat vaqtincha ishlamayapti.'})}
}
}
export default createAdmin();
